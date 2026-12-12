#!/usr/bin/env node
/**
 * Singlepage HTML Minifier (.agents/scripts/minify_html.mjs)
 *
 * Usage:
 *   node .agents/scripts/minify_html.mjs <file.html | folder>...
 *   node .agents/scripts/minify_html.mjs --all [--if-stale]
 *   node .agents/scripts/minify_html.mjs --if-stale 4_mindmap
 *
 * - Primary: esbuild AST minification (CSS + IIFE JS mangle + HTML/SVG compaction)
 * - Fallback: Built-in zero-dep minifier when offline / esbuild unavailable
 * - Built-in checks: external dependency check, JS syntax check (node --check), DOM/SVG ID parity
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ALLOWED_NS = new Set([
    'http://www.w3.org/2000/svg',
    'http://www.w3.org/1999/xlink',
    'http://www.w3.org/1998/Math/MathML'
]);

function checkExternalDependencies(html, filePath) {
    const urls = [...new Set(html.match(/https?:\/\/[^\s"'<>)]+/g) || [])].filter(u => !ALLOWED_NS.has(u));
    const badTags = html.match(/<script[^>]+src=|<link[^>]+href=|@import\b/gi) || [];
    if (urls.length > 0 || badTags.length > 0) {
        throw new Error(
            `External dependency violation in ${filePath}: urls=${JSON.stringify(urls)}, tags=${JSON.stringify(badTags)}`
        );
    }
}

function compactHtmlTemplateLiterals(js) {
    let out = '';
    let i = 0;
    const n = js.length;

    const flushText = (t) => {
        if (t.includes('\n') && (t.includes('<') || t.includes('>'))) {
            t = t.replace(/>\s+</g, '><');
            t = t.replace(/^\s+</gm, '<');
            t = t.replace(/>\s+$/gm, '>');
            t = t.replace(/\n[ \t]+(?=[a-zA-Z0-9_-]+=|\$\{)/g, ' ');
            t = t.replace(/\n[ \t]+(?=\/?>)/g, '');
            t = t.replace(/\n[ \t]+/g, '\n');
        }
        return t;
    };

    const processTemplate = () => {
        let buf = '';
        while (i < n) {
            if (js[i] === '\\') {
                buf += js[i] + (js[i + 1] || '');
                i += 2;
            } else if (js[i] === '`') {
                out += flushText(buf) + '`';
                i++;
                return;
            } else if (js[i] === '$' && js[i + 1] === '{') {
                out += flushText(buf) + '${';
                buf = '';
                i += 2;
                let depth = 1;
                while (i < n && depth > 0) {
                    const c = js[i];
                    if (c === "'" || c === '"') {
                        let j = i + 1;
                        while (j < n && js[j] !== c) {
                            if (js[j] === '\\') j++;
                            j++;
                        }
                        out += js.slice(i, j + 1);
                        i = j + 1;
                    } else if (c === '`') {
                        out += '`';
                        i++;
                        processTemplate();
                    } else {
                        if (c === '{') depth++;
                        else if (c === '}') depth--;
                        out += c;
                        i++;
                    }
                }
            } else {
                buf += js[i];
                i++;
            }
        }
        out += flushText(buf);
    };

    while (i < n) {
        const ch = js[i];
        if (ch === '/' && js[i + 1] === '/') {
            const end = js.indexOf('\n', i);
            if (end === -1) { out += js.slice(i); break; }
            out += js.slice(i, end + 1);
            i = end + 1;
        } else if (ch === '/' && js[i + 1] === '*') {
            const end = js.indexOf('*/', i + 2);
            if (end === -1) { out += js.slice(i); break; }
            out += js.slice(i, end + 2);
            i = end + 2;
        } else if (ch === "'" || ch === '"') {
            let j = i + 1;
            while (j < n && js[j] !== ch) {
                if (js[j] === '\\') j++;
                j++;
            }
            out += js.slice(i, j + 1);
            i = j + 1;
        } else if (ch === '`') {
            out += '`';
            i++;
            processTemplate();
        } else {
            out += ch;
            i++;
        }
    }
    return out;
}

