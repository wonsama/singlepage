/**
 * 7_minisheets - Multi-Grid Canvas Mini Spreadsheet Board
 * - Offline file:// compatible (SPCommon)
 * - Quick n x m grid creation (10x10 popover + direct input), collapse/expand
 * - Row/Col & 2D intersection drag resize, multi-cell selection & batch fg/bg/clear
 * - Inline editing, safe hyperlinks, Excel TSV paste, Undo/Redo, JSON/CSV/Markdown export
 */
const {
    $, escapeHtml, sanitizeFilename, iconSvg, showToast, copyText, downloadText,
    loadJson, saveJson, initTheme, bindInspectorToggle, bindConfirmReset, bindFileOpen, bindFileDrop,
    PRESET_COLORS, parseHexRgb, derivePastelBg, deriveDarkTintBg, getContrastText, renderColorPalette, bindColorPalette
} = SPCommon;

const STORAGE_KEY = 'minisheets_data_v1';
const THEME_KEY = 'minisheets_theme_v1';
const DEFAULT_TITLE = '업무 미니 시트 보드';
const DEFAULT_DESC = '여러 개의 n×m 미니 표를 자유롭게 배치하고 정리하는 캔버스 시트';
const DEFAULT_COL_W = 124;
const DEFAULT_ROW_H = 30;
const MIN_COL_W = 48;
const MIN_ROW_H = 26;
const MAX_HISTORY = 40;

function createDefaultState() {
    return {
        title: DEFAULT_TITLE,
        description: DEFAULT_DESC,
        grids: [
            {
                id: 'g_sample_1',
                title: '프로젝트 배포 체크리스트',
                x: 60,
                y: 120,
                collapsed: false,
                headerColor: '#2563eb',
                colWidths: [140, 210, 96, 110],
                rowHeights: [32, 30, 30, 30],
                cells: {
                    '0:0': { text: '구분', bg: '#2563eb', fg: '#1e40af', bold: true, align: 'center' },
                    '0:1': { text: '확인 항목', bg: '#2563eb', fg: '#1e40af', bold: true, align: 'center' },
                    '0:2': { text: '상태', bg: '#2563eb', fg: '#1e40af', bold: true, align: 'center' },
                    '0:3': { text: '담당자', bg: '#2563eb', fg: '#1e40af', bold: true, align: 'center' },
                    '1:0': { text: 'DB 스키마' },
                    '1:1': { text: 'DDL / 인덱스 스크립트 검증' },
                    '1:2': { text: '완료', bg: '#16a34a', fg: '#166534', bold: true, align: 'center' },
                    '1:3': { text: '김개발', align: 'center' },
                    '2:0': { text: '배치 작업' },
                    '2:1': { text: '야간 정산 프로시저 성능 테스트' },
                    '2:2': { text: '진행중', bg: '#d97706', fg: '#92400e', bold: true, align: 'center' },
                    '2:3': { text: '이운영', align: 'center' },
                    '3:0': { text: '모니터링' },
                    '3:1': { text: '알람 임계치 및 장애 대응 매뉴얼' },
                    '3:2': { text: '대기', align: 'center' },
                    '3:3': { text: '박품질', align: 'center' }
                }
            },
            {
                id: 'g_sample_2',
                title: '담당자 · 빠른 연락처',
                x: 700,
                y: 120,
                collapsed: false,
                headerColor: '#0d9488',
                colWidths: [140, 220],
                rowHeights: [32, 32, 32],
                cells: {
                    '0:0': { text: '부서 / 역할', bg: '#0d9488', fg: '#115e59', bold: true, align: 'center' },
                    '0:1': { text: '하이퍼링크 (클릭 시 실행)', bg: '#0d9488', fg: '#115e59', bold: true, align: 'center' },
                    '1:0': { text: '배포 운영팀', bold: true },
                    '1:1': { text: '운영팀 메일 보내기', url: 'mailto:ops-team@company.local' },
                    '2:0': { text: '개발 지원팀', bold: true },
                    '2:1': { text: 'mailto:dev-support@company.local' }
                }
            }
        ]
    };
}

let state = createDefaultState();
let undoStack = [];
let redoStack = [];
let view = { panX: 0, panY: 0, scale: 1 };
let isPanMode = false;
let isSpacePressed = false;
let panDrag = null;
let gridDrag = null;
let resizeDrag = null;
let cellSelectDrag = null;
let editingCell = null; // { gridId, r, c }

// 선택 상태: 선택된 그리드 ID + (선택된 셀 좌표 Set "r:c" 및 앵커)
let selection = {
    gridId: null,
    anchor: null, // { r, c }
    cells: new Set()
};

const viewport = $('viewport');
const world = $('world');
const sheetsContainer = $('sheets-container');
const docHeaderCard = $('doc-header-card');
const docCardTitle = $('doc-card-title');
const docCardDesc = $('doc-card-desc');
const inspector = $('inspector');
const inspectorContent = $('inspector-content');
const selectionBadge = $('selection-badge');
const zoomDisplay = $('zoom-display');
const btnPanMode = $('btn-pan-mode');
const btnUndo = $('btn-undo');
const btnRedo = $('btn-redo');
const popover = $('grid-picker-popover');
const pickerMatrix = $('picker-matrix');
const pickerDimLabel = $('picker-dim-label');
const pickerTitleInput = $('picker-title-input');
const pickerRowsInput = $('picker-rows-input');
const pickerColsInput = $('picker-cols-input');

let isDarkMode = false;
let themeReady = false;
initTheme({
    storageKey: THEME_KEY,
    onChange: (dark) => {
        isDarkMode = dark;
        if (themeReady) render();
    }
});

// 3_flowchart 노드 내부 색상과 동일한 파스텔 / 다크 틴트 배경색 도출
function deriveCellBgColor(hex) {
    if (!hex) return '';
    const rgb = parseHexRgb(hex);
    if (!rgb) return hex;
    if (isDarkMode) return deriveDarkTintBg(hex, 0.24, '#1e293b');
    const yiq = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
    if (yiq >= 225) return hex;
    return derivePastelBg(hex, 0.86, '#eff6ff');
}

// 다크 모드에서 어두운 글자색 가독성 보정
function deriveCellFgColor(hex) {
    if (!hex || !isDarkMode) return hex || '';
    const rgb = parseHexRgb(hex);
    if (!rgb) return hex;
    const yiq = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
    return yiq < 110 ? derivePastelBg(hex, 0.55, '#e2e8f0') : hex;
}

// 유틸리티
function colLetter(idx) {
    let n = idx;
    let s = '';
    while (n >= 0) {
        s = String.fromCharCode(65 + (n % 26)) + s;
        n = Math.floor(n / 26) - 1;
    }
    return s;
}

function cellKey(r, c) {
    return r + ':' + c;
}

function parseCellKey(k) {
    const p = k.split(':');
    return { r: Number(p[0]), c: Number(p[1]) };
}

function isSafeUrl(url) {
    const u = String(url || '').trim();
    return /^(?:https?:\/\/|mailto:)/i.test(u);
}

function getCellLink(cell) {
    if (!cell) return '';
    if (cell.url && isSafeUrl(cell.url)) return cell.url.trim();
    if (cell.text && isSafeUrl(cell.text.trim()) && !/\s/.test(cell.text.trim())) return cell.text.trim();
    return '';
}

function findGrid(gridId) {
    return state.grids.find(g => g.id === gridId) || null;
}

function getGridRows(grid) {
    return Array.isArray(grid.rowHeights) ? grid.rowHeights.length : 0;
}

function getGridCols(grid) {
    return Array.isArray(grid.colWidths) ? grid.colWidths.length : 0;
}

function getCellObj(grid, r, c) {
    return (grid && grid.cells && grid.cells[cellKey(r, c)]) || null;
}

function ensureCellObj(grid, r, c) {
    if (!grid.cells) grid.cells = {};
    const k = cellKey(r, c);
    if (!grid.cells[k]) grid.cells[k] = { text: '' };
    return grid.cells[k];
}

function pruneEmptyCell(grid, r, c) {
    const k = cellKey(r, c);
    const cell = grid.cells && grid.cells[k];
    if (!cell) return;
    const hasContent = Boolean((cell.text && cell.text !== '') || cell.url || cell.bg || cell.fg || cell.bold || (cell.align && cell.align !== 'left'));
    if (!hasContent) delete grid.cells[k];
}

