const { $, escapeHtml, showToast, copyText, downloadText, loadJson, saveJson, initTheme, bindInspectorToggle, bindConfirmReset, bindFileOpen, createLineGutter } = SPCommon;
const STORAGE_KEY = 'textdiff_state_v1';
const THEME_KEY = 'textdiff_theme_v1';
const CONTEXT_LINES = 3;
const MAX_LINE_D = 4000;

const SAMPLE_LEFT = [
    'SELECT a.MEMBER_ID,',
    '       a.MEMBER_NM,',
    '       b.DEPT_NM',
    '  FROM TB_MEMBER a,',
    '       TB_DEPT b',
    ' WHERE a.DEPT_ID = b.DEPT_ID',
    '   AND a.USE_YN = \'Y\'',
    ' ORDER BY a.MEMBER_NM;',
    '',
    '-- 회원 조회 쿼리 v1',
    'max.connections = 10',
    'timeout = 30'
].join('\n');
const SAMPLE_RIGHT = [
    'SELECT a.MEMBER_ID,',
    '       a.MEMBER_NM,',
    '       a.EMAIL,',
    '       b.DEPT_NM',
    '  FROM TB_MEMBER a',
    ' INNER JOIN TB_DEPT b ON a.DEPT_ID = b.DEPT_ID',
    ' WHERE a.USE_YN = \'Y\'',
    '   AND a.DEL_YN = \'N\'',
    ' ORDER BY a.MEMBER_NM;',
    '',
    '-- 회원 조회 쿼리 v2',
    'max.connections = 20',
    'timeout = 30'
].join('\n');

function makeSheet(name, left, right) {
    return {
        id: 'sh_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7),
        name: name || '시트 1',
        left: typeof left === 'string' ? left : '',
        right: typeof right === 'string' ? right : ''
    };
}

const initialSheet = makeSheet('시트 1', '', '');
const state = {
    left: '',
    right: '',
    ignoreWs: false,
    ignoreCase: false,
    ignoreBlank: false,
    view: 'split',
    changesOnly: false,
    sheets: [initialSheet],
    activeSheetId: initialSheet.id
};

function getActiveSheet() {
    if (!Array.isArray(state.sheets) || !state.sheets.length) {
        const sh = makeSheet('시트 1', state.left || '', state.right || '');
        state.sheets = [sh];
        state.activeSheetId = sh.id;
    }
    return state.sheets.find(s => s.id === state.activeSheetId) || state.sheets[0];
}

function serializeState() {
    const cur = getActiveSheet();
    if (cur) {
        cur.left = state.left;
        cur.right = state.right;
    }
    return {
        ignoreWs: state.ignoreWs,
        ignoreCase: state.ignoreCase,
        ignoreBlank: state.ignoreBlank,
        view: state.view,
        changesOnly: state.changesOnly,
        activeSheetId: state.activeSheetId,
        sheets: state.sheets.map(s => ({ id: s.id, name: s.name, left: s.left, right: s.right }))
    };
}

let model = null;
let expandedFolds = new Set();
let activeHunk = -1;
let diffTimer = null;
let saveTimer = null;

const leftArea = $('left-area');
const rightArea = $('right-area');
const diffView = $('diff-view');
const inspector = $('inspector');
const inspectorContent = $('inspector-content');

// ==========================================
// Diff 알고리즘 (Myers O(ND), 접두/접미 공통 구간 선제거)
// ==========================================
function myers(A, B, maxD) {
    const N = A.length;
    const M = B.length;
    const max = Math.min(N + M, maxD);
    const offset = max + 1;
    const V = new Int32Array(2 * max + 3);
    const trace = [];
    for (let d = 0; d <= max; d++) {
        trace.push(V.slice());
        for (let k = -d; k <= d; k += 2) {
            let x;
            if (k === -d || (k !== d && V[offset + k - 1] < V[offset + k + 1])) {
                x = V[offset + k + 1];
            } else {
                x = V[offset + k - 1] + 1;
            }
            let y = x - k;
            while (x < N && y < M && A[x] === B[y]) { x++; y++; }
            V[offset + k] = x;
            if (x >= N && y >= M) {
                return backtrack(trace, N, M, offset, d);
            }
        }
    }
    return null;
}