function fallbackMinifyCss(css) {
    return css
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\s+/g, ' ')
        .replace(/\s*([{}:;,>+~])\s*/g, '$1')
        .replace(/;}/g, '}')
        .trim();
}

function fallbackMinifyJs(js) {
    return js
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^[ \t]+/gm, '')
        .replace(/^\s*\/\/.*$/gm, '')
        .replace(/\n{2,}/g, '\n')
        .trim();
}

function detectEsbuild() {
    try {
        execFileSync('npx', ['--yes', 'esbuild', '--version'], { stdio: 'ignore', timeout: 8000 });
        return true;
    } catch {
        return false;
    }
}

function minifyWithEsbuild(code, loader) {
    const args = ['--yes', 'esbuild', `--loader=${loader}`, '--minify'];
    if (loader === 'js') args.push('--target=es2020');
    return execFileSync('npx', args, { input: code, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }).trim();
}

function verifyMinifiedOutput(origHtml, minHtml, outPath) {
    checkExternalDependencies(minHtml, outPath);

    const minScriptMatch = minHtml.match(/<script>([\s\S]*?)<\/script>/);
    if (minScriptMatch) {
        const tmpFile = path.join(os.tmpdir(), `singlepage_check_${process.pid}_${Date.now()}.js`);
        try {
            fs.writeFileSync(tmpFile, minScriptMatch[1], 'utf8');
            execFileSync(process.execPath, ['--check', tmpFile], { stdio: 'pipe' });
        } finally {
            try { fs.unlinkSync(tmpFile); } catch { }
        }
    }

    const getIds = (s) => new Set([...s.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
    const origBody = (origHtml.match(/<body>([\s\S]*?)<script>/) || [])[1] || '';
    const minBody = (minHtml.match(/<body>([\s\S]*?)<script>/) || [])[1] || '';
    const origIds = getIds(origBody);
    const minIds = getIds(minBody);
    const missing = [...origIds].filter(id => !minIds.has(id));
    if (missing.length > 0) {
        throw new Error(`DOM/SVG ID mismatch in ${outPath}: missing ${JSON.stringify(missing)}`);
    }
}

function minifyHtmlFile(srcPath, useEsbuild, ifStale) {
    const absSrc = path.resolve(srcPath);
    if (!fs.existsSync(absSrc)) throw new Error(`File not found: ${srcPath}`);
    if (absSrc.endsWith('.min.html')) return null;

    const outPath = absSrc.replace(/\.html$/i, '.min.html');
    if (ifStale && fs.existsSync(outPath)) {
        const srcStat = fs.statSync(absSrc);
        const outStat = fs.statSync(outPath);
        if (outStat.mtimeMs >= srcStat.mtimeMs) {
            return { skipped: true, srcPath: absSrc, outPath };
        }
    }

    const src = fs.readFileSync(absSrc, 'utf8');
    checkExternalDependencies(src, absSrc);

    const headPreMatch = src.match(/^([\s\S]*?)<style>/);
    const styleMatch = src.match(/<style>([\s\S]*?)<\/style>/);
    const bodyMatch = src.match(/<body>([\s\S]*?)<script>/);
    const scriptMatch = src.match(/<script>([\s\S]*?)<\/script>/);

    if (!headPreMatch || !styleMatch || !bodyMatch || !scriptMatch) {
        throw new Error(`Unsupported HTML structure (expected <style>, <body>, <script>): ${srcPath}`);
    }

    const minCss = useEsbuild
        ? minifyWithEsbuild(styleMatch[1], 'css')
        : fallbackMinifyCss(styleMatch[1]);

    const hasInlineHandlers = /\bon[a-z]+\s*=/i.test(bodyMatch[1]);
    const compactedJs = compactHtmlTemplateLiterals(scriptMatch[1]);
    const preMinJs = hasInlineHandlers ? compactedJs : `(()=>{\n${compactedJs}\n})();`;

    const minJs = useEsbuild
        ? minifyWithEsbuild(preMinJs, 'js')
        : fallbackMinifyJs(compactedJs);

    const minHeadPre = headPreMatch[1]
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/>\s+</g, '><')
        .replace(/\s+/g, ' ')
        .replace(/>\s+/g, '>')
        .replace(/\s+</g, '<')
        .trim();

    const hasApacheNotice = /Apache-2\.0/i.test(src);
    const licenseComment = hasApacheNotice ? '<!-- Google Material Icons (Apache-2.0) -->' : '';

    const minBody = bodyMatch[1]
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/>\s+</g, '><')
        .replace(/\s{2,}/g, ' ')
        .replace(/ ?\/>/g, '/>')
        .replace(/>\s+/g, '>')
        .replace(/\s+</g, '<')
        .trim();

    const minHtml = `${minHeadPre}<style>${minCss}</style></head><body>${licenseComment}${minBody}<script>${minJs}</script></body></html>`;

    verifyMinifiedOutput(src, minHtml, outPath);
    fs.writeFileSync(outPath, minHtml, 'utf8');

    const origBytes = Buffer.byteLength(src, 'utf8');
    const minBytes = Buffer.byteLength(minHtml, 'utf8');
    return {
        skipped: false,
        srcPath: absSrc,
        outPath,
        origBytes,
        minBytes,
        pct: ((1 - minBytes / origBytes) * 100).toFixed(1),
        engine: useEsbuild ? 'esbuild' : 'fallback'
    };
}

