(function () {
    const {
        $, escapeHtml, sanitizeFilename, parseTsv, parseCsv, measureTextUnits,
        showToast, downloadText, createKvStore, initTheme,
        bindConfirmReset, createSheetTabsUI
    } = SPCommon;

    const THEME_KEY = 'meta_theme_v1';
    const DB_NAME = 'sp_9_meta_v1';
    const STORE_NAME = 'kv';
    const INDEX_KEY = 'meta_index';
    const DEFAULT_PAGE_SIZE = 50;
    const COL_MIN_WIDTH = 60;
    const COL_MAX_WIDTH = 640;
    const COL_DEFAULT_WIDTH = 140;

    const kv = createKvStore(DB_NAME, STORE_NAME);

    // ========================================================================
    // 필터 문법 가이드 정의 (fold/unfold 팝업용)
    // ========================================================================
    const FILTER_GUIDES = [
        { op: '= / !=', desc: '일치 / 불일치 비교 (따옴표 선택)', examples: ['= Y', '= "활성"', '!= N', '<> 0'] },
        { op: '> / < / >= / <=', desc: '크기 비교 (자동 숫자 판별 또는 문자 비교)', examples: ['>= 100', '< 50', '> 10 and <= 100'] },
        { op: 'in (...)', desc: '괄호 안 목록 중 하나와 일치', examples: ["in ('A', 'B', 'C')", 'in (10, 20, 30)', 'in (Y, N)'] },
        { op: 'not in (...)', desc: '괄호 안 목록에 포함되지 않는 값', examples: ["not in ('D', 'X')", 'not in (0, 99)'] },
        { op: 'like / not like', desc: '패턴 검색 (%: 임의 문자열, _: 1글자, 대소문자 무시)', examples: ["like '%김%'", "like 'TB_%'", "not like '%TMP%'"] },
        { op: 'is null / is not null', desc: '빈 값 / 값 존재 여부 조회', examples: ['is null', 'is not null'] },
        { op: 'and / or', desc: '동일 필드 내 복합 조건 (and 우선)', examples: ['>= 10 and <= 50', '= Y or = R', "like 'A%' and != AB"] }
    ];

    // ========================================================================
    // 필터 파서 & 검증기
    // ========================================================================
    function stripOuterQuotes(s) {
        const t = String(s == null ? '' : s).trim();
        if (t.length >= 2 && ((t[0] === "'" && t[t.length - 1] === "'") || (t[0] === '"' && t[t.length - 1] === '"'))) {
            const q = t[0];
            return t.slice(1, -1).replace(new RegExp(q + q, 'g'), q);
        }
        return t;
    }

    function hasUnclosedQuote(str) {
        let q = null;
        for (let i = 0; i < str.length; i++) {
            const ch = str[i];
            if (q) {
                if (ch === q) {
                    if (str[i + 1] === q) i++;
                    else q = null;
                }
            } else if (ch === "'" || ch === '"') {
                q = ch;
            }
        }
        return q !== null;
    }

    function splitByTopKeyword(str, kw) {
        const out = [];
        let q = null;
        let depth = 0;
        let start = 0;
        const lower = str.toLowerCase();
        const k = kw.toLowerCase();
        for (let i = 0; i < str.length; i++) {
            const ch = str[i];
            if (q) {
                if (ch === q) {
                    if (str[i + 1] === q) i++;
                    else q = null;
                }
                continue;
            }
            if (ch === "'" || ch === '"') { q = ch; continue; }
            if (ch === '(') { depth++; continue; }
            if (ch === ')') {
                depth--;
                if (depth < 0) return { error: '닫는 괄호 ")"가 여는 괄호보다 많습니다.' };
                continue;
            }
            if (depth === 0 && lower.startsWith(k, i)) {
                const prev = i > 0 ? lower[i - 1] : ' ';
                const next = i + k.length < lower.length ? lower[i + k.length] : ' ';
                if (/\s/.test(prev) && /\s/.test(next)) {
                    out.push(str.slice(start, i).trim());
                    start = i + k.length;
                    i += k.length - 1;
                }
            }
        }
        if (depth !== 0) return { error: '닫히지 않은 괄호 "("가 있습니다.' };
        out.push(str.slice(start).trim());
        return { parts: out };
    }

    function parseListValues(rawList) {
        const s = rawList.trim();
        if (!s) return { error: 'in / not in 목록이 비어 있습니다.' };
        const items = [];
        let cur = '';
        let q = null;
        for (let i = 0; i < s.length; i++) {
            const ch = s[i];
            if (q) {
                if (ch === q) {
                    if (s[i + 1] === q) { cur += q; i++; }
                    else { q = null; cur += ch; }
                } else {
                    cur += ch;
                }
            } else if (ch === "'" || ch === '"') {
                q = ch;
                cur += ch;
            } else if (ch === ',') {
                items.push(stripOuterQuotes(cur));
                cur = '';
            } else {
                cur += ch;
            }
        }
        if (q !== null) return { error: '목록 내 닫히지 않은 따옴표가 있습니다.' };
        items.push(stripOuterQuotes(cur));
        return { values: items.map((v) => v.trim()) };
    }

    function toNum(v) {
        const s = String(v == null ? '' : v).replace(/,/g, '').trim();
        if (s === '') return NaN;
        const n = Number(s);
        return Number.isFinite(n) ? n : NaN;
    }

    function compareValues(a, b, fieldType) {
        const sa = String(a == null ? '' : a).trim();
        const sb = String(b == null ? '' : b).trim();
        if (fieldType === 'number') {
            const na = toNum(sa);
            const nb = toNum(sb);
            if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
        } else if (fieldType !== 'string') {
            const na = toNum(sa);
            const nb = toNum(sb);
            if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
        }
        return sa.localeCompare(sb, 'ko', { sensitivity: 'base', numeric: false });
    }

    function likeToRegex(pattern) {
        let re = '^';
        for (let i = 0; i < pattern.length; i++) {
            const ch = pattern[i];
            if (ch === '%') re += '[\\s\\S]*';
            else if (ch === '_') re += '[\\s\\S]';
            else re += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        }
        re += '$';
        return new RegExp(re, 'i');
    }

    function parseSingleClause(rawClause) {
        const c = String(rawClause || '').trim();
        if (!c) return { error: '빈 조건식이 포함되어 있습니다.' };

        if (/^is\s+null$/i.test(c)) {
            return { fn: (v) => String(v == null ? '' : v).trim() === '' };
        }
        if (/^is\s+not\s+null$/i.test(c)) {
            return { fn: (v) => String(v == null ? '' : v).trim() !== '' };
        }

        const inMatch = c.match(/^(not\s+)?in\s*\(([\s\S]*)\)$/i);
        if (inMatch) {
            const negate = Boolean(inMatch[1]);
            const parsed = parseListValues(inMatch[2]);
            if (parsed.error) return { error: parsed.error };
            const set = new Set(parsed.values.map((v) => v.toLowerCase()));
            return {
                fn: (v) => {
                    const hit = set.has(String(v == null ? '' : v).trim().toLowerCase());
                    return negate ? !hit : hit;
                }
            };
        }
        if (/^(not\s+)?in\b/i.test(c)) {
            return { error: 'in / not in 문법은 괄호가 필요합니다. 예: in (\'A\', \'B\')' };
        }

        const likeMatch = c.match(/^(not\s+)?like\s+([\s\S]+)$/i);
        if (likeMatch) {
            const negate = Boolean(likeMatch[1]);
            const rawPat = likeMatch[2].trim();
            if (!rawPat) return { error: 'like 뒤에 패턴 값을 입력해 주세요.' };
            const pat = stripOuterQuotes(rawPat);
            const re = likeToRegex(pat);
            return {
                fn: (v) => {
                    const hit = re.test(String(v == null ? '' : v).trim());
                    return negate ? !hit : hit;
                }
            };
        }

        const opMatch = c.match(/^(>=|<=|!=|<>|>|<|=)\s*([\s\S]*)$/);
        if (opMatch) {
            const op = opMatch[1];
            const rhsRaw = opMatch[2].trim();
            if (rhsRaw === '') return { error: '"' + op + '" 연산자 뒤에 비교 값을 입력해 주세요.' };
            const rhs = stripOuterQuotes(rhsRaw);
            return {
                fn: (v, fieldType) => {
                    const lhs = String(v == null ? '' : v).trim();
                    if (op === '=') return lhs.toLowerCase() === rhs.toLowerCase() || (fieldType !== 'string' && !Number.isNaN(toNum(lhs)) && !Number.isNaN(toNum(rhs)) && toNum(lhs) === toNum(rhs));
                    if (op === '!=' || op === '<>') return !(lhs.toLowerCase() === rhs.toLowerCase() || (fieldType !== 'string' && !Number.isNaN(toNum(lhs)) && !Number.isNaN(toNum(rhs)) && toNum(lhs) === toNum(rhs)));
                    if (lhs === '') return false;
                    const cmp = compareValues(lhs, rhs, fieldType);
                    if (op === '>') return cmp > 0;
                    if (op === '<') return cmp < 0;
                    if (op === '>=') return cmp >= 0;
                    if (op === '<=') return cmp <= 0;
                    return false;
                }
            };
        }

        return { error: '지원하지 않는 필터 문법입니다: "' + c + '" (=, !=, >, <, >=, <=, in, not in, like, is null)' };
    }

    function parseFilterExpr(expr) {
        const s = String(expr == null ? '' : expr).trim();
        if (!s) return { ok: true, empty: true, test: () => true };
        if (hasUnclosedQuote(s)) {
            return { ok: false, error: '닫히지 않은 따옴표(\' 또는 ")가 있습니다.' };
        }
        const orSplit = splitByTopKeyword(s, 'or');
        if (orSplit.error) return { ok: false, error: orSplit.error };

        const orGroups = [];
        for (const orPart of orSplit.parts) {
            if (!orPart) return { ok: false, error: 'or 연산자 앞뒤에 조건식이 필요합니다.' };
            const andSplit = splitByTopKeyword(orPart, 'and');
            if (andSplit.error) return { ok: false, error: andSplit.error };
            const andFns = [];
            for (const andPart of andSplit.parts) {
                if (!andPart) return { ok: false, error: 'and 연산자 앞뒤에 조건식이 필요합니다.' };
                const res = parseSingleClause(andPart);
                if (res.error) return { ok: false, error: res.error };
                andFns.push(res.fn);
            }
            orGroups.push(andFns);
        }

        return {
            ok: true,
            empty: false,
            expr: s,
            test: (val, fieldType) => orGroups.some((andFns) => andFns.every((fn) => fn(val, fieldType)))
        };
    }

    // ========================================================================
    // ID / 샘플 데이터 생성
    // ========================================================================
    let seq = 1;
    function uid(prefix) {
        return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + (seq++).toString(36) + Math.random().toString(36).slice(2, 5);
    }

    function makeSampleSheet() {
        const f1 = { id: 'f_table', name: '테이블명', type: 'string', desc: 'Oracle 물리 테이블명' };
        const f2 = { id: 'f_col', name: '컬럼명', type: 'string', desc: 'Oracle 물리 컬럼명' };
        const f3 = { id: 'f_type', name: '데이터타입', type: 'string', desc: 'VARCHAR2 / NUMBER / DATE 등' };
        const f4 = { id: 'f_len', name: '길이', type: 'number', desc: '최대 바이트 또는 자릿수' };
        const f5 = { id: 'f_null', name: 'NULL허용', type: 'string', desc: 'Y: 허용 / N: NOT NULL' };
        const f6 = { id: 'f_desc', name: '설명', type: 'string', desc: '업무 한글 명칭 및 비고' };
        const shId = 'sh_meta_1';
        const rows = [
            { _id: uid('r'), cells: { f_table: 'TB_CUST', f_col: 'CUST_ID', f_type: 'VARCHAR2', f_len: '20', f_null: 'N', f_desc: '고객번호 (PK)' } },
            { _id: uid('r'), cells: { f_table: 'TB_CUST', f_col: 'CUST_NM', f_type: 'VARCHAR2', f_len: '100', f_null: 'Y', f_desc: '고객명' } },
            { _id: uid('r'), cells: { f_table: 'TB_CUST', f_col: 'GRADE_CD', f_type: 'CHAR', f_len: '2', f_null: 'Y', f_desc: '고객등급코드' } },
            { _id: uid('r'), cells: { f_table: 'TB_CUST', f_col: 'REG_DT', f_type: 'DATE', f_len: '', f_null: 'Y', f_desc: '가입일시' } },
            { _id: uid('r'), cells: { f_table: 'TB_ORDER', f_col: 'ORD_NO', f_type: 'VARCHAR2', f_len: '30', f_null: 'N', f_desc: '주문번호 (PK)' } },
            { _id: uid('r'), cells: { f_table: 'TB_ORDER', f_col: 'ORD_AMT', f_type: 'NUMBER', f_len: '15', f_null: 'Y', f_desc: '주문금액' } },
            { _id: uid('r'), cells: { f_table: 'TB_ORDER', f_col: 'ORD_STAT', f_type: 'VARCHAR2', f_len: '10', f_null: 'Y', f_desc: '주문상태코드' } },
            { _id: uid('r'), cells: { f_table: 'TB_ORDER', f_col: 'ORD_DT', f_type: 'DATE', f_len: '', f_null: 'Y', f_desc: '주문일시' } }
        ];
        return {
            sheet: {
                id: shId,
                name: '시트 1',
                title: '메타 사전 (샘플)',
                desc: '예시 테이블/컬럼 메타 데이터입니다. 헤더 클릭 정렬, 2열 더블클릭 필터, 대량 Import를 사용해 보세요.',
                pageSize: DEFAULT_PAGE_SIZE,
                fields: [f1, f2, f3, f4, f5, f6]
            },
            rows
        };
    }

    function makeEmptySheet(name) {
        return {
            id: uid('sh'),
            name: name || '시트 1',
            title: name || '새 테이블',
            desc: '',
            pageSize: DEFAULT_PAGE_SIZE,
            fields: [
                { id: uid('f'), name: '코드', type: 'string', desc: '식별 코드' },
                { id: uid('f'), name: '이름', type: 'string', desc: '항목명' },
                { id: uid('f'), name: '설명', type: 'string', desc: '상세 설명' }
            ]
        };
    }

    // ========================================================================
    // 앱 상태
    // ========================================================================
    const state = {
        sheets: [],
        activeSheetId: '',
        rowsCache: new Map(), // sheetId -> Array<{ _id, cells }>
        filters: {},          // fieldId -> raw expression string
        compiledFilters: {},  // fieldId -> parsed filter object
        dupOnly: false,       // 전체 필드 기준 중복(count > 1) 행만 보기
        sort: { fieldId: '', dir: 'none' }, // 'none' | 'asc' | 'desc'
        page: 1,
        selectedIds: new Set(),
        lastCheckedRowIdx: -1
    };

    let dragFieldId = '';
    let filterModalFieldId = '';
    let importPreviewRows = [];
    let editingFieldsDraft = [];
    let rowDelConfirmTimer = null;
    let saveRowsTimer = null;
    let sheetTabsUI = null;
    let idbReady = true;

    function getActiveSheet() {
        return state.sheets.find((s) => s.id === state.activeSheetId) || state.sheets[0] || null;
    }

    function getActiveRows() {
        const sh = getActiveSheet();
        if (!sh) return [];
        if (!state.rowsCache.has(sh.id)) state.rowsCache.set(sh.id, []);
        return state.rowsCache.get(sh.id);
    }

    // ========================================================================
    // IndexedDB 로드 / 저장
    // ========================================================================
    async function persistIndex() {
        if (!idbReady) return;
        try {
            await kv.put(INDEX_KEY, {
                activeSheetId: state.activeSheetId,
                sheets: state.sheets
            });
        } catch (err) {
            handleIdbError(err);
        }
    }

    async function persistRowsNow(sheetId) {
        if (!idbReady) return;
        const sid = sheetId || state.activeSheetId;
        if (!sid) return;
        try {
            await kv.put('rows_' + sid, state.rowsCache.get(sid) || []);
        } catch (err) {
            handleIdbError(err);
        }
    }

    function schedulePersistRows(sheetId) {
        const sid = sheetId || state.activeSheetId;
        clearTimeout(saveRowsTimer);
        saveRowsTimer = setTimeout(() => { persistRowsNow(sid); }, 250);
    }

    function handleIdbError() {
        if (!idbReady) return;
        idbReady = false;
        const warn = $('idb-warn');
        if (warn) warn.style.display = 'block';
    }

    async function loadSheetRows(sheetId) {
        if (state.rowsCache.has(sheetId)) return state.rowsCache.get(sheetId);
        if (!idbReady) {
            state.rowsCache.set(sheetId, []);
            return [];
        }
        try {
            const loaded = await kv.get('rows_' + sheetId);
            const arr = Array.isArray(loaded) ? loaded : [];
            state.rowsCache.set(sheetId, arr);
            return arr;
        } catch (err) {
            handleIdbError(err);
            state.rowsCache.set(sheetId, []);
            return [];
        }
    }

    async function initStorage() {
        idbReady = await kv.ready();
        if (!idbReady) {
            const warn = $('idb-warn');
            if (warn) warn.style.display = 'block';
        }
        let idx = null;
        if (idbReady) {
            try { idx = await kv.get(INDEX_KEY); } catch (err) { handleIdbError(err); }
        }
        if (idx && Array.isArray(idx.sheets) && idx.sheets.length > 0) {
            state.sheets = idx.sheets;
            state.activeSheetId = state.sheets.some((s) => s.id === idx.activeSheetId)
                ? idx.activeSheetId
                : state.sheets[0].id;
            await loadSheetRows(state.activeSheetId);
        } else {
            const sample = makeSampleSheet();
            state.sheets = [sample.sheet];
            state.activeSheetId = sample.sheet.id;
            state.rowsCache.set(sample.sheet.id, sample.rows);
            await persistIndex();
            await persistRowsNow(sample.sheet.id);
        }
    }

    // ========================================================================
    // 필터링 · 정렬 · 페이징 계산
    // ========================================================================
    function getRowDupKey(row, fields) {
        return JSON.stringify(fields.map((f) => String((row.cells && row.cells[f.id] != null) ? row.cells[f.id] : '').trim()));
    }

    function computeDuplicateInfo(rows, fields) {
        const counts = new Map();
        const keyById = new Map();
        const fList = Array.isArray(fields) ? fields : [];
        const rList = Array.isArray(rows) ? rows : [];
        for (let i = 0; i < rList.length; i++) {
            const k = getRowDupKey(rList[i], fList);
            keyById.set(rList[i]._id, k);
            counts.set(k, (counts.get(k) || 0) + 1);
        }
        const dupIds = new Set();
        let dupGroupCount = 0;
        counts.forEach((cnt) => { if (cnt > 1) dupGroupCount++; });
        for (let i = 0; i < rList.length; i++) {
            const k = keyById.get(rList[i]._id);
            if (counts.get(k) > 1) dupIds.add(rList[i]._id);
        }
        return { dupIds, keyById, dupRowCount: dupIds.size, dupGroupCount };
    }

    function getFilteredAndSortedRows() {
        const sh = getActiveSheet();
        const rows = getActiveRows();
        if (!sh) return [];
        const fieldMap = new Map(sh.fields.map((f) => [f.id, f]));
        const activeFilterKeys = Object.keys(state.compiledFilters).filter((fid) => {
            const f = state.compiledFilters[fid];
            return f && f.ok && !f.empty && fieldMap.has(fid);
        });

        let result = activeFilterKeys.length
            ? rows.filter((r) => activeFilterKeys.every((fid) => {
                const fld = fieldMap.get(fid);
                return state.compiledFilters[fid].test((r.cells && r.cells[fid]) || '', fld.type);
            }))
            : rows.slice();

        let dupInfo = null;
        if (state.dupOnly) {
            dupInfo = computeDuplicateInfo(result, sh.fields);
            result = result.filter((r) => dupInfo.dupIds.has(r._id));
        }

        if (state.sort.fieldId && state.sort.dir !== 'none' && fieldMap.has(state.sort.fieldId)) {
            const fld = fieldMap.get(state.sort.fieldId);
            const dir = state.sort.dir === 'asc' ? 1 : -1;
            result.sort((a, b) => {
                const va = String((a.cells && a.cells[fld.id]) || '').trim();
                const vb = String((b.cells && b.cells[fld.id]) || '').trim();
                if (va === '' && vb === '') return 0;
                if (va === '') return 1; // 빈 값은 항상 하단
                if (vb === '') return -1;
                return compareValues(va, vb, fld.type) * dir;
            });
        } else if (state.dupOnly && dupInfo) {
            // 기본 정렬일 때는 동일 중복 행끼리 인접 배치
            result.sort((a, b) => dupInfo.keyById.get(a._id).localeCompare(dupInfo.keyById.get(b._id)));
        }
        return result;
    }

    function getPageSlice(filteredRows) {
        const sh = getActiveSheet();
        const pageSize = Math.max(1, Number((sh && sh.pageSize) || DEFAULT_PAGE_SIZE));
        const total = filteredRows.length;
        const maxPage = Math.max(1, Math.ceil(total / pageSize));
        if (state.page > maxPage) state.page = maxPage;
        if (state.page < 1) state.page = 1;
        const start = (state.page - 1) * pageSize;
        return {
            rows: filteredRows.slice(start, start + pageSize),
            total,
            maxPage,
            pageSize
        };
    }

    function clearFilterState() {
        state.filters = {};
        state.compiledFilters = {};
        state.dupOnly = false;
        state.page = 1;
    }

    // ========================================================================
    // 메인 테이블 렌더링
    // ========================================================================
    function renderHeaderMeta() {
        const sh = getActiveSheet();
        if (!sh) return;
        $('sheet-title-display').textContent = sh.title || sh.name || '제목 없음';
        const descEl = $('sheet-desc-display');
        descEl.textContent = sh.desc || '';
        descEl.title = sh.desc || '';
        $('sel-page-size').value = String(sh.pageSize || DEFAULT_PAGE_SIZE);
    }

    function updateStatusPills(totalRows, filteredCount) {
        const activeFilterCnt = Object.keys(state.compiledFilters).filter((k) => {
            const f = state.compiledFilters[k];
            return f && f.ok && !f.empty;
        }).length;
        const fPill = $('filter-status-pill');
        if (activeFilterCnt > 0) {
            fPill.style.display = '';
            fPill.textContent = '필터 ' + activeFilterCnt + '개 적용';
        } else {
            fPill.style.display = 'none';
        }

        const selPill = $('selected-pill');
        if (state.selectedIds.size > 0) {
            selPill.style.display = '';
            selPill.textContent = '선택 ' + state.selectedIds.size + '건';
        } else {
            selPill.style.display = 'none';
        }

        $('lbl-total-count').textContent = activeFilterCnt > 0
            ? ('총 ' + filteredCount.toLocaleString() + '건 / 전체 ' + totalRows.toLocaleString() + '건')
            : ('총 ' + totalRows.toLocaleString() + '건');
    }

    function clampColWidth(w) {
        const n = Number(w);
        if (!Number.isFinite(n)) return COL_DEFAULT_WIDTH;
        return Math.round(Math.max(COL_MIN_WIDTH, Math.min(COL_MAX_WIDTH, n)));
    }

    let measureCanvasCtx = null;
    function measurePx(text, font) {
        const s = String(text == null ? '' : text);
        if (!s) return 0;
        if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
            try {
                if (!measureCanvasCtx) {
                    const c = document.createElement('canvas');
                    if (c && typeof c.getContext === 'function') measureCanvasCtx = c.getContext('2d');
                }
                if (measureCanvasCtx && typeof measureCanvasCtx.measureText === 'function') {
                    measureCanvasCtx.font = font;
                    return measureCanvasCtx.measureText(s).width;
                }
            } catch (e) {}
        }
        return measureTextUnits(s) * 7.2;
    }

    function computeAutoFitWidth(field, pageRows) {
        let maxW = measurePx(field.name, '800 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif') + 44;
        const rows = Array.isArray(pageRows) ? pageRows : [];
        for (let i = 0; i < rows.length; i++) {
            const val = String((rows[i].cells && rows[i].cells[field.id] != null) ? rows[i].cells[field.id] : '');
            if (!val) continue;
            const isNum = field.type === 'number' || (field.type === 'auto' && !Number.isNaN(toNum(val)));
            const font = isNum ? '400 12px monospace' : '400 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            const w = measurePx(val, font) + 22;
            if (w > maxW) maxW = w;
        }
        return clampColWidth(maxW);
    }

    function ensureColGroup(sh) {
        const table = $('meta-grid');
        if (!table) return null;
        let cg = $('meta-colgroup');
        if (!cg) {
            cg = document.createElement('colgroup');
            cg.id = 'meta-colgroup';
            if (typeof table.insertBefore === 'function') table.insertBefore(cg, table.firstChild || null);
            else if (typeof table.appendChild === 'function') table.appendChild(cg);
        }
        cg.innerHTML =
            '<col style="width:36px;" />' +
            '<col style="width:46px;" />' +
            sh.fields.map((f) => '<col data-col-field="' + escapeHtml(f.id) + '" style="width:' + clampColWidth(f.width) + 'px;" />').join('');
        return cg;
    }

    function renderTable() {
        const sh = getActiveSheet();
        if (!sh) return;
        renderHeaderMeta();
        ensureColGroup(sh);

        const allRows = getActiveRows();
        const dupInfoAll = computeDuplicateInfo(allRows, sh.fields);
        const dupBtn = $('btn-dup-only');
        const dupLbl = $('dup-btn-label');
        if (dupBtn && dupLbl) {
            dupBtn.classList.toggle('active-toggle', Boolean(state.dupOnly));
            dupBtn.classList.toggle('has-dup', dupInfoAll.dupRowCount > 0);
            dupLbl.textContent = dupInfoAll.dupRowCount > 0
                ? ('중복 ' + dupInfoAll.dupRowCount.toLocaleString() + '건')
                : '중복 0';
            dupBtn.title = dupInfoAll.dupRowCount > 0
                ? ('전체 필드 기준 중복 그룹 ' + dupInfoAll.dupGroupCount + '개 (총 ' + dupInfoAll.dupRowCount + '행) — 클릭하여 중복건만 보기')
                : '전체 필드 기준 중복 행이 없습니다.';
        }

        const filteredRows = getFilteredAndSortedRows();
        const { rows: pageRows, total, maxPage, pageSize } = getPageSlice(filteredRows);
        const rowOffset = (state.page - 1) * pageSize;

        const thead = $('meta-thead');
        const tbody = $('meta-tbody');

        const pageAllSelected = pageRows.length > 0 && pageRows.every((r) => state.selectedIds.has(r._id));
        const pageSomeSelected = pageRows.some((r) => state.selectedIds.has(r._id));

        // Header 1열: 체크박스 + No + 필드명 (정렬 + DnD + 너비 조절 핸들)
        const nameCells = sh.fields.map((f) => {
            const isSorted = state.sort.fieldId === f.id && state.sort.dir !== 'none';
            const arrow = isSorted ? (state.sort.dir === 'asc' ? '&#9650;' : '&#9660;') : '&#8693;';
            const typeTag = f.type === 'number' ? '<span class="meta-th-type">#</span>' : (f.type === 'string' ? '<span class="meta-th-type">A</span>' : '');
            const tip = f.desc ? (f.name + ' - ' + f.desc) : (f.name + ' (클릭: 정렬, 드래그: 순서 변경)');
            return '<th draggable="true" data-field-id="' + escapeHtml(f.id) + '" title="' + escapeHtml(tip) + '">' +
                '<button type="button" class="meta-th-btn" data-sort-field="' + escapeHtml(f.id) + '">' +
                '<span class="meta-th-label">' + escapeHtml(f.name) + typeTag + '</span>' +
                '<span class="sort-indicator' + (isSorted ? ' is-active' : '') + '">' + arrow + '</span>' +
                '</button>' +
                '<span class="col-resizer" data-resize-field="' + escapeHtml(f.id) + '" title="드래그: 너비 조절 / 더블클릭: 현재 페이지 내용 기준 자동 맞춤"></span>' +
                '</th>';
        }).join('');

        // Header 2열: 필터 셀
        const filterCells = sh.fields.map((f) => {
            const expr = String(state.filters[f.id] || '').trim();
            const active = Boolean(expr);
            const clearBtn = active
                ? '<button type="button" class="filter-clear-x" data-clear-filter="' + escapeHtml(f.id) + '" title="필터 해제" aria-label="필터 해제">&times;</button>'
                : '';
            return '<th><div class="filter-cell' + (active ? ' is-active' : '') +
                '" data-filter-field="' + escapeHtml(f.id) +
                '" title="' + escapeHtml(active ? ('필터: ' + expr + ' (더블클릭 수정)') : '더블클릭하여 필터 입력') + '">' +
                '<span class="filter-cell-text">' + escapeHtml(active ? expr : '필터...') + '</span>' +
                clearBtn + '</div></th>';
        }).join('');

        thead.innerHTML =
            '<tr class="meta-head-names">' +
            '<th class="col-check"><input type="checkbox" id="chk-all-page" title="현재 페이지 전체 선택/해제" aria-label="현재 페이지 전체 선택" /></th>' +
            '<th class="col-no" title="행 순번 (페이지 반영)">No</th>' +
            nameCells + '</tr>' +
            '<tr class="meta-head-filters"><th class="col-check"></th><th class="col-no"></th>' + filterCells + '</tr>';

        const chkAll = $('chk-all-page');
        if (chkAll) {
            chkAll.checked = pageAllSelected;
            chkAll.indeterminate = !pageAllSelected && pageSomeSelected;
            chkAll.addEventListener('change', () => {
                if (chkAll.checked) {
                    pageRows.forEach((r) => state.selectedIds.add(r._id));
                } else {
                    pageRows.forEach((r) => state.selectedIds.delete(r._id));
                }
                renderTable();
            });
        }

        // Body
        if (!pageRows.length) {
            const msg = allRows.length > 0
                ? '필터 조건에 일치하는 데이터가 없습니다.'
                : '데이터가 없습니다. 하단 <b>add</b> 또는 상단 <b>대량 Import</b>로 데이터를 추가하세요.';
            tbody.innerHTML = '<tr class="meta-empty-row"><td colspan="' + (sh.fields.length + 2) + '">' + msg + '</td></tr>';
        } else {
            const bodyHtml = pageRows.map((row, pageIdx) => {
                const checked = state.selectedIds.has(row._id);
                const tds = sh.fields.map((f, colIdx) => {
                    const val = String((row.cells && row.cells[f.id] != null) ? row.cells[f.id] : '');
                    const isNum = f.type === 'number' || (f.type === 'auto' && val !== '' && !Number.isNaN(toNum(val)));
                    return '<td><div class="meta-cell' + (isNum ? ' is-num' : '') +
                        '" tabindex="0" data-row-id="' + escapeHtml(row._id) +
                        '" data-field-id="' + escapeHtml(f.id) +
                        '" data-page-idx="' + pageIdx +
                        '" data-col-idx="' + colIdx +
                        '" title="' + escapeHtml(val) + '">' + escapeHtml(val) + '</div></td>';
                }).join('');
                return '<tr class="' + (checked ? 'is-selected' : '') + (dupInfoAll.dupIds.has(row._id) ? ' is-dup' : '') + '" data-row-id="' + escapeHtml(row._id) + '">' +
                    '<td class="col-check"><input type="checkbox" class="row-chk" data-row-id="' + escapeHtml(row._id) +
                    '" data-page-idx="' + pageIdx + '"' + (checked ? ' checked' : '') + ' aria-label="행 선택" /></td>' +
                    '<td class="col-no">' + (rowOffset + pageIdx + 1) + '</td>' +
                    tds + '</tr>';
            }).join('');
            tbody.innerHTML = bodyHtml;
        }

        // Footer 페이징 UI
        $('inp-page-cur').value = String(state.page);
        $('inp-page-cur').max = String(maxPage);
        $('lbl-page-max').textContent = String(maxPage);
        $('btn-page-prev').disabled = state.page <= 1;
        $('btn-page-prev10').disabled = state.page <= 1;
        $('btn-page-next').disabled = state.page >= maxPage;
        $('btn-page-next10').disabled = state.page >= maxPage;
        updateStatusPills(allRows.length, total);

        bindTableEvents(thead, tbody, pageRows, sh);
        if (sheetTabsUI) sheetTabsUI.renderTabs();
    }

    function bindTableEvents(thead, tbody, pageRows, sh) {
        // 정렬 클릭
        thead.querySelectorAll('[data-sort-field]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const fid = btn.getAttribute('data-sort-field');
                if (state.sort.fieldId !== fid) {
                    state.sort = { fieldId: fid, dir: 'asc' };
                } else if (state.sort.dir === 'asc') {
                    state.sort.dir = 'desc';
                } else {
                    state.sort = { fieldId: '', dir: 'none' };
                }
                renderTable();
            });
        });

        // 컬럼 너비 드래그 조절 + 더블클릭 자동 맞춤 (현재 페이지 기준)
        thead.querySelectorAll('.col-resizer').forEach((handle) => {
            handle.addEventListener('pointerdown', (e) => {
                if (e.button !== 0) return;
                e.stopPropagation();
                e.preventDefault();
                const fid = handle.getAttribute('data-resize-field');
                const field = sh.fields.find((f) => f.id === fid);
                if (!field) return;
                const th = handle.parentNode;
                const colEl = $('meta-colgroup') && $('meta-colgroup').querySelector ? $('meta-colgroup').querySelector('col[data-col-field="' + fid + '"]') : null;
                const startX = e.clientX;
                const startW = th && th.getBoundingClientRect ? th.getBoundingClientRect().width : clampColWidth(field.width);
                if (th) th.setAttribute('draggable', 'false');
                handle.classList.add('dragging');
                document.body.classList.add('meta-col-resizing');

                const onMove = (ev) => {
                    const nextW = clampColWidth(startW + (ev.clientX - startX));
                    field.width = nextW;
                    if (colEl) colEl.style.width = nextW + 'px';
                };
                const onUp = () => {
                    if (th) th.setAttribute('draggable', 'true');
                    handle.classList.remove('dragging');
                    document.body.classList.remove('meta-col-resizing');
                    window.removeEventListener('pointermove', onMove);
                    window.removeEventListener('pointerup', onUp);
                    persistIndex();
                };
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
            });
            handle.addEventListener('click', (e) => e.stopPropagation());
            handle.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                e.preventDefault();
                const fid = handle.getAttribute('data-resize-field');
                const field = sh.fields.find((f) => f.id === fid);
                if (!field) return;
                field.width = computeAutoFitWidth(field, pageRows);
                persistIndex();
                renderTable();
                showToast('[' + field.name + '] 너비를 ' + field.width + 'px로 맞췄습니다.');
            });
        });

        // 필드 Drag & Drop 순서 변경
        thead.querySelectorAll('th[data-field-id]').forEach((th) => {
            th.addEventListener('dragstart', (e) => {
                if (e.target && e.target.closest && e.target.closest('.col-resizer')) {
                    e.preventDefault();
                    return;
                }
                dragFieldId = th.getAttribute('data-field-id') || '';
                th.classList.add('dragging');
                if (e.dataTransfer) {
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', dragFieldId);
                }
            });
            th.addEventListener('dragend', () => {
                dragFieldId = '';
                thead.querySelectorAll('th').forEach((el) => el.classList.remove('dragging', 'drag-over-left', 'drag-over-right'));
            });
            th.addEventListener('dragover', (e) => {
                const targetId = th.getAttribute('data-field-id');
                if (!dragFieldId || dragFieldId === targetId) return;
                e.preventDefault();
                const rect = th.getBoundingClientRect ? th.getBoundingClientRect() : { left: 0, width: 100 };
                const isRight = (e.clientX - rect.left) > rect.width / 2;
                th.classList.toggle('drag-over-right', isRight);
                th.classList.toggle('drag-over-left', !isRight);
            });
            th.addEventListener('dragleave', () => {
                th.classList.remove('drag-over-left', 'drag-over-right');
            });
            th.addEventListener('drop', (e) => {
                e.preventDefault();
                const targetId = th.getAttribute('data-field-id');
                const isRight = th.classList.contains('drag-over-right');
                th.classList.remove('drag-over-left', 'drag-over-right');
                if (!dragFieldId || dragFieldId === targetId) return;
                const fromIdx = sh.fields.findIndex((f) => f.id === dragFieldId);
                let toIdx = sh.fields.findIndex((f) => f.id === targetId);
                if (fromIdx < 0 || toIdx < 0) return;
                const moved = sh.fields.splice(fromIdx, 1)[0];
                toIdx = sh.fields.findIndex((f) => f.id === targetId);
                if (isRight) toIdx++;
                sh.fields.splice(toIdx, 0, moved);
                dragFieldId = '';
                persistIndex();
                renderTable();
                showToast('필드 순서를 변경했습니다.');
            });
        });

        // 필터 셀 더블클릭 → 필터 팝업 / x 클릭 → 즉시 해제
        thead.querySelectorAll('[data-clear-filter]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const fid = btn.getAttribute('data-clear-filter');
                delete state.filters[fid];
                delete state.compiledFilters[fid];
                state.page = 1;
                renderTable();
                showToast('필터를 해제했습니다.');
            });
        });
        thead.querySelectorAll('[data-filter-field]').forEach((el) => {
            el.addEventListener('dblclick', () => {
                openFilterModal(el.getAttribute('data-filter-field'));
            });
        });

        // 체크박스 + Shift 범위 선택
        tbody.querySelectorAll('.row-chk').forEach((chk) => {
            chk.addEventListener('click', (e) => {
                const rowId = chk.getAttribute('data-row-id');
                const pageIdx = Number(chk.getAttribute('data-page-idx'));
                const checked = Boolean(chk.checked);
                if (e.shiftKey && state.lastCheckedRowIdx >= 0 && state.lastCheckedRowIdx < pageRows.length) {
                    const lo = Math.min(state.lastCheckedRowIdx, pageIdx);
                    const hi = Math.max(state.lastCheckedRowIdx, pageIdx);
                    for (let i = lo; i <= hi; i++) {
                        if (checked) state.selectedIds.add(pageRows[i]._id);
                        else state.selectedIds.delete(pageRows[i]._id);
                    }
                } else {
                    if (checked) state.selectedIds.add(rowId);
                    else state.selectedIds.delete(rowId);
                }
                state.lastCheckedRowIdx = pageIdx;
                renderTable();
            });
        });

        // 셀 더블클릭 인라인 편집
        tbody.querySelectorAll('.meta-cell').forEach((cellEl) => {
            cellEl.addEventListener('dblclick', () => startCellEdit(cellEl));
            cellEl.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === 'F2') {
                    e.preventDefault();
                    startCellEdit(cellEl);
                }
            });
        });
    }

    function startCellEdit(cellEl) {
        if (cellEl.querySelector('.meta-cell-input')) return;
        const rowId = cellEl.getAttribute('data-row-id');
        const fieldId = cellEl.getAttribute('data-field-id');
        const pageIdx = Number(cellEl.getAttribute('data-page-idx'));
        const colIdx = Number(cellEl.getAttribute('data-col-idx'));
        const rows = getActiveRows();
        const row = rows.find((r) => r._id === rowId);
        const sh = getActiveSheet();
        if (!row || !sh) return;
        if (!row.cells) row.cells = {};
        const prev = String(row.cells[fieldId] == null ? '' : row.cells[fieldId]);

        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'meta-cell-input';
        inp.value = prev;
        cellEl.textContent = '';
        cellEl.appendChild(inp);
        if (inp.focus) inp.focus();
        if (inp.select) inp.select();

        let finished = false;
        const finish = (commit, moveDir) => {
            if (finished) return;
            finished = true;
            if (commit && inp.value !== prev) {
                row.cells[fieldId] = inp.value;
                schedulePersistRows(sh.id);
            }
            renderTable();
            if (moveDir) {
                let np = pageIdx;
                let nc = colIdx + moveDir;
                if (nc >= sh.fields.length) { nc = 0; np++; }
                else if (nc < 0) { nc = sh.fields.length - 1; np--; }
                const target = $('meta-tbody').querySelector('.meta-cell[data-page-idx="' + np + '"][data-col-idx="' + nc + '"]');
                if (target && target.focus) target.focus();
            }
        };

        inp.addEventListener('blur', () => finish(true, 0));
        inp.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); finish(true, 0); }
            else if (e.key === 'Escape') { e.preventDefault(); finish(false, 0); }
            else if (e.key === 'Tab') { e.preventDefault(); finish(true, e.shiftKey ? -1 : 1); }
        });
    }

    // ========================================================================
    // 모달 유틸 & 시트 정보 모달
    // ========================================================================
    function openModal(id) {
        const el = $(id);
        if (el) el.classList.add('open');
    }

    function closeModal(id) {
        const el = $(id);
        if (el) el.classList.remove('open');
    }

    function openSheetMetaModal() {
        const sh = getActiveSheet();
        if (!sh) return;
        $('inp-meta-title').value = sh.title || '';
        $('inp-meta-desc').value = sh.desc || '';
        openModal('modal-sheet-meta');
    }

    function saveSheetMeta() {
        const sh = getActiveSheet();
        if (!sh) return;
        sh.title = $('inp-meta-title').value.trim() || sh.name;
        sh.desc = $('inp-meta-desc').value.trim();
        closeModal('modal-sheet-meta');
        persistIndex();
        renderHeaderMeta();
        showToast('시트 정보를 저장했습니다.');
    }

    // ========================================================================
    // 필드 관리 모달 (고정 field.id 보존)
    // ========================================================================
    function renderFieldsDraft() {
        const tbody = $('fields-tbody');
        tbody.innerHTML = editingFieldsDraft.map((f, i) =>
            '<tr>' +
            '<td><input type="text" data-fld-name="' + i + '" value="' + escapeHtml(f.name) + '" placeholder="필드명" /></td>' +
            '<td><select data-fld-type="' + i + '">' +
                '<option value="auto"' + (f.type === 'auto' ? ' selected' : '') + '>자동</option>' +
                '<option value="string"' + (f.type === 'string' ? ' selected' : '') + '>문자</option>' +
                '<option value="number"' + (f.type === 'number' ? ' selected' : '') + '>숫자</option>' +
            '</select></td>' +
            '<td><input type="text" data-fld-desc="' + i + '" value="' + escapeHtml(f.desc || '') + '" placeholder="헤더 마우스오버 설명" /></td>' +
            '<td style="text-align:center;"><button type="button" class="field-del-btn" data-fld-del="' + i + '" title="필드 삭제">&times;</button></td>' +
            '</tr>'
        ).join('');

        tbody.querySelectorAll('[data-fld-name]').forEach((inp) => {
            inp.addEventListener('input', () => { editingFieldsDraft[Number(inp.getAttribute('data-fld-name'))].name = inp.value; });
        });
        tbody.querySelectorAll('[data-fld-type]').forEach((sel) => {
            sel.addEventListener('change', () => { editingFieldsDraft[Number(sel.getAttribute('data-fld-type'))].type = sel.value; });
        });
        tbody.querySelectorAll('[data-fld-desc]').forEach((inp) => {
            inp.addEventListener('input', () => { editingFieldsDraft[Number(inp.getAttribute('data-fld-desc'))].desc = inp.value; });
        });
        tbody.querySelectorAll('[data-fld-del]').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (editingFieldsDraft.length <= 1) { showToast('최소 1개의 필드가 필요합니다.'); return; }
                editingFieldsDraft.splice(Number(btn.getAttribute('data-fld-del')), 1);
                renderFieldsDraft();
            });
        });
    }

    function openFieldsModal() {
        const sh = getActiveSheet();
        if (!sh) return;
        editingFieldsDraft = sh.fields.map((f) => ({ id: f.id, name: f.name, type: f.type || 'auto', desc: f.desc || '', width: f.width }));
        renderFieldsDraft();
        openModal('modal-fields');
    }

    function saveFieldsModal() {
        const sh = getActiveSheet();
        if (!sh) return;
        const clean = editingFieldsDraft
            .map((f) => {
                const item = { id: f.id || uid('f'), name: String(f.name || '').trim(), type: f.type || 'auto', desc: String(f.desc || '').trim() };
                if (Number.isFinite(Number(f.width))) item.width = clampColWidth(f.width);
                return item;
            })
            .filter((f) => f.name.length > 0);
        if (!clean.length) {
            showToast('최소 1개의 유효한 필드명이 필요합니다.');
            return;
        }
        const validIds = new Set(clean.map((f) => f.id));
        Object.keys(state.filters).forEach((fid) => {
            if (!validIds.has(fid)) {
                delete state.filters[fid];
                delete state.compiledFilters[fid];
            }
        });
        if (state.sort.fieldId && !validIds.has(state.sort.fieldId)) {
            state.sort = { fieldId: '', dir: 'none' };
        }
        sh.fields = clean;
        closeModal('modal-fields');
        persistIndex();
        renderTable();
        showToast('필드 정보를 저장했습니다.');
    }

    // ========================================================================
    // 필터 팝업 & 문법 폴드 가이드
    // ========================================================================
    function renderFilterGuides() {
        const listEl = $('filter-guide-list');
        listEl.innerHTML = FILTER_GUIDES.map((g, idx) =>
            '<div class="fg-item" data-fg-idx="' + idx + '">' +
            '<button type="button" class="fg-head" data-fg-toggle="' + idx + '">' +
            '<span><code>' + escapeHtml(g.op) + '</code>' + escapeHtml(g.desc) + '</span>' +
            '<span class="fg-arrow">&#9656;</span></button>' +
            '<div class="fg-body">' +
            g.examples.map((ex) => '<button type="button" class="fg-ex-btn" data-fg-ex="' + escapeHtml(ex) + '">' + escapeHtml(ex) + '</button>').join('') +
            '</div></div>'
        ).join('');

        listEl.querySelectorAll('[data-fg-toggle]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const item = listEl.querySelector('.fg-item[data-fg-idx="' + btn.getAttribute('data-fg-toggle') + '"]');
                if (!item) return;
                const open = item.classList.toggle('open');
                const arrow = btn.querySelector('.fg-arrow');
                if (arrow) arrow.innerHTML = open ? '&#9662;' : '&#9656;';
            });
        });
        listEl.querySelectorAll('[data-fg-ex]').forEach((btn) => {
            btn.addEventListener('click', () => {
                $('inp-filter-expr').value = btn.getAttribute('data-fg-ex') || '';
                $('filter-error').style.display = 'none';
                $('inp-filter-expr').focus();
            });
        });
    }

    function openFilterModal(fieldId) {
        const sh = getActiveSheet();
        if (!sh) return;
        const fld = sh.fields.find((f) => f.id === fieldId);
        if (!fld) return;
        filterModalFieldId = fieldId;
        $('lbl-filter-field').textContent = '[' + fld.name + '] 필터 조건식 (비워두면 전체 조회)';
        $('inp-filter-expr').value = state.filters[fieldId] || '';
        $('filter-error').style.display = 'none';
        openModal('modal-filter');
        if ($('inp-filter-expr').focus) $('inp-filter-expr').focus();
    }

    function applyFilterModal() {
        const expr = $('inp-filter-expr').value.trim();
        const errEl = $('filter-error');
        if (!expr) {
            delete state.filters[filterModalFieldId];
            delete state.compiledFilters[filterModalFieldId];
            state.page = 1;
            closeModal('modal-filter');
            renderTable();
            return;
        }
        const parsed = parseFilterExpr(expr);
        if (!parsed.ok) {
            errEl.textContent = '문법 오류: ' + parsed.error;
            errEl.style.display = 'block';
            return;
        }
        state.filters[filterModalFieldId] = expr;
        state.compiledFilters[filterModalFieldId] = parsed;
        state.page = 1;
        closeModal('modal-filter');
        renderTable();
    }

    // ========================================================================
    // 대량 Import 팝업 (엑셀 붙여넣기 + CSV/TSV 파일, EUC-KR 자동 폴백)
    // ========================================================================
    function renderImportPreview() {
        const sh = getActiveSheet();
        if (!sh) return;
        $('import-thead').innerHTML = '<tr>' + sh.fields.map((f) => '<th>' + escapeHtml(f.name) + '</th>').join('') + '</tr>';

        const skipHeader = $('chk-import-header').checked;
        const dataRows = (skipHeader && importPreviewRows.length > 0) ? importPreviewRows.slice(1) : importPreviewRows;
        const colCnt = sh.fields.length;
        let mismatchCnt = 0;

        const maxRender = 200;
        const slice = dataRows.slice(0, maxRender);
        $('import-tbody').innerHTML = slice.length
            ? slice.map((r) => {
                const mismatch = r.length !== colCnt;
                if (mismatch) mismatchCnt++;
                const tds = sh.fields.map((_, ci) => '<td>' + escapeHtml(r[ci] != null ? r[ci] : '') + '</td>').join('');
                return '<tr class="' + (mismatch ? 'is-mismatch' : '') + '">' + tds + '</tr>';
            }).join('')
            : '<tr><td colspan="' + colCnt + '" style="text-align:center;padding:24px;color:var(--text-sub);">엑셀 내용을 Ctrl+V로 붙여넣거나 CSV/TSV 파일을 불러오세요.</td></tr>';

        // 전체 불일치 수 집계
        if (dataRows.length > maxRender) {
            mismatchCnt = dataRows.filter((r) => r.length !== colCnt).length;
        }
        const warnEl = $('import-warn');
        if (mismatchCnt > 0) {
            warnEl.style.display = 'block';
            warnEl.textContent = '주의: ' + mismatchCnt + '개 행의 컬럼 수가 현재 헤더(' + colCnt + '열)와 다릅니다. 초과 열은 제외되고 부족한 열은 빈 값으로 저장됩니다.';
        } else {
            warnEl.style.display = 'none';
        }
        $('import-summary').textContent = '반영 대상 ' + dataRows.length.toLocaleString() + '행' + (dataRows.length > maxRender ? ' (미리보기는 상위 ' + maxRender + '행만 표시)' : '');
    }

    function trimTrailingEmptyRows(rows) {
        const out = rows.slice();
        while (out.length && out[out.length - 1].every((c) => String(c == null ? '' : c).trim() === '')) out.pop();
        return out;
    }

    function syncImportModeUI() {
        const modeEl = document.querySelector('input[name="import-mode"]:checked');
        const mode = modeEl ? modeEl.value : 'append';
        document.querySelectorAll('.import-mode-pill').forEach((lbl) => {
            const inp = lbl.querySelector('input[name="import-mode"]');
            lbl.classList.toggle('is-selected', Boolean(inp && inp.checked));
        });
        const applyBtn = $('btn-import-apply');
        if (applyBtn) {
            applyBtn.classList.toggle('is-replace-btn', mode === 'replace');
            applyBtn.classList.toggle('is-append-btn', mode !== 'replace');
            applyBtn.textContent = mode === 'replace' ? '전체 교체 적용' : '추가 적용';
        }
    }

    function openImportModal() {
        importPreviewRows = [];
        syncImportModeUI();
        renderImportPreview();
        openModal('modal-import');
    }

    function decodeFileSmart(buffer) {
        const utf8 = new TextDecoder('utf-8').decode(buffer);
        if (utf8.includes('\uFFFD')) {
            try {
                return { text: new TextDecoder('euc-kr').decode(buffer), encoding: 'EUC-KR' };
            } catch (e) {
                return { text: utf8, encoding: 'UTF-8' };
            }
        }
        return { text: utf8, encoding: 'UTF-8' };
    }

    function applyImport() {
        const sh = getActiveSheet();
        if (!sh) return;
        const skipHeader = $('chk-import-header').checked;
        const dataRows = (skipHeader && importPreviewRows.length > 0) ? importPreviewRows.slice(1) : importPreviewRows;
        if (!dataRows.length) {
            showToast('Import할 데이터가 없습니다.');
            return;
        }
        const modeEl = document.querySelector('input[name="import-mode"]:checked');
        const mode = modeEl ? modeEl.value : 'append';
        if (mode === 'replace') {
            const curLen = getActiveRows().length;
            if (curLen > 0) {
                const ok = typeof confirm === 'function'
                    ? confirm('교체(Replace)를 선택했습니다.\n현재 시트의 기존 데이터 ' + curLen.toLocaleString() + '건이 모두 삭제되고 ' + dataRows.length.toLocaleString() + '건으로 교체됩니다.\n\n계속 진행할까요?')
                    : true;
                if (!ok) return;
            }
        }
        const newObjs = dataRows.map((arr) => {
            const cells = {};
            sh.fields.forEach((f, idx) => {
                cells[f.id] = arr[idx] != null ? String(arr[idx]).trim() : '';
            });
            return { _id: uid('r'), cells };
        });

        if (mode === 'replace') {
            state.rowsCache.set(sh.id, newObjs);
            state.selectedIds.clear();
            state.page = 1;
        } else {
            const cur = getActiveRows();
            cur.push(...newObjs);
        }
        closeModal('modal-import');
        persistRowsNow(sh.id);
        renderTable();
        showToast(newObjs.length.toLocaleString() + '행을 ' + (mode === 'replace' ? '교체' : '추가') + '했습니다.');
    }

    // ========================================================================
    // 내보내기 / 전체 백업·복원
    // ========================================================================
    function getExportRows() {
        const scopeEl = document.querySelector('input[name="export-scope"]:checked');
        const scope = scopeEl ? scopeEl.value : 'filtered';
        return scope === 'all' ? getActiveRows() : getFilteredAndSortedRows();
    }

    function escapeCsvCell(v) {
        const s = String(v == null ? '' : v);
        if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
        return s;
    }

    function exportDelimited(delim, ext) {
        const sh = getActiveSheet();
        if (!sh) return;
        const rows = getExportRows();
        const header = sh.fields.map((f) => delim === ',' ? escapeCsvCell(f.name) : String(f.name).replace(/[\t\r\n]/g, ' ')).join(delim);
        const body = rows.map((r) => sh.fields.map((f) => {
            const val = (r.cells && r.cells[f.id] != null) ? String(r.cells[f.id]) : '';
            return delim === ',' ? escapeCsvCell(val) : val.replace(/[\t\r\n]/g, ' ');
        }).join(delim)).join('\n');
        const content = (ext === 'csv' ? '\uFEFF' : '') + header + (body ? '\n' + body : '');
        downloadText(sanitizeFilename(sh.title || sh.name, 'meta') + '.' + ext, content);
        showToast(rows.length.toLocaleString() + '건을 ' + ext.toUpperCase() + '로 저장했습니다.');
    }

    function exportJson() {
        const sh = getActiveSheet();
        if (!sh) return;
        const rows = getExportRows().map((r) => {
            const obj = {};
            sh.fields.forEach((f) => { obj[f.name] = (r.cells && r.cells[f.id] != null) ? r.cells[f.id] : ''; });
            return obj;
        });
        downloadText(sanitizeFilename(sh.title || sh.name, 'meta') + '.json', JSON.stringify(rows, null, 2));
        showToast(rows.length.toLocaleString() + '건을 JSON으로 저장했습니다.');
    }

    async function exportFullBackup() {
        const sheetsData = {};
        for (const sh of state.sheets) {
            const r = await loadSheetRows(sh.id);
            sheetsData[sh.id] = r;
        }
        const payload = { version: '0.1.0', exportedAt: new Date().toISOString(), activeSheetId: state.activeSheetId, sheets: state.sheets, rowsBySheet: sheetsData };
        downloadText('9_meta_backup_' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(payload));
        showToast('전체 시트 백업 파일을 저장했습니다.');
    }

    async function restoreFullBackup(text) {
        let parsed;
        try { parsed = JSON.parse(text); } catch (err) { showToast('유효한 JSON 백업 파일이 아닙니다.'); return; }
        if (!parsed || !Array.isArray(parsed.sheets) || !parsed.sheets.length) {
            showToast('백업 파일 형식이 올바르지 않습니다.');
            return;
        }
        state.sheets = parsed.sheets;
        state.activeSheetId = state.sheets.some((s) => s.id === parsed.activeSheetId) ? parsed.activeSheetId : state.sheets[0].id;
        state.rowsCache.clear();
        const rowsBySheet = parsed.rowsBySheet && typeof parsed.rowsBySheet === 'object' ? parsed.rowsBySheet : {};
        for (const sh of state.sheets) {
            const arr = Array.isArray(rowsBySheet[sh.id]) ? rowsBySheet[sh.id] : [];
            state.rowsCache.set(sh.id, arr);
            await persistRowsNow(sh.id);
        }
        await persistIndex();
        clearFilterState();
        state.selectedIds.clear();
        closeModal('modal-export');
        renderTable();
        showToast('백업 데이터를 복원했습니다 (' + state.sheets.length + '개 시트).');
    }

    // ========================================================================
    // Footer add / delete
    // ========================================================================
    function addRowsAction() {
        const sh = getActiveSheet();
        if (!sh) return;
        const allRows = getActiveRows();
        if (state.selectedIds.size > 0) {
            const copied = [];
            allRows.forEach((r) => {
                if (state.selectedIds.has(r._id)) {
                    copied.push({ _id: uid('r'), cells: Object.assign({}, r.cells || {}) });
                }
            });
            allRows.push(...copied);
            state.selectedIds.clear();
            persistRowsNow(sh.id);
            const maxPage = Math.max(1, Math.ceil(getFilteredAndSortedRows().length / (sh.pageSize || DEFAULT_PAGE_SIZE)));
            state.page = maxPage;
            renderTable();
            showToast('체크된 ' + copied.length + '건을 복제 추가했습니다.');
        } else {
            const cells = {};
            sh.fields.forEach((f) => { cells[f.id] = ''; });
            const newRow = { _id: uid('r'), cells };
            allRows.push(newRow);
            persistRowsNow(sh.id);
            const maxPage = Math.max(1, Math.ceil(getFilteredAndSortedRows().length / (sh.pageSize || DEFAULT_PAGE_SIZE)));
            state.page = maxPage;
            renderTable();
            const firstCell = $('meta-tbody').querySelector('.meta-cell[data-row-id="' + newRow._id + '"][data-col-idx="0"]');
            if (firstCell) startCellEdit(firstCell);
            showToast('빈 행을 추가했습니다.');
        }
    }

    function deleteCheckedRows() {
        const btn = $('btn-row-delete');
        const lbl = $('row-del-label');
        if (!state.selectedIds.size) {
            showToast('삭제할 행을 체크해 주세요.');
            return;
        }
        if (!btn.classList.contains('confirming')) {
            btn.classList.add('confirming');
            lbl.textContent = '확인(' + state.selectedIds.size + ')?';
            clearTimeout(rowDelConfirmTimer);
            rowDelConfirmTimer = setTimeout(() => {
                btn.classList.remove('confirming');
                lbl.textContent = 'delete';
            }, 2500);
            return;
        }
        clearTimeout(rowDelConfirmTimer);
        btn.classList.remove('confirming');
        lbl.textContent = 'delete';

        const sh = getActiveSheet();
        if (!sh) return;
        const delCount = state.selectedIds.size;
        const remaining = getActiveRows().filter((r) => !state.selectedIds.has(r._id));
        state.rowsCache.set(sh.id, remaining);
        state.selectedIds.clear();
        state.lastCheckedRowIdx = -1;
        persistRowsNow(sh.id);
        renderTable();
        showToast(delCount + '건을 삭제했습니다.');
    }

    // ========================================================================
    // 시트 관리
    // ========================================================================
    async function switchSheet(sheetId) {
        if (sheetId === state.activeSheetId) return;
        if (!state.sheets.some((s) => s.id === sheetId)) return;
        state.activeSheetId = sheetId;
        clearFilterState();
        state.sort = { fieldId: '', dir: 'none' };
        state.selectedIds.clear();
        state.lastCheckedRowIdx = -1;
        await loadSheetRows(sheetId);
        await persistIndex();
        renderTable();
    }

    async function addSheet() {
        const name = sheetTabsUI ? sheetTabsUI.getNextSheetName() : ('시트 ' + (state.sheets.length + 1));
        const sh = makeEmptySheet(name);
        state.sheets.push(sh);
        state.activeSheetId = sh.id;
        state.rowsCache.set(sh.id, []);
        clearFilterState();
        state.sort = { fieldId: '', dir: 'none' };
        state.selectedIds.clear();
        await persistIndex();
        await persistRowsNow(sh.id);
        renderTable();
        showToast("'" + sh.name + "' 시트를 추가했습니다.");
    }

    async function renameSheet(sheetId, newName) {
        const sh = state.sheets.find((s) => s.id === sheetId);
        if (!sh) return;
        sh.name = newName;
        if (!sh.title) sh.title = newName;
        await persistIndex();
        renderHeaderMeta();
        if (sheetTabsUI) sheetTabsUI.renderTabs();
    }

    async function deleteSheetById(sheetId) {
        if (state.sheets.length <= 1) {
            showToast('최소 1개의 시트가 필요합니다.');
            return;
        }
        const idx = state.sheets.findIndex((s) => s.id === sheetId);
        if (idx < 0) return;
        const wasActive = sheetId === state.activeSheetId;
        const removed = state.sheets.splice(idx, 1)[0];
        state.rowsCache.delete(sheetId);
        if (idbReady) { try { await kv.del('rows_' + sheetId); } catch (e) {} }
        if (wasActive) {
            state.activeSheetId = state.sheets[Math.min(idx, state.sheets.length - 1)].id;
            clearFilterState();
            state.sort = { fieldId: '', dir: 'none' };
            state.selectedIds.clear();
            await loadSheetRows(state.activeSheetId);
        }
        await persistIndex();
        renderTable();
        showToast("'" + removed.name + "' 시트가 삭제되었습니다.");
    }

    // ========================================================================
    // 이벤트 바인딩 & 초기화
    // ========================================================================
    $('btn-sheet-meta').addEventListener('click', openSheetMetaModal);
    $('btn-save-sheet-meta').addEventListener('click', saveSheetMeta);
    $('btn-fields').addEventListener('click', openFieldsModal);
    $('btn-field-add').addEventListener('click', () => {
        editingFieldsDraft.push({ id: uid('f'), name: '필드' + (editingFieldsDraft.length + 1), type: 'auto', desc: '' });
        renderFieldsDraft();
    });
    $('btn-save-fields').addEventListener('click', saveFieldsModal);

    $('sel-page-size').addEventListener('change', (e) => {
        const sh = getActiveSheet();
        if (!sh) return;
        sh.pageSize = Math.max(1, Number(e.target.value) || DEFAULT_PAGE_SIZE);
        state.page = 1;
        persistIndex();
        renderTable();
    });

    $('btn-page-prev10').addEventListener('click', () => { state.page = Math.max(1, state.page - 10); renderTable(); });
    $('btn-page-prev').addEventListener('click', () => { state.page = Math.max(1, state.page - 1); renderTable(); });
    $('btn-page-next').addEventListener('click', () => { state.page = state.page + 1; renderTable(); });
    $('btn-page-next10').addEventListener('click', () => { state.page = state.page + 10; renderTable(); });
    $('inp-page-cur').addEventListener('change', (e) => {
        const v = parseInt(e.target.value, 10);
        if (!Number.isNaN(v)) state.page = v;
        renderTable();
    });
    $('inp-page-cur').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const v = parseInt(e.target.value, 10);
            if (!Number.isNaN(v)) state.page = v;
            renderTable();
        }
    });

    $('btn-dup-only').addEventListener('click', () => {
        state.dupOnly = !state.dupOnly;
        state.page = 1;
        renderTable();
        if (state.dupOnly) {
            const dupCnt = computeDuplicateInfo(getActiveRows(), getActiveSheet().fields).dupRowCount;
            showToast(dupCnt > 0 ? ('중복 ' + dupCnt.toLocaleString() + '건을 표시합니다.') : '중복된 행이 없습니다.');
        } else {
            showToast('전체 행 보기로 돌아왔습니다.');
        }
    });
    $('btn-filter-reset').addEventListener('click', () => {
        clearFilterState();
        renderTable();
        showToast('전체 필터를 초기화하고 1페이지로 이동했습니다.');
    });
    $('btn-row-add').addEventListener('click', addRowsAction);
    $('btn-row-delete').addEventListener('click', deleteCheckedRows);

    $('btn-filter-apply').addEventListener('click', applyFilterModal);
    $('btn-filter-modal-clear').addEventListener('click', () => {
        $('inp-filter-expr').value = '';
        applyFilterModal();
    });
    $('inp-filter-expr').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); applyFilterModal(); }
    });

    // 대량 Import 이벤트
    $('btn-import').addEventListener('click', openImportModal);
    $('btn-import-clear').addEventListener('click', () => { importPreviewRows = []; renderImportPreview(); });
    $('chk-import-header').addEventListener('change', renderImportPreview);
    document.querySelectorAll('input[name="import-mode"]').forEach((r) => {
        r.addEventListener('change', syncImportModeUI);
    });
    $('btn-import-apply').addEventListener('click', applyImport);
    $('btn-import-file').addEventListener('click', () => $('import-file-input').click());
    $('import-file-input').addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const { text, encoding } = decodeFileSmart(reader.result);
            const isTsv = /\.tsv$/i.test(file.name) || (text.split(/\r?\n/)[0] || '').includes('\t');
            importPreviewRows = trimTrailingEmptyRows(isTsv ? parseTsv(text) : parseCsv(text));
            renderImportPreview();
            showToast(file.name + ' (' + encoding + ') ' + importPreviewRows.length + '행 로드됨');
        };
        reader.readAsArrayBuffer(file);
        e.target.value = '';
    });
    $('import-grid-wrap').addEventListener('paste', (e) => {
        const text = e.clipboardData ? e.clipboardData.getData('text/plain') : '';
        if (!text) return;
        e.preventDefault();
        const isTsv = text.includes('\t');
        importPreviewRows = trimTrailingEmptyRows(isTsv ? parseTsv(text) : parseCsv(text));
        renderImportPreview();
        showToast('붙여넣기 ' + importPreviewRows.length + '행을 미리보기에 로드했습니다.');
    });

    // 내보내기 / 백업 이벤트
    $('btn-export').addEventListener('click', () => {
        $('exp-filtered-cnt').textContent = String(getFilteredAndSortedRows().length);
        $('exp-all-cnt').textContent = String(getActiveRows().length);
        openModal('modal-export');
    });
    $('btn-exp-csv').addEventListener('click', () => exportDelimited(',', 'csv'));
    $('btn-exp-tsv').addEventListener('click', () => exportDelimited('\t', 'tsv'));
    $('btn-exp-json').addEventListener('click', exportJson);
    $('btn-backup-export').addEventListener('click', exportFullBackup);
    $('btn-backup-import').addEventListener('click', () => $('backup-file-input').click());
    $('backup-file-input').addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => restoreFullBackup(String(reader.result || ''));
        reader.readAsText(file, 'utf-8');
        e.target.value = '';
    });

    // 공통 모달 닫기
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
    });
    ['modal-sheet-meta', 'modal-fields', 'modal-filter', 'modal-import', 'modal-export'].forEach((id) => {
        const m = $(id);
        m.addEventListener('click', (e) => { if (e.target === m) closeModal(id); });
    });
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            ['modal-sheet-meta', 'modal-fields', 'modal-filter', 'modal-import', 'modal-export'].forEach(closeModal);
        }
    });

    initTheme({ storageKey: THEME_KEY });
    bindConfirmReset({
        onConfirm: async () => {
            const sh = getActiveSheet();
            if (!sh) return;
            state.rowsCache.set(sh.id, []);
            clearFilterState();
            state.sort = { fieldId: '', dir: 'none' };
            state.selectedIds.clear();
            await persistRowsNow(sh.id);
            renderTable();
            showToast('현재 시트의 데이터를 초기화했습니다.');
        }
    });

    sheetTabsUI = createSheetTabsUI({
        getSheets: () => state.sheets,
        getActiveId: () => state.activeSheetId,
        deleteSubText: '삭제한 시트의 데이터는 복원할 수 없습니다.',
        getItemSummary: (sh) => {
            const rows = state.rowsCache.get(sh.id);
            const cnt = Array.isArray(rows) ? rows.length : 0;
            return { total: cnt, detail: cnt > 0 ? (cnt.toLocaleString() + '건') : '' };
        },
        onAdd: addSheet,
        onSwitch: switchSheet,
        onRename: renameSheet,
        onDelete: deleteSheetById
    });

    renderFilterGuides();
    initStorage().then(() => renderTable());

    if (typeof globalThis !== 'undefined') {
        globalThis.__meta = {
            state, parseFilterExpr, compareValues, getFilteredAndSortedRows, getPageSlice,
            addRowsAction, openFieldsModal, saveFieldsModal, decodeFileSmart,
            computeAutoFitWidth, clampColWidth, renderTable, computeDuplicateInfo, applyImport,
            getDraft: () => editingFieldsDraft, setDraft: (d) => { editingFieldsDraft = d; }
        };
    }
})();