function normalizeState(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.grids)) return null;
    const grids = raw.grids
        .filter(g => g && typeof g === 'object')
        .map((g, idx) => {
            const colWidths = Array.isArray(g.colWidths) && g.colWidths.length > 0
                ? g.colWidths.map(w => Math.max(MIN_COL_W, Number(w) || DEFAULT_COL_W))
                : [DEFAULT_COL_W, DEFAULT_COL_W, DEFAULT_COL_W];
            const rowHeights = Array.isArray(g.rowHeights) && g.rowHeights.length > 0
                ? g.rowHeights.map(h => Math.max(MIN_ROW_H, Number(h) || DEFAULT_ROW_H))
                : [DEFAULT_ROW_H, DEFAULT_ROW_H, DEFAULT_ROW_H];
            const cells = {};
            if (g.cells && typeof g.cells === 'object') {
                Object.entries(g.cells).forEach(([k, v]) => {
                    if (!/^\d+:\d+$/.test(k) || !v || typeof v !== 'object') return;
                    const { r, c } = parseCellKey(k);
                    if (r < rowHeights.length && c < colWidths.length) {
                        cells[k] = {
                            text: typeof v.text === 'string' ? v.text : '',
                            url: typeof v.url === 'string' ? v.url : '',
                            bg: typeof v.bg === 'string' ? v.bg : '',
                            fg: typeof v.fg === 'string' ? v.fg : '',
                            bold: Boolean(v.bold),
                            align: ['left', 'center', 'right'].includes(v.align) ? v.align : 'left'
                        };
                    }
                });
            }
            return {
                id: typeof g.id === 'string' && g.id ? g.id : `g_${Date.now()}_${idx}`,
                title: typeof g.title === 'string' ? g.title : `그리드 ${idx + 1}`,
                x: typeof g.x === 'number' ? g.x : 60 + idx * 40,
                y: typeof g.y === 'number' ? g.y : 120 + idx * 40,
                collapsed: Boolean(g.collapsed),
                headerColor: typeof g.headerColor === 'string' && /^#[0-9a-f]{6}$/i.test(g.headerColor) ? g.headerColor : '#2563eb',
                colWidths,
                rowHeights,
                cells
            };
        });
    return {
        title: typeof raw.title === 'string' ? raw.title : DEFAULT_TITLE,
        description: typeof raw.description === 'string' ? raw.description : DEFAULT_DESC,
        grids
    };
}

function saveLocal() {
    saveJson(STORAGE_KEY, state);
}

function loadLocal() {
    const parsed = loadJson(STORAGE_KEY, null);
    const norm = normalizeState(parsed);
    if (norm) state = norm;
}

function pushHistory() {
    undoStack.push(JSON.stringify(state));
    if (undoStack.length > MAX_HISTORY) undoStack.shift();
    redoStack = [];
    updateHistoryButtons();
}

function undo() {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify(state));
    state = JSON.parse(undoStack.pop());
    validateSelection();
    saveLocal();
    render();
    updateHistoryButtons();
    showToast('실행 취소되었습니다.');
}

function redo() {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify(state));
    state = JSON.parse(redoStack.pop());
    validateSelection();
    saveLocal();
    render();
    updateHistoryButtons();
    showToast('다시 실행되었습니다.');
}

function updateHistoryButtons() {
    btnUndo.disabled = undoStack.length === 0;
    btnRedo.disabled = redoStack.length === 0;
}

function validateSelection() {
    const g = findGrid(selection.gridId);
    if (!g) {
        selection.gridId = null;
        selection.anchor = null;
        selection.cells.clear();
        return;
    }
    const rows = getGridRows(g), cols = getGridCols(g);
    const nextCells = new Set();
    selection.cells.forEach(k => {
        const { r, c } = parseCellKey(k);
        if (r >= 0 && r < rows && c >= 0 && c < cols) nextCells.add(k);
    });
    selection.cells = nextCells;
    if (selection.anchor && (selection.anchor.r >= rows || selection.anchor.c >= cols)) {
        selection.anchor = nextCells.size > 0 ? parseCellKey(Array.from(nextCells)[0]) : null;
    }
}

// 뷰포트 좌표 변환 / 팬·줌
function clientToWorld(clientX, clientY) {
    const rect = viewport.getBoundingClientRect();
    return {
        x: (clientX - rect.left - view.panX) / view.scale,
        y: (clientY - rect.top - view.panY) / view.scale
    };
}

function applyViewTransform() {
    world.style.transform = `translate(${view.panX}px, ${view.panY}px) scale(${view.scale})`;
    zoomDisplay.textContent = Math.round(view.scale * 100) + '%';
}

function setZoom(nextScale, centerX, centerY) {
    const clamped = Math.min(2.2, Math.max(0.35, nextScale));
    const rect = viewport.getBoundingClientRect();
    const cx = centerX !== undefined ? centerX - rect.left : rect.width / 2;
    const cy = centerY !== undefined ? centerY - rect.top : rect.height / 2;
    view.panX = cx - (cx - view.panX) * (clamped / view.scale);
    view.panY = cy - (cy - view.panY) * (clamped / view.scale);
    view.scale = clamped;
    applyViewTransform();
}

function getGridApproxSize(grid) {
    const w = grid.collapsed
        ? 240
        : 28 + grid.colWidths.reduce((a, b) => a + b, 0) + 24;
    const h = grid.collapsed
        ? 36
        : 36 + 22 + grid.rowHeights.reduce((a, b) => a + b, 0) + 24;
    return { w, h };
}