function backtrack(trace, N, M, offset, dFinal) {
    let x = N;
    let y = M;
    const ops = [];
    for (let d = dFinal; d > 0; d--) {
        const V = trace[d];
        const k = x - y;
        let prevK;
        if (k === -d || (k !== d && V[offset + k - 1] < V[offset + k + 1])) {
            prevK = k + 1;
        } else {
            prevK = k - 1;
        }
        const prevX = V[offset + prevK];
        const prevY = prevX - prevK;
        while (x > prevX && y > prevY) { ops.push('e'); x--; y--; }
        if (x === prevX) { ops.push('a'); y--; } else { ops.push('d'); x--; }
    }
    while (x > 0 && y > 0) { ops.push('e'); x--; y--; }
    ops.reverse();
    return ops;
}

// keys 배열 두 개를 비교해 'e'(동일) / 'd'(삭제) / 'a'(추가) 연산열 반환
function diffKeys(a, b, maxD, allowFallback) {
    const n = a.length;
    const m = b.length;
    let s = 0;
    while (s < n && s < m && a[s] === b[s]) s++;
    let e = 0;
    while (e < n - s && e < m - s && a[n - 1 - e] === b[m - 1 - e]) e++;
    const A = a.slice(s, n - e);
    const B = b.slice(s, m - e);
    let mid;
    if (A.length === 0) mid = B.map(() => 'a');
    else if (B.length === 0) mid = A.map(() => 'd');
    else {
        mid = myers(A, B, maxD);
        if (!mid) {
            if (!allowFallback) return null;
            mid = A.map(() => 'd').concat(B.map(() => 'a'));
        }
    }
    const ops = [];
    for (let i = 0; i < s; i++) ops.push('e');
    for (let i = 0; i < mid.length; i++) ops.push(mid[i]);
    for (let i = 0; i < e; i++) ops.push('e');
    return ops;
}

// ==========================================
// 줄 단위 비교 + 줄 내부(단어) 변경 하이라이트
// ==========================================
function splitLines(text) {
    if (!text) return [];
    const lines = text.split(/\r\n|\r|\n/);
    if (lines.length > 0 && lines[lines.length - 1] === '' && /[\r\n]$/.test(text)) lines.pop();
    return lines;
}

function lineKey(s, o) {
    let k = s;
    if (o.ignoreWs) k = k.replace(/\s+/g, ' ').trim();
    if (o.ignoreCase) k = k.toLowerCase();
    return k;
}

const TOKEN_RE = /\s+|[A-Za-z0-9_\u00C0-\uFFFF]+|[^\sA-Za-z0-9_]/g;

function pushSeg(arr, text, changed) {
    const last = arr[arr.length - 1];
    if (last && last.changed === changed) last.text += text;
    else arr.push({ text, changed });
}

function inlineSegments(a, b, o) {
    const ta = a.match(TOKEN_RE) || [];
    const tb = b.match(TOKEN_RE) || [];
    const tk = (t) => {
        let k = t;
        if (o.ignoreWs && /^\s+$/.test(k)) k = ' ';
        if (o.ignoreCase) k = k.toLowerCase();
        return k;
    };
    const ops = diffKeys(ta.map(tk), tb.map(tk), 400, false);
    if (!ops) return null;
    const L = [];
    const R = [];
    let i = 0;
    let j = 0;
    let common = 0;
    ops.forEach((op) => {
        if (op === 'e') {
            pushSeg(L, ta[i], false);
            pushSeg(R, tb[j], false);
            common += ta[i].length;
            i++; j++;
        } else if (op === 'd') {
            pushSeg(L, ta[i], true);
            i++;
        } else {
            pushSeg(R, tb[j], true);
            j++;
        }
    });
    if (common / Math.max(a.length, b.length, 1) < 0.3) return null;
    return { L, R };
}

function buildLineList(text, o) {
    const raw = splitLines(text);
    const list = [];
    raw.forEach((t, idx) => {
        if (o.ignoreBlank && t.trim() === '') return;
        list.push({ no: idx + 1, text: t, key: lineKey(t, o) });
    });
    return { raw, list };
}

