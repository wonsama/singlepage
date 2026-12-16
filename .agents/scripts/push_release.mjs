#!/usr/bin/env node
/**
 * Singlepage Release & Push Automation CLI (.agents/scripts/push_release.mjs)
 *
 * Reduces agent tool calls from ~25 to 2 (--plan -> --apply):
 *   1) node .agents/scripts/push_release.mjs --plan [all|common|<number>]
 *   2) node .agents/scripts/push_release.mjs --apply [--target all|common|<number>] [--bump major|minor|patch] [--dry-run] [--no-push] --spec '<JSON>'
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const CWD = process.cwd();
const ALLOWED_NS = new Set([
    'http://www.w3.org/2000/svg',
    'http://www.w3.org/1999/xlink',
    'http://www.w3.org/1998/Math/MathML'
]);

function runGit(args, opts = {}) {
    return execFileSync('git', args, {
        cwd: CWD,
        encoding: 'utf8',
        stdio: opts.stdio || ['ignore', 'pipe', 'pipe']
    }).trimEnd();
}

function getLocalDateStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function parseStatus() {
    const raw = runGit(['status', '--porcelain', '-uall']);
    if (!raw) return [];
    return raw.split('\n').filter(Boolean).map((line) => {
        const xy = line.slice(0, 2);
        let file = line.slice(3).trim();
        if (file.includes(' -> ')) file = file.split(' -> ').pop().trim();
        if (file.startsWith('"') && file.endsWith('"')) file = file.slice(1, -1);
        return { xy, file };
    });
}

function getStagedFiles() {
    const raw = runGit(['diff', '--cached', '--name-only']);
    return raw ? raw.split('\n').filter(Boolean) : [];
}

function isTracked(relPath) {
    try {
        const out = runGit(['ls-files', '--', relPath]);
        return out.trim().length > 0;
    } catch {
        return false;
    }
}

function classifyPath(relPath) {
    const top = relPath.split('/')[0];
    if (top === 'common') return 'common';
    if (/^\d+_/.test(top) && fs.existsSync(path.join(CWD, top)) && fs.statSync(path.join(CWD, top)).isDirectory()) {
        return top;
    }
    return 'root';
}

function resolveTarget(rawTarget) {
    if (!rawTarget || rawTarget === 'all') return { mode: 'all', scope: null };
    if (rawTarget === 'common') return { mode: 'common', scope: 'common' };
    if (/^\d+$/.test(rawTarget)) {
        const matches = fs.readdirSync(CWD, { withFileTypes: true })
            .filter(e => e.isDirectory() && e.name.startsWith(`${rawTarget}_`))
            .map(e => e.name);
        if (matches.length === 0) {
            throw new Error(`No project folder found matching '${rawTarget}_*'`);
        }
        if (matches.length > 1) {
            throw new Error(`Multiple folders match '${rawTarget}_*': ${matches.join(', ')}`);
        }
        return { mode: 'project', scope: matches[0] };
    }
    if (/^\d+_/.test(rawTarget) && fs.existsSync(path.join(CWD, rawTarget))) {
        return { mode: 'project', scope: rawTarget };
    }
    throw new Error(`Invalid target: ${rawTarget}`);
}

function sortGroups(groupNames) {
    return [...groupNames].sort((a, b) => {
        if (a === 'common') return -1;
        if (b === 'common') return 1;
        if (a === 'root') return 1;
        if (b === 'root') return -1;
        return parseInt(a, 10) - parseInt(b, 10);
    });
}

function bumpSemver(current, bumpType) {
    if (!current || bumpType === 'initial') return '0.1.0';
    const m = String(current).trim().match(/^(\d+)\.(\d+)\.(\d+)$/);
    if (!m) return '0.1.0';
    let [maj, min, pat] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (bumpType === 'major') return `${maj + 1}.0.0`;
    if (bumpType === 'minor') return `${maj}.${min + 1}.0`;
    return `${maj}.${min}.${pat + 1}`;
}

function checkExternalDepsInFile(relPath) {
    const absPath = path.join(CWD, relPath);
    if (!fs.existsSync(absPath) || fs.statSync(absPath).isDirectory()) return;
    if (!/\.(?:html|css|js)$/i.test(relPath)) return;
    const content = fs.readFileSync(absPath, 'utf8');
    const urls = [...new Set(content.match(/https?:\/\/[^\s"'<>\\)]+/g) || [])].filter(u => !ALLOWED_NS.has(u));
    const remoteTags = content.match(
        /<script\b[^>]*\bsrc\s*=\s*["']\s*(?:https?:|\/\/)[^"']*["']|<link\b[^>]*\bhref\s*=\s*["']\s*(?:https?:|\/\/)[^"']*["']|@import\s+(?:url\(\s*)?["']?\s*(?:https?:|\/\/)/gi
    ) || [];
    if (urls.length > 0 || remoteTags.length > 0) {
        throw new Error(`External dependency violation in ${relPath}: urls=${JSON.stringify(urls)}, tags=${JSON.stringify(remoteTags)}`);
    }
}

function readInfoJson(group) {
    const infoPath = path.join(CWD, group, 'info.json');
    if (!fs.existsSync(infoPath)) return { exists: false, tracked: false, data: null, path: infoPath };
    const data = JSON.parse(fs.readFileSync(infoPath, 'utf8'));
    return { exists: true, tracked: isTracked(`${group}/info.json`), data, path: infoPath };
}

function readTodo(group) {
    const todoPath = path.join(CWD, group, 'todo.md');
    if (!fs.existsSync(todoPath)) return '';
    return fs.readFileSync(todoPath, 'utf8').trim();
}

function buildPlan(targetInfo) {
    const staged = getStagedFiles();
    if (targetInfo.mode !== 'all' && staged.length > 0) {
        const outside = staged.filter(f => classifyPath(f) !== targetInfo.scope);
        if (outside.length > 0) {
            throw new Error(`Staged files outside target '${targetInfo.scope}' detected: ${outside.join(', ')}`);
        }
    }

    const entries = parseStatus();
    const byGroup = new Map();
    for (const e of entries) {
        const g = classifyPath(e.file);
        if (targetInfo.mode !== 'all' && g !== targetInfo.scope) continue;
        if (!byGroup.has(g)) byGroup.set(g, []);
        byGroup.get(g).push(e.file);
    }

    const ordered = sortGroups(byGroup.keys());
    const groups = ordered.map((group) => {
        const files = byGroup.get(group);
        const nonMin = files.filter(f => !/\.min\.(?:html|css|js)$/i.test(f));
        const minCount = files.length - nonMin.length;
        if (group === 'root') {
            return { group, files: nonMin, minCount, totalFiles: files.length };
        }
        const info = readInfoJson(group);
        const isInitial = !info.tracked;
        const todo = readTodo(group);
        return {
            group,
            currentVersion: info.data ? info.data.version : null,
            isInitial,
            todo: todo || null,
            files: nonMin,
            minCount,
            totalFiles: files.length
        };
    });

    return { target: targetInfo.scope || 'all', date: getLocalDateStr(), groups };
}

function parseCliArgs(argv) {
    const opts = { mode: null, target: 'all', bump: null, spec: null, dryRun: false, noPush: false };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--plan') opts.mode = 'plan';
        else if (a === '--apply') opts.mode = 'apply';
        else if (a === '--dry-run') opts.dryRun = true;
        else if (a === '--no-push') opts.noPush = true;
        else if (a === '--target') opts.target = argv[++i];
        else if (a === '--bump') opts.bump = argv[++i];
        else if (a === '--spec') opts.spec = argv[++i];
        else if (!a.startsWith('--') && opts.target === 'all') opts.target = a;
    }
    return opts;
}

function loadSpec(rawSpec) {
    if (!rawSpec) return {};
    if (fs.existsSync(rawSpec) && fs.statSync(rawSpec).isFile()) {
        return JSON.parse(fs.readFileSync(rawSpec, 'utf8'));
    }
    return JSON.parse(rawSpec);
}

function runMinify(args) {
    const script = path.join(CWD, '.agents', 'scripts', 'minify_html.mjs');
    execFileSync(process.execPath, [script, ...args], { cwd: CWD, stdio: 'pipe', encoding: 'utf8' });
}

function applyRelease(opts) {
    const targetInfo = resolveTarget(opts.target);
    const plan = buildPlan(targetInfo);
    if (plan.groups.length === 0) {
        console.log(JSON.stringify({ status: 'no_changes', target: plan.target }, null, 2));
        return;
    }

    const spec = loadSpec(opts.spec);
    const defaultSpec = spec.default || {};
    const today = plan.date;

    // 1. Pre-check external dependencies on changed files
    for (const g of plan.groups) {
        const allFiles = parseStatus().filter(e => classifyPath(e.file) === g.group).map(e => e.file);
        for (const f of allFiles) checkExternalDepsInFile(f);
    }

    // 2. Compute version plan & update info.json (for non-root groups)
    const releaseMeta = new Map();
    for (const g of plan.groups) {
        const gSpec = spec[g.group] || {};
        if (g.group === 'root') {
            releaseMeta.set('root', {
                summary: gSpec.summary || '워크스페이스 공통 설정 및 루트 파일 업데이트'
            });
            continue;
        }
        const info = readInfoJson(g.group);
        const requestedBump = opts.bump || gSpec.bump || defaultSpec.bump || (g.isInitial ? 'initial' : 'patch');
        const changeType = g.isInitial && !opts.bump && !gSpec.bump ? 'initial' : requestedBump;
        const prevVersion = g.isInitial ? 'initial' : (info.data ? info.data.version : 'initial');
        const nextVersion = changeType === 'initial'
            ? (info.data && info.data.version ? info.data.version : '0.1.0')
            : bumpSemver(info.data ? info.data.version : null, changeType);

        const nextInfo = Object.assign({}, info.data || {}, {
            name: g.group,
            version: nextVersion,
            updatedAt: today
        });
        if (!opts.dryRun) {
            fs.writeFileSync(info.path, JSON.stringify(nextInfo, null, 2) + '\n', 'utf8');
        }
        releaseMeta.set(g.group, {
            prevVersion,
            nextVersion,
            changeType,
            todo: g.todo,
            summary: gSpec.summary || defaultSpec.summary || `${g.group} 업데이트`,
            items: Array.isArray(gSpec.items) ? gSpec.items : (Array.isArray(defaultSpec.items) ? defaultSpec.items : [])
        });
    }

    // 3. Run minify_html.mjs to sync .min.*, <meta>, and common/apps.js
    if (!opts.dryRun) {
        if (targetInfo.mode === 'all') {
            runMinify(['--all', '--if-stale']);
        } else if (targetInfo.mode === 'common') {
            runMinify(['common', '--if-stale']);
        } else {
            runMinify([targetInfo.scope, '--if-stale']);
        }
    }

    // 4. Write history/<version>.md, clear todo.md, and verify external deps on all outputs
    const results = [];
    for (const g of plan.groups) {
        if (g.group === 'root') continue;
        const meta = releaseMeta.get(g.group);
        const historyDir = path.join(CWD, g.group, 'history');
        const historyRel = `${g.group}/history/${meta.nextVersion}.md`;
        const historyAbs = path.join(CWD, historyRel);

        const groupFilesNow = parseStatus()
            .filter(e => classifyPath(e.file) === g.group)
            .map(e => e.file)
            .filter(f => f !== historyRel);

        for (const f of groupFilesNow) checkExternalDepsInFile(f);

        const bulletItems = [];
        if (meta.items.length > 0) {
            meta.items.forEach(it => bulletItems.push(`- ${it}`));
        } else {
            bulletItems.push(`- ${meta.summary}`);
        }
        if (meta.todo) {
            meta.todo.split('\n').map(l => l.trim()).filter(Boolean).forEach(line => {
                const cleaned = line.replace(/^[-*]\s*/, '');
                if (cleaned && !bulletItems.some(b => b.includes(cleaned))) {
                    bulletItems.push(`- [todo] ${cleaned}`);
                }
            });
        }

        const fileLines = [...new Set([...groupFilesNow, `${g.group}/info.json`, historyRel])]
            .sort()
            .map(f => `- \`${f}\``);

        const md = [
            `# ${g.group} v${meta.nextVersion}`,
            '',
            `- 일자: ${today}`,
            `- 버전 변경: ${meta.prevVersion} -> ${meta.nextVersion} (${meta.changeType})`,
            '',
            '## 작업 내역',
            ...bulletItems,
            '',
            '## 변경 파일',
            ...fileLines,
            ''
        ].join('\n');

        let todoCleared = false;
        if (!opts.dryRun) {
            fs.mkdirSync(historyDir, { recursive: true });
            fs.writeFileSync(historyAbs, md, 'utf8');
            const todoPath = path.join(CWD, g.group, 'todo.md');
            if (g.group !== 'common') {
                fs.writeFileSync(todoPath, '', 'utf8');
                todoCleared = true;
            } else if (fs.existsSync(todoPath)) {
                fs.writeFileSync(todoPath, '', 'utf8');
                todoCleared = true;
            }
        }

        meta.historyRel = historyRel;
        meta.todoCleared = todoCleared;
    }

    // 5. Commit per group in order: common -> projects -> root
    for (const g of plan.groups) {
        const meta = releaseMeta.get(g.group);
        if (g.group === 'root') {
            const rootFiles = parseStatus().filter(e => classifyPath(e.file) === 'root').map(e => e.file);
            if (rootFiles.length === 0) continue;
            for (const f of rootFiles) checkExternalDepsInFile(f);
            const msg = `[root] ${meta.summary}`;
            let hash = '(dry-run)';
            if (!opts.dryRun) {
                runGit(['add', '--', ...rootFiles]);
                runGit(['commit', '-m', msg]);
                hash = runGit(['rev-parse', '--short', 'HEAD']);
            }
            results.push({ group: 'root', message: msg, hash, files: rootFiles.length });
        } else {
            const msg = `[${g.group}] v${meta.nextVersion} - ${meta.summary}`;
            let hash = '(dry-run)';
            if (!opts.dryRun) {
                runGit(['add', '--', `${g.group}/`]);
                runGit(['commit', '-m', msg]);
                hash = runGit(['rev-parse', '--short', 'HEAD']);
            }
            results.push({
                group: g.group,
                version: `${meta.prevVersion} -> ${meta.nextVersion}`,
                changeType: meta.changeType,
                history: meta.historyRel,
                todoCleared: meta.todoCleared,
                message: msg,
                hash
            });
        }
    }

    // 6. Push
    let pushStatus = 'skipped';
    if (!opts.dryRun && !opts.noPush) {
        const pushOut = execFileSync('git', ['push'], {
            cwd: CWD,
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'pipe']
        });
        pushStatus = 'ok';
        if (pushOut && pushOut.trim()) pushStatus = `ok: ${pushOut.trim()}`;
    } else if (opts.dryRun) {
        pushStatus = 'dry-run';
    }

    console.log(JSON.stringify({ status: 'ok', date: today, push: pushStatus, commits: results }, null, 2));
}

try {
    const opts = parseCliArgs(process.argv.slice(2));
    if (opts.mode === 'plan') {
        const targetInfo = resolveTarget(opts.target);
        console.log(JSON.stringify(buildPlan(targetInfo), null, 2));
    } else if (opts.mode === 'apply') {
        applyRelease(opts);
    } else {
        console.error('Usage: node .agents/scripts/push_release.mjs (--plan [target] | --apply [--target target] [--bump major|minor|patch] [--dry-run] [--no-push] --spec <JSON>)');
        process.exit(1);
    }
} catch (err) {
    console.error(`[push_release error] ${err.message}`);
    if (err.stderr) console.error(String(err.stderr).trim());
    process.exit(1);
}