function fitToScreen() {
    if (!state.grids.length) {
        view = { panX: 0, panY: 0, scale: 1 };
        applyViewTransform();
        return;
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    state.grids.forEach(g => {
        const sz = getGridApproxSize(g);
        minX = Math.min(minX, g.x);
        minY = Math.min(minY, g.y);
        maxX = Math.max(maxX, g.x + sz.w);
        maxY = Math.max(maxY, g.y + sz.h);
    });
    const rect = viewport.getBoundingClientRect();
    const pad = 64;
    const availW = Math.max(200, rect.width - pad * 2);
    const availH = Math.max(160, rect.height - pad * 2);
    const contentW = Math.max(100, maxX - minX);
    const contentH = Math.max(100, maxY - minY);
    const nextScale = Math.min(1.1, Math.max(0.35, Math.min(availW / contentW, availH / contentH)));
    view.scale = nextScale;
    view.panX = Math.round((rect.width - contentW * nextScale) / 2 - minX * nextScale);
    view.panY = Math.round((rect.height - contentH * nextScale) / 2 - minY * nextScale + 18);
    applyViewTransform();
}

function focusOnGrid(grid) {
    if (!grid) return;
    const rect = viewport.getBoundingClientRect();
    const sz = getGridApproxSize(grid);
    view.panX = Math.round(rect.width / 2 - (grid.x + sz.w / 2) * view.scale);
    view.panY = Math.round(rect.height / 2 - (grid.y + sz.h / 2) * view.scale);
    selection.gridId = grid.id;
    selection.anchor = null;
    selection.cells.clear();
    applyViewTransform();
    render();
}

// 그리드 생성 · 복제 · 삭제 · 행/열 추가/삭제
function createGrid(rows, cols, customTitle) {
    const rCnt = Math.min(50, Math.max(1, Number(rows) || 4));
    const cCnt = Math.min(26, Math.max(1, Number(cols) || 3));
    pushHistory();

    let x = 60, y = 120;
    if (state.grids.length > 0) {
        const last = state.grids[state.grids.length - 1];
        const sz = getGridApproxSize(last);
        x = Math.round(last.x + sz.w + 48);
        y = Math.round(last.y);
        if (x > 2400) {
            x = 60;
            y = Math.round(last.y + sz.h + 56);
        }
    }
    const color = PRESET_COLORS[(10 + state.grids.length) % PRESET_COLORS.length];
    const grid = {
        id: 'g_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        title: (customTitle && customTitle.trim()) ? customTitle.trim() : `시트 ${state.grids.length + 1}`,
        x, y,
        collapsed: false,
        headerColor: color,
        colWidths: Array.from({ length: cCnt }, () => DEFAULT_COL_W),
        rowHeights: Array.from({ length: rCnt }, () => DEFAULT_ROW_H),
        cells: {}
    };
    state.grids.push(grid);
    selection.gridId = grid.id;
    selection.anchor = { r: 0, c: 0 };
    selection.cells = new Set(['0:0']);
    saveLocal();
    render();
    showToast(`'${grid.title}' (${rCnt}×${cCnt}) 그리드가 생성되었습니다.`);
    return grid;
}

function duplicateSelectedGrid() {
    const src = findGrid(selection.gridId);
    if (!src) { showToast('복제할 그리드를 먼저 선택하세요.'); return; }
    pushHistory();
    const copy = JSON.parse(JSON.stringify(src));
    copy.id = 'g_' + Date.now();
    copy.title = src.title + ' (복사본)';
    copy.x = Math.round(src.x + 40);
    copy.y = Math.round(src.y + 40);
    state.grids.push(copy);
    selection.gridId = copy.id;
    selection.anchor = null;
    selection.cells.clear();
    saveLocal();
    render();
    showToast(`'${copy.title}' 그리드가 복제되었습니다.`);
}

function deleteGrid(gridId) {
    const g = findGrid(gridId);
    if (!g) { showToast('삭제할 그리드를 먼저 선택하세요.'); return; }
    pushHistory();
    state.grids = state.grids.filter(item => item.id !== gridId);
    if (selection.gridId === gridId) {
        selection.gridId = null;
        selection.anchor = null;
        selection.cells.clear();
    }
    saveLocal();
    render();
    showToast(`'${g.title}' 그리드가 삭제되었습니다.`);
}

function toggleGridCollapse(gridId) {
    const g = findGrid(gridId);
    if (!g) return;
    pushHistory();
    g.collapsed = !g.collapsed;
    if (g.collapsed && selection.gridId === g.id) {
        selection.cells.clear();
        selection.anchor = null;
    }
    saveLocal();
    render();
}

function setAllCollapsed(flag) {
    if (!state.grids.length) return;
    pushHistory();
    state.grids.forEach(g => { g.collapsed = flag; });
    if (flag) {
        selection.cells.clear();
        selection.anchor = null;
    }
    saveLocal();
    render();
    showToast(flag ? '모든 그리드를 접었습니다.' : '모든 그리드를 펼쳤습니다.');
}

function insertRow(grid, atIndex) {
    if (!grid || getGridRows(grid) >= 50) { showToast('최대 50행까지 추가할 수 있습니다.'); return; }
    pushHistory();
    const idx = Math.max(0, Math.min(getGridRows(grid), atIndex));
    grid.rowHeights.splice(idx, 0, DEFAULT_ROW_H);
    const nextCells = {};
    Object.entries(grid.cells || {}).forEach(([k, v]) => {
        const { r, c } = parseCellKey(k);
        nextCells[cellKey(r >= idx ? r + 1 : r, c)] = v;
    });
    grid.cells = nextCells;
    grid.collapsed = false;
    selection.gridId = grid.id;
    selection.anchor = { r: idx, c: selection.anchor ? Math.min(selection.anchor.c, getGridCols(grid) - 1) : 0 };
    selection.cells = new Set([cellKey(selection.anchor.r, selection.anchor.c)]);
    saveLocal();
    render();
}

function deleteRow(grid, atIndex) {
    if (!grid || getGridRows(grid) <= 1) { showToast('최소 1행은 유지되어야 합니다.'); return; }
    pushHistory();
    const idx = Math.max(0, Math.min(getGridRows(grid) - 1, atIndex));
    grid.rowHeights.splice(idx, 1);
    const nextCells = {};
    Object.entries(grid.cells || {}).forEach(([k, v]) => {
        const { r, c } = parseCellKey(k);
        if (r === idx) return;
        nextCells[cellKey(r > idx ? r - 1 : r, c)] = v;
    });
    grid.cells = nextCells;
    validateSelection();
    saveLocal();
    render();
}

function insertCol(grid, atIndex) {
    if (!grid || getGridCols(grid) >= 26) { showToast('최대 26열(Z)까지 추가할 수 있습니다.'); return; }
    pushHistory();
    const idx = Math.max(0, Math.min(getGridCols(grid), atIndex));
    grid.colWidths.splice(idx, 0, DEFAULT_COL_W);
    const nextCells = {};
    Object.entries(grid.cells || {}).forEach(([k, v]) => {
        const { r, c } = parseCellKey(k);
        nextCells[cellKey(r, c >= idx ? c + 1 : c)] = v;
    });
    grid.cells = nextCells;
    grid.collapsed = false;
    selection.gridId = grid.id;
    selection.anchor = { r: selection.anchor ? Math.min(selection.anchor.r, getGridRows(grid) - 1) : 0, c: idx };
    selection.cells = new Set([cellKey(selection.anchor.r, selection.anchor.c)]);
    saveLocal();
    render();
}

function deleteCol(grid, atIndex) {
    if (!grid || getGridCols(grid) <= 1) { showToast('최소 1열은 유지되어야 합니다.'); return; }
    pushHistory();
    const idx = Math.max(0, Math.min(getGridCols(grid) - 1, atIndex));
    grid.colWidths.splice(idx, 1);
    const nextCells = {};
    Object.entries(grid.cells || {}).forEach(([k, v]) => {
        const { r, c } = parseCellKey(k);
        if (c === idx) return;
        nextCells[cellKey(r, c > idx ? c - 1 : c)] = v;
    });
    grid.cells = nextCells;
    validateSelection();
    saveLocal();
    render();
}

// 선택 셀 일괄 작업 (FG / BG / 굵게 / 정렬 / 값 삭제 / 서식 초기화)
function applyToSelectedCells(mutator, recordHistory = true, rerenderInspector = true) {
    const g = findGrid(selection.gridId);
    if (!g || selection.cells.size === 0) return false;
    if (recordHistory) pushHistory();
    selection.cells.forEach(k => {
        const { r, c } = parseCellKey(k);
        const cell = ensureCellObj(g, r, c);
        mutator(cell, r, c);
        pruneEmptyCell(g, r, c);
    });
    saveLocal();
    if (rerenderInspector) {
        render();
    } else {
        renderHeaderAndToolbar();
        renderSheets();
    }
    return true;
}

function clearSelectedCellValues() {
    if (!applyToSelectedCells(cell => { cell.text = ''; cell.url = ''; }, true)) {
        showToast('값을 비울 셀을 먼저 선택하세요.');
        return;
    }
    showToast(`선택된 ${selection.cells.size}개 셀의 값을 비웠습니다.`);
}

function resetSelectedCellStyles() {
    if (!applyToSelectedCells(cell => { cell.bg = ''; cell.fg = ''; cell.bold = false; cell.align = 'left'; }, true)) return;
    showToast('선택된 셀의 서식을 초기화했습니다.');
}

function toggleSelectedBold() {
    const g = findGrid(selection.gridId);
    if (!g || selection.cells.size === 0) { showToast('셀을 먼저 선택하세요.'); return; }
    const allBold = Array.from(selection.cells).every(k => {
        const { r, c } = parseCellKey(k);
        const cell = getCellObj(g, r, c);
        return Boolean(cell && cell.bold);
    });
    applyToSelectedCells(cell => { cell.bold = !allBold; }, true);
}

function setSelectedAlign(align) {
    if (!applyToSelectedCells(cell => { cell.align = align; }, true)) {
        showToast('셀을 먼저 선택하세요.');
    }
}

function selectRectRange(gridId, r1, c1, r2, c2, additive = false) {
    const g = findGrid(gridId);
    if (!g) return;
    const minR = Math.max(0, Math.min(r1, r2));
    const maxR = Math.min(getGridRows(g) - 1, Math.max(r1, r2));
    const minC = Math.max(0, Math.min(c1, c2));
    const maxC = Math.min(getGridCols(g) - 1, Math.max(c1, c2));
    if (selection.gridId !== gridId || !additive) {
        selection.cells.clear();
    }
    selection.gridId = gridId;
    for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
            selection.cells.add(cellKey(r, c));
        }
    }
}

// 셀 인라인 편집
function startCellEdit(gridId, r, c, initialChar) {
    const g = findGrid(gridId);
    if (!g || g.collapsed) return;
    commitCellEdit(false);
    selection.gridId = gridId;
    selection.anchor = { r, c };
    selection.cells = new Set([cellKey(r, c)]);
    editingCell = { gridId, r, c };
    render();

    const td = sheetsContainer.querySelector(`.sheet-card[data-grid-id="${gridId}"] td[data-r="${r}"][data-c="${c}"]`);
    if (!td) { editingCell = null; return; }
    const cell = getCellObj(g, r, c);
    const ta = document.createElement('textarea');
    ta.className = 'cell-inline-editor';
    ta.value = initialChar !== undefined ? initialChar : (cell && cell.text ? cell.text : '');
    ta.addEventListener('pointerdown', (e) => e.stopPropagation());
    ta.addEventListener('mousedown', (e) => e.stopPropagation());
    ta.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Escape') {
            e.preventDefault();
            editingCell = null;
            render();
        } else if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            const cur = { ...editingCell };
            commitCellEdit(true, ta.value);
            const nextR = Math.min(getGridRows(g) - 1, cur.r + 1);
            selection.anchor = { r: nextR, c: cur.c };
            selection.cells = new Set([cellKey(nextR, cur.c)]);
            render();
        } else if (e.key === 'Tab') {
            e.preventDefault();
            const cur = { ...editingCell };
            commitCellEdit(true, ta.value);
            const delta = e.shiftKey ? -1 : 1;
            const nextC = Math.max(0, Math.min(getGridCols(g) - 1, cur.c + delta));
            selection.anchor = { r: cur.r, c: nextC };
            selection.cells = new Set([cellKey(cur.r, nextC)]);
            render();
        }
    });
    ta.addEventListener('blur', () => {
        if (editingCell) commitCellEdit(true, ta.value);
    });
    td.appendChild(ta);
    ta.focus();
    if (initialChar === undefined) {
        ta.setSelectionRange(ta.value.length, ta.value.length);
    }
}

function commitCellEdit(save, value) {
    if (!editingCell) return;
    const { gridId, r, c } = editingCell;
    let nextVal = value;
    if (save && nextVal === undefined) {
        const ed = sheetsContainer.querySelector('.cell-inline-editor');
        if (ed) nextVal = ed.value;
    }
    editingCell = null;
    if (save && nextVal !== undefined) {
        const g = findGrid(gridId);
        if (g) {
            const prev = (getCellObj(g, r, c)?.text) || '';
            const next = String(nextVal);
            if (prev !== next) {
                pushHistory();
                const cell = ensureCellObj(g, r, c);
                cell.text = next;
                pruneEmptyCell(g, r, c);
                saveLocal();
            }
        }
    }
    render();
}

// 엑셀/시트 TSV 복사 & 붙여넣기
function copySelectedCellsAsTsv() {
    const g = findGrid(selection.gridId);
    if (!g || selection.cells.size === 0) return false;
    let minR = Infinity, maxR = -1, minC = Infinity, maxC = -1;
    selection.cells.forEach(k => {
        const { r, c } = parseCellKey(k);
        if (r < minR) minR = r; if (r > maxR) maxR = r;
        if (c < minC) minC = c; if (c > maxC) maxC = c;
    });
    const lines = [];
    for (let r = minR; r <= maxR; r++) {
        const rowVals = [];
        for (let c = minC; c <= maxC; c++) {
            const cell = selection.cells.has(cellKey(r, c)) ? getCellObj(g, r, c) : null;
            const raw = cell && cell.text ? cell.text.replace(/\r?\n/g, ' ') : '';
            rowVals.push(raw);
        }
        lines.push(rowVals.join('\t'));
    }
    copyText(lines.join('\n'), `선택 셀(${selection.cells.size}개)을 복사했습니다.`);
    return true;
}