function computeDiff(leftText, rightText, o) {
    const L = buildLineList(leftText, o);
    const R = buildLineList(rightText, o);
    const ops = diffKeys(L.list.map(x => x.key), R.list.map(x => x.key), MAX_LINE_D, true);

    const rows = [];
    let i = 0;
    let j = 0;
    let p = 0;
    while (p < ops.length) {
        if (ops[p] === 'e') {
            rows.push({ type: 'eq', l: L.list[i].no, r: R.list[j].no, lt: L.list[i].text, rt: R.list[j].text });
            i++; j++; p++;
            continue;
        }
        const dels = [];
        const adds = [];
        while (p < ops.length && ops[p] !== 'e') {
            if (ops[p] === 'd') dels.push(L.list[i++]);
            else adds.push(R.list[j++]);
            p++;
        }
        const pair = Math.min(dels.length, adds.length);
        for (let k = 0; k < pair; k++) {
            const seg = inlineSegments(dels[k].text, adds[k].text, o);
            rows.push({
                type: 'mod', l: dels[k].no, r: adds[k].no, lt: dels[k].text, rt: adds[k].text,
                segL: seg ? seg.L : null, segR: seg ? seg.R : null
            });
        }
        for (let k = pair; k < dels.length; k++) {
            rows.push({ type: 'del', l: dels[k].no, r: null, lt: dels[k].text, rt: '' });
        }
        for (let k = pair; k < adds.length; k++) {
            rows.push({ type: 'add', l: null, r: adds[k].no, lt: '', rt: adds[k].text });
        }
    }

    const hunks = [];
    let cur = null;
    rows.forEach((row, idx) => {
        row.i = idx;
        if (row.type === 'eq') { cur = null; return; }
        if (!cur) {
            cur = { start: idx, end: idx, add: 0, del: 0, mod: 0, lFirst: null, lLast: null, rFirst: null, rLast: null, preview: '' };
            hunks.push(cur);
        }
        cur.end = idx;
        cur[row.type]++;
        if (row.l != null) { if (cur.lFirst == null) cur.lFirst = row.l; cur.lLast = row.l; }
        if (row.r != null) { if (cur.rFirst == null) cur.rFirst = row.r; cur.rLast = row.r; }
        if (!cur.preview) cur.preview = (row.type === 'del' ? row.lt : (row.rt || row.lt)).trim();
        row.h = hunks.length - 1;
    });

    const stats = { add: 0, del: 0, mod: 0, eq: 0 };
    rows.forEach(r => { stats[r.type]++; });
    const total = L.list.length + R.list.length;
    const similarity = total === 0 ? 100 : Math.round((stats.eq * 2 / total) * 1000) / 10;
    return { rows, hunks, stats, similarity, leftCount: L.raw.length, rightCount: R.raw.length };
}

// ==========================================
// unified diff(patch) 텍스트 생성
// ==========================================
function buildPatchText() {
    if (!model) return '';
    const lines = [];
    const rows = model.rows;
    let i = 0;
    while (i < rows.length) {
        const row = rows[i];
        if (row.type === 'eq') {
            lines.push({ s: ' ', t: row.lt, l: row.l, r: row.r });
            i++;
            continue;
        }
        const dels = [];
        const adds = [];
        while (i < rows.length && rows[i].type !== 'eq') {
            const rw = rows[i];
            if (rw.type === 'del' || rw.type === 'mod') dels.push({ s: '-', t: rw.lt, l: rw.l, r: null });
            if (rw.type === 'add' || rw.type === 'mod') adds.push({ s: '+', t: rw.rt, l: null, r: rw.r });
            i++;
        }
        dels.forEach(x => lines.push(x));
        adds.forEach(x => lines.push(x));
    }
    const changed = [];
    lines.forEach((ln, idx) => { if (ln.s !== ' ') changed.push(idx); });
    if (changed.length === 0) return '';
    const ranges = [];
    changed.forEach((idx) => {
        const from = Math.max(0, idx - CONTEXT_LINES);
        const to = Math.min(lines.length - 1, idx + CONTEXT_LINES);
        const last = ranges[ranges.length - 1];
        if (last && from <= last[1] + 1) last[1] = Math.max(last[1], to);
        else ranges.push([from, to]);
    });
    const out = ['--- 원본', '+++ 비교'];
    ranges.forEach(([from, to]) => {
        let lStart = null, rStart = null, lCnt = 0, rCnt = 0;
        const body = [];
        for (let k = from; k <= to; k++) {
            const ln = lines[k];
            if (ln.s !== '+') { lCnt++; if (lStart == null) lStart = ln.l; }
            if (ln.s !== '-') { rCnt++; if (rStart == null) rStart = ln.r; }
            body.push(ln.s + ln.t);
        }
        out.push('@@ -' + (lStart == null ? 0 : lStart) + ',' + lCnt + ' +' + (rStart == null ? 0 : rStart) + ',' + rCnt + ' @@');
        body.forEach(b => out.push(b));
    });
    return out.join('\n') + '\n';
}

