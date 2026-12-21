(function () {
    const {
        $, escapeHtml, parseTsv, highlightCode, showToast, copyText,
        downloadText, loadJson, saveJson, initTheme, bindConfirmReset,
        bindFileOpen, createLineGutter, createSheetTabsUI
    } = SPCommon;

    const STORAGE_KEY = 'sqldto_state_v1';
    const THEME_KEY = 'sqldto_theme_v1';
    const DEFAULT_PREFIX = 'CustomerOrder';
    const SCHEMA_COLS = [
        { key: 'tableName', label: 'TABLE_NAME', cls: '' },
        { key: 'columnName', label: 'COLUMN_NAME', cls: '' },
        { key: 'dataType', label: 'DATA_TYPE', cls: '' },
        { key: 'precision', label: 'DATA_PRECISION', cls: 'is-num' },
        { key: 'scale', label: 'DATA_SCALE', cls: 'is-num' },
        { key: 'comment', label: 'COMMENTS', cls: 'is-cmt' }
    ];

    const ORACLE_9I_DICT_QUERY = [
        'SELECT A.TABLE_NAME,',
        '       A.COLUMN_NAME,',
        '       A.DATA_TYPE,',
        '       A.DATA_PRECISION,',
        '       A.DATA_SCALE,',
        '       B.COMMENTS',
        '  FROM USER_TAB_COLUMNS A,',
        '       USER_COL_COMMENTS B',
        ' WHERE A.TABLE_NAME = B.TABLE_NAME(+)',
        '   AND A.COLUMN_NAME = B.COLUMN_NAME(+)',
        "   AND A.TABLE_NAME IN ('TB_CUST', 'TB_ORDER')",
        ' ORDER BY A.TABLE_NAME, A.COLUMN_ID;'
    ].join('\n');

    const SAMPLE_SCHEMA_ROWS = [
        { tableName: 'TB_CUST', columnName: 'CUST_ID', dataType: 'VARCHAR2', precision: '', scale: '', comment: '고객번호' },
        { tableName: 'TB_CUST', columnName: 'CUST_NM', dataType: 'VARCHAR2', precision: '', scale: '', comment: '고객명' },
        { tableName: 'TB_CUST', columnName: 'GRADE_CD', dataType: 'CHAR', precision: '', scale: '', comment: '고객등급코드' },
        { tableName: 'TB_CUST', columnName: 'REG_DT', dataType: 'DATE', precision: '', scale: '', comment: '가입일시' },
        { tableName: 'TB_ORDER', columnName: 'ORD_NO', dataType: 'VARCHAR2', precision: '', scale: '', comment: '주문번호' },
        { tableName: 'TB_ORDER', columnName: 'CUST_ID', dataType: 'VARCHAR2', precision: '', scale: '', comment: '고객번호' },
        { tableName: 'TB_ORDER', columnName: 'ORD_AMT', dataType: 'NUMBER', precision: '15', scale: '0', comment: '주문금액' },
        { tableName: 'TB_ORDER', columnName: 'DISCOUNT_RATE', dataType: 'NUMBER', precision: '5', scale: '2', comment: '할인율' },
        { tableName: 'TB_ORDER', columnName: 'ORD_STAT', dataType: 'VARCHAR2', precision: '', scale: '', comment: '주문상태' },
        { tableName: 'TB_ORDER', columnName: 'ORD_DT', dataType: 'DATE', precision: '', scale: '', comment: '주문일시' }
    ];

    const SAMPLE_DDL = [
        'CREATE TABLE TB_CUST (',
        '    CUST_ID VARCHAR2(20) NOT NULL,',
        '    CUST_NM VARCHAR2(100),',
        '    GRADE_CD CHAR(2),',
        '    REG_DT DATE',
        ');',
        "COMMENT ON COLUMN TB_CUST.CUST_ID IS '고객번호';",
        "COMMENT ON COLUMN TB_CUST.CUST_NM IS '고객명';",
        "COMMENT ON COLUMN TB_CUST.GRADE_CD IS '고객등급코드';",
        "COMMENT ON COLUMN TB_CUST.REG_DT IS '가입일시';",
        '',
        'CREATE TABLE TB_ORDER (',
        '    ORD_NO VARCHAR2(30) NOT NULL,',
        '    CUST_ID VARCHAR2(20),',
        '    ORD_AMT NUMBER(15, 0),',
        '    DISCOUNT_RATE NUMBER(5, 2),',
        '    ORD_STAT VARCHAR2(10),',
        '    ORD_DT DATE',
        ');',
        "COMMENT ON COLUMN TB_ORDER.ORD_NO IS '주문번호';",
        "COMMENT ON COLUMN TB_ORDER.CUST_ID IS '고객번호';",
        "COMMENT ON COLUMN TB_ORDER.ORD_AMT IS '주문금액';",
        "COMMENT ON COLUMN TB_ORDER.DISCOUNT_RATE IS '할인율';",
        "COMMENT ON COLUMN TB_ORDER.ORD_STAT IS '주문상태';",
        "COMMENT ON COLUMN TB_ORDER.ORD_DT IS '주문일시';"
    ].join('\n');

    const SAMPLE_DICT_TSV = [
        'TABLE_NAME\tCOLUMN_NAME\tDATA_TYPE\tDATA_PRECISION\tDATA_SCALE\tCOMMENTS',
        ...SAMPLE_SCHEMA_ROWS.map((r) => [r.tableName, r.columnName, r.dataType, r.precision, r.scale, r.comment].join('\t'))
    ].join('\n');

    const SAMPLE_DICT_JSON = JSON.stringify(
        SAMPLE_SCHEMA_ROWS.map((r) => ({
            TABLE_NAME: r.tableName,
            COLUMN_NAME: r.columnName,
            DATA_TYPE: r.dataType,
            DATA_PRECISION: r.precision ? Number(r.precision) : null,
            DATA_SCALE: r.scale ? Number(r.scale) : null,
            COMMENTS: r.comment
        })),
        null,
        2
    );

    const SAMPLE_QUERIES = {
        paging: [
            '/* Oracle 9i ROWNUM 페이징 + 인라인 뷰 + SELECT * 예제 */',
            'SELECT *',
            '  FROM (',
            '        SELECT ROWNUM AS RNUM,',
            '               A.*',
            '          FROM (',
            '                SELECT O.ORD_NO,',
            '                       O.CUST_ID,',
            '                       C.CUST_NM,',
            '                       NVL(O.ORD_AMT, 0) AS FINAL_AMT,',
            '                       O.DISCOUNT_RATE,',
            "                       DECODE(O.ORD_STAT, '01', '결제완료', '기타') AS STAT_NM,",
            "                       TO_CHAR(O.ORD_DT, 'YYYY-MM-DD') AS ORD_YMD,",
            '                       (SELECT COUNT(*) FROM TB_ORDER X WHERE X.CUST_ID = C.CUST_ID) AS TOT_ORD_CNT',
            '                  FROM TB_ORDER O,',
            '                       TB_CUST C',
            '                 WHERE O.CUST_ID = C.CUST_ID(+)',
            '                   AND O.ORD_STAT = :ordStat',
            "                   AND O.ORD_DT >= TO_DATE(:startDt, 'YYYYMMDD')",
            '                 ORDER BY O.ORD_NO DESC',
            '               ) A',
            '         WHERE ROWNUM <= :endRow',
            '       )',
            ' WHERE RNUM >= :startRow'
        ].join('\n'),
        xml: [
            '<!-- iBatis / MyBatis XML 동적 쿼리 예제 -->',
            '<select id="selectCustomerOrderList" parameterClass="map" resultClass="hashmap">',
            '    SELECT C.CUST_ID,',
            '           C.CUST_NM,',
            '           C.GRADE_CD,',
            '           O.ORD_NO,',
            '           O.ORD_AMT,',
            '           O.ORD_DT',
            '      FROM TB_CUST C,',
            '           TB_ORDER O',
            '     WHERE C.CUST_ID = O.CUST_ID(+)',
            '       AND C.GRADE_CD = #gradeCd#',
            '    <isNotEmpty property="custNm">',
            "       AND C.CUST_NM LIKE '%' || #{custNm:VARCHAR} || '%'",
            '    </isNotEmpty>',
            '    <if test="minAmt != null">',
            '       AND O.ORD_AMT >= #{minAmt, jdbcType=NUMERIC}',
            '    </if>',
            '       AND O.ORD_STAT = ?',
            '</select>'
        ].join('\n'),
        insert: [
            '/* Oracle 9i INSERT 구문 (컬럼 목록과 VALUES 바인딩 1:1 매핑) */',
            'INSERT INTO TB_ORDER (',
            '    ORD_NO,',
            '    CUST_ID,',
            '    ORD_AMT,',
            '    DISCOUNT_RATE,',
            '    ORD_STAT,',
            '    ORD_DT',
            ') VALUES (',
            '    :ordNo,',
            '    #{custId},',
            '    #ordAmt#,',
            '    ?,',
            "    '01',",
            '    SYSDATE',
            ')'
        ].join('\n'),
        update: [
            '/* Oracle 9i UPDATE 구문 (SET 절 + WHERE 절 스키마 타입 추론) */',
            '<update id="updateOrderStatus">',
            '    UPDATE TB_ORDER O',
            '       SET O.ORD_AMT = #{ordAmt},',
            '           O.DISCOUNT_RATE = :discountRate,',
            '           O.ORD_STAT = #ordStat#,',
            '           O.ORD_DT = SYSDATE',
            '     WHERE O.ORD_NO = #{ordNo}',
            '       AND O.CUST_ID = ?',
            '</update>'
        ].join('\n'),
        delete: [
            '/* Oracle 9i DELETE 구문 (WHERE 절 및 서브쿼리 조건 추론) */',
            'DELETE FROM TB_ORDER O',
            ' WHERE O.ORD_NO = :ordNo',
            '   AND O.ORD_STAT = #{ordStat}',
            '   AND O.CUST_ID IN (',
            '       SELECT C.CUST_ID',
            '         FROM TB_CUST C',
            '        WHERE C.GRADE_CD = ?',
            '   )'
        ].join('\n')
    };

    // ========================================================================
    // 상태 관리 (camelCase ON, Lombok OFF, DATE -> String 고정)
    // ========================================================================
    function makeSheet(name, sql, dtoPrefix) {
        return {
            id: 'sh_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7),
            name: name || '시트 1',
            sql: typeof sql === 'string' ? sql : '',
            dtoPrefix: typeof dtoPrefix === 'string' && dtoPrefix.trim() ? dtoPrefix.trim() : DEFAULT_PREFIX
        };
    }

    function emptySchemaRow() {
        return { tableName: '', columnName: '', dataType: 'VARCHAR2', precision: '', scale: '', comment: '' };
    }

    function cloneRows(rows) {
        return (rows || []).map((r) => ({
            tableName: String(r.tableName || ''),
            columnName: String(r.columnName || ''),
            dataType: String(r.dataType || ''),
            precision: r.precision == null ? '' : String(r.precision),
            scale: r.scale == null ? '' : String(r.scale),
            comment: String(r.comment || '')
        }));
    }

    const firstSheet = makeSheet('시트 1', SAMPLE_QUERIES.paging, DEFAULT_PREFIX);
    const state = {
        schemaRows: cloneRows(SAMPLE_SCHEMA_ROWS),
        sheets: [firstSheet],
        activeSheetId: firstSheet.id,
        view: { schema: false, sql: true, dto: true },
        weights: { schema: 0.9, sql: 1.05, dto: 1.0 }
    };

    let lastInDtoCode = '';
    let lastOutDtoCode = '';
    let saveTimer = null;
    let sheetTabsUI = null;

    function getActiveSheet() {
        if (!Array.isArray(state.sheets) || !state.sheets.length) {
            const sh = makeSheet('시트 1', '', DEFAULT_PREFIX);
            state.sheets = [sh];
            state.activeSheetId = sh.id;
        }
        return state.sheets.find((s) => s.id === state.activeSheetId) || state.sheets[0];
    }

    function serializeState() {
        return {
            schemaRows: state.schemaRows,
            sheets: state.sheets,
            activeSheetId: state.activeSheetId,
            view: state.view,
            weights: state.weights
        };
    }

    function saveNow() {
        clearTimeout(saveTimer);
        saveJson(STORAGE_KEY, serializeState());
    }

    function scheduleSave() {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(saveNow, 350);
    }

    function loadState() {
        const saved = loadJson(STORAGE_KEY, null);
        if (!saved || typeof saved !== 'object') return;
        if (Array.isArray(saved.schemaRows)) {
            state.schemaRows = cloneRows(saved.schemaRows);
        }
        if (Array.isArray(saved.sheets) && saved.sheets.length) {
            state.sheets = saved.sheets.map((s, i) => {
                const nm = s && String(s.name || '').trim() ? String(s.name).trim() : ('시트 ' + (i + 1));
                const sh = makeSheet(nm, s && s.sql, s && s.dtoPrefix);
                if (s && s.id) sh.id = String(s.id);
                return sh;
            });
            state.activeSheetId = state.sheets.some((s) => s.id === saved.activeSheetId)
                ? saved.activeSheetId
                : state.sheets[0].id;
        }
        if (saved.view && typeof saved.view === 'object') {
            state.view.schema = Boolean(saved.view.schema);
            state.view.sql = saved.view.sql !== false;
            state.view.dto = saved.view.dto !== false;
            if (!state.view.schema && !state.view.sql && !state.view.dto) {
                state.view.sql = true;
                state.view.dto = true;
            }
        }
        if (saved.weights && typeof saved.weights === 'object') {
            ['schema', 'sql', 'dto'].forEach((k) => {
                const v = Number(saved.weights[k]);
                if (Number.isFinite(v) && v >= 0.25 && v <= 5) state.weights[k] = v;
            });
        }
    }

    // ========================================================================
    // 스키마 변환 / 파싱 (DDL + USER_TAB_COLUMNS TSV/CSV/파이프/JSON)
    // ========================================================================
    function stripComments(sql) {
        let out = '';
        let inString = false;
        for (let i = 0; i < sql.length; i++) {
            const ch = sql[i];
            const next = sql[i + 1];
            if (!inString && ch === "'") {
                inString = true;
                out += ch;
            } else if (inString && ch === "'") {
                if (next === "'") { out += "''"; i++; }
                else { inString = false; out += ch; }
            } else if (!inString && ch === '-' && next === '-') {
                while (i < sql.length && sql[i] !== '\n') i++;
                out += '\n';
            } else if (!inString && ch === '/' && next === '*') {
                i += 2;
                while (i < sql.length && !(sql[i] === '*' && sql[i + 1] === '/')) i++;
                i++;
                out += ' ';
            } else {
                out += ch;
            }
        }
        return out;
    }

    function splitTopLevel(str, delimiter) {
        const delim = delimiter || ',';
        const result = [];
        let depth = 0;
        let inString = false;
        let start = 0;
        for (let i = 0; i < str.length; i++) {
            const ch = str[i];
            if (ch === "'") {
                if (inString && str[i + 1] === "'") { i++; continue; }
                inString = !inString;
            } else if (!inString) {
                if (ch === '(') depth++;
                else if (ch === ')') depth = Math.max(0, depth - 1);
                else if (depth === 0 && str.slice(i, i + delim.length) === delim) {
                    result.push(str.slice(start, i));
                    start = i + delim.length;
                    i += delim.length - 1;
                }
            }
        }
        result.push(str.slice(start));
        return result;
    }

    function rowsToSchemaMap(rows) {
        const schema = {};
        for (const r of (rows || [])) {
            const tName = String(r.tableName || '').trim().toUpperCase();
            const cName = String(r.columnName || '').trim().toUpperCase();
            if (!tName || !cName) continue;
            const dType = String(r.dataType || 'VARCHAR2').trim().toUpperCase() || 'VARCHAR2';
            const precStr = String(r.precision == null ? '' : r.precision).trim();
            const scaleStr = String(r.scale == null ? '' : r.scale).trim();
            const precision = precStr !== '' && !isNaN(Number(precStr)) ? parseInt(precStr, 10) : null;
            const scale = scaleStr !== '' && !isNaN(Number(scaleStr)) ? parseInt(scaleStr, 10) : 0;
            const comment = String(r.comment || '').trim();
            if (!schema[tName]) schema[tName] = { columns: {}, order: [] };
            if (!schema[tName].columns[cName]) schema[tName].order.push(cName);
            schema[tName].columns[cName] = { name: cName, dbType: dType, precision, scale, comment };
        }
        return schema;
    }

    function parseDDLToRows(ddlText) {
        const cleanDDL = stripComments(String(ddlText || ''));
        const rows = [];
        const byKey = new Map();
        const tableRegex = /CREATE\s+TABLE\s+(?:[A-Z0-9_]+\.)?([A-Z0-9_$#]+)\s*\(/gi;
        let match;
        while ((match = tableRegex.exec(cleanDDL)) !== null) {
            const tableName = match[1].toUpperCase();
            const openIdx = match.index + match[0].length - 1;
            const paren = extractBalancedParen(cleanDDL, openIdx);
            if (!paren) continue;
            tableRegex.lastIndex = paren.endIdx + 1;
            const cols = splitTopLevel(paren.content, ',');
            for (const colDef of cols) {
                const trimmed = colDef.trim();
                if (!trimmed || /^(CONSTRAINT|PRIMARY|FOREIGN|UNIQUE|CHECK)\b/i.test(trimmed)) continue;
                const colMatch = trimmed.match(/^([A-Z0-9_$#]+)\s+([A-Z0-9_]+)(?:\s*\(\s*(\d+)(?:\s*,\s*(\d+))?\s*\))?/i);
                if (!colMatch) continue;
                const row = {
                    tableName,
                    columnName: colMatch[1].toUpperCase(),
                    dataType: colMatch[2].toUpperCase(),
                    precision: colMatch[3] || '',
                    scale: colMatch[4] || '',
                    comment: ''
                };
                const key = row.tableName + '.' + row.columnName;
                if (!byKey.has(key)) {
                    byKey.set(key, row);
                    rows.push(row);
                }
            }
        }
        const commentRegex = /COMMENT\s+ON\s+COLUMN\s+(?:[A-Z0-9_]+\.)?([A-Z0-9_$#]+)\.([A-Z0-9_$#]+)\s+IS\s+'((?:''|[^'])*)'/gi;
        while ((match = commentRegex.exec(cleanDDL)) !== null) {
            const key = match[1].toUpperCase() + '.' + match[2].toUpperCase();
            const row = byKey.get(key);
            if (row) row.comment = match[3].replace(/''/g, "'");
        }
        return rows;
    }

    function parseDictToRows(rawText) {
        const trimmed = String(rawText || '').trim();
        if (!trimmed) return [];
        if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
            try {
                const parsed = JSON.parse(trimmed);
                const list = Array.isArray(parsed) ? parsed : (parsed.rows || parsed.data || []);
                return list.map((row) => ({
                    tableName: String(row.TABLE_NAME || row.table_name || row.tableName || '').trim().toUpperCase(),
                    columnName: String(row.COLUMN_NAME || row.column_name || row.columnName || '').trim().toUpperCase(),
                    dataType: String(row.DATA_TYPE || row.data_type || row.dataType || 'VARCHAR2').trim().toUpperCase(),
                    precision: row.DATA_PRECISION ?? row.data_precision ?? row.precision ?? '',
                    scale: row.DATA_SCALE ?? row.data_scale ?? row.scale ?? '',
                    comment: String(row.COMMENTS || row.comments || row.comment || '').trim()
                })).filter((r) => r.tableName && r.columnName).map((r) => ({
                    ...r,
                    precision: r.precision === null ? '' : String(r.precision),
                    scale: r.scale === null ? '' : String(r.scale)
                }));
            } catch (e) {
                // fall through to delimited
            }
        }

        const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (!lines.length) return [];
        let sep = '\t';
        if (lines[0].includes('\t')) sep = '\t';
        else if (lines[0].includes('|')) sep = '|';
        else if (lines[0].includes(',')) sep = ',';

        const rows = [];
        for (let i = 0; i < lines.length; i++) {
            if (/^[-\s|+]+$/.test(lines[i])) continue;
            const cols = lines[i].split(sep).map((c) => c.trim().replace(/^["']|["']$/g, ''));
            if (cols.length < 3) continue;
            if (i === 0 && cols[0].toUpperCase() === 'TABLE_NAME') continue;
            const tableName = cols[0].toUpperCase();
            const columnName = cols[1].toUpperCase();
            if (!tableName || !columnName) continue;
            rows.push({
                tableName,
                columnName,
                dataType: (cols[2] || 'VARCHAR2').toUpperCase(),
                precision: cols[3] && !isNaN(Number(cols[3])) ? String(parseInt(cols[3], 10)) : '',
                scale: cols[4] && !isNaN(Number(cols[4])) ? String(parseInt(cols[4], 10)) : '',
                comment: cols[5] || ''
            });
        }
        return rows;
    }

    function mergeSchemaRows(existing, incoming) {
        const result = cloneRows(existing).filter((r) => r.tableName.trim() || r.columnName.trim());
        const idxMap = new Map();
        result.forEach((r, i) => {
            const k = r.tableName.trim().toUpperCase() + '.' + r.columnName.trim().toUpperCase();
            if (k !== '.') idxMap.set(k, i);
        });
        for (const r of incoming) {
            const k = r.tableName.trim().toUpperCase() + '.' + r.columnName.trim().toUpperCase();
            if (idxMap.has(k)) {
                result[idxMap.get(k)] = { ...r };
            } else {
                idxMap.set(k, result.length);
                result.push({ ...r });
            }
        }
        return result;
    }

    // ========================================================================
    // 경량 Oracle SQL 줄맞춤 (주석·문자열·XML 태그 보존)
    // ========================================================================
    function formatSqlBasic(raw) {
        const src = String(raw || '').trim();
        if (!src) return '';
        const tokenRe = /(--[^\r\n]*|\/\*[\s\S]*?\*\/|<!\[CDATA\[[\s\S]*?\]\]>|<\/?[a-zA-Z0-9_:-]+(?:\s+[^>]*)?>|'(?:''|[^'])*'|\(\+\)|#\{[^}]*\}|#[^#\s]+#|:[A-Za-z_][A-Za-z0-9_$#]*|[(),;]|[^\s(),;'":#<>/\-]+|[<>!=:+\-*/|]+)/g;
        const rawTokens = src.match(tokenRe);
        if (!rawTokens || !rawTokens.length) return src;

        const MAJOR_KW = new Set([
            'SELECT', 'FROM', 'WHERE', 'VALUES', 'SET', 'HAVING', 'UNION', 'MINUS', 'INTERSECT'
        ]);
        const TWO_WORD_MAJOR = {
            GROUP: 'BY', ORDER: 'BY', START: 'WITH', CONNECT: 'BY', INSERT: 'INTO', DELETE: 'FROM',
            LEFT: 'JOIN', RIGHT: 'JOIN', FULL: 'JOIN', INNER: 'JOIN', CROSS: 'JOIN'
        };
        const out = [];
        let line = '';
        let depth = 0;
        const indent = () => '    '.repeat(Math.max(0, depth));
        const flush = () => {
            const t = line.replace(/[ \t]+$/g, '');
            if (t.length) out.push(t);
            line = '';
        };

        for (let i = 0; i < rawTokens.length; i++) {
            const tok = rawTokens[i];
            const up = tok.toUpperCase();
            const next = rawTokens[i + 1] || '';
            const nextUp = next.toUpperCase();

            // XML 태그 / 주석 단독 라인 처리
            if (/^<!--[\s\S]*-->$/.test(tok) || /^<\/?[a-zA-Z]/.test(tok) || /^\/\*[\s\S]*\*\/$/.test(tok)) {
                flush();
                out.push(indent() + tok);
                continue;
            }
            if (tok.startsWith('--')) {
                line = (line ? line + ' ' : indent()) + tok;
                flush();
                continue;
            }

            if (tok === '(') {
                line = (line ? line + ' ' : indent()) + '(';
                // 간단한 함수 괄호(길이 짧고 내부 SELECT 없음)는 인라인 유지
                let closeIdx = -1;
                let d = 1;
                let hasSelect = false;
                let charLen = 0;
                for (let k = i + 1; k < rawTokens.length; k++) {
                    const kt = rawTokens[k];
                    charLen += kt.length + 1;
                    if (kt === '(') d++;
                    else if (kt === ')') { d--; if (d === 0) { closeIdx = k; break; } }
                    else if (d === 1 && kt.toUpperCase() === 'SELECT') hasSelect = true;
                }
                if (closeIdx > 0 && !hasSelect && charLen <= 48) {
                    let inner = '';
                    for (let k = i + 1; k < closeIdx; k++) {
                        const kt = rawTokens[k];
                        inner += (inner === '' || kt === ',' ? '' : ' ') + kt;
                    }
                    line += inner + ')';
                    i = closeIdx;
                } else {
                    flush();
                    depth++;
                }
                continue;
            }
            if (tok === ')') {
                flush();
                depth = Math.max(0, depth - 1);
                line = indent() + ')';
                continue;
            }
            if (tok === ',') {
                line = line.replace(/[ \t]+$/g, '') + ',';
                flush();
                line = indent() + '    ';
                continue;
            }
            if (tok === ';') {
                line = line.replace(/[ \t]+$/g, '') + ';';
                flush();
                continue;
            }

            // 2단어 주요 절 (GROUP BY, ORDER BY, INSERT INTO, DELETE FROM, LEFT JOIN ...)
            if (TWO_WORD_MAJOR[up] && nextUp === TWO_WORD_MAJOR[up]) {
                flush();
                line = indent() + up + ' ' + nextUp;
                i++;
                continue;
            }
            if (up === 'LEFT' || up === 'RIGHT' || up === 'FULL') {
                const thirdUp = (rawTokens[i + 2] || '').toUpperCase();
                if (nextUp === 'OUTER' && thirdUp === 'JOIN') {
                    flush();
                    line = indent() + up + ' OUTER JOIN';
                    i += 2;
                    continue;
                }
            }
            if (MAJOR_KW.has(up) || up === 'UPDATE' || up === 'JOIN') {
                flush();
                line = indent() + up;
                continue;
            }
            if (up === 'AND' || up === 'OR') {
                flush();
                line = indent() + '  ' + up;
                continue;
            }

            const noSpaceBefore = tok === '(+)' || tok === '.' || line.endsWith('.') || line.endsWith('(');
            line += (!line || noSpaceBefore ? (line ? '' : indent()) : ' ') + tok;
        }
        flush();
        return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    }

    // ========================================================================
    // SQL / XML 분석기 (reference.html 이식, DATE->String / camelCase / no Lombok 고정)
    // ========================================================================
    function preprocessSQL(raw) {
        let text = String(raw || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1');
        text = stripComments(text);
        text = text.replace(/<\/?[a-zA-Z0-9_:-]+(?:\s+[^>]*)?>/g, ' ');
        return text.trim().replace(/;$/, '').trim();
    }

    function detectStatementType(cleanSql) {
        const upper = cleanSql.trim().toUpperCase();
        if (upper.startsWith('INSERT')) return 'INSERT';
        if (upper.startsWith('UPDATE')) return 'UPDATE';
        if (upper.startsWith('DELETE')) return 'DELETE';
        if (upper.startsWith('MERGE')) return 'MERGE';
        return 'SELECT';
    }

    function findTopLevelKeyword(sql, keyword, startIndex) {
        let depth = 0;
        let inString = false;
        const upper = sql.toUpperCase();
        const kwLen = keyword.length;
        for (let i = startIndex || 0; i < sql.length; i++) {
            const ch = sql[i];
            if (ch === "'") { inString = !inString; continue; }
            if (inString) continue;
            if (ch === '(') { depth++; continue; }
            if (ch === ')') { depth = Math.max(0, depth - 1); continue; }
            if (depth === 0 && upper.startsWith(keyword, i)) {
                const prev = i > 0 ? upper[i - 1] : ' ';
                const next = i + kwLen < upper.length ? upper[i + kwLen] : ' ';
                if (!/[A-Z0-9_$#]/.test(prev) && !/[A-Z0-9_$#]/.test(next)) return i;
            }
        }
        return -1;
    }

    function extractBalancedParen(str, openIdx) {
        let depth = 0;
        let inString = false;
        for (let i = openIdx; i < str.length; i++) {
            const ch = str[i];
            if (ch === "'") inString = !inString;
            else if (!inString) {
                if (ch === '(') depth++;
                else if (ch === ')') {
                    depth--;
                    if (depth === 0) return { content: str.slice(openIdx + 1, i), endIdx: i };
                }
            }
        }
        return null;
    }

    function mapOracleToJava(meta) {
        if (!meta) return 'String';
        if (meta.dbType === 'RESOLVED') return meta.resolvedJavaType;
        const t = meta.dbType;
        if (t.includes('CHAR') || t.includes('CLOB') || t === 'ROWID') return 'String';
        // 고정 규칙: DATE / TIMESTAMP -> String
        if (t === 'DATE' || t.includes('TIMESTAMP')) return 'String';
        if (t === 'NUMBER' || t === 'INTEGER' || t === 'FLOAT') {
            if (meta.scale && meta.scale > 0) return 'BigDecimal';
            if (!meta.precision) return 'BigDecimal';
            if (meta.precision <= 9) return 'Integer';
            if (meta.precision <= 18) return 'Long';
            return 'BigDecimal';
        }
        return 'String';
    }

    function lookupColumnMeta(tblAlias, colName, aliasMap, schema) {
        if (tblAlias && aliasMap[tblAlias]) {
            const src = aliasMap[tblAlias];
            if (src.type === 'TABLE' && schema[src.tableName]) {
                return schema[src.tableName].columns[colName] || null;
            }
            if (src.type === 'INLINE_VIEW') {
                const found = src.columns.find((c) => c.name.toUpperCase() === colName);
                if (found) return { dbType: 'RESOLVED', resolvedJavaType: found.javaType, comment: found.comment };
            }
        }
        for (const src of Object.values(aliasMap)) {
            if (src.type === 'TABLE' && schema[src.tableName] && schema[src.tableName].columns[colName]) {
                return schema[src.tableName].columns[colName];
            }
            if (src.type === 'INLINE_VIEW') {
                const found = src.columns.find((c) => c.name.toUpperCase() === colName);
                if (found) return { dbType: 'RESOLVED', resolvedJavaType: found.javaType, comment: found.comment };
            }
        }
        return null;
    }

    function parseFromClause(fromClause, schema) {
        const aliasMap = {};
        const normalized = fromClause.replace(/\b(?:LEFT|RIGHT|FULL|INNER|CROSS)?\s*(?:OUTER\s+)?JOIN\b/gi, ',');
        const parts = splitTopLevel(normalized, ',');
        for (let part of parts) {
            const onIdx = findTopLevelKeyword(part, 'ON', 0);
            if (onIdx !== -1) part = part.slice(0, onIdx);
            part = part.trim();
            if (!part) continue;
            if (part.startsWith('(')) {
                const paren = extractBalancedParen(part, 0);
                if (paren) {
                    const rest = part.slice(paren.endIdx + 1).trim().replace(/^AS\s+/i, '').trim();
                    const alias = (rest.split(/\s+/)[0] || ('SUB_' + (Object.keys(aliasMap).length + 1))).toUpperCase();
                    const subResult = analyzeSelectQuery(paren.content, schema);
                    aliasMap[alias] = { type: 'INLINE_VIEW', columns: subResult.columns };
                }
            } else {
                const tokens = part.replace(/\bAS\b/gi, ' ').trim().split(/\s+/);
                const rawTable = tokens[0].toUpperCase();
                const tableName = rawTable.includes('.') ? rawTable.split('.')[1] : rawTable;
                const alias = (tokens[1] || tableName).toUpperCase();
                aliasMap[alias] = { type: 'TABLE', tableName };
            }
        }
        return aliasMap;
    }

    function extractExprAndAlias(item) {
        const trimmed = item.trim();
        let depth = 0;
        let inString = false;
        let lastSpaceIdx = -1;
        for (let i = 0; i < trimmed.length; i++) {
            const ch = trimmed[i];
            if (ch === "'") inString = !inString;
            else if (!inString) {
                if (ch === '(') depth++;
                else if (ch === ')') depth = Math.max(0, depth - 1);
                else if (depth === 0 && /\s/.test(ch)) lastSpaceIdx = i;
            }
        }
        if (lastSpaceIdx !== -1) {
            const candidateAlias = trimmed.slice(lastSpaceIdx + 1).trim().replace(/^"|"$/g, '');
            const beforeAlias = trimmed.slice(0, lastSpaceIdx).trim();
            if (/^[A-Z_][A-Z0-9_$#]*$/i.test(candidateAlias) && !/[+\-*/|=<>!]$/.test(beforeAlias)) {
                return { expr: beforeAlias.replace(/\s+AS$/i, '').trim(), alias: candidateAlias };
            }
        }
        return { expr: trimmed, alias: null };
    }

    function inferExpressionType(expr, alias, aliasMap, schema) {
        const upperExpr = expr.toUpperCase().trim();
        if (upperExpr === 'ROWNUM' || upperExpr === 'LEVEL') {
            return { name: alias || upperExpr, javaType: 'Integer', comment: '의사 컬럼' };
        }
        const simpleColMatch = expr.match(/^(?:([A-Z0-9_$#]+)\.)?([A-Z0-9_$#]+)$/i);
        if (simpleColMatch) {
            const tblAlias = simpleColMatch[1] ? simpleColMatch[1].toUpperCase() : null;
            const colName = simpleColMatch[2].toUpperCase();
            const meta = lookupColumnMeta(tblAlias, colName, aliasMap, schema);
            return {
                name: alias || colName,
                javaType: meta ? mapOracleToJava(meta) : 'String',
                comment: meta ? meta.comment : ''
            };
        }
        const finalName = alias || 'COL_EXPR';
        if (/^(COUNT|SUM)\s*\(/i.test(upperExpr)) return { name: finalName, javaType: 'Long', comment: '집계 함수' };
        if (/^(AVG|ROUND|TRUNC)\s*\(/i.test(upperExpr)) return { name: finalName, javaType: 'BigDecimal', comment: '수치 함수' };
        if (/^(TO_CHAR|SUBSTR|TRIM|LTRIM|RTRIM|CONCAT|REPLACE|LPAD|RPAD)\s*\(/i.test(upperExpr) || upperExpr.includes('||')) {
            return { name: finalName, javaType: 'String', comment: '문자열 식' };
        }
        if (/^TO_DATE\s*\(/i.test(upperExpr) || upperExpr === 'SYSDATE') {
            return { name: finalName, javaType: 'String', comment: '날짜 식' };
        }
        const nvlMatch = expr.match(/^NVL\s*\(\s*(?:([A-Z0-9_$#]+)\.)?([A-Z0-9_$#]+)\s*,/i);
        if (nvlMatch) {
            const meta = lookupColumnMeta(nvlMatch[1] ? nvlMatch[1].toUpperCase() : null, nvlMatch[2].toUpperCase(), aliasMap, schema);
            if (meta) return { name: finalName, javaType: mapOracleToJava(meta), comment: meta.comment };
        }
        return { name: finalName, javaType: 'String', comment: '표현식/함수' };
    }

    function analyzeSelectQuery(sql, schema) {
        const trimmed = sql.trim().replace(/;$/, '').trim();
        const selectIdx = findTopLevelKeyword(trimmed, 'SELECT', 0);
        if (selectIdx === -1) return { columns: [], aliasMap: {} };
        const fromIdx = findTopLevelKeyword(trimmed, 'FROM', selectIdx + 6);
        if (fromIdx === -1) return { columns: [], aliasMap: {} };

        const selectClause = trimmed.slice(selectIdx + 6, fromIdx).trim();
        const endKeywords = ['WHERE', 'GROUP', 'HAVING', 'ORDER', 'UNION', 'MINUS', 'INTERSECT', 'CONNECT', 'START'];
        let fromEndIdx = trimmed.length;
        for (const kw of endKeywords) {
            const idx = findTopLevelKeyword(trimmed, kw, fromIdx + 4);
            if (idx !== -1 && idx < fromEndIdx) fromEndIdx = idx;
        }
        const fromClause = trimmed.slice(fromIdx + 4, fromEndIdx).trim();
        const aliasMap = parseFromClause(fromClause, schema);
        const rawItems = splitTopLevel(selectClause, ',');
        const resolvedColumns = [];

        for (const rawItem of rawItems) {
            const item = rawItem.trim();
            if (!item) continue;
            if (item === '*') {
                for (const src of Object.values(aliasMap)) {
                    if (src.type === 'TABLE' && schema[src.tableName]) {
                        for (const cName of schema[src.tableName].order) {
                            const meta = schema[src.tableName].columns[cName];
                            resolvedColumns.push({ name: cName, javaType: mapOracleToJava(meta), comment: meta.comment });
                        }
                    } else if (src.type === 'INLINE_VIEW') {
                        resolvedColumns.push(...src.columns);
                    }
                }
                continue;
            }
            const starAliasMatch = item.match(/^([A-Z0-9_$#]+)\.\*$/i);
            if (starAliasMatch) {
                const src = aliasMap[starAliasMatch[1].toUpperCase()];
                if (src) {
                    if (src.type === 'TABLE' && schema[src.tableName]) {
                        for (const cName of schema[src.tableName].order) {
                            const meta = schema[src.tableName].columns[cName];
                            resolvedColumns.push({ name: cName, javaType: mapOracleToJava(meta), comment: meta.comment });
                        }
                    } else if (src.type === 'INLINE_VIEW') {
                        resolvedColumns.push(...src.columns);
                    }
                }
                continue;
            }
            const { expr, alias } = extractExprAndAlias(item);
            resolvedColumns.push(inferExpressionType(expr, alias, aliasMap, schema));
        }
        return { columns: resolvedColumns, aliasMap };
    }

    function extractInParams(cleanSql, rootAliasMap, schema) {
        const params = [];
        const seen = new Set();
        let qIndex = 1;
        const mergedAliasMap = { ...rootAliasMap };
        const subFromRegex = /\bFROM\s+([A-Z0-9_.,\s()]+?)(?:\bWHERE\b|\bGROUP\b|\bORDER\b|\)|$)/gi;
        let fMatch;
        while ((fMatch = subFromRegex.exec(cleanSql)) !== null) {
            try { Object.assign(mergedAliasMap, parseFromClause(fMatch[1], schema)); } catch (e) {}
        }

        const noStringSql = cleanSql.replace(/'(?:''|[^'])*'/g, "''");
        const tokenRegex = /#\{([^}:,\s]+)(?:[^}]*)\}|#([^#:\s]+)#|(?<!:):([a-zA-Z_][a-zA-Z0-9_$#]*)|(\?)/g;
        let match;
        while ((match = tokenRegex.exec(noStringSql)) !== null) {
            let rawName = match[1] || match[2] || match[3];
            const isQuestion = Boolean(match[4]);
            const beforeText = noStringSql.slice(Math.max(0, match.index - 85), match.index);
            const colContext = beforeText.match(/(?:([A-Z0-9_$#]+)\.)?([A-Z0-9_$#]+)\s*(?:=|!=|<>|>=|<=|>|<|LIKE|IN\s*\()\s*(?:[A-Z0-9_]+\s*\()?\s*$/i);
            let inferredMeta = null;
            if (colContext) {
                inferredMeta = lookupColumnMeta(colContext[1] ? colContext[1].toUpperCase() : null, colContext[2].toUpperCase(), mergedAliasMap, schema);
                if (isQuestion) rawName = colContext[2].toUpperCase();
            }
            if (isQuestion && !rawName) rawName = 'param' + (qIndex++);
            else if (isQuestion) qIndex++;
            const key = rawName.toUpperCase();
            if (!seen.has(key)) {
                seen.add(key);
                params.push({
                    name: rawName,
                    javaType: inferredMeta ? mapOracleToJava(inferredMeta) : 'String',
                    comment: inferredMeta && inferredMeta.comment ? inferredMeta.comment : '입력 파라미터'
                });
            }
        }
        return params;
    }

    function analyzeInsertQuery(sql, schema) {
        const insertMatch = sql.match(/^INSERT\s+INTO\s+(?:[A-Z0-9_]+\.)?([A-Z0-9_$#]+)/i);
        const tableName = insertMatch ? insertMatch[1].toUpperCase() : null;
        const aliasMap = tableName ? { [tableName]: { type: 'TABLE', tableName } } : {};
        let targetCols = [];
        const afterTableIdx = insertMatch ? insertMatch[0].length : 6;
        const valuesIdx = findTopLevelKeyword(sql, 'VALUES', afterTableIdx);
        const selectIdx = findTopLevelKeyword(sql, 'SELECT', afterTableIdx);
        const firstParenIdx = sql.indexOf('(', afterTableIdx);

        if (firstParenIdx !== -1 && (valuesIdx === -1 || firstParenIdx < valuesIdx) && (selectIdx === -1 || firstParenIdx < selectIdx)) {
            const paren = extractBalancedParen(sql, firstParenIdx);
            if (paren) {
                targetCols = splitTopLevel(paren.content, ',').map((c) => {
                    const clean = c.trim().toUpperCase();
                    return clean.includes('.') ? clean.split('.')[1] : clean;
                });
            }
        } else if (tableName && schema[tableName]) {
            targetCols = [...schema[tableName].order];
        }

        if (valuesIdx !== -1) {
            const valParenIdx = sql.indexOf('(', valuesIdx);
            const valParen = valParenIdx !== -1 ? extractBalancedParen(sql, valParenIdx) : null;
            if (valParen) {
                const valueExprs = splitTopLevel(valParen.content, ',');
                const inParams = [];
                const seen = new Set();
                let qIndex = 1;
                valueExprs.forEach((expr, idx) => {
                    const mappedColName = targetCols[idx] || null;
                    const meta = (mappedColName && tableName) ? lookupColumnMeta(tableName, mappedColName, aliasMap, schema) : null;
                    const tokenRegex = /#\{([^}:,\s]+)(?:[^}]*)\}|#([^#:\s]+)#|(?<!:):([a-zA-Z_][a-zA-Z0-9_$#]*)|(\?)/g;
                    let m;
                    while ((m = tokenRegex.exec(expr)) !== null) {
                        let rawName = m[1] || m[2] || m[3];
                        if (m[4]) { rawName = mappedColName || ('param' + qIndex); qIndex++; }
                        const key = rawName.toUpperCase();
                        if (!seen.has(key)) {
                            seen.add(key);
                            inParams.push({
                                name: rawName,
                                javaType: meta ? mapOracleToJava(meta) : 'String',
                                comment: meta && meta.comment ? meta.comment : (mappedColName ? mappedColName + ' 입력값' : '입력 파라미터')
                            });
                        }
                    }
                });
                return { stmtType: 'INSERT', inParams, outColumns: [] };
            }
        }
        return { stmtType: 'INSERT', inParams: extractInParams(sql, aliasMap, schema), outColumns: [] };
    }

    function analyzeUpdateQuery(sql, schema) {
        const updateMatch = sql.match(/^UPDATE\s+(?:[A-Z0-9_]+\.)?([A-Z0-9_$#]+)(?:\s+(?:AS\s+)?([A-Z0-9_$#]+))?/i);
        const aliasMap = {};
        if (updateMatch) {
            const tableName = updateMatch[1].toUpperCase();
            const aliasCand = updateMatch[2] ? updateMatch[2].toUpperCase() : tableName;
            const alias = aliasCand === 'SET' ? tableName : aliasCand;
            aliasMap[alias] = { type: 'TABLE', tableName };
            if (alias !== tableName) aliasMap[tableName] = { type: 'TABLE', tableName };
        }
        return { stmtType: 'UPDATE', inParams: extractInParams(sql, aliasMap, schema), outColumns: [] };
    }

    function analyzeDeleteQuery(sql, schema) {
        const deleteMatch = sql.match(/^DELETE\s+(?:FROM\s+)?(?:[A-Z0-9_]+\.)?([A-Z0-9_$#]+)(?:\s+(?:AS\s+)?([A-Z0-9_$#]+))?/i);
        const aliasMap = {};
        if (deleteMatch) {
            const tableName = deleteMatch[1].toUpperCase();
            const aliasCand = deleteMatch[2] ? deleteMatch[2].toUpperCase() : tableName;
            const alias = aliasCand === 'WHERE' ? tableName : aliasCand;
            aliasMap[alias] = { type: 'TABLE', tableName };
            if (alias !== tableName) aliasMap[tableName] = { type: 'TABLE', tableName };
        }
        return { stmtType: 'DELETE', inParams: extractInParams(sql, aliasMap, schema), outColumns: [] };
    }

    function analyzeQuery(cleanSql, schema) {
        const stmtType = detectStatementType(cleanSql);
        if (stmtType === 'INSERT') return analyzeInsertQuery(cleanSql, schema);
        if (stmtType === 'UPDATE') return analyzeUpdateQuery(cleanSql, schema);
        if (stmtType === 'DELETE') return analyzeDeleteQuery(cleanSql, schema);
        const { columns, aliasMap } = analyzeSelectQuery(cleanSql, schema);
        return { stmtType: 'SELECT', inParams: extractInParams(cleanSql, aliasMap, schema), outColumns: columns };
    }

    function toCamelCase(str) {
        if (!str.includes('_') && /[a-z]/.test(str) && /[A-Z]/.test(str)) {
            return str.charAt(0).toLowerCase() + str.slice(1);
        }
        return str.toLowerCase().replace(/_([a-z0-9])/g, (_, ch) => ch.toUpperCase());
    }

    // 고정 규칙: camelCase = true, Lombok = false (getter/setter 생성), DATE = String
    function buildJavaClass(className, fields, emptyNote) {
        const imports = new Set();
        fields.forEach((f) => {
            if (f.javaType === 'BigDecimal') imports.add('import java.math.BigDecimal;');
        });
        let code = '';
        if (imports.size > 0) code += Array.from(imports).sort().join('\n') + '\n\n';
        code += 'public class ' + className + ' {\n\n';
        if (!fields.length) {
            code += '    // ' + (emptyNote || '추출된 필드가 없습니다.') + '\n';
        } else {
            for (const f of fields) {
                const fieldName = toCamelCase(f.name);
                if (f.comment) code += '    /** ' + f.comment + ' */\n';
                code += '    private ' + f.javaType + ' ' + fieldName + ';\n';
            }
            code += '\n';
            for (const f of fields) {
                const fieldName = toCamelCase(f.name);
                const cap = fieldName.charAt(0).toUpperCase() + fieldName.slice(1);
                code += '    public ' + f.javaType + ' get' + cap + '() { return this.' + fieldName + '; }\n';
                code += '    public void set' + cap + '(' + f.javaType + ' ' + fieldName + ') { this.' + fieldName + ' = ' + fieldName + '; }\n';
            }
        }
        code += '}\n';
        return code;
    }

    // ========================================================================
    // DOM 참조 & UI 렌더링
    // ========================================================================
    const sqlArea = $('sql-area');
    const sqlHl = $('sql-hl');
    const sqlGutter = $('sql-gutter');
    const sqlCursor = $('sql-cursor');
    const dtoPrefixInput = $('dto-prefix');
    const schemaTbody = $('schema-tbody');
    const schemaGridWrap = $('schema-grid-wrap');
    const inDtoView = $('in-dto-view');
    const outDtoView = $('out-dto-view');
    const paneSchema = $('pane-schema');
    const paneSql = $('pane-sql');
    const paneDto = $('pane-dto');
    const handleSchemaSql = $('handle-schema-sql');
    const handleSqlDto = $('handle-sql-dto');
    const stageEl = $('stage');

    const sqlGutterCtrl = createLineGutter({ textarea: sqlArea, gutter: sqlGutter, cursorEl: sqlCursor });

    function syncSqlScroll() {
        sqlHl.scrollTop = sqlArea.scrollTop;
        sqlHl.scrollLeft = sqlArea.scrollLeft;
        sqlGutter.scrollTop = sqlArea.scrollTop;
    }

    function renderSqlHighlight() {
        const val = sqlArea.value || '';
        sqlHl.innerHTML = val ? (highlightCode(val, 'sql') + (val.endsWith('\n') ? ' ' : '')) : '';
        syncSqlScroll();
    }

    function updateSchemaBadge() {
        const schema = rowsToSchemaMap(state.schemaRows);
        const tCnt = Object.keys(schema).length;
        const cCnt = Object.values(schema).reduce((acc, t) => acc + t.order.length, 0);
        $('schema-count').textContent = tCnt + '테이블 · ' + cCnt + '컬럼';
    }

    function renderSchemaGrid() {
        if (!state.schemaRows.length) {
            schemaTbody.innerHTML = '<tr class="schema-empty-row"><td colspan="7">등록된 스키마가 없습니다. 상단 <b>DDL 입력</b> / <b>SQL 입력</b> / <b>행</b> 버튼 또는 엑셀 Ctrl+V로 추가하세요.</td></tr>';
            updateSchemaBadge();
            return;
        }
        const rowsHtml = state.schemaRows.map((row, rIdx) => {
            const cells = SCHEMA_COLS.map((col, cIdx) => {
                const v = String(row[col.key] == null ? '' : row[col.key]);
                return '<td><div class="schema-cell ' + col.cls + (v ? '' : ' is-empty') +
                    '" tabindex="0" data-schema-cell="' + rIdx + ':' + cIdx +
                    '" title="' + escapeHtml(v || (col.label + ' (더블클릭 수정)')) + '">' +
                    escapeHtml(v || col.label) + '</div></td>';
            }).join('');
            return '<tr data-schema-row="' + rIdx + '">' + cells +
                '<td><button type="button" class="schema-row-del" data-schema-del="' + rIdx + '" title="행 삭제" aria-label="행 삭제">&times;</button></td></tr>';
        }).join('');
        schemaTbody.innerHTML = rowsHtml;
        updateSchemaBadge();

        schemaTbody.querySelectorAll('[data-schema-del]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const idx = Number(btn.getAttribute('data-schema-del'));
                if (Number.isNaN(idx)) return;
                state.schemaRows.splice(idx, 1);
                renderSchemaGrid();
                runGenerator();
                scheduleSave();
            });
        });

        schemaTbody.querySelectorAll('[data-schema-cell]').forEach((cellEl) => {
            cellEl.addEventListener('dblclick', () => startSchemaCellEdit(cellEl));
            cellEl.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === 'F2') {
                    e.preventDefault();
                    startSchemaCellEdit(cellEl);
                }
            });
            cellEl.addEventListener('paste', (e) => {
                if (cellEl.querySelector('.schema-cell-input')) return;
                const text = e.clipboardData ? e.clipboardData.getData('text/plain') : '';
                if (!text) return;
                e.preventDefault();
                e.stopPropagation();
                const [rStr, cStr] = (cellEl.getAttribute('data-schema-cell') || '0:0').split(':');
                const cnt = pasteSchemaTsv(text, Number(rStr), Number(cStr));
                if (cnt > 0) {
                    showToast('스키마 ' + cnt + '행을 붙여넣었습니다.');
                    renderSchemaGrid();
                    runGenerator();
                    scheduleSave();
                }
            });
        });
    }

    function startSchemaCellEdit(cellEl) {
        const attr = cellEl.getAttribute('data-schema-cell');
        if (!attr || cellEl.querySelector('.schema-cell-input')) return;
        const [rStr, cStr] = attr.split(':');
        const rIdx = Number(rStr);
        const cIdx = Number(cStr);
        const col = SCHEMA_COLS[cIdx];
        if (!state.schemaRows[rIdx] || !col) return;
        const prev = String(state.schemaRows[rIdx][col.key] == null ? '' : state.schemaRows[rIdx][col.key]);
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'schema-cell-input';
        inp.value = prev;
        cellEl.classList.remove('is-empty');
        cellEl.textContent = '';
        cellEl.appendChild(inp);
        if (inp.focus) inp.focus();
        if (inp.select) inp.select();

        let done = false;
        const finish = (commit, moveDir) => {
            if (done) return;
            done = true;
            if (commit) {
                let nextVal = String(inp.value || '').trim();
                if (col.key === 'tableName' || col.key === 'columnName' || col.key === 'dataType') {
                    nextVal = nextVal.toUpperCase();
                }
                if (nextVal !== prev) {
                    state.schemaRows[rIdx][col.key] = nextVal;
                    runGenerator();
                    scheduleSave();
                }
            }
            renderSchemaGrid();
            if (moveDir) {
                let nr = rIdx;
                let nc = cIdx + moveDir;
                if (nc >= SCHEMA_COLS.length) { nc = 0; nr++; }
                else if (nc < 0) { nc = SCHEMA_COLS.length - 1; nr--; }
                if (nr >= state.schemaRows.length) {
                    state.schemaRows.push(emptySchemaRow());
                    renderSchemaGrid();
                }
                if (nr >= 0) {
                    const nextCell = schemaTbody.querySelector('[data-schema-cell="' + nr + ':' + nc + '"]');
                    if (nextCell && nextCell.focus) nextCell.focus();
                }
            }
        };

        inp.addEventListener('blur', () => finish(true, 0));
        inp.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); finish(true, 0); }
            else if (e.key === 'Escape') { e.preventDefault(); finish(false, 0); }
            else if (e.key === 'Tab') { e.preventDefault(); finish(true, e.shiftKey ? -1 : 1); }
        });
    }

    function pasteSchemaTsv(rawText, startRow, startCol) {
        const parsed = parseTsv(rawText);
        if (!parsed.length) return 0;
        while (parsed.length && parsed[parsed.length - 1].every((c) => String(c || '').trim() === '')) parsed.pop();
        if (!parsed.length) return 0;
        let rows = parsed;
        if (rows[0] && String(rows[0][0] || '').trim().toUpperCase() === 'TABLE_NAME') {
            rows = rows.slice(1);
        }
        if (!rows.length) return 0;

        let count = 0;
        for (let r = 0; r < rows.length; r++) {
            const idx = Math.max(0, startRow | 0) + r;
            while (state.schemaRows.length <= idx) state.schemaRows.push(emptySchemaRow());
            const cols = rows[r];
            for (let c = 0; c < cols.length; c++) {
                const targetCol = SCHEMA_COLS[startCol + c];
                if (!targetCol) break;
                let v = String(cols[c] == null ? '' : cols[c]).trim();
                if (targetCol.key === 'tableName' || targetCol.key === 'columnName' || targetCol.key === 'dataType') {
                    v = v.toUpperCase();
                }
                state.schemaRows[idx][targetCol.key] = v;
            }
            count++;
        }
        return count;
    }

    function runGenerator() {
        const cur = getActiveSheet();
        const rawSql = sqlArea.value || '';
        const prefix = (dtoPrefixInput.value || '').trim() || DEFAULT_PREFIX;
        cur.sql = rawSql;
        cur.dtoPrefix = prefix;

        const lines = rawSql ? rawSql.split(/\r?\n/).length : 0;
        $('sql-count').textContent = rawSql.length.toLocaleString() + '자 · ' + lines + '줄';
        renderSqlHighlight();
        sqlGutterCtrl.render();

        const statusEl = $('status-msg');
        try {
            const schema = rowsToSchemaMap(state.schemaRows);
            const cleanSql = preprocessSQL(rawSql);
            const { stmtType, inParams, outColumns } = analyzeQuery(cleanSql, schema);

            const badge = $('stmt-badge');
            badge.textContent = stmtType;
            badge.classList.toggle('is-dml', stmtType !== 'SELECT');
            $('in-count').textContent = inParams.length + '개 필드';
            $('out-count').textContent = outColumns.length + '개 필드';

            lastInDtoCode = buildJavaClass(prefix + 'InDto', inParams, '추출된 입력 파라미터가 없습니다.');
            const outEmptyNote = stmtType === 'SELECT'
                ? '추출된 출력 컬럼이 없습니다.'
                : stmtType + ' 문은 결과 집합이 없으므로 일반적으로 int(처리 건수)를 반환합니다.';
            lastOutDtoCode = buildJavaClass(prefix + 'OutDto', outColumns, outEmptyNote);

            inDtoView.innerHTML = highlightCode(lastInDtoCode, 'java');
            outDtoView.innerHTML = highlightCode(lastOutDtoCode, 'java');

            statusEl.className = 'status-ok';
            statusEl.textContent = '[' + stmtType + '] 분석 완료 · In ' + inParams.length + ' / Out ' + outColumns.length;
        } catch (err) {
            statusEl.className = 'status-warn';
            statusEl.textContent = '파싱 주의: ' + err.message;
        }
    }

    // ========================================================================
    // 3열 표시/숨김 및 가변 분할 핸들
    // ========================================================================
    function applyLayout() {
        const v = state.view;
        paneSchema.classList.toggle('is-hidden', !v.schema);
        paneSql.classList.toggle('is-hidden', !v.sql);
        paneDto.classList.toggle('is-hidden', !v.dto);

        paneSchema.style.flex = String(state.weights.schema) + ' 1 0%';
        paneSql.style.flex = String(state.weights.sql) + ' 1 0%';
        paneDto.style.flex = String(state.weights.dto) + ' 1 0%';

        const showH1 = v.schema && (v.sql || v.dto);
        const showH2 = v.sql && v.dto;
        handleSchemaSql.classList.toggle('is-hidden', !showH1);
        handleSqlDto.classList.toggle('is-hidden', !showH2);

        $('tog-schema').classList.toggle('active-toggle', v.schema);
        $('tog-sql').classList.toggle('active-toggle', v.sql);
        $('tog-dto').classList.toggle('active-toggle', v.dto);
    }

    function togglePane(key) {
        const next = !state.view[key];
        const visibleCount = Object.values({ ...state.view, [key]: next }).filter(Boolean).length;
        if (visibleCount === 0) {
            showToast('최소 1개의 패널은 표시되어야 합니다.');
            return;
        }
        state.view[key] = next;
        applyLayout();
        scheduleSave();
    }

    function bindSplitHandle(handleEl, leftKey, rightKey) {
        let dragging = false;
        let startX = 0;
        let startLeftW = 0;
        let startRightW = 0;
        let sumWeight = 0;
        let actualRightKey = rightKey;

        const onMove = (e) => {
            if (!dragging) return;
            const dx = e.clientX - startX;
            const totalW = startLeftW + startRightW;
            if (totalW <= 0) return;
            const minW = Math.min(180, totalW * 0.2);
            const nextLeftW = Math.max(minW, Math.min(totalW - minW, startLeftW + dx));
            const nextRightW = totalW - nextLeftW;
            state.weights[leftKey] = Number(((nextLeftW / totalW) * sumWeight).toFixed(4));
            state.weights[actualRightKey] = Number(((nextRightW / totalW) * sumWeight).toFixed(4));
            applyLayout();
        };
        const onUp = () => {
            if (!dragging) return;
            dragging = false;
            handleEl.classList.remove('dragging');
            document.body.classList.remove('sqldto-resizing');
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            scheduleSave();
        };

        handleEl.addEventListener('pointerdown', (e) => {
            if (e.button !== 0) return;
            actualRightKey = (leftKey === 'schema' && !state.view.sql && state.view.dto) ? 'dto' : rightKey;
            const leftEl = leftKey === 'schema' ? paneSchema : paneSql;
            const rightEl = actualRightKey === 'sql' ? paneSql : paneDto;
            const lRect = leftEl.getBoundingClientRect();
            const rRect = rightEl.getBoundingClientRect();
            if (lRect.width <= 0 || rRect.width <= 0) return;
            dragging = true;
            startX = e.clientX;
            startLeftW = lRect.width;
            startRightW = rRect.width;
            sumWeight = state.weights[leftKey] + state.weights[actualRightKey];
            handleEl.classList.add('dragging');
            document.body.classList.add('sqldto-resizing');
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
            e.preventDefault();
        });

        handleEl.addEventListener('dblclick', () => {
            state.weights.schema = 0.9;
            state.weights.sql = 1.05;
            state.weights.dto = 1.0;
            applyLayout();
            scheduleSave();
            showToast('패널 너비를 기본 비율로 초기화했습니다.');
        });
    }

    // ========================================================================
    // 모달 팝업 (DDL 입력 / SQL 입력)
    // ========================================================================
    function openModal(id) {
        const el = $(id);
        if (el) el.classList.add('open');
    }

    function closeModal(id) {
        const el = $(id);
        if (el) el.classList.remove('open');
    }

    function applyImportedRows(rows, mode, modalId, label) {
        if (!rows.length) {
            showToast('인식된 컬럼 정보가 없습니다. ' + label + ' 형식을 확인해 주세요.');
            return;
        }
        if (mode === 'merge') {
            state.schemaRows = mergeSchemaRows(state.schemaRows, rows);
        } else {
            state.schemaRows = rows;
        }
        closeModal(modalId);
        renderSchemaGrid();
        runGenerator();
        saveNow();
        if (!state.view.schema) {
            state.view.schema = true;
            applyLayout();
            saveNow();
        }
        showToast(label + '에서 ' + rows.length + '개 컬럼을 ' + (mode === 'merge' ? '병합' : '적용') + '했습니다.');
    }

    // ========================================================================
    // 시트 관리
    // ========================================================================
    function applyActiveSheet() {
        const cur = getActiveSheet();
        sqlArea.value = cur.sql;
        dtoPrefixInput.value = cur.dtoPrefix || DEFAULT_PREFIX;
        runGenerator();
        if (sheetTabsUI) sheetTabsUI.renderTabs();
    }

    function switchSheet(sheetId) {
        if (sheetId === state.activeSheetId) return;
        const prev = getActiveSheet();
        if (prev) {
            prev.sql = sqlArea.value;
            prev.dtoPrefix = dtoPrefixInput.value.trim() || DEFAULT_PREFIX;
        }
        if (!state.sheets.some((s) => s.id === sheetId)) return;
        state.activeSheetId = sheetId;
        applyActiveSheet();
        saveNow();
    }

    function addSheet() {
        const prev = getActiveSheet();
        if (prev) {
            prev.sql = sqlArea.value;
            prev.dtoPrefix = dtoPrefixInput.value.trim() || DEFAULT_PREFIX;
        }
        const name = sheetTabsUI ? sheetTabsUI.getNextSheetName() : ('시트 ' + (state.sheets.length + 1));
        const sh = makeSheet(name, '', DEFAULT_PREFIX);
        state.sheets.push(sh);
        state.activeSheetId = sh.id;
        applyActiveSheet();
        saveNow();
        sqlArea.focus();
        showToast("'" + sh.name + "' 시트를 추가했습니다.");
    }

    function renameSheet(sheetId, newName) {
        const sh = state.sheets.find((s) => s.id === sheetId);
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
        const idx = state.sheets.findIndex((s) => s.id === sheetId);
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

    // ========================================================================
    // 이벤트 바인딩
    // ========================================================================
    $('tog-schema').addEventListener('click', () => togglePane('schema'));
    $('tog-sql').addEventListener('click', () => togglePane('sql'));
    $('tog-dto').addEventListener('click', () => togglePane('dto'));

    bindSplitHandle(handleSchemaSql, 'schema', 'sql');
    bindSplitHandle(handleSqlDto, 'sql', 'dto');

    sqlArea.addEventListener('input', () => { runGenerator(); scheduleSave(); });
    sqlArea.addEventListener('scroll', syncSqlScroll);
    sqlArea.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
            e.preventDefault();
            $('btn-format-sql').click();
        }
    });
    dtoPrefixInput.addEventListener('input', () => { runGenerator(); scheduleSave(); });

    $('btn-format-sql').addEventListener('click', () => {
        const cur = sqlArea.value;
        if (!cur.trim()) { showToast('정렬할 SQL을 입력해 주세요.'); return; }
        sqlArea.value = formatSqlBasic(cur);
        runGenerator();
        scheduleSave();
        showToast('SQL 줄맞춤을 완료했습니다.');
    });

    $('sel-sample').addEventListener('change', (e) => {
        const key = e.target.value;
        if (!key || !SAMPLE_QUERIES[key]) return;
        sqlArea.value = SAMPLE_QUERIES[key];
        e.target.value = '';
        runGenerator();
        scheduleSave();
        showToast('예제 SQL을 불러왔습니다.');
    });

    $('btn-clear-sql').addEventListener('click', () => {
        sqlArea.value = '';
        runGenerator();
        scheduleSave();
        showToast('현재 시트 SQL을 비웠습니다.');
    });

    bindFileOpen({
        btn: 'btn-open-file',
        input: 'file-input',
        onLoad: (text, file) => {
            sqlArea.value = text;
            runGenerator();
            scheduleSave();
            showToast(file.name + ' 파일을 불러왔습니다.');
        }
    });

    $('btn-copy-sql').addEventListener('click', () => {
        if (!sqlArea.value) { showToast('복사할 SQL이 없습니다.'); return; }
        copyText(sqlArea.value, 'SQL을 복사했습니다.');
    });
    $('btn-copy-in').addEventListener('click', () => {
        if (!lastInDtoCode) return;
        copyText(lastInDtoCode, 'In DTO 코드를 복사했습니다.');
    });
    $('btn-copy-out').addEventListener('click', () => {
        if (!lastOutDtoCode) return;
        copyText(lastOutDtoCode, 'Out DTO 코드를 복사했습니다.');
    });
    $('btn-save-in').addEventListener('click', () => {
        const pfx = (dtoPrefixInput.value || '').trim() || DEFAULT_PREFIX;
        downloadText(pfx + 'InDto.java', lastInDtoCode);
        showToast(pfx + 'InDto.java 저장 완료');
    });
    $('btn-save-out').addEventListener('click', () => {
        const pfx = (dtoPrefixInput.value || '').trim() || DEFAULT_PREFIX;
        downloadText(pfx + 'OutDto.java', lastOutDtoCode);
        showToast(pfx + 'OutDto.java 저장 완료');
    });

    // 스키마 GRID 버튼 및 붙여넣기
    $('btn-schema-add-row').addEventListener('click', () => {
        state.schemaRows.push(emptySchemaRow());
        renderSchemaGrid();
        const cell = schemaTbody.querySelector('[data-schema-cell="' + (state.schemaRows.length - 1) + ':0"]');
        if (cell && cell.focus) cell.focus();
    });
    $('btn-schema-clear').addEventListener('click', () => {
        state.schemaRows = [];
        renderSchemaGrid();
        runGenerator();
        saveNow();
        showToast('DB 스키마 GRID를 비웠습니다.');
    });
    schemaGridWrap.addEventListener('paste', (e) => {
        if (e.target && e.target.classList && e.target.classList.contains('schema-cell-input')) return;
        const text = e.clipboardData ? e.clipboardData.getData('text/plain') : '';
        if (!text) return;
        e.preventDefault();
        const startIdx = (state.schemaRows.length === 1 && !state.schemaRows[0].tableName && !state.schemaRows[0].columnName)
            ? 0 : state.schemaRows.length;
        const cnt = pasteSchemaTsv(text, startIdx, 0);
        if (cnt > 0) {
            showToast('스키마 ' + cnt + '행을 붙여넣었습니다.');
            renderSchemaGrid();
            runGenerator();
            scheduleSave();
        }
    });

    // DDL / SQL 모달 이벤트
    $('dict-query-pre').textContent = ORACLE_9I_DICT_QUERY;
    $('btn-open-ddl').addEventListener('click', () => openModal('modal-ddl'));
    $('btn-open-dict').addEventListener('click', () => openModal('modal-dict'));
    $('btn-copy-dict-query').addEventListener('click', () => {
        copyText(ORACLE_9I_DICT_QUERY, 'Oracle 9i 조회 SQL을 복사했습니다.');
    });
    $('btn-ddl-sample').addEventListener('click', () => {
        $('ddl-input').value = SAMPLE_DDL;
        showToast('예제 DDL을 채웠습니다.');
    });
    $('btn-dict-sample-tsv').addEventListener('click', () => {
        $('dict-input').value = SAMPLE_DICT_TSV;
        showToast('예제 TSV 조회 결과를 채웠습니다.');
    });
    $('btn-dict-sample-json').addEventListener('click', () => {
        $('dict-input').value = SAMPLE_DICT_JSON;
        showToast('예제 JSON 조회 결과를 채웠습니다.');
    });
    $('btn-ddl-merge').addEventListener('click', () => applyImportedRows(parseDDLToRows($('ddl-input').value), 'merge', 'modal-ddl', 'DDL'));
    $('btn-ddl-replace').addEventListener('click', () => applyImportedRows(parseDDLToRows($('ddl-input').value), 'replace', 'modal-ddl', 'DDL'));
    $('btn-dict-merge').addEventListener('click', () => applyImportedRows(parseDictToRows($('dict-input').value), 'merge', 'modal-dict', 'SQL 조회 결과'));
    $('btn-dict-replace').addEventListener('click', () => applyImportedRows(parseDictToRows($('dict-input').value), 'replace', 'modal-dict', 'SQL 조회 결과'));

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
    });
    ['modal-ddl', 'modal-dict'].forEach((id) => {
        const m = $(id);
        m.addEventListener('click', (e) => { if (e.target === m) closeModal(id); });
    });

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeModal('modal-ddl');
            closeModal('modal-dict');
        }
    });

    initTheme({ storageKey: THEME_KEY });
    bindConfirmReset({
        onConfirm: () => {
            sqlArea.value = '';
            dtoPrefixInput.value = DEFAULT_PREFIX;
            runGenerator();
            saveNow();
            showToast('현재 시트의 SQL과 접두사를 초기화했습니다.');
        }
    });

    sheetTabsUI = createSheetTabsUI({
        getSheets: () => state.sheets,
        getActiveId: () => state.activeSheetId,
        deleteSubText: '삭제한 시트의 SQL 내용은 복원할 수 없습니다.',
        getItemSummary: (sh) => {
            const len = sh && sh.sql ? sh.sql.trim().length : 0;
            return { total: len > 0 ? 1 : 0, detail: len > 0 ? (len.toLocaleString() + '자') : '' };
        },
        onAdd: addSheet,
        onSwitch: switchSheet,
        onRename: renameSheet,
        onDelete: deleteSheetById
    });

    // 초기화
    loadState();
    applyLayout();
    renderSchemaGrid();
    applyActiveSheet();

    // 테스트/디버깅 훅
    if (typeof globalThis !== 'undefined') {
        globalThis.__sqldto = {
            state, parseDDLToRows, parseDictToRows, mergeSchemaRows, rowsToSchemaMap,
            analyzeQuery, preprocessSQL, buildJavaClass, formatSqlBasic,
            addSheet, switchSheet, togglePane, pasteSchemaTsv
        };
    }
})();