function pasteTsvAtAnchor(tsvText) {
    const g = findGrid(selection.gridId);
    if (!g || !selection.anchor || !tsvText) return false;
    const rows = tsvText.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n').map(l => l.split('\t'));
    if (!rows.length) return false;
    pushHistory();
    const startR = selection.anchor.r;
    const startC = selection.anchor.c;
    const needRows = Math.min(50, startR + rows.length);
    const maxRowCols = Math.max(...rows.map(r => r.length));
    const needCols = Math.min(26, startC + maxRowCols);
    while (getGridRows(g) < needRows) g.rowHeights.push(DEFAULT_ROW_H);
    while (getGridCols(g) < needCols) g.colWidths.push(DEFAULT_COL_W);

    selection.cells.clear();
    let filled = 0;
    rows.forEach((cols, dr) => {
        const r = startR + dr;
        if (r >= 50) return;
        cols.forEach((val, dc) => {
            const c = startC + dc;
            if (c >= 26) return;
            const cell = ensureCellObj(g, r, c);
            cell.text = val;
            pruneEmptyCell(g, r, c);
            selection.cells.add(cellKey(r, c));
            filled++;
        });
    });
    saveLocal();
    render();
    showToast(`${filled}개 셀에 붙여넣었습니다.`);
    return true;
}