// ==========================================
// 렌더링
// ==========================================
function foldRows(rows) {
    if (!state.changesOnly) return rows.slice();
    const keep = new Array(rows.length).fill(false);
    rows.forEach((r, i) => {
        if (r.type === 'eq') return;
        const from = Math.max(0, i - CONTEXT_LINES);
        const to = Math.min(rows.length - 1, i + CONTEXT_LINES);
        for (let k = from; k <= to; k++) keep[k] = true;
    });
    const out = [];
    let i = 0;
    while (i < rows.length) {
        if (keep[i]) { out.push(rows[i]); i++; continue; }
        let j = i;
        while (j < rows.length && !keep[j]) j++;
        if (expandedFolds.has(i)) {
            for (let k = i; k < j; k++) out.push(rows[k]);
        } else {
            out.push({ type: 'fold', start: i, count: j - i });
        }
        i = j;
    }
    return out;
}

function appendCode(parent, text, segs) {
    if (!segs) { parent.textContent = text; return; }
    segs.forEach((s) => {
        if (s.changed) {
            const sp = document.createElement('span');
            sp.className = 'chg';
            sp.textContent = s.text;
            parent.appendChild(sp);
        } else {
            parent.appendChild(document.createTextNode(s.text));
        }
    });
}

function makeCell(cls, no, sign, text, segs) {
    const cell = document.createElement('div');
    cell.className = 'cell ' + cls;
    const ln = document.createElement('span');
    ln.className = 'ln';
    ln.textContent = no == null ? '' : String(no);
    cell.appendChild(ln);
    if (sign !== null) {
        const sg = document.createElement('span');
        sg.className = 'sign';
        sg.textContent = sign;
        cell.appendChild(sg);
    }
    const code = document.createElement('span');
    code.className = 'code';
    if (cls !== 'empty') appendCode(code, text, segs);
    cell.appendChild(code);
    return cell;
}

function makeRow(extraCls, hunkIdx) {
    const el = document.createElement('div');
    el.className = 'drow ' + extraCls;
    if (hunkIdx != null) el.setAttribute('data-h', String(hunkIdx));
    return el;
}

function renderDiff() {
    diffView.className = state.view;
    diffView.textContent = '';
    if (!model) return;

    if (model.leftCount === 0 && model.rightCount === 0) {
        diffView.innerHTML = '<div class="diff-msg"><b>비교할 텍스트를 입력하세요</b><br/>위의 원본 / 비교 영역에 텍스트를 붙여넣으면 즉시 차이가 표시됩니다.<br/>상단 <b>예제</b> 버튼으로 샘플을 불러올 수도 있습니다.</div>';
        return;
    }
    if (model.hunks.length === 0) {
        const opts = [];
        if (state.ignoreWs) opts.push('공백 무시');
        if (state.ignoreCase) opts.push('대소문자 무시');
        if (state.ignoreBlank) opts.push('빈 줄 무시');
        diffView.innerHTML = '<div class="diff-msg"><b>두 텍스트가 동일합니다</b><br/>' + (opts.length ? '적용된 옵션: ' + escapeHtml(opts.join(', ')) : '차이가 발견되지 않았습니다.') + '</div>';
        return;
    }

    const frag = document.createDocumentFragment();
    foldRows(model.rows).forEach((row) => {
        if (row.type === 'fold') {
            const f = makeRow('fold');
            f.textContent = '⋯ 동일한 ' + row.count + '줄 (클릭하여 펼치기)';
            f.setAttribute('data-fold', String(row.start));
            frag.appendChild(f);
            return;
        }
        const h = row.h != null ? row.h : null;
        const isFirst = h != null && model.hunks[h].start === row.i;
        const el = makeRow('t-' + row.type + (isFirst ? ' h-first' : ''), h);
        if (state.view === 'split') {
            if (row.type === 'eq') {
                el.appendChild(makeCell('eq', row.l, null, row.lt, null));
                el.appendChild(makeCell('eq', row.r, null, row.rt, null));
            } else if (row.type === 'del') {
                el.appendChild(makeCell('del', row.l, null, row.lt, null));
                el.appendChild(makeCell('empty', null, null, '', null));
            } else if (row.type === 'add') {
                el.appendChild(makeCell('empty', null, null, '', null));
                el.appendChild(makeCell('add', row.r, null, row.rt, null));
            } else {
                el.appendChild(makeCell('del', row.l, null, row.lt, row.segL));
                el.appendChild(makeCell('add', row.r, null, row.rt, row.segR));
            }
            frag.appendChild(el);
        } else {
            if (row.type === 'eq') {
                el.appendChild(makeUnifiedCell('eq', row.l, row.r, ' ', row.lt, null));
                frag.appendChild(el);
            } else if (row.type === 'del') {
                el.appendChild(makeUnifiedCell('del', row.l, null, '-', row.lt, null));
                frag.appendChild(el);
            } else if (row.type === 'add') {
                el.appendChild(makeUnifiedCell('add', null, row.r, '+', row.rt, null));
                frag.appendChild(el);
            } else {
                el.appendChild(makeUnifiedCell('del', row.l, null, '-', row.lt, row.segL));
                frag.appendChild(el);
                const el2 = makeRow('t-mod', h);
                el2.appendChild(makeUnifiedCell('add', null, row.r, '+', row.rt, row.segR));
                frag.appendChild(el2);
            }
        }
    });
    diffView.appendChild(frag);
    applyActiveHunk(false);
}