function collectTargets(args, cwd) {
    const files = [];
    const scanAll = args.includes('--all');
    const rawInputs = args.filter(a => !a.startsWith('--'));

    if (scanAll) {
        const entries = fs.readdirSync(cwd, { withFileTypes: true });
        entries
            .filter(e => e.isDirectory() && /^\d+_/.test(e.name))
            .sort((a, b) => parseInt(a.name, 10) - parseInt(b.name, 10))
            .forEach(e => {
                const candidate = path.join(cwd, e.name, `${e.name}.html`);
                if (fs.existsSync(candidate)) files.push(candidate);
            });
    } else {
        for (const input of rawInputs) {
            const full = path.resolve(cwd, input);
            if (!fs.existsSync(full)) throw new Error(`Target not found: ${input}`);
            const stat = fs.statSync(full);
            if (stat.isDirectory()) {
                const base = path.basename(full);
                const mainHtml = path.join(full, `${base}.html`);
                if (fs.existsSync(mainHtml)) {
                    files.push(mainHtml);
                } else {
                    fs.readdirSync(full)
                        .filter(f => f.endsWith('.html') && !f.endsWith('.min.html'))
                        .forEach(f => files.push(path.join(full, f)));
                }
            } else if (full.endsWith('.html') && !full.endsWith('.min.html')) {
                files.push(full);
            }
        }
    }
    return [...new Set(files)];
}

const argv = process.argv.slice(2);
const ifStale = argv.includes('--if-stale');
const targets = collectTargets(argv, process.cwd());

if (targets.length === 0) {
    console.error('Usage: node .agents/scripts/minify_html.mjs [--all] [--if-stale] [<file.html | folder>...]');
    process.exit(1);
}

const useEsbuild = detectEsbuild();
for (const file of targets) {
    const relSrc = path.relative(process.cwd(), file);
    const res = minifyHtmlFile(file, useEsbuild, ifStale);
    if (!res) continue;
    const relOut = path.relative(process.cwd(), res.outPath);
    if (res.skipped) {
        console.log(`[skip] ${relOut} is up to date`);
    } else {
        console.log(
            `[ok:${res.engine}] ${relSrc} (${res.origBytes.toLocaleString()} B) -> ${relOut} (${res.minBytes.toLocaleString()} B, -${res.pct}%)`
        );
    }
}
