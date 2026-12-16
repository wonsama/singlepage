#!/usr/bin/env node
/**
 * Singlepage Workspace Asset Sync & Minifier (.agents/scripts/minify_html.mjs)
 *
 * Usage:
 *   node .agents/scripts/minify_html.mjs --common [--if-stale]
 *   node .agents/scripts/minify_html.mjs common [--if-stale]
 *   node .agents/scripts/minify_html.mjs <file.html | folder>... [--if-stale]
 *   node .agents/scripts/minify_html.mjs --all [--if-stale]
 *
 * - Common assets:
 *   1) Syncs common/common.svg into common/common.js (SPCommon.injectIcons for file:// compatibility)
 *   2) Minifies common/common.css -> common/common.min.css and common/common.js -> common/common.min.js
 * - Project HTML:
 *   1) Rewrites ../common/common.css -> ../common/common.min.css and ../common/common.js -> ../common/common.min.js
 *   2) Minifies inline <style>, <body>, and inline <script> via esbuild (or offline fallback)
 *   3) Verifies external dependency ban (remote URLs/CDN blocked, local ../common/* allowed),
 *      JS syntax (node --check), and DOM/SVG ID parity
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

function checkExternalDependencies(content, filePath) {
    const urls = [...new Set(content.match(/https?:\/\/[^\s"'<>\\)]+/g) || [])].filter(u => !ALLOWED_NS.has(u));
    const remoteTags = content.match(
        /<script\b[^>]*\bsrc\s*=\s*["']\s*(?:https?:|\/\/)[^"']*["']|<link\b[^>]*\bhref\s*=\s*["']\s*(?:https?:|\/\/)[^"']*["']|@import\s+(?:url\(\s*)?["']?\s*(?:https?:|\/\/)/gi
    ) || [];
    if (urls.length > 0 || remoteTags.length > 0) {
        throw new Error(
            `External dependency violation in ${filePath}: urls=${JSON.stringify(urls)}, tags=${JSON.stringify(remoteTags)}`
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

function checkJsSyntax(code) {
    const tmpFile = path.join(os.tmpdir(), `singlepage_check_${process.pid}_${Date.now()}.js`);
    try {
        fs.writeFileSync(tmpFile, code, 'utf8');
        execFileSync(process.execPath, ['--check', tmpFile], { stdio: 'pipe' });
    } finally {
        try { fs.unlinkSync(tmpFile); } catch { }
    }
}

function compactMarkup(str) {
    return str
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/>\s+</g, '><')
        .replace(/\s{2,}/g, ' ')
        .replace(/ ?\/>/g, '/>')
        .replace(/>\s+/g, '>')
        .replace(/\s+</g, '<')
        .trim();
}

function syncAndMinifyCommon(cwd, useEsbuild, ifStale) {
    const commonDir = path.join(cwd, 'common');
    if (!fs.existsSync(commonDir)) return [];

    const results = [];
    const svgPath = path.join(commonDir, 'common.svg');
    const jsPath = path.join(commonDir, 'common.js');
    const cssPath = path.join(commonDir, 'common.css');
    const minJsPath = path.join(commonDir, 'common.min.js');
    const minCssPath = path.join(commonDir, 'common.min.css');

    // 1) Sync common/common.svg -> common/common.js
    if (fs.existsSync(svgPath) && fs.existsSync(jsPath)) {
        const svgRaw = fs.readFileSync(svgPath, 'utf8');
        checkExternalDependencies(svgRaw, svgPath);
        const svgCompact = compactMarkup(svgRaw);
        const jsRaw = fs.readFileSync(jsPath, 'utf8');
        const markerRe = /(\/\*__COMMON_SVG_START__\*\/)([\s\S]*?)(\/\*__COMMON_SVG_END__\*\/)/;
        if (!markerRe.test(jsRaw)) {
            throw new Error(`Missing SVG sync markers in ${jsPath}`);
        }
        const replacement = `$1\n    const SVG_SPRITE = ${JSON.stringify(svgCompact)};\n    $3`;
        const nextJs = jsRaw.replace(markerRe, () => {
            return `/*__COMMON_SVG_START__*/\n    const SVG_SPRITE = ${JSON.stringify(svgCompact)};\n    /*__COMMON_SVG_END__*/`;
        });
        if (nextJs !== jsRaw) {
            fs.writeFileSync(jsPath, nextJs, 'utf8');
            results.push({ type: 'sync', srcPath: svgPath, outPath: jsPath, skipped: false });
        }
    }

    // 2) Minify common/common.css -> common/common.min.css
    if (fs.existsSync(cssPath)) {
        const isStale = !ifStale || !fs.existsSync(minCssPath) ||
            fs.statSync(minCssPath).mtimeMs < fs.statSync(cssPath).mtimeMs;
        if (!isStale) {
            results.push({ type: 'asset', srcPath: cssPath, outPath: minCssPath, skipped: true });
        } else {
            const cssRaw = fs.readFileSync(cssPath, 'utf8');
            checkExternalDependencies(cssRaw, cssPath);
            const minCss = useEsbuild ? minifyWithEsbuild(cssRaw, 'css') : fallbackMinifyCss(cssRaw);
            checkExternalDependencies(minCss, minCssPath);
            fs.writeFileSync(minCssPath, minCss, 'utf8');
            const origBytes = Buffer.byteLength(cssRaw, 'utf8');
            const minBytes = Buffer.byteLength(minCss, 'utf8');
            results.push({
                type: 'asset',
                srcPath: cssPath,
                outPath: minCssPath,
                origBytes,
                minBytes,
                pct: ((1 - minBytes / origBytes) * 100).toFixed(1),
                engine: useEsbuild ? 'esbuild' : 'fallback',
                skipped: false
            });
        }
    }

    // 3) Minify common/common.js -> common/common.min.js
    if (fs.existsSync(jsPath)) {
        const jsMtime = fs.statSync(jsPath).mtimeMs;
        const svgMtime = fs.existsSync(svgPath) ? fs.statSync(svgPath).mtimeMs : 0;
        const isStale = !ifStale || !fs.existsSync(minJsPath) ||
            fs.statSync(minJsPath).mtimeMs < Math.max(jsMtime, svgMtime);
        if (!isStale) {
            results.push({ type: 'asset', srcPath: jsPath, outPath: minJsPath, skipped: true });
        } else {
            const jsRaw = fs.readFileSync(jsPath, 'utf8');
            checkExternalDependencies(jsRaw, jsPath);
            const compacted = compactHtmlTemplateLiterals(jsRaw);
            const minJs = useEsbuild ? minifyWithEsbuild(compacted, 'js') : fallbackMinifyJs(compacted);
            checkExternalDependencies(minJs, minJsPath);
            checkJsSyntax(minJs);
            fs.writeFileSync(minJsPath, minJs, 'utf8');
            const origBytes = Buffer.byteLength(jsRaw, 'utf8');
            const minBytes = Buffer.byteLength(minJs, 'utf8');
            results.push({
                type: 'asset',
                srcPath: jsPath,
                outPath: minJsPath,
                origBytes,
                minBytes,
                pct: ((1 - minBytes / origBytes) * 100).toFixed(1),
                engine: useEsbuild ? 'esbuild' : 'fallback',
                skipped: false
            });
        }
    }

    return results;
}

function verifyMinifiedOutput(origHtml, minHtml, outPath) {
    checkExternalDependencies(minHtml, outPath);

    const inlineScripts = [...minHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    for (const m of inlineScripts) {
        if (m[1].trim()) checkJsSyntax(m[1]);
    }

    const getIds = (s) => new Set([...s.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
    const origBody = (origHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i) || [])[1] || '';
    const minBody = (minHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i) || [])[1] || '';
    const origBodyNoScript = origBody.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    const minBodyNoScript = minBody.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    const origIds = getIds(origBodyNoScript);
    const minIds = getIds(minBodyNoScript);
    const missing = [...origIds].filter(id => !minIds.has(id));
    if (missing.length > 0) {
        throw new Error(`DOM/SVG ID mismatch in ${outPath}: missing ${JSON.stringify(missing)}`);
    }
}

function rewriteCommonRefsToMin(html) {
    return html
        .replace(/(\bhref\s*=\s*["'][^"']*\/common\/common)\.css(["'])/gi, '$1.min.css$2')
        .replace(/(\bsrc\s*=\s*["'][^"']*\/common\/common)\.js(["'])/gi, '$1.min.js$2');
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

    const headMatch = src.match(/^([\s\S]*?<head[^>]*>)([\s\S]*?)(<\/head>)/i);
    const bodyMatch = src.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    if (!headMatch || !bodyMatch) {
        throw new Error(`Unsupported HTML structure (expected <head> and <body>): ${srcPath}`);
    }

    const docPrefix = compactMarkup(headMatch[1]);
    let headInner = rewriteCommonRefsToMin(headMatch[2]);
    headInner = headInner.replace(/<style>([\s\S]*?)<\/style>/gi, (_, css) => {
        const minCss = useEsbuild ? minifyWithEsbuild(css, 'css') : fallbackMinifyCss(css);
        return `<style>${minCss}</style>`;
    });
    const minHeadInner = compactMarkup(headInner);

    let bodyInner = rewriteCommonRefsToMin(bodyMatch[1]);
    const bodyNoScripts = bodyInner.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    const hasInlineHandlers = /\bon[a-z]+\s*=/i.test(bodyNoScripts);
    const hasApacheNotice = /Apache-2\.0/i.test(src);
    const licenseComment = hasApacheNotice ? '<!-- Google Material Icons (Apache-2.0) -->' : '';

    // Preserve <script> blocks intact while compacting surrounding markup
    const scriptSlots = [];
    const bodyWithSlots = bodyInner.replace(/<script(\b[^>]*)>([\s\S]*?)<\/script>/gi, (full, attrs, js) => {
        const idx = scriptSlots.length;
        if (/\bsrc\s*=/i.test(attrs)) {
            scriptSlots.push(`<script${attrs.replace(/\s+/g, ' ')}></script>`);
        } else if (js.trim()) {
            const compactedJs = compactHtmlTemplateLiterals(js);
            const preMinJs = hasInlineHandlers ? compactedJs : `(()=>{\n${compactedJs}\n})();`;
            const minJs = useEsbuild ? minifyWithEsbuild(preMinJs, 'js') : fallbackMinifyJs(compactedJs);
            scriptSlots.push(`<script>${minJs}</script>`);
        } else {
            scriptSlots.push('');
        }
        return `__SP_SCRIPT_SLOT_${idx}__`;
    });

    let minBody = compactMarkup(bodyWithSlots);
    scriptSlots.forEach((slotHtml, idx) => {
        minBody = minBody.replace(`__SP_SCRIPT_SLOT_${idx}__`, () => slotHtml);
    });

    const minHtml = `${docPrefix}${minHeadInner}</head><body>${licenseComment}${minBody}</body></html>`;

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
    let includeCommon = scanAll || args.includes('--common');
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
            if (path.basename(full) === 'common' && fs.statSync(full).isDirectory()) {
                includeCommon = true;
                continue;
            }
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
    return { files: [...new Set(files)], includeCommon };
}

const argv = process.argv.slice(2);
const ifStale = argv.includes('--if-stale');
const { files: targets, includeCommon } = collectTargets(argv, process.cwd());

if (targets.length === 0 && !includeCommon) {
    console.error('Usage: node .agents/scripts/minify_html.mjs [--all] [--common] [--if-stale] [<file.html | folder | common>...]');
    process.exit(1);
}

const useEsbuild = detectEsbuild();

// Auto-sync common/ if requested OR if any target HTML references ../common/
const needsCommon = includeCommon || targets.some(f => /\/common\/common\.(?:css|js)/i.test(fs.readFileSync(f, 'utf8')));
if (needsCommon) {
    const commonResults = syncAndMinifyCommon(process.cwd(), useEsbuild, ifStale);
    for (const r of commonResults) {
        const relSrc = path.relative(process.cwd(), r.srcPath);
        const relOut = path.relative(process.cwd(), r.outPath);
        if (r.type === 'sync') {
            console.log(`[sync] ${relSrc} -> ${relOut}`);
        } else if (r.skipped) {
            console.log(`[skip] ${relOut} is up to date`);
        } else {
            console.log(
                `[ok:${r.engine}] ${relSrc} (${r.origBytes.toLocaleString()} B) -> ${relOut} (${r.minBytes.toLocaleString()} B, -${r.pct}%)`
            );
        }
    }
}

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