function makeUnifiedCell(cls, l, r, sign, text, segs) {
    const cell = document.createElement('div');
    cell.className = 'cell ' + cls;
    const a = document.createElement('span');
    a.className = 'ln';
    a.textContent = l == null ? '' : String(l);
    const b = document.createElement('span');
    b.className = 'ln';
    b.textContent = r == null ? '' : String(r);
    const sg = document.createElement('span');
    sg.className = 'sign';
    sg.textContent = sign;
    const code = document.createElement('span');
    code.className = 'code';
    appendCode(code, text, segs);
    cell.appendChild(a);
    cell.appendChild(b);
    cell.appendChild(sg);
    cell.appendChild(code);
    return cell;
}

function renderSummary() {
    const sum = $('result-summary');
    if (!model) { sum.innerHTML = ''; return; }
    const s = model.stats;
    sum.innerHTML =
        '<span class="sum-pill add">+' + s.add + '</span>' +
        '<span class="sum-pill del">−' + s.del + '</span>' +
        '<span class="sum-pill mod">~' + s.mod + '</span>' +
        '<span class="sum-pill eq">=' + s.eq + '</span>';
    $('left-count').textContent = model.leftCount + '줄';
    $('right-count').textContent = model.rightCount + '줄';
    $('selection-badge').textContent = '변경 ' + model.hunks.length + '건';
    updateNavBadge();
}

function hunkType(h) {
    if (h.mod === 0 && h.del === 0) return 'add';
    if (h.mod === 0 && h.add === 0) return 'del';
    return 'mod';
}

function rangeText(a, b) {
    if (a == null) return '-';
    return a === b ? String(a) : a + '–' + b;
}

function renderInspector() {
    if (!model) { inspectorContent.innerHTML = ''; return; }
    const s = model.stats;
    let listHtml;
    if (model.hunks.length === 0) {
        listHtml = '<div class="link-empty">표시할 변경이 없습니다.</div>';
    } else {
        listHtml = model.hunks.map((h, idx) => {
            const t = hunkType(h);
            const label = t === 'add' ? '추가' : (t === 'del' ? '삭제' : '변경');
            const cnt = h.add + h.del + h.mod;
            return '<div class="hunk-item' + (idx === activeHunk ? ' active' : '') + '" data-goto="' + idx + '">' +
                '<div class="hunk-head"><span>#' + (idx + 1) + '</span><span class="hunk-type ' + t + '">' + label + ' ' + cnt + '줄</span></div>' +
                '<div class="hunk-range">원본 ' + rangeText(h.lFirst, h.lLast) + ' · 비교 ' + rangeText(h.rFirst, h.rLast) + '</div>' +
                '<div class="hunk-preview" title="' + escapeHtml(h.preview) + '">' + escapeHtml(h.preview || '(빈 줄)') + '</div>' +
                '</div>';
        }).join('');
    }
    inspectorContent.innerHTML =
        '<div class="field"><span class="field-label">변경 통계 (줄 단위)</span>' +
        '<div class="stat-box">' +
        '<div>추가: <b>' + s.add + '</b></div><div>삭제: <b>' + s.del + '</b></div>' +
        '<div>변경: <b>' + s.mod + '</b></div><div>동일: <b>' + s.eq + '</b></div>' +
        '<div style="grid-column:1/-1">유사도: <b>' + model.similarity + '%</b></div></div>' +
        '<div class="sim-bar" title="유사도 ' + model.similarity + '%"><i style="width:' + model.similarity + '%"></i></div></div>' +
        '<div class="field"><span class="field-label">변경 목록 (클릭하여 이동)</span><div class="list-box">' + listHtml + '</div></div>' +
        '<div class="hint"><b>사용 팁</b><br/>' +
        '• <b>단어 단위 하이라이트</b>: 변경된 줄 안에서 바뀐 부분만 진하게 표시됩니다.<br/>' +
        '• <b>변경 탐색</b>: <code>Alt</code>+<code>↑</code>/<code>↓</code> 로 이전/다음 변경으로 이동합니다.<br/>' +
        '• <b>변경만 보기</b>: 동일 구간은 접히며, 접힌 줄을 클릭하면 펼쳐집니다.<br/>' +
        '• <b>Diff 복사</b>: git 호환 unified diff 형식으로 복사합니다.</div>';
    inspectorContent.querySelectorAll('[data-goto]').forEach((el) => {
        el.addEventListener('click', () => gotoHunk(parseInt(el.getAttribute('data-goto'), 10)));
    });
}