// Export / Import (JSON / CSV / Markdown)
function exportJSON() {
    const base = sanitizeFilename(state.title, 'minisheets');
    downloadText(`${base}_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(state, null, 2), 'application/json');
    showToast('JSON 파일로 저장되었습니다.');
}

function importJSONText(raw) {
    try {
        const parsed = normalizeState(JSON.parse(raw));
        if (!parsed) throw new Error('invalid');
        pushHistory();
        state = parsed;
        selection.gridId = null;
        selection.anchor = null;
        selection.cells.clear();
        saveLocal();
        render();
        fitToScreen();
        showToast(`'${state.title}' 보드(그리드 ${state.grids.length}개)를 불러왔습니다.`);
    } catch (e) {
        showToast('올바른 미니 시트 JSON 파일이 아닙니다.');
    }
}

function getTargetGridForExport() {
    return findGrid(selection.gridId) || state.grids[0] || null;
}

function exportSelectedCSV() {
    const g = getTargetGridForExport();
    if (!g) { showToast('내보낼 그리드가 없습니다.'); return; }
    const escCsv = (val) => {
        const s = String(val == null ? '' : val);
        return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [];
    for (let r = 0; r < getGridRows(g); r++) {
        const row = [];
        for (let c = 0; c < getGridCols(g); c++) {
            const cell = getCellObj(g, r, c);
            row.push(escCsv(cell ? cell.text : ''));
        }
        lines.push(row.join(','));
    }
    const base = sanitizeFilename(g.title, 'sheet');
    downloadText(`${base}.csv`, '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
    showToast(`'${g.title}' CSV 파일로 저장되었습니다.`);
}

function exportSelectedMarkdown() {
    const g = getTargetGridForExport();
    if (!g) { showToast('복사할 그리드가 없습니다.'); return; }
    const rows = getGridRows(g), cols = getGridCols(g);
    const escMd = (s) => String(s || '').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br/>');
    const formatCell = (r, c) => {
        const cell = getCellObj(g, r, c);
        if (!cell) return '';
        const txt = escMd(cell.text);
        const link = getCellLink(cell);
        if (link && txt && txt !== link) return `[${txt}](${link})`;
        return txt || link;
    };
    const lines = [];
    lines.push('| ' + Array.from({ length: cols }, (_, c) => formatCell(0, c) || colLetter(c)).join(' | ') + ' |');
    lines.push('| ' + Array.from({ length: cols }, () => '---').join(' | ') + ' |');
    for (let r = 1; r < rows; r++) {
        lines.push('| ' + Array.from({ length: cols }, (_, c) => formatCell(r, c)).join(' | ') + ' |');
    }
    copyText(lines.join('\n'), `'${g.title}' Markdown 표가 복사되었습니다.`);
}

// 렌더링
function renderHeaderAndToolbar() {
    docCardTitle.textContent = state.title && state.title.trim() ? state.title : '제목 없는 보드';
    docCardDesc.textContent = state.description && state.description.trim()
        ? state.description
        : '설명을 입력하려면 클릭하세요.';

    const g = findGrid(selection.gridId);
    const hasGrid = Boolean(g);
    const hasCells = hasGrid && selection.cells.size > 0;
    $('btn-dup-grid').disabled = !hasGrid;
    $('btn-del-grid').disabled = !hasGrid;
    $('btn-add-row').disabled = !hasGrid;
    $('btn-add-col').disabled = !hasGrid;
    $('btn-bold').disabled = !hasCells;
    $('btn-align-left').disabled = !hasCells;
    $('btn-align-center').disabled = !hasCells;
    $('btn-align-right').disabled = !hasCells;
    $('btn-clear-cells').disabled = !hasCells;

    let isBoldActive = false, alignActive = '';
    if (hasCells) {
        const firstKey = selection.anchor ? cellKey(selection.anchor.r, selection.anchor.c) : Array.from(selection.cells)[0];
        const { r, c } = parseCellKey(firstKey);
        const cell = getCellObj(g, r, c);
        isBoldActive = Boolean(cell && cell.bold);
        alignActive = (cell && cell.align) || 'left';
    }
    $('btn-bold').classList.toggle('active-toggle', isBoldActive);
    $('btn-align-left').classList.toggle('active-toggle', hasCells && alignActive === 'left');
    $('btn-align-center').classList.toggle('active-toggle', hasCells && alignActive === 'center');
    $('btn-align-right').classList.toggle('active-toggle', hasCells && alignActive === 'right');
}

function renderSheets() {
    sheetsContainer.innerHTML = '';
    state.grids.forEach(grid => {
        const isGridSel = selection.gridId === grid.id;
        const rows = getGridRows(grid);
        const cols = getGridCols(grid);
        const headerBg = grid.headerColor || '#2563eb';
        const headerFg = getContrastText(headerBg);

        const card = document.createElement('div');
        card.className = 'sheet-card' + (isGridSel ? ' selected' : '') + (grid.collapsed ? ' collapsed' : '');
        card.dataset.gridId = grid.id;
        card.style.left = grid.x + 'px';
        card.style.top = grid.y + 'px';

        // 헤더 바
        const head = document.createElement('div');
        head.className = 'sheet-head';
        head.style.background = headerBg;
        head.style.color = headerFg;
        head.innerHTML = `
            <div class="sheet-head-left">
                <button type="button" class="sheet-toggle-btn" data-toggle-grid="${grid.id}" title="${grid.collapsed ? '펼치기' : '접기'}" aria-label="${grid.collapsed ? '펼치기' : '접기'}">${grid.collapsed ? '&#9656;' : '&#9662;'}</button>
                <span class="sheet-title" data-title-grid="${grid.id}" title="더블클릭하여 제목 편집">${escapeHtml(grid.title || '제목 없음')}</span>
            </div>
            <div class="sheet-head-right">
                <span class="sheet-dim-pill">${rows}×${cols}</span>
                <button type="button" class="sheet-head-btn" data-del-grid="${grid.id}" title="그리드 삭제" aria-label="그리드 삭제">${iconSvg('ic-close', 'icon-sm')}</button>
            </div>`;

        head.addEventListener('pointerdown', (e) => {
            if (e.target.closest('button') || e.target.closest('input')) return;
            if (e.button !== 0) return;
            e.stopPropagation();
            commitCellEdit(true);
            selection.gridId = grid.id;
            selection.cells.clear();
            selection.anchor = null;
            // 맨 앞으로 이동
            state.grids = state.grids.filter(item => item.id !== grid.id);
            state.grids.push(grid);
            const wp = clientToWorld(e.clientX, e.clientY);
            gridDrag = { grid, startX: wp.x, startY: wp.y, origX: grid.x, origY: grid.y, moved: false };
            renderHeaderAndToolbar();
            renderInspector();
            sheetsContainer.querySelectorAll('.sheet-card').forEach(el => el.classList.toggle('selected', el.dataset.gridId === grid.id));
        });

        head.querySelector(`[data-toggle-grid="${grid.id}"]`).addEventListener('click', (e) => {
            e.stopPropagation();
            toggleGridCollapse(grid.id);
        });
        head.querySelector(`[data-del-grid="${grid.id}"]`).addEventListener('click', (e) => {
            e.stopPropagation();
            deleteGrid(grid.id);
        });
        head.querySelector(`[data-title-grid="${grid.id}"]`).addEventListener('dblclick', (e) => {
            e.stopPropagation();
            const span = e.currentTarget;
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.className = 'sheet-title-input';
            inp.value = grid.title || '';
            span.replaceWith(inp);
            inp.focus();
            inp.select();
            let finished = false;
            const done = (apply) => {
                if (finished) return;
                finished = true;
                if (apply && inp.value.trim() !== grid.title) {
                    pushHistory();
                    grid.title = inp.value.trim() || '제목 없음';
                    saveLocal();
                }
                render();
            };
            inp.addEventListener('keydown', (ke) => {
                ke.stopPropagation();
                if (ke.key === 'Enter') done(true);
                else if (ke.key === 'Escape') done(false);
            });
            inp.addEventListener('blur', () => done(true));
        });

        card.appendChild(head);

        // 본문 (접힌 상태가 아닐 때 렌더링)
        if (!grid.collapsed) {
            const body = document.createElement('div');
            body.className = 'sheet-body';

            const gridRow = document.createElement('div');
            gridRow.className = 'sheet-grid-row';

            const table = document.createElement('table');
            table.className = 'sheet-table';

            // 선택된 행/열 하이라이트용 Set
            const selRows = new Set();
            const selCols = new Set();
            if (isGridSel) {
                selection.cells.forEach(k => {
                    const p = parseCellKey(k);
                    selRows.add(p.r);
                    selCols.add(p.c);
                });
            }

            // colgroup으로 정확한 열 너비 고정
            const colgroup = document.createElement('colgroup');
            const cornerCol = document.createElement('col');
            cornerCol.style.width = '28px';
            colgroup.appendChild(cornerCol);
            grid.colWidths.forEach(w => {
                const col = document.createElement('col');
                col.style.width = w + 'px';
                colgroup.appendChild(col);
            });
            table.appendChild(colgroup);

            // 열 헤더 (A, B, C...)
            const thead = document.createElement('thead');
            const htr = document.createElement('tr');
            const cornerTh = document.createElement('th');
            cornerTh.className = 'sheet-corner-th';
            cornerTh.title = '전체 셀 선택';
            cornerTh.textContent = '⊞';
            cornerTh.addEventListener('pointerdown', (e) => {
                e.stopPropagation();
                commitCellEdit(true);
                selection.anchor = { r: 0, c: 0 };
                selectRectRange(grid.id, 0, 0, rows - 1, cols - 1, false);
                render();
            });
            htr.appendChild(cornerTh);

            for (let c = 0; c < cols; c++) {
                const th = document.createElement('th');
                th.className = 'sheet-col-th' + (selCols.has(c) ? ' hdr-sel' : '');
                th.textContent = colLetter(c);
                th.title = `${colLetter(c)}열 전체 선택 · 우측 경계 드래그로 너비 조정`;
                th.addEventListener('pointerdown', (e) => {
                    if (e.target.closest('.rz-col')) return;
                    e.stopPropagation();
                    commitCellEdit(true);
                    const additive = e.ctrlKey || e.metaKey;
                    if (e.shiftKey && selection.gridId === grid.id && selection.anchor) {
                        selectRectRange(grid.id, 0, selection.anchor.c, rows - 1, c, false);
                    } else {
                        selection.anchor = { r: 0, c };
                        selectRectRange(grid.id, 0, c, rows - 1, c, additive);
                    }
                    render();
                });

                const rzCol = document.createElement('div');
                rzCol.className = 'rz-col';
                rzCol.title = '드래그하여 열 너비 조정 (더블클릭: 자동 맞춤)';
                rzCol.addEventListener('pointerdown', (e) => startResize(e, grid, 'col', -1, c));
                rzCol.addEventListener('dblclick', (e) => { e.stopPropagation(); autoFitColumn(grid, c); });
                th.appendChild(rzCol);
                htr.appendChild(th);
            }
            thead.appendChild(htr);
            table.appendChild(thead);

            // 데이터 행
            const tbody = document.createElement('tbody');
            for (let r = 0; r < rows; r++) {
                const tr = document.createElement('tr');
                tr.style.height = grid.rowHeights[r] + 'px';

                const rth = document.createElement('th');
                rth.className = 'sheet-row-th' + (selRows.has(r) ? ' hdr-sel' : '');
                rth.textContent = String(r + 1);
                rth.title = `${r + 1}행 전체 선택 · 하단 경계 드래그로 높이 조정`;
                rth.addEventListener('pointerdown', (e) => {
                    if (e.target.closest('.rz-row')) return;
                    e.stopPropagation();
                    commitCellEdit(true);
                    const additive = e.ctrlKey || e.metaKey;
                    if (e.shiftKey && selection.gridId === grid.id && selection.anchor) {
                        selectRectRange(grid.id, selection.anchor.r, 0, r, cols - 1, false);
                    } else {
                        selection.anchor = { r, c: 0 };
                        selectRectRange(grid.id, r, 0, r, cols - 1, additive);
                    }
                    render();
                });

                const rzRow = document.createElement('div');
                rzRow.className = 'rz-row';
                rzRow.title = '드래그하여 행 높이 조정';
                rzRow.addEventListener('pointerdown', (e) => startResize(e, grid, 'row', r, -1));
                rth.appendChild(rzRow);
                tr.appendChild(rth);

                for (let c = 0; c < cols; c++) {
                    const td = document.createElement('td');
                    const k = cellKey(r, c);
                    const isCellSel = isGridSel && selection.cells.has(k);
                    const isAnchor = isGridSel && selection.anchor && selection.anchor.r === r && selection.anchor.c === c;
                    td.className = 'sheet-cell' + (isCellSel ? ' cell-sel' : '') + (isAnchor ? ' cell-anchor' : '');
                    td.dataset.r = String(r);
                    td.dataset.c = String(c);

                    const cell = getCellObj(grid, r, c);
                    if (cell && cell.bg) td.style.background = deriveCellBgColor(cell.bg);
                    if (cell && cell.fg) td.style.color = deriveCellFgColor(cell.fg);

                    const inner = document.createElement('div');
                    const align = (cell && cell.align) || 'left';
                    inner.className = 'cell-inner' + (align !== 'left' ? ' align-' + align : '');

                    const linkUrl = getCellLink(cell);
                    const span = document.createElement('span');
                    span.className = 'cell-text' + (cell && cell.bold ? ' is-bold' : '') + (linkUrl ? ' is-link' : '');
                    span.textContent = (cell && cell.text) ? cell.text : (linkUrl || '');
                    inner.appendChild(span);

                    if (linkUrl) {
                        const a = document.createElement('a');
                        a.className = 'cell-link-open';
                        a.href = linkUrl;
                        a.target = '_blank';
                        a.rel = 'noopener noreferrer';
                        a.title = `링크 열기: ${linkUrl}`;
                        a.innerHTML = iconSvg('ic-open-in-new', 'icon-sm');
                        a.addEventListener('pointerdown', (e) => e.stopPropagation());
                        a.addEventListener('click', (e) => e.stopPropagation());
                        inner.appendChild(a);
                    }
                    td.appendChild(inner);

                    // 셀 테두리(열/행) 및 교차점 코너 리사이즈 핸들
                    const rzC = document.createElement('div');
                    rzC.className = 'rz-col';
                    rzC.addEventListener('pointerdown', (e) => startResize(e, grid, 'col', r, c));
                    rzC.addEventListener('dblclick', (e) => { e.stopPropagation(); autoFitColumn(grid, c); });
                    td.appendChild(rzC);

                    const rzR = document.createElement('div');
                    rzR.className = 'rz-row';
                    rzR.addEventListener('pointerdown', (e) => startResize(e, grid, 'row', r, c));
                    td.appendChild(rzR);

                    const rzCorner = document.createElement('div');
                    rzCorner.className = 'rz-corner';
                    rzCorner.title = '교차점 드래그: 열 너비 + 행 높이 동시 조정';
                    rzCorner.addEventListener('pointerdown', (e) => startResize(e, grid, 'both', r, c));
                    td.appendChild(rzCorner);

                    td.addEventListener('pointerdown', (e) => {
                        if (e.button !== 0 || e.target.closest('.rz-col, .rz-row, .rz-corner, .cell-link-open, .cell-inline-editor')) return;
                        e.stopPropagation();
                        if ((e.ctrlKey || e.metaKey) && linkUrl && !e.shiftKey) {
                            window.open(linkUrl, '_blank', 'noopener,noreferrer');
                            return;
                        }
                        commitCellEdit(true);
                        if (e.shiftKey && selection.gridId === grid.id && selection.anchor) {
                            selectRectRange(grid.id, selection.anchor.r, selection.anchor.c, r, c, false);
                        } else if ((e.ctrlKey || e.metaKey) && selection.gridId === grid.id) {
                            if (selection.cells.has(k) && selection.cells.size > 1) {
                                selection.cells.delete(k);
                            } else {
                                selection.cells.add(k);
                                selection.anchor = { r, c };
                            }
                        } else {
                            selection.gridId = grid.id;
                            selection.anchor = { r, c };
                            selection.cells = new Set([k]);
                            cellSelectDrag = { gridId: grid.id, startR: r, startC: c };
                        }
                        render();
                    });

                    td.addEventListener('pointerenter', () => {
                        if (!cellSelectDrag || cellSelectDrag.gridId !== grid.id) return;
                        selectRectRange(grid.id, cellSelectDrag.startR, cellSelectDrag.startC, r, c, false);
                        syncCellSelectionClasses(card, grid);
                    });

                    td.addEventListener('dblclick', (e) => {
                        if (e.target.closest('.rz-col, .rz-row, .rz-corner, .cell-link-open')) return;
                        e.stopPropagation();
                        startCellEdit(grid.id, r, c);
                    });

                    tr.appendChild(td);
                }
                tbody.appendChild(tr);
            }
            table.appendChild(tbody);
            gridRow.appendChild(table);

            // 우측 '+' 열 추가 레일
            const addColBtn = document.createElement('button');
            addColBtn.type = 'button';
            addColBtn.className = 'add-col-rail';
            addColBtn.title = '열 추가';
            addColBtn.setAttribute('aria-label', '열 추가');
            addColBtn.textContent = '+';
            addColBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
            addColBtn.addEventListener('click', (e) => { e.stopPropagation(); insertCol(grid, cols); });
            gridRow.appendChild(addColBtn);

            body.appendChild(gridRow);

            // 하단 '+' 행 추가 레일
            const addRowBtn = document.createElement('button');
            addRowBtn.type = 'button';
            addRowBtn.className = 'add-row-rail';
            addRowBtn.title = '행 추가';
            addRowBtn.setAttribute('aria-label', '행 추가');
            addRowBtn.textContent = '+ 행 추가';
            addRowBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
            addRowBtn.addEventListener('click', (e) => { e.stopPropagation(); insertRow(grid, rows); });
            body.appendChild(addRowBtn);

            card.appendChild(body);
        }
        sheetsContainer.appendChild(card);
    });
}

function syncCellSelectionClasses(cardEl, grid) {
    const selRows = new Set(), selCols = new Set();
    selection.cells.forEach(k => {
        const p = parseCellKey(k);
        selRows.add(p.r); selCols.add(p.c);
    });
    cardEl.querySelectorAll('td.sheet-cell').forEach(td => {
        const r = Number(td.dataset.r), c = Number(td.dataset.c);
        const k = cellKey(r, c);
        td.classList.toggle('cell-sel', selection.cells.has(k));
        td.classList.toggle('cell-anchor', Boolean(selection.anchor && selection.anchor.r === r && selection.anchor.c === c));
    });
    cardEl.querySelectorAll('th.sheet-col-th').forEach((th, idx) => th.classList.toggle('hdr-sel', selCols.has(idx)));
    cardEl.querySelectorAll('th.sheet-row-th').forEach((th, idx) => th.classList.toggle('hdr-sel', selRows.has(idx)));
    renderHeaderAndToolbar();
    renderInspector();
}

// 행 / 열 / 교차점 드래그 리사이즈
function startResize(e, grid, mode, r, c) {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    commitCellEdit(true);
    pushHistory();
    resizeDrag = {
        grid,
        mode,
        r,
        c,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origW: c >= 0 ? grid.colWidths[c] : 0,
        origH: r >= 0 ? grid.rowHeights[r] : 0
    };
}

function autoFitColumn(grid, c) {
    if (!grid || c < 0 || c >= getGridCols(grid)) return;
    pushHistory();
    let maxChars = 4;
    for (let r = 0; r < getGridRows(grid); r++) {
        const cell = getCellObj(grid, r, c);
        const txt = cell && cell.text ? cell.text : '';
        txt.split('\n').forEach(line => {
            let units = 0;
            for (let i = 0; i < line.length; i++) units += line.charCodeAt(i) > 255 ? 1.8 : 1;
            if (units > maxChars) maxChars = units;
        });
    }
    grid.colWidths[c] = Math.min(420, Math.max(MIN_COL_W, Math.round(maxChars * 7.8 + 26)));
    saveLocal();
    render();
    showToast(`${colLetter(c)}열 너비를 내용에 맞췄습니다.`);
}

// 우측 속성 & 서식 Inspector
function renderInspector() {
    const g = findGrid(selection.gridId);
    if (g && selection.cells.size > 0) {
        const count = selection.cells.size;
        const anchor = selection.anchor || parseCellKey(Array.from(selection.cells)[0]);
        const firstCell = getCellObj(g, anchor.r, anchor.c) || { text: '', url: '', bg: '', fg: '', bold: false, align: 'left' };
        const coordLabel = count === 1 ? `${colLetter(anchor.c)}${anchor.r + 1}` : `${count}개 셀`;
        selectionBadge.textContent = count === 1 ? `셀 ${coordLabel}` : `다중 셀 (${count}개)`;

        const singleFields = count === 1 ? `
            <div class="field">
                <label for="insp-cell-text">셀 텍스트 (${coordLabel})</label>
                <textarea id="insp-cell-text" rows="3" placeholder="텍스트 입력 (Shift+Enter 줄바꿈)...">${escapeHtml(firstCell.text || '')}</textarea>
            </div>
            <div class="field">
                <label for="insp-cell-url">하이퍼링크 URL (선택)</label>
                <div class="url-input-row">
                    <input type="text" id="insp-cell-url" value="${escapeHtml(firstCell.url || '')}" placeholder="웹 주소 또는 mailto: 입력" />
                    <button type="button" id="btn-insp-open-url" title="새 탭에서 링크 열기" ${isSafeUrl(getCellLink(firstCell)) ? '' : 'disabled'}>${iconSvg('ic-open-in-new', 'icon-sm')}</button>
                </div>
            </div>` : `
            <div class="hint">
                <b>${escapeHtml(g.title)}</b>에서 <b>${count}개 셀</b>이 선택되었습니다.<br/>
                글자색·배경색·정렬·굵게를 한 번에 변경하거나 <code>Delete</code> 키로 내부 값을 비울 수 있습니다.
            </div>`;

        inspectorContent.innerHTML = `
            ${singleFields}

            <div class="field">
                <label>글자 스타일 · 정렬</label>
                <div class="btn-grid-2">
                    <button type="button" id="insp-btn-bold" class="${firstCell.bold ? 'active-toggle' : ''}">${iconSvg('ic-format-bold', 'icon-sm')}굵게</button>
                    <button type="button" id="insp-btn-reset-style">서식 초기화</button>
                </div>
                <div class="btn-grid-3" style="margin-top:4px;">
                    <button type="button" data-insp-align="left" class="${(firstCell.align || 'left') === 'left' ? 'active-toggle' : ''}">${iconSvg('ic-align-left', 'icon-sm')}좌</button>
                    <button type="button" data-insp-align="center" class="${firstCell.align === 'center' ? 'active-toggle' : ''}">${iconSvg('ic-align-center-h', 'icon-sm')}중</button>
                    <button type="button" data-insp-align="right" class="${firstCell.align === 'right' ? 'active-toggle' : ''}">${iconSvg('ic-align-right', 'icon-sm')}우</button>
                </div>
            </div>

            <div class="field">
                <label>글자색 (Foreground)</label>
                ${renderColorPalette({ colors: PRESET_COLORS, dataAttr: 'data-cell-fg', inputId: 'insp-cell-fg', currentColor: firstCell.fg || '', allowReset: true, resetLabel: '기본', emptyLabel: '기본' })}
            </div>

            <div class="field">
                <label>배경색 (Background · 파스텔 톤)</label>
                ${renderColorPalette({ colors: PRESET_COLORS, dataAttr: 'data-cell-bg', inputId: 'insp-cell-bg', currentColor: firstCell.bg || '', allowReset: true, resetLabel: '투명', emptyLabel: '기본', swatchTransform: deriveCellBgColor })}
            </div>

            <div class="field">
                <label>행 · 열 편집 (기준: ${colLetter(anchor.c)}${anchor.r + 1})</label>
                <div class="btn-grid-3">
                    <button type="button" id="insp-row-above">위 행+</button>
                    <button type="button" id="insp-row-below">아래 행+</button>
                    <button type="button" class="danger" id="insp-row-del">행 삭제</button>
                    <button type="button" id="insp-col-left">좌 열+</button>
                    <button type="button" id="insp-col-right">우 열+</button>
                    <button type="button" class="danger" id="insp-col-del">열 삭제</button>
                </div>
            </div>

            <div class="btn-grid-2">
                <button type="button" class="danger" id="insp-clear-val">${iconSvg('ic-close', 'icon-sm')}값 비우기</button>
                <button type="button" id="insp-select-grid">그리드 속성</button>
            </div>
        `;

        if (count === 1) {
            let textPushed = false;
            $('insp-cell-text').addEventListener('input', (e) => {
                if (!textPushed) { pushHistory(); textPushed = true; }
                const cell = ensureCellObj(g, anchor.r, anchor.c);
                cell.text = e.target.value;
                pruneEmptyCell(g, anchor.r, anchor.c);
                saveLocal();
                renderSheets();
            });
            $('insp-cell-text').addEventListener('change', () => { textPushed = false; });

            let urlPushed = false;
            $('insp-cell-url').addEventListener('input', (e) => {
                if (!urlPushed) { pushHistory(); urlPushed = true; }
                const cell = ensureCellObj(g, anchor.r, anchor.c);
                cell.url = e.target.value.trim();
                pruneEmptyCell(g, anchor.r, anchor.c);
                saveLocal();
                renderSheets();
                $('btn-insp-open-url').disabled = !isSafeUrl(getCellLink(getCellObj(g, anchor.r, anchor.c)));
            });
            $('insp-cell-url').addEventListener('change', () => { urlPushed = false; });

            $('btn-insp-open-url').addEventListener('click', () => {
                const url = getCellLink(getCellObj(g, anchor.r, anchor.c));
                if (isSafeUrl(url)) window.open(url, '_blank', 'noopener,noreferrer');
            });
        }

        $('insp-btn-bold').addEventListener('click', toggleSelectedBold);
        $('insp-btn-reset-style').addEventListener('click', resetSelectedCellStyles);
        inspectorContent.querySelectorAll('[data-insp-align]').forEach(btn => {
            btn.addEventListener('click', () => setSelectedAlign(btn.getAttribute('data-insp-align')));
        });

        bindColorPalette({
            container: inspectorContent,
            dataAttr: 'data-cell-fg',
            inputId: 'insp-cell-fg',
            onInput: (c) => applyToSelectedCells(cell => { cell.fg = c; }, false, false),
            onChange: (c) => applyToSelectedCells(cell => { cell.fg = c; }, true, true),
            onReset: () => applyToSelectedCells(cell => { cell.fg = ''; }, true, true)
        });
        bindColorPalette({
            container: inspectorContent,
            dataAttr: 'data-cell-bg',
            inputId: 'insp-cell-bg',
            swatchTransform: deriveCellBgColor,
            onInput: (c) => applyToSelectedCells(cell => { cell.bg = c; }, false, false),
            onChange: (c) => applyToSelectedCells(cell => { cell.bg = c; }, true, true),
            onReset: () => applyToSelectedCells(cell => { cell.bg = ''; }, true, true)
        });

        $('insp-row-above').addEventListener('click', () => insertRow(g, anchor.r));
        $('insp-row-below').addEventListener('click', () => insertRow(g, anchor.r + 1));
        $('insp-row-del').addEventListener('click', () => deleteRow(g, anchor.r));
        $('insp-col-left').addEventListener('click', () => insertCol(g, anchor.c));
        $('insp-col-right').addEventListener('click', () => insertCol(g, anchor.c + 1));
        $('insp-col-del').addEventListener('click', () => deleteCol(g, anchor.c));
        $('insp-clear-val').addEventListener('click', clearSelectedCellValues);
        $('insp-select-grid').addEventListener('click', () => {
            selection.cells.clear();
            selection.anchor = null;
            render();
        });
        return;
    }

    if (g) {
        selectionBadge.textContent = '그리드 속성';
        const rows = getGridRows(g), cols = getGridCols(g);
        const filledCount = Object.keys(g.cells || {}).length;
        inspectorContent.innerHTML = `
            <div class="field">
                <label for="insp-grid-title">그리드 제목</label>
                <input type="text" id="insp-grid-title" value="${escapeHtml(g.title || '')}" placeholder="예: 일정표, API 목록" />
            </div>

            <div class="field">
                <label>헤더 색상</label>
                ${renderColorPalette({ colors: PRESET_COLORS, dataAttr: 'data-grid-color', inputId: 'insp-grid-color', currentColor: g.headerColor || '#2563eb' })}
            </div>

            <div class="stat-box">
                <div>크기: <b>${rows}행 × ${cols}열</b></div>
                <div>입력 셀: <b>${filledCount}개</b></div>
            </div>

            <div class="btn-grid-2">
                <button type="button" id="insp-grid-toggle">${g.collapsed ? '그리드 펼치기' : '그리드 접기'}</button>
                <button type="button" id="insp-grid-dup">${iconSvg('ic-copy', 'icon-sm')}복제</button>
                <button type="button" id="insp-grid-csv">${iconSvg('ic-description', 'icon-sm')}CSV 저장</button>
                <button type="button" id="insp-grid-md">${iconSvg('ic-code', 'icon-sm')}MD 복사</button>
            </div>

            <button type="button" id="insp-clear-sel">문서 정보 보기</button>
            <button type="button" class="danger" id="insp-grid-del">${iconSvg('ic-delete', 'icon-sm')}그리드 삭제</button>
        `;

        let titlePushed = false;
        $('insp-grid-title').addEventListener('input', (e) => {
            if (!titlePushed) { pushHistory(); titlePushed = true; }
            g.title = e.target.value;
            saveLocal();
            renderSheets();
        });
        $('insp-grid-title').addEventListener('change', () => { titlePushed = false; });

        bindColorPalette({
            container: inspectorContent,
            dataAttr: 'data-grid-color',
            inputId: 'insp-grid-color',
            onInput: (c) => { g.headerColor = c; renderSheets(); },
            onChange: (c) => { pushHistory(); g.headerColor = c; saveLocal(); renderSheets(); }
        });
        $('insp-grid-toggle').addEventListener('click', () => toggleGridCollapse(g.id));
        $('insp-grid-dup').addEventListener('click', duplicateSelectedGrid);
        $('insp-grid-csv').addEventListener('click', exportSelectedCSV);
        $('insp-grid-md').addEventListener('click', exportSelectedMarkdown);
        $('insp-clear-sel').addEventListener('click', () => {
            selection.gridId = null;
            selection.anchor = null;
            selection.cells.clear();
            render();
        });
        $('insp-grid-del').addEventListener('click', () => deleteGrid(g.id));
        return;
    }

    // 문서 정보
    selectionBadge.textContent = '문서 정보';
    const totalGrids = state.grids.length;
    const totalCells = state.grids.reduce((acc, item) => acc + getGridRows(item) * getGridCols(item), 0);
    const listHtml = state.grids.map(item => `
        <div class="sheet-list-row" data-focus-grid="${item.id}">
            <span class="sheet-dot" style="background:${escapeHtml(item.headerColor || '#2563eb')}"></span>
            <span class="sheet-list-name">${escapeHtml(item.title || '제목 없음')}</span>
            <span class="sheet-list-meta">${getGridRows(item)}×${getGridCols(item)}${item.collapsed ? ' · 접힘' : ''}</span>
        </div>`).join('');

    inspectorContent.innerHTML = `
        <div class="field">
            <label for="insp-doc-title">보드 제목</label>
            <input type="text" id="insp-doc-title" value="${escapeHtml(state.title || '')}" placeholder="보드 제목 입력" />
        </div>
        <div class="field">
            <label for="insp-doc-desc">보드 설명</label>
            <textarea id="insp-doc-desc" rows="2" placeholder="보드 목적 및 메모...">${escapeHtml(state.description || '')}</textarea>
        </div>
        <div class="stat-box">
            <div>그리드: <b>${totalGrids}개</b></div>
            <div>전체 셀: <b>${totalCells}개</b></div>
        </div>
        <div class="field">
            <label>그리드 목록 (클릭 시 이동)</label>
            <div class="sheet-list">${listHtml || '<div class="link-empty">생성된 그리드가 없습니다.</div>'}</div>
        </div>
        <div class="hint">
            <b>빠른 조작 팁</b><br/>
            • <b>그리드 생성</b>: 상단 <b>그리드 추가</b>에서 n×m 클릭 생성<br/>
            • <b>크기 조정</b>: 행·열 경계 또는 <b>교차점 모서리</b> 드래그<br/>
            • <b>다중 셀</b>: 셀 드래그 · <code>Shift/Ctrl+클릭</code> 후 FG/BG 일괄 변경 · <code>Del</code> 삭제<br/>
            • <b>링크 열기</b>: 셀 우측 링크 아이콘 또는 <code>Ctrl+클릭</code><br/>
            • <b>시트 붙여넣기</b>: 엑셀/구글시트 복사 후 셀 선택 상태에서 <code>Ctrl+V</code>
        </div>
    `;

    $('insp-doc-title').addEventListener('input', (e) => {
        state.title = e.target.value;
        renderHeaderAndToolbar();
        saveLocal();
    });
    $('insp-doc-desc').addEventListener('input', (e) => {
        state.description = e.target.value;
        renderHeaderAndToolbar();
        saveLocal();
    });
    inspectorContent.querySelectorAll('[data-focus-grid]').forEach(el => {
        el.addEventListener('click', () => focusOnGrid(findGrid(el.getAttribute('data-focus-grid'))));
    });
}

function render() {
    renderHeaderAndToolbar();
    renderSheets();
    renderInspector();
}

// 10x10 그리드 생성 피커 초기화
function initGridPicker() {
    pickerMatrix.innerHTML = '';
    const highlight = (rows, cols) => {
        pickerDimLabel.textContent = `${rows} × ${cols}`;
        pickerRowsInput.value = rows;
        pickerColsInput.value = cols;
        pickerMatrix.querySelectorAll('.picker-cell').forEach(el => {
            const r = Number(el.dataset.r), c = Number(el.dataset.c);
            el.classList.toggle('active', r <= rows && c <= cols);
        });
    };
    for (let r = 1; r <= 10; r++) {
        for (let c = 1; c <= 10; c++) {
            const cell = document.createElement('div');
            cell.className = 'picker-cell';
            cell.dataset.r = String(r);
            cell.dataset.c = String(c);
            cell.addEventListener('mouseenter', () => highlight(r, c));
            cell.addEventListener('click', () => {
                createGrid(r, c, pickerTitleInput.value);
                pickerTitleInput.value = '';
                popover.classList.remove('open');
            });
            pickerMatrix.appendChild(cell);
        }
    }
    highlight(4, 3);
}

// 전역 포인터 / 키보드 / 붙여넣기 이벤트
viewport.addEventListener('contextmenu', (e) => e.preventDefault());

viewport.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#doc-header-card') || e.target.closest('.sheet-card')) return;
    popover.classList.remove('open');
    commitCellEdit(true);

    if (e.button === 2 || e.button === 1 || e.button === 0 || isPanMode || isSpacePressed) {
        panDrag = { startX: e.clientX - view.panX, startY: e.clientY - view.panY, moved: false };
        viewport.classList.add('pan-mode', 'panning');
    }
});

window.addEventListener('pointermove', (e) => {
    if (panDrag) {
        const nx = e.clientX - panDrag.startX;
        const ny = e.clientY - panDrag.startY;
        if (Math.abs(nx - view.panX) > 3 || Math.abs(ny - view.panY) > 3) panDrag.moved = true;
        view.panX = nx;
        view.panY = ny;
        applyViewTransform();
        return;
    }
    if (gridDrag) {
        const wp = clientToWorld(e.clientX, e.clientY);
        const dx = Math.round(wp.x - gridDrag.startX);
        const dy = Math.round(wp.y - gridDrag.startY);
        if (!gridDrag.moved && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
            pushHistory();
            gridDrag.moved = true;
        }
        if (gridDrag.moved) {
            gridDrag.grid.x = gridDrag.origX + dx;
            gridDrag.grid.y = gridDrag.origY + dy;
            const cardEl = sheetsContainer.querySelector(`.sheet-card[data-grid-id="${gridDrag.grid.id}"]`);
            if (cardEl) {
                cardEl.style.left = gridDrag.grid.x + 'px';
                cardEl.style.top = gridDrag.grid.y + 'px';
            }
        }
        return;
    }
    if (resizeDrag) {
        const dx = (e.clientX - resizeDrag.startClientX) / view.scale;
        const dy = (e.clientY - resizeDrag.startClientY) / view.scale;
        const { grid, mode, r, c, origW, origH } = resizeDrag;
        const cardEl = sheetsContainer.querySelector(`.sheet-card[data-grid-id="${grid.id}"]`);
        if ((mode === 'col' || mode === 'both') && c >= 0) {
            const nw = Math.max(MIN_COL_W, Math.round(origW + dx));
            grid.colWidths[c] = nw;
            if (cardEl) {
                const colEl = cardEl.querySelectorAll('colgroup col')[c + 1];
                if (colEl) colEl.style.width = nw + 'px';
            }
        }
        if ((mode === 'row' || mode === 'both') && r >= 0) {
            const nh = Math.max(MIN_ROW_H, Math.round(origH + dy));
            grid.rowHeights[r] = nh;
            if (cardEl) {
                const trEl = cardEl.querySelectorAll('tbody tr')[r];
                if (trEl) trEl.style.height = nh + 'px';
            }
        }
    }
});

window.addEventListener('pointerup', () => {
    if (panDrag) {
        const wasClick = !panDrag.moved;
        panDrag = null;
        viewport.classList.remove('panning');
        if (!isPanMode && !isSpacePressed) viewport.classList.remove('pan-mode');
        if (wasClick && (selection.gridId || selection.cells.size > 0)) {
            selection.gridId = null;
            selection.anchor = null;
            selection.cells.clear();
            render();
        }
    }
    if (gridDrag) {
        if (gridDrag.moved) saveLocal();
        gridDrag = null;
        render();
    }
    if (resizeDrag) {
        resizeDrag = null;
        saveLocal();
    }
    if (cellSelectDrag) {
        cellSelectDrag = null;
    }
});

viewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    setZoom(view.scale * (e.deltaY < 0 ? 1.09 : 0.91), e.clientX, e.clientY);
}, { passive: false });

document.addEventListener('click', (e) => {
    if (!e.target.closest('.popover-anchor')) popover.classList.remove('open');
});

window.addEventListener('paste', (e) => {
    const tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || editingCell) return;
    if (!selection.gridId || !selection.anchor) return;
    const text = e.clipboardData ? e.clipboardData.getData('text/plain') : '';
    if (text) {
        e.preventDefault();
        pasteTsvAtAnchor(text);
    }
});

window.addEventListener('keydown', (e) => {
    const tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || editingCell) return;

    if (e.code === 'Space') {
        e.preventDefault();
        isSpacePressed = true;
        viewport.classList.add('pan-mode');
        return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
        return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b' && selection.cells.size > 0) {
        e.preventDefault();
        toggleSelectedBold();
        return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && selection.cells.size > 0) {
        e.preventDefault();
        copySelectedCellsAsTsv();
        return;
    }
    if (e.key === 'Escape') {
        popover.classList.remove('open');
        if (selection.cells.size > 0) {
            selection.cells.clear();
            selection.anchor = null;
        } else {
            selection.gridId = null;
        }
        render();
        return;
    }

    const g = findGrid(selection.gridId);
    if (!g) return;

    if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        if (selection.cells.size > 0) clearSelectedCellValues();
        else deleteGrid(g.id);
        return;
    }

    if (selection.anchor && !g.collapsed) {
        const { r, c } = selection.anchor;
        const rows = getGridRows(g), cols = getGridCols(g);
        if (e.key === 'F2' || e.key === 'Enter') {
            e.preventDefault();
            startCellEdit(g.id, r, c);
            return;
        }
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) {
            e.preventDefault();
            let nr = r, nc = c;
            if (e.key === 'ArrowUp') nr = Math.max(0, r - 1);
            else if (e.key === 'ArrowDown') nr = Math.min(rows - 1, r + 1);
            else if (e.key === 'ArrowLeft' || (e.key === 'Tab' && e.shiftKey)) nc = Math.max(0, c - 1);
            else if (e.key === 'ArrowRight' || e.key === 'Tab') nc = Math.min(cols - 1, c + 1);
            selection.anchor = { r: nr, c: nc };
            if (!e.shiftKey || e.key === 'Tab') {
                selection.cells = new Set([cellKey(nr, nc)]);
            } else {
                selection.cells.add(cellKey(nr, nc));
            }
            render();
            return;
        }
        // 일반 문자 타이핑 시 즉시 셀 편집 진입
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            startCellEdit(g.id, r, c, e.key);
        }
    }
});

window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
        isSpacePressed = false;
        if (!isPanMode && !panDrag) viewport.classList.remove('pan-mode');
    }
});

// 상단 툴바 이벤트 연결
docHeaderCard.addEventListener('pointerdown', (e) => e.stopPropagation());
docHeaderCard.addEventListener('click', () => {
    selection.gridId = null;
    selection.anchor = null;
    selection.cells.clear();
    inspector.classList.remove('collapsed');
    render();
    const inp = $('insp-doc-title');
    if (inp) inp.focus();
});

$('btn-add-grid').addEventListener('click', (e) => {
    e.stopPropagation();
    popover.classList.toggle('open');
    if (popover.classList.contains('open')) pickerTitleInput.focus();
});

$('btn-picker-create').addEventListener('click', () => {
    createGrid(pickerRowsInput.value, pickerColsInput.value, pickerTitleInput.value);
    pickerTitleInput.value = '';
    popover.classList.remove('open');
});

pickerTitleInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        $('btn-picker-create').click();
    }
});

$('btn-dup-grid').addEventListener('click', duplicateSelectedGrid);
$('btn-del-grid').addEventListener('click', () => deleteGrid(selection.gridId));
$('btn-expand-all').addEventListener('click', () => setAllCollapsed(false));
$('btn-collapse-all').addEventListener('click', () => setAllCollapsed(true));
$('btn-add-row').addEventListener('click', () => {
    const g = findGrid(selection.gridId);
    if (g) insertRow(g, selection.anchor ? selection.anchor.r + 1 : getGridRows(g));
});
$('btn-add-col').addEventListener('click', () => {
    const g = findGrid(selection.gridId);
    if (g) insertCol(g, selection.anchor ? selection.anchor.c + 1 : getGridCols(g));
});
$('btn-bold').addEventListener('click', toggleSelectedBold);
$('btn-align-left').addEventListener('click', () => setSelectedAlign('left'));
$('btn-align-center').addEventListener('click', () => setSelectedAlign('center'));
$('btn-align-right').addEventListener('click', () => setSelectedAlign('right'));
$('btn-clear-cells').addEventListener('click', clearSelectedCellValues);
btnUndo.addEventListener('click', undo);
btnRedo.addEventListener('click', redo);

$('btn-export-json').addEventListener('click', exportJSON);
bindFileOpen({ btn: 'btn-import-json', input: 'file-input', onLoad: importJSONText });
bindFileDrop(viewport, importJSONText);
$('btn-export-csv').addEventListener('click', exportSelectedCSV);
$('btn-export-md').addEventListener('click', exportSelectedMarkdown);

$('btn-zoom-out').addEventListener('click', () => setZoom(view.scale - 0.12));
$('btn-zoom-in').addEventListener('click', () => setZoom(view.scale + 0.12));
zoomDisplay.addEventListener('click', () => setZoom(1));
$('btn-fit').addEventListener('click', fitToScreen);
btnPanMode.addEventListener('click', () => {
    isPanMode = !isPanMode;
    btnPanMode.classList.toggle('active-toggle', isPanMode);
    viewport.classList.toggle('pan-mode', isPanMode);
});

bindInspectorToggle({ collapseBreakpoint: 900 });
bindConfirmReset({
    onConfirm: () => {
        pushHistory();
        state = createDefaultState();
        selection.gridId = null;
        selection.anchor = null;
        selection.cells.clear();
        saveLocal();
        render();
        fitToScreen();
        showToast('샘플 미니 시트 보드로 초기화되었습니다.');
    }
});

// 초기 실행
initGridPicker();
loadLocal();
applyViewTransform();
updateHistoryButtons();
themeReady = true;
render();
