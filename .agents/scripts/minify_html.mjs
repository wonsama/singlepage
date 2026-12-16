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

function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function rewriteAssetRefsToMin(html, baseName, hasCss, hasJs) {
    let out = html
        .replace(/(\bhref\s*=\s*["'][^"']*\/common\/common)\.css(["'])/gi, '$1.min.css$2')
        .replace(/(\bsrc\s*=\s*["'][^"']*\/common\/common)\.js(["'])/gi, '$1.min.js$2');
    if (baseName) {
        const esc = escapeRegExp(baseName);
        if (hasCss) {
            out = out.replace(new RegExp(`(\\bhref\\s*=\\s*["'](?:\\.\\/)?${esc})\\.css(["'])`, 'gi'), '$1.min.css$2');
        }
        if (hasJs) {
            out = out.replace(new RegExp(`(\\bsrc\\s*=\\s*["'](?:\\.\\/)?${esc})\\.js(["'])`, 'gi'), '$1.min.js$2');
        }
    }
    return out;
}

function minifyCompanionAsset(absSrc, kind, useEsbuild, ifStale, wrapIife) {
    if (!fs.existsSync(absSrc)) return null;
    const outPath = absSrc.replace(new RegExp(`\\.${kind}$`, 'i'), `.min.${kind}`);
    if (ifStale && fs.existsSync(outPath)) {
        if (fs.statSync(outPath).mtimeMs >= fs.statSync(absSrc).mtimeMs) {
            return { skipped: true, srcPath: absSrc, outPath };
        }
    }
    const raw = fs.readFileSync(absSrc, 'utf8');
    checkExternalDependencies(raw, absSrc);
    let out;
    if (kind === 'css') {
        out = useEsbuild ? minifyWithEsbuild(raw, 'css') : fallbackMinifyCss(raw);
    } else {
        const compacted = compactHtmlTemplateLiterals(raw);
        const preMin = wrapIife ? `(()=>{\n${compacted}\n})();` : compacted;
        out = useEsbuild ? minifyWithEsbuild(preMin, 'js') : fallbackMinifyJs(compacted);
        checkJsSyntax(out);
    }
    fs.writeFileSync(outPath, out, 'utf8');
    const origBytes = Buffer.byteLength(raw, 'utf8');
    const minBytes = Buffer.byteLength(out, 'utf8');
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

function syncAppMetaFromInfoJson(absSrc) {
    const dirPath = path.dirname(absSrc);
    const folderName = path.basename(dirPath);
    const infoPath = path.join(dirPath, 'info.json');
    if (!fs.existsSync(infoPath)) return false;
    let info;
    try {
        info = JSON.parse(fs.readFileSync(infoPath, 'utf8'));
    } catch (e) {
        return false;
    }
    const isProjectFolder = /^\d+_/.test(folderName);
    let infoChanged = false;
    if (isProjectFolder && info && info.name !== folderName) {
        info.name = folderName;
        infoChanged = true;
    }
    if (infoChanged) {
        fs.writeFileSync(infoPath, JSON.stringify(info, null, 2) + '\n', 'utf8');
    }

    const appName = isProjectFolder
        ? folderName
        : (info && typeof info.name === 'string' ? info.name.trim() : '');
    const ver = info && typeof info.version === 'string' ? info.version.trim() : '';
    const upd = info && typeof info.updatedAt === 'string' ? info.updatedAt.trim() : '';
    if (!appName && !ver && !upd) return false;

    const orig = fs.readFileSync(absSrc, 'utf8');
    let next = orig;
    if (appName) {
        if (/<title>[\s\S]*?<\/title>/i.test(next)) {
            next = next.replace(/<title>[\s\S]*?<\/title>/i, `<title>${appName}</title>`);
        }
    }
    const upsertMeta = (html, name, value) => {
        if (!value) return html;
        const re = new RegExp(`<meta\\s+name=["']${name}["']\\s+content=["'][^"']*["']\\s*\\/?>`, 'i');
        const tag = `<meta name="${name}" content="${value}" />`;
        if (re.test(html)) return html.replace(re, tag);
        return html.replace(/(<title>[\s\S]*?<\/title>)/i, `$1\n    ${tag}`);
    };
    next = upsertMeta(next, 'sp-updated', upd);
    next = upsertMeta(next, 'sp-version', ver);
    next = upsertMeta(next, 'application-name', appName);
    if (next !== orig) {
        fs.writeFileSync(absSrc, next, 'utf8');
        return true;
    }
    return infoChanged;
}

function minifyHtmlFile(srcPath, useEsbuild, ifStale) {
    const absSrc = path.resolve(srcPath);
    if (!fs.existsSync(absSrc)) throw new Error(`File not found: ${srcPath}`);
    if (absSrc.endsWith('.min.html')) return [];

    const results = [];
    const dirPath = path.dirname(absSrc);
    const baseName = path.basename(absSrc, '.html');
    const cssPath = path.join(dirPath, `${baseName}.css`);
    const jsPath = path.join(dirPath, `${baseName}.js`);
    const hasCss = fs.existsSync(cssPath);
    const hasJs = fs.existsSync(jsPath);

    const metaSynced = syncAppMetaFromInfoJson(absSrc);
    const src = fs.readFileSync(absSrc, 'utf8');
    const bodyMatchForHandlers = src.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    const bodyNoScriptsCheck = (bodyMatchForHandlers ? bodyMatchForHandlers[1] : '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    const hasInlineHandlers = /\bon[a-z]+\s*=/i.test(bodyNoScriptsCheck);

    if (hasCss) {
        const cssRes = minifyCompanionAsset(cssPath, 'css', useEsbuild, ifStale, false);
        if (cssRes) results.push(cssRes);
    }
    if (hasJs) {
        const jsRes = minifyCompanionAsset(jsPath, 'js', useEsbuild, ifStale, !hasInlineHandlers);
        if (jsRes) results.push(jsRes);
    }

    const outPath = absSrc.replace(/\.html$/i, '.min.html');
    const infoPath = path.join(dirPath, 'info.json');
    if (ifStale && !metaSynced && fs.existsSync(outPath)) {
        const srcStat = fs.statSync(absSrc);
        const outStat = fs.statSync(outPath);
        const infoMtime = fs.existsSync(infoPath) ? fs.statSync(infoPath).mtimeMs : 0;
        if (outStat.mtimeMs >= Math.max(srcStat.mtimeMs, infoMtime)) {
            results.push({ skipped: true, srcPath: absSrc, outPath });
            return results;
        }
    }

    checkExternalDependencies(src, absSrc);

    const headMatch = src.match(/^([\s\S]*?<head[^>]*>)([\s\S]*?)(<\/head>)/i);
    const bodyMatch = src.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    if (!headMatch || !bodyMatch) {
        throw new Error(`Unsupported HTML structure (expected <head> and <body>): ${srcPath}`);
    }

    const docPrefix = compactMarkup(headMatch[1]);
    let headInner = rewriteAssetRefsToMin(headMatch[2], baseName, hasCss, hasJs);
    headInner = headInner.replace(/<style>([\s\S]*?)<\/style>/gi, (_, css) => {
        const minCss = useEsbuild ? minifyWithEsbuild(css, 'css') : fallbackMinifyCss(css);
        return `<style>${minCss}</style>`;
    });
    const minHeadInner = compactMarkup(headInner);

    let bodyInner = rewriteAssetRefsToMin(bodyMatch[1], baseName, hasCss, hasJs);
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
    results.push({
        skipped: false,
        srcPath: absSrc,
        outPath,
        origBytes,
        minBytes,
        pct: ((1 - minBytes / origBytes) * 100).toFixed(1),
        engine: useEsbuild ? 'esbuild' : 'fallback'
    });
    return results;
}

const APP_FALLBACK_COLORS = [
    '#2563eb', '#7c3aed', '#0d9488', '#ea580c', '#dc2626', '#0284c7', '#16a34a', '#4f46e5', '#d97706', '#db2777'
];

function inferAppIcon(folderName) {
    const key = folderName.toLowerCase();
    if (key.includes('erd') || key.includes('db')) return 'ic-database';
    if (key.includes('sql')) return 'ic-code';
    if (key.includes('diff') || key.includes('compare')) return 'ic-compare';
    if (key.includes('sheet') || key.includes('grid') || key.includes('table')) return 'ic-grid-on';
    if (key.includes('flow') || key.includes('chart')) return 'ic-node-process';
    if (key.includes('mind')) return 'ic-lightbulb';
    if (key.includes('text')) return 'ic-text-fields';
    return 'ic-data-object';
}

function generateAppsManifest(cwd) {
    const commonDir = path.join(cwd, 'common');
    if (!fs.existsSync(commonDir)) return null;

    const svgPath = path.join(commonDir, 'common.svg');
    const validIcons = new Set();
    if (fs.existsSync(svgPath)) {
        const svgSrc = fs.readFileSync(svgPath, 'utf8');
        for (const m of svgSrc.matchAll(/<symbol\s+id="(ic-[^"]+)"/g)) validIcons.add(m[1]);
    }

    const dirs = fs.readdirSync(cwd, { withFileTypes: true })
        .filter(e => e.isDirectory() && /^\d+_/.test(e.name))
        .sort((a, b) => parseInt(a.name, 10) - parseInt(b.name, 10));

    const apps = [];
    dirs.forEach((entry, idx) => {
        const dirName = entry.name;
        const dirPath = path.join(cwd, dirName);
        const mainHtml = fs.existsSync(path.join(dirPath, `${dirName}.html`))
            ? `${dirName}.html`
            : fs.readdirSync(dirPath).find(f => f.endsWith('.html') && !f.endsWith('.min.html'));
        if (!mainHtml) return;

        const minHtml = mainHtml.replace(/\.html$/i, '.min.html');
        const hasMin = fs.existsSync(path.join(dirPath, minHtml));

        let info = {};
        const infoPath = path.join(dirPath, 'info.json');
        if (fs.existsSync(infoPath)) {
            try { info = JSON.parse(fs.readFileSync(infoPath, 'utf8')) || {}; } catch (e) {}
        }

        const htmlSrc = fs.readFileSync(path.join(dirPath, mainHtml), 'utf8');
        const docTitleM = htmlSrc.match(/id=["']doc-card-title["'][^>]*>([^<]+)</i);
        const docDescM = htmlSrc.match(/id=["']doc-card-desc["'][^>]*>([^<]+)</i);
        const title = (typeof info.title === 'string' && info.title.trim())
            || (docTitleM && docTitleM[1].trim())
            || dirName;
        const description = (typeof info.description === 'string' && info.description.trim())
            || (docDescM && docDescM[1].trim())
            || '';
        const candidateIcon = typeof info.icon === 'string' && info.icon.trim()
            ? info.icon.trim()
            : inferAppIcon(dirName);
        const icon = validIcons.size === 0 || validIcons.has(candidateIcon) ? candidateIcon : 'ic-data-object';
        const color = typeof info.color === 'string' && /^#[0-9a-f]{6}$/i.test(info.color.trim())
            ? info.color.trim()
            : APP_FALLBACK_COLORS[idx % APP_FALLBACK_COLORS.length];

        apps.push({
            id: dirName,
            num: parseInt(dirName, 10),
            name: dirName,
            title,
            description,
            version: typeof info.version === 'string' ? info.version.trim() : '0.1.0',
            updatedAt: typeof info.updatedAt === 'string' ? info.updatedAt.trim() : '',
            icon,
            color,
            path: `./${dirName}/${mainHtml}`,
            minPath: `./${dirName}/${hasMin ? minHtml : mainHtml}`
        });
    });

    const outPath = path.join(commonDir, 'apps.js');
    const content = [
        '/* Auto-generated by .agents/scripts/minify_html.mjs - do not edit manually */',
        '(function (global) {',
        '    global.SP_APPS = ' + JSON.stringify(apps, null, 4) + ';',
        '})(typeof window !== "undefined" ? window : globalThis);',
        ''
    ].join('\n');

    const prev = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : '';
    if (prev !== content) {
        fs.writeFileSync(outPath, content, 'utf8');
        return { changed: true, outPath, count: apps.length };
    }
    return { changed: false, outPath, count: apps.length };
}

function collectTargets(args, cwd) {
    const files = [];
    const scanAll = args.includes('--all');
    let includeCommon = scanAll || args.includes('--common');
    const rawInputs = args.filter(a => !a.startsWith('--'));

    if (scanAll) {
        const rootIndex = path.join(cwd, 'index.html');
        if (fs.existsSync(rootIndex)) files.push(rootIndex);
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
    const bundleResults = minifyHtmlFile(file, useEsbuild, ifStale);
    for (const res of bundleResults) {
        const relSrc = path.relative(process.cwd(), res.srcPath);
        const relOut = path.relative(process.cwd(), res.outPath);
        if (res.skipped) {
            console.log(`[skip] ${relOut} is up to date`);
        } else {
            console.log(
                `[ok:${res.engine}] ${relSrc} (${res.origBytes.toLocaleString()} B) -> ${relOut} (${res.minBytes.toLocaleString()} B, -${res.pct}%)`
            );
        }
    }
}

const manifestRes = generateAppsManifest(process.cwd());
if (manifestRes) {
    const relManifest = path.relative(process.cwd(), manifestRes.outPath);
    if (manifestRes.changed) {
        console.log(`[sync] apps manifest -> ${relManifest} (${manifestRes.count} apps)`);
    } else {
        console.log(`[skip] ${relManifest} is up to date (${manifestRes.count} apps)`);
    }
}