function updateNavBadge() {
    const total = model ? model.hunks.length : 0;
    $('nav-badge').textContent = (activeHunk >= 0 ? activeHunk + 1 : 0) + ' / ' + total;
    $('btn-prev').disabled = total === 0;
    $('btn-next').disabled = total === 0;
}

function applyActiveHunk(scroll) {
    diffView.querySelectorAll('.drow.active').forEach(el => el.classList.remove('active'));
    if (activeHunk >= 0) {
        const els = diffView.querySelectorAll('[data-h="' + activeHunk + '"]');
        els.forEach(el => el.classList.add('active'));
        if (scroll && els.length) {
            const top = els[0].offsetTop - 40;
            diffView.scrollTop = Math.max(0, top);
        }
    }
    inspectorContent.querySelectorAll('.hunk-item').forEach((el) => {
        el.classList.toggle('active', parseInt(el.getAttribute('data-goto'), 10) === activeHunk);
    });
    updateNavBadge();
}

function gotoHunk(idx) {
    if (!model || model.hunks.length === 0) return;
    const total = model.hunks.length;
    activeHunk = ((idx % total) + total) % total;
    const h = model.hunks[activeHunk];
    if (state.changesOnly && !diffView.querySelector('[data-h="' + activeHunk + '"]')) {
        expandedFolds.add(h.start);
        renderDiff();
    }
    applyActiveHunk(true);
}

// ==========================================
// 갱신 / 저장
// ==========================================
function options() {
    return { ignoreWs: state.ignoreWs, ignoreCase: state.ignoreCase, ignoreBlank: state.ignoreBlank };
}

function recompute() {
    model = computeDiff(state.left, state.right, options());
    expandedFolds = new Set();
    activeHunk = model.hunks.length ? 0 : -1;
    renderSummary();
    renderDiff();
    renderInspector();
    applyActiveHunk(false);
}

function scheduleRecompute() {
    clearTimeout(diffTimer);
    diffTimer = setTimeout(recompute, 140);
    scheduleSave();
}

function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveJson(STORAGE_KEY, serializeState()), 400);
}

function saveNow() {
    clearTimeout(saveTimer);
    saveJson(STORAGE_KEY, serializeState());
}

function syncOptionButtons() {
    $('opt-ws').classList.toggle('active-toggle', state.ignoreWs);
    $('opt-case').classList.toggle('active-toggle', state.ignoreCase);
    $('opt-blank').classList.toggle('active-toggle', state.ignoreBlank);
    $('opt-changes').classList.toggle('active-toggle', state.changesOnly);
    $('view-split').classList.toggle('active-toggle', state.view === 'split');
    $('view-unified').classList.toggle('active-toggle', state.view === 'unified');
}

function toggleOption(key) {
    state[key] = !state[key];
    syncOptionButtons();
    recompute();
    scheduleSave();
}

function setView(view) {
    state.view = view;
    syncOptionButtons();
    renderDiff();
    scheduleSave();
}

function loadState() {
    const saved = loadJson(STORAGE_KEY, null);
    if (saved && typeof saved === 'object') {
        if (Array.isArray(saved.sheets) && saved.sheets.length > 0) {
            state.sheets = saved.sheets.map((s, i) => ({
                id: (s && s.id) ? String(s.id) : makeSheet('시트 ' + (i + 1), '', '').id,
                name: (s && String(s.name || '').trim()) ? String(s.name).trim() : ('시트 ' + (i + 1)),
                left: (s && typeof s.left === 'string') ? s.left : '',
                right: (s && typeof s.right === 'string') ? s.right : ''
            }));
            state.activeSheetId = state.sheets.some(s => s.id === saved.activeSheetId) ? saved.activeSheetId : state.sheets[0].id;
        } else {
            const legacy = makeSheet(
                '시트 1',
                typeof saved.left === 'string' ? saved.left : '',
                typeof saved.right === 'string' ? saved.right : ''
            );
            state.sheets = [legacy];
            state.activeSheetId = legacy.id;
        }
        const cur = getActiveSheet();
        state.left = cur.left;
        state.right = cur.right;
        ['ignoreWs', 'ignoreCase', 'ignoreBlank', 'changesOnly'].forEach(k => { if (typeof saved[k] === 'boolean') state[k] = saved[k]; });
        if (saved.view === 'split' || saved.view === 'unified') state.view = saved.view;
    }
}

// ==========================================
// 줄번호 거터 / 파일 / 이벤트
// ==========================================
const leftCtrl = createLineGutter({ textarea: leftArea, gutter: $('left-gutter'), cursorEl: $('left-cursor') });
const rightCtrl = createLineGutter({ textarea: rightArea, gutter: $('right-gutter'), cursorEl: $('right-cursor') });

function setTexts(left, right) {
    state.left = left;
    state.right = right;
    const cur = getActiveSheet();
    cur.left = left;
    cur.right = right;
    leftArea.value = left;
    rightArea.value = right;
    leftCtrl.render();
    rightCtrl.render();
    recompute();
    scheduleSave();
}

let sheetTabsUI = null;

function applyActiveSheet() {
    const cur = getActiveSheet();
    state.left = cur.left;
    state.right = cur.right;
    leftArea.value = cur.left;
    rightArea.value = cur.right;
    expandedFolds.clear();
    activeHunk = -1;
    leftCtrl.render();
    rightCtrl.render();
    recompute();
    if (sheetTabsUI) sheetTabsUI.renderTabs();
}

function switchSheet(sheetId) {
    if (sheetId === state.activeSheetId) return;
    const prev = getActiveSheet();
    if (prev) { prev.left = leftArea.value; prev.right = rightArea.value; }
    if (!state.sheets.some(s => s.id === sheetId)) return;
    state.activeSheetId = sheetId;
    applyActiveSheet();
    saveNow();
}

function addSheet() {
    const prev = getActiveSheet();
    if (prev) { prev.left = leftArea.value; prev.right = rightArea.value; }
    const name = sheetTabsUI ? sheetTabsUI.getNextSheetName() : ('시트 ' + (state.sheets.length + 1));
    const sh = makeSheet(name, '', '');
    state.sheets.push(sh);
    state.activeSheetId = sh.id;
    applyActiveSheet();
    saveNow();
    showToast("'" + sh.name + "' 시트를 추가했습니다.");
}

function renameSheet(sheetId, newName) {
    const sh = state.sheets.find(s => s.id === sheetId);
    if (!sh) return;
    sh.name = newName;
    if (sheetTabsUI) sheetTabsUI.renderTabs();
    saveNow();
}

function deleteSheetById(sheetId) {
    if (state.sheets.length <= 1) {
        showToast('최소 1개의 시트가 필요합니다.');
        return;
    }
    const idx = state.sheets.findIndex(s => s.id === sheetId);
    if (idx < 0) return;
    const wasActive = sheetId === state.activeSheetId;
    const removed = state.sheets.splice(idx, 1)[0];
    if (wasActive) {
        state.activeSheetId = state.sheets[Math.min(idx, state.sheets.length - 1)].id;
        applyActiveSheet();
    } else if (sheetTabsUI) {
        sheetTabsUI.renderTabs();
    }
    saveNow();
    showToast("'" + removed.name + "' 시트가 삭제되었습니다.");
}

leftArea.addEventListener('input', () => { state.left = leftArea.value; getActiveSheet().left = leftArea.value; leftCtrl.render(); scheduleRecompute(); });
rightArea.addEventListener('input', () => { state.right = rightArea.value; getActiveSheet().right = rightArea.value; rightCtrl.render(); scheduleRecompute(); });

// ==========================================
// 이벤트 바인딩
// ==========================================
$('opt-ws').addEventListener('click', () => toggleOption('ignoreWs'));
$('opt-case').addEventListener('click', () => toggleOption('ignoreCase'));
$('opt-blank').addEventListener('click', () => toggleOption('ignoreBlank'));
$('opt-changes').addEventListener('click', () => { state.changesOnly = !state.changesOnly; syncOptionButtons(); renderDiff(); scheduleSave(); });
$('view-split').addEventListener('click', () => setView('split'));
$('view-unified').addEventListener('click', () => setView('unified'));
$('btn-prev').addEventListener('click', () => gotoHunk((activeHunk < 0 ? 0 : activeHunk) - 1));
$('btn-next').addEventListener('click', () => gotoHunk(activeHunk + 1));
$('btn-swap').addEventListener('click', () => { setTexts(state.right, state.left); showToast('원본과 비교를 교체했습니다.'); });
$('btn-sample').addEventListener('click', () => { setTexts(SAMPLE_LEFT, SAMPLE_RIGHT); showToast('예제를 불러왔습니다.'); });
$('btn-clear').addEventListener('click', () => { setTexts('', ''); showToast('입력을 모두 지웠습니다.'); });
$('btn-clear-left').addEventListener('click', () => setTexts('', state.right));
$('btn-clear-right').addEventListener('click', () => setTexts(state.left, ''));
bindFileOpen({ btn: 'btn-open-left', input: 'file-left', onLoad: (text, file) => { setTexts(text, state.right); showToast(file.name + ' 파일을 불러왔습니다.'); } });
bindFileOpen({ btn: 'btn-open-right', input: 'file-right', onLoad: (text, file) => { setTexts(state.left, text); showToast(file.name + ' 파일을 불러왔습니다.'); } });

$('btn-copy-patch').addEventListener('click', () => {
    const patch = buildPatchText();
    if (!patch) { showToast('복사할 변경 내용이 없습니다.'); return; }
    copyText(patch, 'unified diff를 클립보드에 복사했습니다.');
});
$('btn-download-patch').addEventListener('click', () => {
    const patch = buildPatchText();
    if (!patch) { showToast('저장할 변경 내용이 없습니다.'); return; }
    downloadText('changes_' + new Date().toISOString().slice(0, 10) + '.diff', patch);
    showToast('.diff 파일로 저장했습니다.');
});

$('btn-toggle-editors').addEventListener('click', () => {
    const hidden = $('editors').classList.toggle('collapsed');
    $('btn-toggle-editors').classList.toggle('active-toggle', hidden);
});
initTheme({ storageKey: THEME_KEY });
bindInspectorToggle();
bindConfirmReset({
    onConfirm: () => {
        state.ignoreWs = state.ignoreCase = state.ignoreBlank = state.changesOnly = false;
        state.view = 'split';
        $('editors').classList.remove('collapsed');
        $('btn-toggle-editors').classList.remove('active-toggle');
        syncOptionButtons();
        setTexts('', '');
        showToast('옵션과 현재 시트 입력을 초기화했습니다.');
    }
});

sheetTabsUI = SPCommon.createSheetTabsUI({
    getSheets: () => state.sheets,
    getActiveId: () => state.activeSheetId,
    deleteSubText: '삭제한 시트의 비교 내용은 복원할 수 없습니다.',
    getItemSummary: (sh) => {
        const lLen = (sh && sh.left ? sh.left.trim().length : 0);
        const rLen = (sh && sh.right ? sh.right.trim().length : 0);
        const hasAny = lLen > 0 || rLen > 0;
        return { total: hasAny ? 1 : 0, detail: hasAny ? ('원본 ' + lLen + '자 · 비교 ' + rLen + '자') : '' };
    },
    onAdd: addSheet,
    onSwitch: switchSheet,
    onRename: renameSheet,
    onDelete: deleteSheetById
});

diffView.addEventListener('click', (e) => {
    const fold = e.target.closest ? e.target.closest('[data-fold]') : null;
    if (fold) {
        expandedFolds.add(parseInt(fold.getAttribute('data-fold'), 10));
        renderDiff();
    }
});

window.addEventListener('keydown', (e) => {
    if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); gotoHunk(activeHunk + 1); }
    else if (e.altKey && e.key === 'ArrowUp') { e.preventDefault(); gotoHunk((activeHunk < 0 ? 0 : activeHunk) - 1); }
});

// 초기화
loadState();
leftArea.value = state.left;
rightArea.value = state.right;
leftCtrl.render();
rightCtrl.render();
syncOptionButtons();
recompute();
if (sheetTabsUI) sheetTabsUI.renderTabs();
