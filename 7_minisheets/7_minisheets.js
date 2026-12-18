/**
 * 7_minisheets - Multi-Grid Canvas Mini Spreadsheet Board
 * - Offline file:// compatible (SPCommon)
 * - Quick n x m grid creation (10x10 popover + direct input), collapse/expand
 * - Row/Col & 2D intersection drag resize, multi-cell selection & batch fg/bg/clear
 * - Inline editing, safe hyperlinks, Excel TSV paste, Undo/Redo, JSON/CSV/Markdown export
 */
const {
    $, escapeHtml, sanitizeFilename, iconSvg, showToast, copyText, downloadText,
    loadJson, saveJson, createKvStore, initTheme, bindInspectorToggle, bindConfirmReset, bindFileOpen, bindFileDrop,
    PRESET_COLORS, parseHexRgb, derivePastelBg, deriveDarkTintBg, getContrastText, renderColorPalette, bindColorPalette,
    SYNTAX_LANGUAGES, SYNTAX_THEMES, highlightCode
} = SPCommon;

const STORAGE_KEY = 'minisheets_data_v1';
const IMAGE_DB_NAME = 'singlepage_minisheets_db';
const IMAGE_STORE_NAME = 'images';
const BOARD_KV_KEY = '__board__';
const THEME_KEY = 'minisheets_theme_v1';
const DEFAULT_TITLE = '업무 미니 시트 보드';
const DEFAULT_DESC = '여러 개의 n×m 미니 표를 자유롭게 배치하고 정리하는 캔버스 시트';
const DEFAULT_COL_W = 124;
const DEFAULT_ROW_H = 30;
const MIN_COL_W = 48;
const MIN_ROW_H = 26;
const DEFAULT_TEXT_W = 380;
const DEFAULT_TEXT_H = 220;
const MIN_TEXT_W = 220;
const MIN_TEXT_H = 120;
const MIN_IMG_W = 160;
const MIN_IMG_H = 100;
const DEFAULT_IMG_W = 420;
const MAX_IMG_DIM = 1600;
const MIN_ZONE_W = 180;
const MIN_ZONE_H = 120;
const DEFAULT_ZONE_W = 460;
const DEFAULT_ZONE_H = 320;
const MAX_HISTORY = 40;
const HL_TOKEN_FIELDS = [
    { key: 'kw', label: '키워드' },
    { key: 'str', label: '문자열' },
    { key: 'num', label: '숫자' },
    { key: 'cmt', label: '주석' },
    { key: 'fn', label: '함수·태그' },
    { key: 'attr', label: '속성·변수' }
];

function createEmptySheet(id, name) {
    return {
        id: id || ('sh_' + Date.now() + '_' + Math.floor(Math.random() * 1000)),
        name: name || '시트 1',
        grids: [],
        texts: [],
        images: [],
        zones: [],
        links: [],
        view: { panX: 0, panY: 0, scale: 1 }
    };
}

function createDefaultState() {
    const firstSheet = {
        id: 'sh_1',
        name: '시트 1',
        grids: [
            {
                id: 'g_sample_1',
                title: '프로젝트 배포 체크리스트',
                x: 60,
                y: 120,
                collapsed: false,
                zebra: false,
                headerStyle: false,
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
                zebra: false,
                headerStyle: false,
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
        ],
        texts: [],
        images: [],
        zones: [],
        links: [],
        view: { panX: 0, panY: 0, scale: 1 }
    };
    return {
        title: DEFAULT_TITLE,
        description: DEFAULT_DESC,
        activeSheetId: firstSheet.id,
        sheets: [firstSheet],
        grids: firstSheet.grids,
        texts: firstSheet.texts,
        images: firstSheet.images,
        zones: firstSheet.zones,
        links: firstSheet.links
    };
}

let state = createDefaultState();
let undoStack = [];
let redoStack = [];
let view = { panX: 0, panY: 0, scale: 1 };
let isSpacePressed = false;
let panDrag = null;
let gridDrag = null;
let resizeDrag = null;
let cellSelectDrag = null;
let marqueeDrag = null;
let marqueeEl = null;
let editingCell = null; // { gridId, r, c }

// 선택 상태: 선택된 그리드 ID (+ 셀 좌표 Set) 또는 선택된 텍스트/이미지/영역/연결선 ID 또는 다중 선택 카드 Set
let selection = {
    gridId: null,
    textId: null,
    imageId: null,
    zoneId: null,
    linkId: null,
    anchor: null, // { r, c }
    cells: new Set(),
    multiCards: new Set() // 'grid:<id>' | 'text:<id>' | 'image:<id>'
};

let linkMode = false;
let linkSource = null; // { kind, id }
let lightboxImageId = null;
let searchResults = [];
let searchActiveIdx = -1;
let searchQuery = '';
let searchHighlight = null; // { sheetId, kind, id, r?, c? }
let sortSkipHeader = true;
let pendingDeleteSheetId = null;
let lastMoveTargetSheetId = '';

const viewport = $('viewport');
const world = $('world');
const linksLayer = $('links-layer');
const sheetsContainer = $('sheets-container');
const sheetTabsList = $('sheet-tabs-list');
const btnAddSheet = $('btn-add-sheet');
const selMoveSheet = $('sel-move-sheet');
const btnMoveSheet = $('btn-move-sheet');
const sheetDeleteModal = $('sheet-delete-modal');
const sheetDeleteMsg = $('sheet-delete-msg');
const inspector = $('inspector');
const inspectorContent = $('inspector-content');
const selectionBadge = $('selection-badge');
const zoomDisplay = $('zoom-display');
const btnUndo = $('btn-undo');
const btnRedo = $('btn-redo');
const btnAddImage = $('btn-add-image');
const btnLinkMode = $('btn-link-mode');
const btnSearch = $('btn-search');
const boardSearchBar = $('board-search-bar');
const boardSearchInput = $('board-search-input');
const boardSearchCount = $('board-search-count');
const boardSearchResults = $('board-search-results');
const imageLightbox = $('image-lightbox');
const lightboxImg = $('lightbox-img');
const lightboxTitle = $('lightbox-title');
const lightboxMeta = $('lightbox-meta');
const popover = $('grid-picker-popover');
const imagePastePopover = $('image-paste-popover');
const imgPasteTitleInput = $('img-paste-title-input');
const imgPasteZone = $('img-paste-zone');
const pickerMatrix = $('picker-matrix');
const pickerDimLabel = $('picker-dim-label');
const pickerTitleInput = $('picker-title-input');
const pickerRowsInput = $('picker-rows-input');
const pickerColsInput = $('picker-cols-input');
let quotaWarned = false;
const imageStore = createKvStore(IMAGE_DB_NAME, IMAGE_STORE_NAME);
const imageDataMap = new Map(); // imageId -> Base64 dataUrl (메모리 캐시 + IndexedDB 동기화)
let useIndexedDb = false;
let legacyLocalLoaded = false;
let boardDirty = false;
let saveTimer = null;
let pruneTimer = null;

function isValidImageDataUrl(v) {
    return typeof v === 'string' && /^data:image\/[a-zA-Z0-9.+-]+;base64,/.test(v);
}

function getImageDataUrl(imgCard) {
    if (!imgCard) return '';
    return imageDataMap.get(imgCard.id) || (isValidImageDataUrl(imgCard.dataUrl) ? imgCard.dataUrl : '');
}

function storeImageData(imgId, dataUrl) {
    if (!imgId || !isValidImageDataUrl(dataUrl)) return;
    imageDataMap.set(imgId, dataUrl);
    if (useIndexedDb) {
        imageStore.put(imgId, dataUrl).catch(() => {
            useIndexedDb = false;
        });
    }
}

function getActiveSheet(targetState = state) {
    if (!targetState || !Array.isArray(targetState.sheets) || !targetState.sheets.length) return null;
    return targetState.sheets.find(s => s.id === targetState.activeSheetId) || targetState.sheets[0];
}

function syncActiveSheetToWorkbook() {
    const active = getActiveSheet(state);
    if (!active) return;
    active.grids = Array.isArray(state.grids) ? state.grids : [];
    active.texts = Array.isArray(state.texts) ? state.texts : [];
    active.images = Array.isArray(state.images) ? state.images : [];
    active.zones = Array.isArray(state.zones) ? state.zones : [];
    active.links = Array.isArray(state.links) ? state.links : [];
    active.view = {
        panX: Number(view.panX) || 0,
        panY: Number(view.panY) || 0,
        scale: Number(view.scale) || 1
    };
}

function applyWorkbookState(wb, restoreView = true) {
    if (!wb || !Array.isArray(wb.sheets) || !wb.sheets.length) {
        wb = createDefaultState();
    }
    state = wb;
    const active = getActiveSheet(state) || state.sheets[0];
    state.activeSheetId = active.id;
    state.grids = active.grids;
    state.texts = active.texts;
    state.images = active.images;
    state.zones = active.zones;
    state.links = active.links;
    if (restoreView && active.view) {
        view.panX = Number(active.view.panX) || 0;
        view.panY = Number(active.view.panY) || 0;
        view.scale = Math.min(2.2, Math.max(0.35, Number(active.view.scale) || 1));
        applyViewTransform();
    }
}

function getAllWorkbookImages(targetState = state) {
    const all = [];
    if (!targetState) return all;
    if (Array.isArray(targetState.sheets)) {
        targetState.sheets.forEach(sh => {
            (sh && Array.isArray(sh.images) ? sh.images : []).forEach(img => all.push(img));
        });
    } else if (Array.isArray(targetState.images)) {
        targetState.images.forEach(img => all.push(img));
    }
    return all;
}

function collectReferencedImageIds() {
    syncActiveSheetToWorkbook();
    const keep = new Set([BOARD_KV_KEY]);
    getAllWorkbookImages(state).forEach(img => { if (img && img.id) keep.add(img.id); });
    const scanStack = (stack) => {
        stack.forEach(snap => {
            try {
                const obj = JSON.parse(snap);
                getAllWorkbookImages(obj).forEach(img => {
                    if (img && img.id) keep.add(img.id);
                });
            } catch (e) { /* ignore */ }
        });
    };
    scanStack(undoStack);
    scanStack(redoStack);
    return keep;
}

function schedulePruneImageStore() {
    if (!useIndexedDb) return;
    clearTimeout(pruneTimer);
    pruneTimer = setTimeout(() => {
        if (!useIndexedDb) return;
        imageStore.prune(collectReferencedImageIds()).catch(() => { });
    }, 300);
}

function serializeSheetForStorage(sh, includeDataUrl) {
    return {
        id: sh.id,
        name: sh.name || '시트',
        grids: sh.grids || [],
        texts: sh.texts || [],
        zones: sh.zones || [],
        links: sh.links || [],
        view: sh.view ? {
            panX: Number(sh.view.panX) || 0,
            panY: Number(sh.view.panY) || 0,
            scale: Number(sh.view.scale) || 1
        } : { panX: 0, panY: 0, scale: 1 },
        images: (sh.images || []).map(img => {
            const meta = {
                id: img.id,
                title: img.title,
                x: img.x,
                y: img.y,
                width: img.width,
                height: img.height,
                naturalWidth: img.naturalWidth,
                naturalHeight: img.naturalHeight,
                collapsed: Boolean(img.collapsed),
                headerColor: img.headerColor,
                memo: img.memo || ''
            };
            if (includeDataUrl) {
                const url = getImageDataUrl(img);
                if (url) meta.dataUrl = url;
            }
            return meta;
        })
    };
}

function serializeStateForStorage(includeDataUrl) {
    syncActiveSheetToWorkbook();
    return {
        title: state.title,
        description: state.description,
        activeSheetId: state.activeSheetId,
        sheets: (state.sheets || []).map(sh => serializeSheetForStorage(sh, includeDataUrl))
    };
}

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
    return /^(?:https?:\/\/|file:\/\/|mailto:)/i.test(u);
}

function openCellLink(url) {
    const u = String(url || '').trim();
    if (!isSafeUrl(u)) return false;
    const win = window.open(u, '_blank', 'noopener,noreferrer');
    if (!win && /^file:\/\//i.test(u)) {
        copyText(u, '브라우저 보안으로 file:// 직접 열기가 차단된 경우 주소창에 붙여넣어 여세요. (경로 복사됨)');
    }
    return true;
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

function findText(textId) {
    return (state.texts || []).find(t => t.id === textId) || null;
}

function findImage(imageId) {
    return (state.images || []).find(img => img.id === imageId) || null;
}

function findZone(zoneId) {
    return (state.zones || []).find(z => z.id === zoneId) || null;
}

function findLink(linkId) {
    return (state.links || []).find(l => l.id === linkId) || null;
}

function pruneDanglingLinks() {
    if (!Array.isArray(state.links)) { state.links = []; return; }
    state.links = state.links.filter(l => {
        if (!l || typeof l !== 'object') return false;
        if (l.fromKind === l.toKind && l.fromId === l.toId) return false;
        return Boolean(getCardByKindAndId(l.fromKind, l.fromId) && getCardByKindAndId(l.toKind, l.toId));
    });
    if (selection.linkId && !findLink(selection.linkId)) {
        selection.linkId = null;
    }
}

function cardSelKey(kind, id) {
    return `${kind}:${id}`;
}

function getCardByKindAndId(kind, id) {
    if (kind === 'grid') return findGrid(id);
    if (kind === 'text') return findText(id);
    if (kind === 'image') return findImage(id);
    return null;
}

function getCardApproxSizeByKind(kind, item) {
    if (kind === 'grid') return getGridApproxSize(item);
    if (kind === 'text') return getTextApproxSize(item);
    if (kind === 'image') return getImageApproxSize(item);
    return { w: 200, h: 120 };
}

function getSelectedMultiCardItems() {
    const out = [];
    selection.multiCards.forEach(k => {
        const idx = k.indexOf(':');
        if (idx <= 0) return;
        const kind = k.slice(0, idx);
        const id = k.slice(idx + 1);
        const item = getCardByKindAndId(kind, id);
        if (item) out.push({ kind, item, key: k });
    });
    return out;
}

function clearSelectionState() {
    selection.gridId = null;
    selection.textId = null;
    selection.imageId = null;
    selection.zoneId = null;
    selection.linkId = null;
    selection.anchor = null;
    selection.cells.clear();
    selection.multiCards.clear();
}

function toggleMultiCardSelection(kind, id) {
    // 기존 단일 선택 카드가 있으면 multiCards로 편입
    if (selection.multiCards.size === 0) {
        if (selection.gridId) selection.multiCards.add(cardSelKey('grid', selection.gridId));
        else if (selection.textId) selection.multiCards.add(cardSelKey('text', selection.textId));
        else if (selection.imageId) selection.multiCards.add(cardSelKey('image', selection.imageId));
    }
    const key = cardSelKey(kind, id);
    if (selection.multiCards.has(key)) selection.multiCards.delete(key);
    else selection.multiCards.add(key);

    selection.gridId = null;
    selection.textId = null;
    selection.imageId = null;
    selection.zoneId = null;
    selection.linkId = null;
    selection.anchor = null;
    selection.cells.clear();

    if (selection.multiCards.size === 1) {
        const only = getSelectedMultiCardItems()[0];
        selection.multiCards.clear();
        if (only) {
            if (only.kind === 'grid') selection.gridId = only.item.id;
            else if (only.kind === 'text') selection.textId = only.item.id;
            else if (only.kind === 'image') selection.imageId = only.item.id;
        }
    }
}

function getCardsIntersectingRect(x1, y1, x2, y2) {
    const rx1 = Math.min(x1, x2), ry1 = Math.min(y1, y2);
    const rx2 = Math.max(x1, x2), ry2 = Math.max(y1, y2);
    const hits = [];
    const check = (kind, item, sz) => {
        if (item.x + sz.w >= rx1 && item.x <= rx2 && item.y + sz.h >= ry1 && item.y <= ry2) {
            hits.push({ kind, item, key: cardSelKey(kind, item.id) });
        }
    };
    state.grids.forEach(g => check('grid', g, getGridApproxSize(g)));
    (state.texts || []).forEach(t => check('text', t, getTextApproxSize(t)));
    (state.images || []).forEach(img => check('image', img, getImageApproxSize(img)));
    return hits;
}

function deleteMultiSelectedCards() {
    const items = getSelectedMultiCardItems();
    if (!items.length) return;
    pushHistory();
    const gIds = new Set(items.filter(x => x.kind === 'grid').map(x => x.item.id));
    const tIds = new Set(items.filter(x => x.kind === 'text').map(x => x.item.id));
    const iIds = new Set(items.filter(x => x.kind === 'image').map(x => x.item.id));
    state.grids = state.grids.filter(g => !gIds.has(g.id));
    state.texts = (state.texts || []).filter(t => !tIds.has(t.id));
    state.images = (state.images || []).filter(img => !iIds.has(img.id));
    pruneDanglingLinks();
    clearSelectionState();
    saveLocal();
    render();
    showToast(`선택한 카드 ${items.length}개를 삭제했습니다.`);
}

function deriveZoneFillBg(hex) {
    const rgb = parseHexRgb(hex || '#2563eb') || { r: 37, g: 99, b: 235 };
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isDarkMode ? 0.14 : 0.08})`;
}

function getLangLabel(langId) {
    const found = SYNTAX_LANGUAGES.find(l => l.id === langId);
    return found ? found.label : 'TEXT';
}

function applyTextHlStyles(bodyEl, textCard) {
    if (!bodyEl || !textCard) return;
    SYNTAX_THEMES.forEach(th => {
        if (th.id !== 'default') bodyEl.classList.remove('sp-hl-theme-' + th.id);
    });
    if (textCard.hlTheme && textCard.hlTheme !== 'default') {
        bodyEl.classList.add('sp-hl-theme-' + textCard.hlTheme);
    }
    const colors = textCard.hlColors || {};
    HL_TOKEN_FIELDS.forEach(({ key }) => {
        const val = colors[key];
        if (val && /^#[0-9a-f]{6}$/i.test(val)) {
            bodyEl.style.setProperty('--hl-' + key, val);
        } else {
            bodyEl.style.removeProperty('--hl-' + key);
        }
    });
}

function renderHighlightedHtml(content, syntax) {
    const raw = String(content == null ? '' : content);
    const html = highlightCode(raw, syntax || 'plain');
    return raw.endsWith('\n') ? html + ' ' : html;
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

function normalizeSheet(rawSheet, idx, opts) {
    const raw = rawSheet && typeof rawSheet === 'object' ? rawSheet : {};
    const requireDataUrl = Boolean(opts && opts.requireDataUrl);
    const rawGrids = Array.isArray(raw.grids) ? raw.grids : [];
    const grids = rawGrids
        .filter(g => g && typeof g === 'object')
        .map((g, gIdx) => {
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
                id: typeof g.id === 'string' && g.id ? g.id : `g_${Date.now()}_${idx}_${gIdx}`,
                title: typeof g.title === 'string' ? g.title : `그리드 ${gIdx + 1}`,
                x: typeof g.x === 'number' ? g.x : 60 + gIdx * 40,
                y: typeof g.y === 'number' ? g.y : 120 + gIdx * 40,
                collapsed: Boolean(g.collapsed),
                zebra: Boolean(g.zebra),
                headerStyle: Boolean(g.headerStyle),
                headerColor: typeof g.headerColor === 'string' && /^#[0-9a-f]{6}$/i.test(g.headerColor) ? g.headerColor : '#2563eb',
                colWidths,
                rowHeights,
                cells
            };
        });
    const validLangs = new Set(SYNTAX_LANGUAGES.map(l => l.id));
    const validThemes = new Set(SYNTAX_THEMES.map(t => t.id));
    const texts = Array.isArray(raw.texts)
        ? raw.texts
            .filter(t => t && typeof t === 'object')
            .map((t, tIdx) => {
                const hlColors = {};
                if (t.hlColors && typeof t.hlColors === 'object') {
                    HL_TOKEN_FIELDS.forEach(({ key }) => {
                        const v = t.hlColors[key];
                        if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) hlColors[key] = v;
                    });
                }
                return {
                    id: typeof t.id === 'string' && t.id ? t.id : `t_${Date.now()}_${idx}_${tIdx}`,
                    title: typeof t.title === 'string' ? t.title : `텍스트 ${tIdx + 1}`,
                    x: typeof t.x === 'number' ? t.x : 60 + tIdx * 40,
                    y: typeof t.y === 'number' ? t.y : 340 + tIdx * 40,
                    width: Math.max(MIN_TEXT_W, Number(t.width) || DEFAULT_TEXT_W),
                    height: Math.max(MIN_TEXT_H, Number(t.height) || DEFAULT_TEXT_H),
                    collapsed: Boolean(t.collapsed),
                    headerColor: typeof t.headerColor === 'string' && /^#[0-9a-f]{6}$/i.test(t.headerColor) ? t.headerColor : '#4f46e5',
                    syntax: validLangs.has(t.syntax) ? t.syntax : 'plain',
                    hlTheme: validThemes.has(t.hlTheme) ? t.hlTheme : 'default',
                    hlColors,
                    content: typeof t.content === 'string' ? t.content : ''
                };
            })
        : [];
    const images = Array.isArray(raw.images)
        ? raw.images
            .filter(img => {
                if (!img || typeof img !== 'object') return false;
                if (requireDataUrl) return isValidImageDataUrl(img.dataUrl);
                return (typeof img.id === 'string' && img.id.length > 0) || isValidImageDataUrl(img.dataUrl);
            })
            .map((img, iIdx) => {
                const id = typeof img.id === 'string' && img.id ? img.id : `img_${Date.now()}_${idx}_${iIdx}`;
                const natW = Math.max(1, Number(img.naturalWidth) || Number(img.width) || DEFAULT_IMG_W);
                const natH = Math.max(1, Number(img.naturalHeight) || Number(img.height) || 260);
                const item = {
                    id,
                    title: typeof img.title === 'string' ? img.title : `이미지 ${iIdx + 1}`,
                    x: typeof img.x === 'number' ? img.x : 60 + iIdx * 40,
                    y: typeof img.y === 'number' ? img.y : 380 + iIdx * 40,
                    width: Math.max(MIN_IMG_W, Number(img.width) || Math.min(DEFAULT_IMG_W, natW)),
                    height: Math.max(MIN_IMG_H, Number(img.height) || Math.round(Math.min(DEFAULT_IMG_W, natW) * (natH / natW))),
                    naturalWidth: natW,
                    naturalHeight: natH,
                    collapsed: Boolean(img.collapsed),
                    headerColor: typeof img.headerColor === 'string' && /^#[0-9a-f]{6}$/i.test(img.headerColor) ? img.headerColor : '#0891b2',
                    memo: typeof img.memo === 'string' ? img.memo : ''
                };
                if (isValidImageDataUrl(img.dataUrl)) item.dataUrl = img.dataUrl;
                return item;
            })
        : [];
    const zones = Array.isArray(raw.zones)
        ? raw.zones
            .filter(z => z && typeof z === 'object')
            .map((z, zIdx) => ({
                id: typeof z.id === 'string' && z.id ? z.id : `z_${Date.now()}_${idx}_${zIdx}`,
                title: typeof z.title === 'string' ? z.title : `영역 ${zIdx + 1}`,
                desc: typeof z.desc === 'string' ? z.desc : '',
                x: typeof z.x === 'number' ? z.x : 40 + zIdx * 40,
                y: typeof z.y === 'number' ? z.y : 80 + zIdx * 40,
                width: Math.max(MIN_ZONE_W, Number(z.width) || DEFAULT_ZONE_W),
                height: Math.max(MIN_ZONE_H, Number(z.height) || DEFAULT_ZONE_H),
                color: typeof z.color === 'string' && /^#[0-9a-f]{6}$/i.test(z.color) ? z.color : '#2563eb',
                borderStyle: ['solid', 'dashed', 'dotted'].includes(z.borderStyle) ? z.borderStyle : 'dashed'
            }))
        : [];
    const validCardMaps = {
        grid: new Set(grids.map(g => g.id)),
        text: new Set(texts.map(t => t.id)),
        image: new Set(images.map(img => img.id))
    };
    const seenPairs = new Set();
    const links = Array.isArray(raw.links)
        ? raw.links
            .filter(l => {
                if (!l || typeof l !== 'object') return false;
                const fk = l.fromKind, tk = l.toKind;
                if (!validCardMaps[fk] || !validCardMaps[tk]) return false;
                if (!validCardMaps[fk].has(l.fromId) || !validCardMaps[tk].has(l.toId)) return false;
                if (fk === tk && l.fromId === l.toId) return false;
                const pairKey = `${fk}:${l.fromId}->${tk}:${l.toId}`;
                if (seenPairs.has(pairKey)) return false;
                seenPairs.add(pairKey);
                return true;
            })
            .map((l, lIdx) => ({
                id: typeof l.id === 'string' && l.id ? l.id : `lnk_${Date.now()}_${idx}_${lIdx}`,
                fromKind: l.fromKind,
                fromId: l.fromId,
                toKind: l.toKind,
                toId: l.toId,
                label: typeof l.label === 'string' ? l.label : '',
                color: typeof l.color === 'string' && /^#[0-9a-f]{6}$/i.test(l.color) ? l.color : '#64748b',
                style: l.style === 'dashed' ? 'dashed' : 'solid'
            }))
        : [];
    const rawView = raw.view && typeof raw.view === 'object' ? raw.view : {};
    return {
        id: typeof raw.id === 'string' && raw.id ? raw.id : `sh_${Date.now()}_${idx + 1}`,
        name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : `시트 ${idx + 1}`,
        grids,
        texts,
        images,
        zones,
        links,
        view: {
            panX: Number(rawView.panX) || 0,
            panY: Number(rawView.panY) || 0,
            scale: Math.min(2.2, Math.max(0.35, Number(rawView.scale) || 1))
        }
    };
}

function normalizeState(raw, opts) {
    if (!raw || typeof raw !== 'object') return null;
    let sheets = [];
    if (Array.isArray(raw.sheets) && raw.sheets.length > 0) {
        const seenIds = new Set();
        sheets = raw.sheets
            .filter(s => s && typeof s === 'object')
            .map((s, idx) => {
                const norm = normalizeSheet(s, idx, opts);
                if (seenIds.has(norm.id)) norm.id = `sh_${Date.now()}_${idx + 1}`;
                seenIds.add(norm.id);
                return norm;
            });
    } else if (Array.isArray(raw.grids)) {
        // 기존 단일 보드 포맷 -> 1번 시트로 자동 마이그레이션
        sheets = [normalizeSheet({
            id: 'sh_1',
            name: '시트 1',
            grids: raw.grids,
            texts: raw.texts,
            images: raw.images,
            zones: raw.zones,
            links: raw.links
        }, 0, opts)];
    } else {
        return null;
    }
    if (!sheets.length) sheets = [createEmptySheet('sh_1', '시트 1')];
    const active = sheets.find(s => s.id === raw.activeSheetId) || sheets[0];
    return {
        title: typeof raw.title === 'string' ? raw.title : DEFAULT_TITLE,
        description: typeof raw.description === 'string' ? raw.description : DEFAULT_DESC,
        activeSheetId: active.id,
        sheets,
        grids: active.grids,
        texts: active.texts,
        images: active.images,
        zones: active.zones,
        links: active.links
    };
}

function writeLocalStorageFallback() {
    const payload = serializeStateForStorage(true);
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        quotaWarned = false;
    } catch (e) {
        if (!quotaWarned) {
            quotaWarned = true;
            showToast('브라우저 자동저장 용량을 초과했습니다. SAVE 버튼으로 JSON 저장을 권장합니다.');
        }
    }
}

function saveBoardNow() {
    boardDirty = false;
    if (useIndexedDb) {
        const boardPayload = serializeStateForStorage(false);
        imageStore.put(BOARD_KV_KEY, boardPayload).catch(() => {
            useIndexedDb = false;
            writeLocalStorageFallback();
        });
        schedulePruneImageStore();
        return;
    }
    writeLocalStorageFallback();
}

function saveLocal(immediate = false) {
    boardDirty = true;
    clearTimeout(saveTimer);
    if (immediate) {
        saveTimer = null;
        saveBoardNow();
        return;
    }
    saveTimer = setTimeout(() => {
        saveTimer = null;
        saveBoardNow();
    }, 250);
}

function flushPendingSave() {
    if (!boardDirty) return;
    clearTimeout(saveTimer);
    saveTimer = null;
    saveBoardNow();
}

function loadLocal() {
    const parsed = loadJson(STORAGE_KEY, null);
    const norm = normalizeState(parsed, { requireDataUrl: false });
    if (norm) {
        legacyLocalLoaded = true;
        getAllWorkbookImages(norm).forEach(img => {
            if (isValidImageDataUrl(img.dataUrl)) {
                imageDataMap.set(img.id, img.dataUrl);
                delete img.dataUrl;
            }
        });
        applyWorkbookState(norm, true);
    }
}

async function initStorage() {
    const ok = await imageStore.ready();
    if (!ok) {
        useIndexedDb = false;
        let removed = false;
        (state.sheets || []).forEach(sh => {
            const before = (sh.images || []).length;
            sh.images = (sh.images || []).filter(img => Boolean(getImageDataUrl(img)));
            if (sh.images.length !== before) removed = true;
        });
        applyWorkbookState(state, false);
        if (removed) {
            validateSelection();
            render();
        }
        return false;
    }
    useIndexedDb = true;

    // 1) IndexedDB에 저장된 보드 본체 로드 (우선)
    const idbBoard = await imageStore.get(BOARD_KV_KEY).catch(() => null);
    const normIdb = normalizeState(idbBoard, { requireDataUrl: false });

    if (normIdb) {
        // IDB 보드 우선 적용 (만약 초기 렌더 직후 사용자가 이미 편집했다면 현재 상태 유지)
        if (!boardDirty) {
            applyWorkbookState(normIdb, true);
        }
        const missingIds = getAllWorkbookImages(state).filter(img => !imageDataMap.has(img.id)).map(img => img.id);
        if (missingIds.length) {
            const loaded = await imageStore.getMany(missingIds).catch(() => ({}));
            Object.entries(loaded || {}).forEach(([id, dataUrl]) => {
                if (isValidImageDataUrl(dataUrl)) imageDataMap.set(id, dataUrl);
            });
        }
    } else if (legacyLocalLoaded || boardDirty) {
        // 2) 최초 1회: 기존 localStorage 데이터를 IndexedDB로 자동 마이그레이션
        const missingIds = getAllWorkbookImages(state).filter(img => !imageDataMap.has(img.id)).map(img => img.id);
        if (missingIds.length) {
            const loaded = await imageStore.getMany(missingIds).catch(() => ({}));
            Object.entries(loaded || {}).forEach(([id, dataUrl]) => {
                if (isValidImageDataUrl(dataUrl)) imageDataMap.set(id, dataUrl);
            });
        }
        const entries = [[BOARD_KV_KEY, serializeStateForStorage(false)]];
        getAllWorkbookImages(state).forEach(img => {
            const cached = imageDataMap.get(img.id);
            if (isValidImageDataUrl(cached)) entries.push([img.id, cached]);
        });
        await imageStore.putMany(entries).catch(() => { });
        try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    }

    (state.sheets || []).forEach(sh => {
        sh.images = (sh.images || []).filter(img => Boolean(imageDataMap.get(img.id)));
    });
    applyWorkbookState(state, false);
    validateSelection();
    render();
    return true;
}

function pushHistory() {
    undoStack.push(JSON.stringify(serializeStateForStorage(false)));
    if (undoStack.length > MAX_HISTORY) undoStack.shift();
    redoStack = [];
    updateHistoryButtons();
}

function undo() {
    if (!undoStack.length) return;
    redoStack.push(JSON.stringify(serializeStateForStorage(false)));
    const restored = normalizeState(JSON.parse(undoStack.pop()), { requireDataUrl: false });
    if (restored) applyWorkbookState(restored, true);
    validateSelection();
    saveLocal();
    render();
    updateHistoryButtons();
    showToast('실행 취소되었습니다.');
}

function redo() {
    if (!redoStack.length) return;
    undoStack.push(JSON.stringify(serializeStateForStorage(false)));
    const restored = normalizeState(JSON.parse(redoStack.pop()), { requireDataUrl: false });
    if (restored) applyWorkbookState(restored, true);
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
    if (!Array.isArray(state.texts)) state.texts = [];
    if (!Array.isArray(state.images)) state.images = [];
    if (!Array.isArray(state.zones)) state.zones = [];
    if (!Array.isArray(state.links)) state.links = [];
    pruneDanglingLinks();
    if (selection.textId && !findText(selection.textId)) {
        selection.textId = null;
    }
    if (selection.imageId && !findImage(selection.imageId)) {
        selection.imageId = null;
    }
    if (selection.zoneId && !findZone(selection.zoneId)) {
        selection.zoneId = null;
    }
    if (selection.linkId && !findLink(selection.linkId)) {
        selection.linkId = null;
    }
    if (selection.multiCards.size > 0) {
        const nextMulti = new Set();
        selection.multiCards.forEach(k => {
            const idx = k.indexOf(':');
            if (idx > 0 && getCardByKindAndId(k.slice(0, idx), k.slice(idx + 1))) {
                nextMulti.add(k);
            }
        });
        selection.multiCards = nextMulti;
    }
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
    const active = getActiveSheet(state);
    if (active) {
        active.view = { panX: view.panX, panY: view.panY, scale: view.scale };
    }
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

function getTextApproxSize(textCard) {
    return {
        w: textCard.collapsed ? 240 : Math.max(MIN_TEXT_W, textCard.width || DEFAULT_TEXT_W),
        h: textCard.collapsed ? 36 : 36 + Math.max(MIN_TEXT_H, textCard.height || DEFAULT_TEXT_H)
    };
}

function getImageApproxSize(imgCard) {
    return {
        w: imgCard.collapsed ? 220 : Math.max(MIN_IMG_W, imgCard.width || DEFAULT_IMG_W),
        h: imgCard.collapsed ? 36 : 36 + Math.max(MIN_IMG_H, imgCard.height || 240)
    };
}

function getZoneContainedCards(zone) {
    if (!zone) return [];
    const x1 = zone.x, y1 = zone.y, x2 = zone.x + zone.width, y2 = zone.y + zone.height;
    const hit = (item, sz) => {
        const cx = item.x + sz.w / 2;
        const cy = item.y + sz.h / 2;
        return cx >= x1 && cx <= x2 && cy >= y1 && cy <= y2;
    };
    const out = [];
    state.grids.forEach(g => { if (hit(g, getGridApproxSize(g))) out.push({ kind: 'grid', item: g }); });
    (state.texts || []).forEach(t => { if (hit(t, getTextApproxSize(t))) out.push({ kind: 'text', item: t }); });
    (state.images || []).forEach(img => { if (hit(img, getImageApproxSize(img))) out.push({ kind: 'image', item: img }); });
    return out;
}

function getNextCardPlacement() {
    const allItems = [
        ...state.grids.map(g => ({ x: g.x, y: g.y, sz: getGridApproxSize(g) })),
        ...(state.texts || []).map(t => ({ x: t.x, y: t.y, sz: getTextApproxSize(t) })),
        ...(state.images || []).map(img => ({ x: img.x, y: img.y, sz: getImageApproxSize(img) }))
    ];
    if (!allItems.length) return { x: 60, y: 120 };
    const last = allItems[allItems.length - 1];
    let x = Math.round(last.x + last.sz.w + 48);
    let y = Math.round(last.y);
    if (x > 2400) {
        x = 60;
        y = Math.round(last.y + last.sz.h + 56);
    }
    return { x, y };
}

function fitToScreen() {
    const texts = state.texts || [];
    const images = state.images || [];
    const zones = state.zones || [];
    if (!state.grids.length && !texts.length && !images.length && !zones.length) {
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
    texts.forEach(t => {
        const sz = getTextApproxSize(t);
        minX = Math.min(minX, t.x);
        minY = Math.min(minY, t.y);
        maxX = Math.max(maxX, t.x + sz.w);
        maxY = Math.max(maxY, t.y + sz.h);
    });
    images.forEach(img => {
        const sz = getImageApproxSize(img);
        minX = Math.min(minX, img.x);
        minY = Math.min(minY, img.y);
        maxX = Math.max(maxX, img.x + sz.w);
        maxY = Math.max(maxY, img.y + sz.h);
    });
    zones.forEach(z => {
        minX = Math.min(minX, z.x);
        minY = Math.min(minY, z.y);
        maxX = Math.max(maxX, z.x + z.width);
        maxY = Math.max(maxY, z.y + z.height);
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
    clearSelectionState();
    selection.gridId = grid.id;
    applyViewTransform();
    render();
}

function focusOnText(textCard) {
    if (!textCard) return;
    const rect = viewport.getBoundingClientRect();
    const sz = getTextApproxSize(textCard);
    view.panX = Math.round(rect.width / 2 - (textCard.x + sz.w / 2) * view.scale);
    view.panY = Math.round(rect.height / 2 - (textCard.y + sz.h / 2) * view.scale);
    clearSelectionState();
    selection.textId = textCard.id;
    applyViewTransform();
    render();
}

function focusOnImage(imgCard) {
    if (!imgCard) return;
    const rect = viewport.getBoundingClientRect();
    const sz = getImageApproxSize(imgCard);
    view.panX = Math.round(rect.width / 2 - (imgCard.x + sz.w / 2) * view.scale);
    view.panY = Math.round(rect.height / 2 - (imgCard.y + sz.h / 2) * view.scale);
    clearSelectionState();
    selection.imageId = imgCard.id;
    applyViewTransform();
    render();
}

function focusOnZone(zone) {
    if (!zone) return;
    const rect = viewport.getBoundingClientRect();
    view.panX = Math.round(rect.width / 2 - (zone.x + zone.width / 2) * view.scale);
    view.panY = Math.round(rect.height / 2 - (zone.y + zone.height / 2) * view.scale);
    clearSelectionState();
    selection.zoneId = zone.id;
    applyViewTransform();
    render();
}

// 그리드 · 텍스트 카드 생성 · 복제 · 삭제 · 행/열 추가/삭제
function createGrid(rows, cols, customTitle) {
    const rCnt = Math.min(50, Math.max(1, Number(rows) || 4));
    const cCnt = Math.min(26, Math.max(1, Number(cols) || 3));
    pushHistory();

    const { x, y } = getNextCardPlacement();
    const color = PRESET_COLORS[(10 + state.grids.length) % PRESET_COLORS.length];
    const grid = {
        id: 'g_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        title: (customTitle && customTitle.trim()) ? customTitle.trim() : `시트 ${state.grids.length + 1}`,
        x, y,
        collapsed: false,
        zebra: false,
        headerStyle: false,
        headerColor: color,
        colWidths: Array.from({ length: cCnt }, () => DEFAULT_COL_W),
        rowHeights: Array.from({ length: rCnt }, () => DEFAULT_ROW_H),
        cells: {}
    };
    state.grids.push(grid);
    clearSelectionState();
    selection.gridId = grid.id;
    selection.anchor = { r: 0, c: 0 };
    selection.cells = new Set(['0:0']);
    saveLocal();
    render();
    showToast(`'${grid.title}' (${rCnt}×${cCnt}) 그리드가 생성되었습니다.`);
    return grid;
}

function createTextCard(opts) {
    const cfg = opts || {};
    if (!Array.isArray(state.texts)) state.texts = [];
    pushHistory();
    const { x, y } = getNextCardPlacement();
    const color = cfg.headerColor || PRESET_COLORS[(18 + state.texts.length) % PRESET_COLORS.length];
    const textCard = {
        id: 't_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        title: (cfg.title && cfg.title.trim()) ? cfg.title.trim() : `텍스트 ${state.texts.length + 1}`,
        x, y,
        width: Math.max(MIN_TEXT_W, Number(cfg.width) || DEFAULT_TEXT_W),
        height: Math.max(MIN_TEXT_H, Number(cfg.height) || DEFAULT_TEXT_H),
        collapsed: false,
        headerColor: color,
        syntax: cfg.syntax || 'plain',
        hlTheme: cfg.hlTheme || 'default',
        hlColors: {},
        content: typeof cfg.content === 'string' ? cfg.content : ''
    };
    state.texts.push(textCard);
    clearSelectionState();
    selection.textId = textCard.id;
    saveLocal();
    render();
    const ta = sheetsContainer.querySelector(`.text-card[data-text-id="${textCard.id}"] .text-edit-layer`);
    if (ta) ta.focus();
    showToast(`'${textCard.title}' 텍스트 카드가 추가되었습니다.`);
    return textCard;
}

// 클립보드 Blob -> 최적화된 Base64 Data URL 변환 (최대 1600px, WebP q=0.85 우선)
function blobToOptimizedBase64(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('이미지 읽기 실패'));
        reader.onload = () => {
            const rawDataUrl = String(reader.result || '');
            if (!/^data:image\//.test(rawDataUrl)) {
                reject(new Error('올바른 이미지 데이터가 아닙니다.'));
                return;
            }
            if (typeof Image === 'undefined') {
                resolve({ dataUrl: rawDataUrl, naturalWidth: DEFAULT_IMG_W, naturalHeight: 260 });
                return;
            }
            const img = new Image();
            img.onerror = () => resolve({ dataUrl: rawDataUrl, naturalWidth: DEFAULT_IMG_W, naturalHeight: 260 });
            img.onload = () => {
                const nw = Math.max(1, img.naturalWidth || DEFAULT_IMG_W);
                const nh = Math.max(1, img.naturalHeight || 260);
                let tw = nw, th = nh;
                if (nw > MAX_IMG_DIM || nh > MAX_IMG_DIM) {
                    const ratio = Math.min(MAX_IMG_DIM / nw, MAX_IMG_DIM / nh);
                    tw = Math.max(1, Math.round(nw * ratio));
                    th = Math.max(1, Math.round(nh * ratio));
                }
                let finalUrl = rawDataUrl;
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = tw;
                    canvas.height = th;
                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                        ctx.drawImage(img, 0, 0, tw, th);
                        const webp = canvas.toDataURL('image/webp', 0.85);
                        if (webp && webp.startsWith('data:image/webp;base64,') && (tw < nw || webp.length < rawDataUrl.length)) {
                            finalUrl = webp;
                        } else if (tw < nw) {
                            const png = canvas.toDataURL('image/png');
                            if (png && png.startsWith('data:image/png;base64,')) finalUrl = png;
                        }
                    }
                } catch (e) { /* canvas unavailable: keep rawDataUrl */ }
                resolve({ dataUrl: finalUrl, naturalWidth: tw, naturalHeight: th });
            };
            img.src = rawDataUrl;
        };
        reader.readAsDataURL(blob);
    });
}

function createImageCard(opts) {
    const cfg = opts || {};
    if (!cfg.dataUrl || !/^data:image\/[a-zA-Z0-9.+-]+;base64,/.test(cfg.dataUrl)) return null;
    if (!Array.isArray(state.images)) state.images = [];
    pushHistory();
    const { x, y } = getNextCardPlacement();
    const nw = Math.max(1, Number(cfg.naturalWidth) || DEFAULT_IMG_W);
    const nh = Math.max(1, Number(cfg.naturalHeight) || 260);
    const fitRatio = Math.min(1, 480 / nw, 360 / nh);
    const dispW = Math.max(MIN_IMG_W, Math.round(nw * fitRatio));
    const dispH = Math.max(MIN_IMG_H, Math.round(nh * fitRatio));
    const color = cfg.headerColor || PRESET_COLORS[(14 + state.images.length) % PRESET_COLORS.length];
    const imgCard = {
        id: 'img_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        title: (cfg.title && cfg.title.trim()) ? cfg.title.trim() : `이미지 ${state.images.length + 1}`,
        x, y,
        width: Math.max(MIN_IMG_W, Number(cfg.width) || dispW),
        height: Math.max(MIN_IMG_H, Number(cfg.height) || dispH),
        naturalWidth: nw,
        naturalHeight: nh,
        collapsed: false,
        headerColor: color,
        memo: typeof cfg.memo === 'string' ? cfg.memo : ''
    };
    storeImageData(imgCard.id, cfg.dataUrl);
    state.images.push(imgCard);
    clearSelectionState();
    selection.imageId = imgCard.id;
    saveLocal();
    render();
    showToast(`'${imgCard.title}' 이미지 카드가 추가되었습니다.`);
    return imgCard;
}

async function addImageFromBlob(blob, customTitle) {
    try {
        const res = await blobToOptimizedBase64(blob);
        createImageCard({
            title: customTitle,
            dataUrl: res.dataUrl,
            naturalWidth: res.naturalWidth,
            naturalHeight: res.naturalHeight
        });
    } catch (e) {
        showToast('클립보드 이미지를 불러오지 못했습니다.');
    }
}

// 클립보드 이미지 존재 여부 감지 (Async Clipboard API 가능 시 버튼 자동 활성화/비활성화)
let clipboardProbeMode = 'unknown'; // 'unknown' | 'supported' | 'restricted'
async function checkClipboardImageState(allowPrompt = false) {
    if (!btnAddImage) return null;
    if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
        clipboardProbeMode = 'restricted';
        btnAddImage.disabled = false;
        btnAddImage.title = '클립보드 이미지를 Base64 이미지 카드로 추가 (클릭 또는 Ctrl+V)';
        return null;
    }
    if (!allowPrompt && navigator.permissions && typeof navigator.permissions.query === 'function') {
        try {
            const perm = await navigator.permissions.query({ name: 'clipboard-read' });
            if (perm.state === 'denied') {
                clipboardProbeMode = 'restricted';
                btnAddImage.disabled = false;
                btnAddImage.title = '클립보드 이미지를 Base64 이미지 카드로 추가 (클릭 또는 Ctrl+V)';
                return null;
            }
            if (perm.state === 'prompt') {
                // 백그라운드에서 권한 팝업 강제 표시 방지: 클릭 시 확인/붙여넣기 진행
                return null;
            }
        } catch (e) { /* permissions API 미지원 시 직접 조회 시도 */ }
    }
    try {
        const items = await navigator.clipboard.read();
        const hasImage = items.some(it => Array.isArray(it.types) && it.types.some(t => t.startsWith('image/')));
        clipboardProbeMode = 'supported';
        btnAddImage.disabled = !hasImage;
        btnAddImage.title = hasImage
            ? '클립보드 이미지를 Base64 이미지 카드로 추가'
            : '클립보드에 이미지가 없습니다 (이미지를 복사하면 활성화됩니다)';
        return hasImage;
    } catch (e) {
        clipboardProbeMode = 'restricted';
        btnAddImage.disabled = false;
        btnAddImage.title = '클립보드 이미지를 Base64 이미지 카드로 추가 (클릭 후 Ctrl+V)';
        return null;
    }
}

async function readClipboardImageDirect() {
    if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') return { status: 'restricted' };
    try {
        const items = await navigator.clipboard.read();
        for (const item of items) {
            const imgType = (item.types || []).find(t => t.startsWith('image/'));
            if (imgType) {
                const blob = await item.getType(imgType);
                clipboardProbeMode = 'supported';
                return { status: 'ok', blob };
            }
        }
        clipboardProbeMode = 'supported';
        return { status: 'empty' };
    } catch (e) {
        clipboardProbeMode = 'restricted';
        return { status: 'restricted' };
    }
}

function createZone(opts) {
    const cfg = opts || {};
    if (!Array.isArray(state.zones)) state.zones = [];
    pushHistory();

    let x, y, width = DEFAULT_ZONE_W, height = DEFAULT_ZONE_H;
    const multiItems = getSelectedMultiCardItems();
    const selG = findGrid(selection.gridId);
    const selT = findText(selection.textId);
    const selI = findImage(selection.imageId);
    if (typeof cfg.x === 'number' && typeof cfg.y === 'number') {
        x = cfg.x; y = cfg.y;
        width = Math.max(MIN_ZONE_W, Number(cfg.width) || DEFAULT_ZONE_W);
        height = Math.max(MIN_ZONE_H, Number(cfg.height) || DEFAULT_ZONE_H);
    } else if (multiItems.length > 0) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        multiItems.forEach(({ kind, item }) => {
            const sz = getCardApproxSizeByKind(kind, item);
            minX = Math.min(minX, item.x);
            minY = Math.min(minY, item.y);
            maxX = Math.max(maxX, item.x + sz.w);
            maxY = Math.max(maxY, item.y + sz.h);
        });
        x = Math.max(12, Math.round(minX - 24));
        y = Math.max(12, Math.round(minY - 52));
        width = Math.max(MIN_ZONE_W, Math.round(maxX - minX + 48));
        height = Math.max(MIN_ZONE_H, Math.round(maxY - minY + 76));
    } else if (selG || selT || selI) {
        const target = selG || selT || selI;
        const sz = selG ? getGridApproxSize(selG) : (selT ? getTextApproxSize(selT) : getImageApproxSize(selI));
        x = Math.max(12, Math.round(target.x - 24));
        y = Math.max(12, Math.round(target.y - 52));
        width = Math.max(MIN_ZONE_W, Math.round(sz.w + 48));
        height = Math.max(MIN_ZONE_H, Math.round(sz.h + 76));
    } else {
        const pos = getNextCardPlacement();
        x = Math.max(20, pos.x - 16);
        y = Math.max(60, pos.y - 24);
    }

    const color = cfg.color || PRESET_COLORS[(10 + state.zones.length * 3) % PRESET_COLORS.length];
    const zone = {
        id: 'z_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        title: (cfg.title && cfg.title.trim()) ? cfg.title.trim() : `영역 ${state.zones.length + 1}`,
        desc: typeof cfg.desc === 'string' ? cfg.desc : '',
        x, y, width, height,
        color,
        borderStyle: ['solid', 'dashed', 'dotted'].includes(cfg.borderStyle) ? cfg.borderStyle : 'dashed'
    };
    state.zones.push(zone);
    clearSelectionState();
    selection.zoneId = zone.id;
    saveLocal();
    render();
    showToast(`'${zone.title}' 영역 박스가 추가되었습니다.`);
    return zone;
}

function duplicateSelectedZone() {
    const src = findZone(selection.zoneId);
    if (!src) return;
    pushHistory();
    const copy = JSON.parse(JSON.stringify(src));
    copy.id = 'z_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    copy.title = src.title + ' (복사본)';
    copy.x = Math.round(src.x + 40);
    copy.y = Math.round(src.y + 40);
    state.zones.push(copy);
    selection.gridId = null;
    selection.textId = null;
    selection.imageId = null;
    selection.zoneId = copy.id;
    selection.anchor = null;
    selection.cells.clear();
    saveLocal();
    render();
    showToast(`'${copy.title}' 영역 박스가 복제되었습니다.`);
}

function deleteZone(zoneId) {
    const z = findZone(zoneId);
    if (!z) return;
    pushHistory();
    state.zones = (state.zones || []).filter(item => item.id !== zoneId);
    if (selection.zoneId === zoneId) selection.zoneId = null;
    saveLocal();
    render();
    showToast(`'${z.title}' 영역 박스가 삭제되었습니다.`);
}

function duplicateSelectedCard() {
    const g = findGrid(selection.gridId);
    if (g) { duplicateSelectedGrid(); return; }
    const t = findText(selection.textId);
    if (t) { duplicateSelectedText(); return; }
    const img = findImage(selection.imageId);
    if (img) { duplicateSelectedImage(); return; }
    const z = findZone(selection.zoneId);
    if (z) { duplicateSelectedZone(); return; }
    showToast('복제할 카드 또는 영역을 먼저 선택하세요.');
}

function deleteSelectedCard() {
    if (selection.linkId) { deleteCardLink(selection.linkId); return; }
    if (selection.multiCards.size > 0) { deleteMultiSelectedCards(); return; }
    if (selection.gridId) { deleteGrid(selection.gridId); return; }
    if (selection.textId) { deleteTextCard(selection.textId); return; }
    if (selection.imageId) { deleteImageCard(selection.imageId); return; }
    if (selection.zoneId) { deleteZone(selection.zoneId); return; }
    showToast('삭제할 카드 또는 영역을 먼저 선택하세요.');
}

function duplicateSelectedImage() {
    const src = findImage(selection.imageId);
    if (!src) return;
    const srcDataUrl = getImageDataUrl(src);
    if (!srcDataUrl) return;
    pushHistory();
    const copy = JSON.parse(JSON.stringify(src));
    delete copy.dataUrl;
    copy.id = 'img_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    copy.title = src.title + ' (복사본)';
    copy.x = Math.round(src.x + 40);
    copy.y = Math.round(src.y + 40);
    storeImageData(copy.id, srcDataUrl);
    state.images.push(copy);
    selection.gridId = null;
    selection.textId = null;
    selection.imageId = copy.id;
    selection.anchor = null;
    selection.cells.clear();
    saveLocal();
    render();
    showToast(`'${copy.title}' 이미지 카드가 복제되었습니다.`);
}

function deleteImageCard(imageId) {
    const img = findImage(imageId);
    if (!img) return;
    pushHistory();
    state.images = (state.images || []).filter(item => item.id !== imageId);
    if (selection.imageId === imageId) selection.imageId = null;
    if (lightboxImageId === imageId) closeImageLightbox();
    pruneDanglingLinks();
    saveLocal();
    render();
    showToast(`'${img.title}' 이미지 카드가 삭제되었습니다.`);
}

function toggleImageCollapse(imageId) {
    const img = findImage(imageId);
    if (!img) return;
    pushHistory();
    img.collapsed = !img.collapsed;
    saveLocal();
    render();
}

function duplicateSelectedText() {
    const src = findText(selection.textId);
    if (!src) return;
    pushHistory();
    const copy = JSON.parse(JSON.stringify(src));
    copy.id = 't_' + Date.now();
    copy.title = src.title + ' (복사본)';
    copy.x = Math.round(src.x + 40);
    copy.y = Math.round(src.y + 40);
    state.texts.push(copy);
    selection.gridId = null;
    selection.textId = copy.id;
    selection.imageId = null;
    selection.anchor = null;
    selection.cells.clear();
    saveLocal();
    render();
    showToast(`'${copy.title}' 텍스트 카드가 복제되었습니다.`);
}

function deleteTextCard(textId) {
    const t = findText(textId);
    if (!t) return;
    pushHistory();
    state.texts = (state.texts || []).filter(item => item.id !== textId);
    if (selection.textId === textId) selection.textId = null;
    pruneDanglingLinks();
    saveLocal();
    render();
    showToast(`'${t.title}' 텍스트 카드가 삭제되었습니다.`);
}

function toggleTextCollapse(textId) {
    const t = findText(textId);
    if (!t) return;
    pushHistory();
    t.collapsed = !t.collapsed;
    saveLocal();
    render();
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
    selection.textId = null;
    selection.imageId = null;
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
    pruneDanglingLinks();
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
    const texts = state.texts || [];
    const images = state.images || [];
    if (!state.grids.length && !texts.length && !images.length) return;
    pushHistory();
    state.grids.forEach(g => { g.collapsed = flag; });
    texts.forEach(t => { t.collapsed = flag; });
    images.forEach(img => { img.collapsed = flag; });
    if (flag) {
        selection.cells.clear();
        selection.anchor = null;
    }
    saveLocal();
    render();
    showToast(flag ? '모든 카드를 접었습니다.' : '모든 카드를 펼쳤습니다.');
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
    const fullState = serializeStateForStorage(true);
    downloadText(`${base}_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(fullState, null, 2), 'application/json');
    showToast('JSON 파일로 저장되었습니다.');
}

function importJSONText(raw) {
    try {
        const parsed = normalizeState(JSON.parse(raw), { requireDataUrl: true });
        if (!parsed) throw new Error('invalid');
        pushHistory();
        const idbEntries = [];
        getAllWorkbookImages(parsed).forEach(img => {
            if (isValidImageDataUrl(img.dataUrl)) {
                imageDataMap.set(img.id, img.dataUrl);
                idbEntries.push([img.id, img.dataUrl]);
                delete img.dataUrl;
            }
        });
        if (useIndexedDb && idbEntries.length) {
            imageStore.putMany(idbEntries).catch(() => { useIndexedDb = false; });
        }
        applyWorkbookState(parsed, true);
        clearSelectionState();
        saveLocal(true);
        render();
        fitToScreen();
        const sCnt = (state.sheets || []).length;
        const tCnt = (state.texts || []).length;
        const iCnt = (state.images || []).length;
        const zCnt = (state.zones || []).length;
        const lCnt = (state.links || []).length;
        showToast(`'${state.title}' 보드(시트 ${sCnt}개 · 현재 시트 그리드 ${state.grids.length}개${tCnt ? `, 텍스트 ${tCnt}개` : ''}${iCnt ? `, 이미지 ${iCnt}개` : ''}${zCnt ? `, 영역 ${zCnt}개` : ''}${lCnt ? `, 연결 ${lCnt}개` : ''})를 불러왔습니다.`);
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
    const t = findText(selection.textId);
    if (t) {
        const lang = t.syntax && t.syntax !== 'plain' ? t.syntax : '';
        const md = `### ${t.title || '텍스트'}\n\n\`\`\`${lang}\n${t.content || ''}\n\`\`\``;
        copyText(md, `'${t.title}' 텍스트 카드가 Markdown으로 복사되었습니다.`);
        return;
    }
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

// =========================================================================
// #2 다중 선택 카드 정렬 · 균등 배분
// =========================================================================
function getCardRenderSize(kind, item) {
    if (sheetsContainer && item) {
        const sel = kind === 'grid'
            ? `.sheet-card[data-grid-id="${item.id}"]`
            : kind === 'text'
                ? `.text-card[data-text-id="${item.id}"]`
                : kind === 'image'
                    ? `.image-card[data-image-id="${item.id}"]`
                    : '';
        const el = sel ? sheetsContainer.querySelector(sel) : null;
        if (el && el.offsetWidth > 0 && el.offsetHeight > 0) {
            return { w: el.offsetWidth, h: el.offsetHeight };
        }
    }
    return getCardApproxSizeByKind(kind, item);
}

function alignMultiSelectedCards(mode) {
    const items = getSelectedMultiCardItems();
    if (items.length < 2) {
        showToast('정렬하려면 2개 이상의 카드를 선택하세요.');
        return false;
    }
    if ((mode === 'distH' || mode === 'distV') && items.length < 3) {
        showToast('균등 배분은 3개 이상의 카드를 선택해야 합니다.');
        return false;
    }
    const boxes = items.map(({ kind, item }) => {
        const sz = getCardRenderSize(kind, item);
        return { kind, item, x: item.x, y: item.y, w: sz.w, h: sz.h };
    });
    pushHistory();
    if (mode === 'left') {
        const minX = Math.min(...boxes.map(b => b.x));
        boxes.forEach(b => { b.item.x = Math.round(minX); });
    } else if (mode === 'centerH') {
        const minX = Math.min(...boxes.map(b => b.x));
        const maxR = Math.max(...boxes.map(b => b.x + b.w));
        const midX = (minX + maxR) / 2;
        boxes.forEach(b => { b.item.x = Math.round(midX - b.w / 2); });
    } else if (mode === 'right') {
        const maxR = Math.max(...boxes.map(b => b.x + b.w));
        boxes.forEach(b => { b.item.x = Math.round(maxR - b.w); });
    } else if (mode === 'top') {
        const minY = Math.min(...boxes.map(b => b.y));
        boxes.forEach(b => { b.item.y = Math.round(minY); });
    } else if (mode === 'middleV') {
        const minY = Math.min(...boxes.map(b => b.y));
        const maxB = Math.max(...boxes.map(b => b.y + b.h));
        const midY = (minY + maxB) / 2;
        boxes.forEach(b => { b.item.y = Math.round(midY - b.h / 2); });
    } else if (mode === 'bottom') {
        const maxB = Math.max(...boxes.map(b => b.y + b.h));
        boxes.forEach(b => { b.item.y = Math.round(maxB - b.h); });
    } else if (mode === 'distH') {
        const sorted = [...boxes].sort((a, b) => a.x - b.x);
        const first = sorted[0], last = sorted[sorted.length - 1];
        const totalSpan = (last.x + last.w) - first.x;
        const totalW = sorted.reduce((acc, b) => acc + b.w, 0);
        const gap = (totalSpan - totalW) / (sorted.length - 1);
        let cursor = first.x + first.w + gap;
        for (let i = 1; i < sorted.length - 1; i++) {
            sorted[i].item.x = Math.round(cursor);
            cursor += sorted[i].w + gap;
        }
    } else if (mode === 'distV') {
        const sorted = [...boxes].sort((a, b) => a.y - b.y);
        const first = sorted[0], last = sorted[sorted.length - 1];
        const totalSpan = (last.y + last.h) - first.y;
        const totalH = sorted.reduce((acc, b) => acc + b.h, 0);
        const gap = (totalSpan - totalH) / (sorted.length - 1);
        let cursor = first.y + first.h + gap;
        for (let i = 1; i < sorted.length - 1; i++) {
            sorted[i].item.y = Math.round(cursor);
            cursor += sorted[i].h + gap;
        }
    }
    saveLocal();
    render();
    const labelMap = {
        left: '좌측 정렬', centerH: '가로 중앙 정렬', right: '우측 정렬',
        top: '상단 정렬', middleV: '세로 중앙 정렬', bottom: '하단 정렬',
        distH: '가로 균등 배분', distV: '세로 균등 배분'
    };
    showToast(`${items.length}개 카드 ${labelMap[mode] || '정렬'} 완료`);
    return true;
}

// =========================================================================
// #3 이미지 라이트박스 확대 보기 & 클립보드 재복사
// =========================================================================
function openImageLightbox(imgCard) {
    if (!imgCard || !imageLightbox) return false;
    const src = getImageDataUrl(imgCard);
    if (!src) {
        showToast('이미지 데이터를 찾을 수 없습니다.');
        return false;
    }
    lightboxImageId = imgCard.id;
    if (lightboxTitle) lightboxTitle.textContent = imgCard.title || '이미지';
    if (lightboxMeta) lightboxMeta.textContent = `${imgCard.naturalWidth || Math.round(imgCard.width)}×${imgCard.naturalHeight || Math.round(imgCard.height)}`;
    if (lightboxImg) {
        lightboxImg.src = src;
        lightboxImg.alt = imgCard.title || '이미지';
    }
    imageLightbox.classList.add('open');
    return true;
}

function closeImageLightbox() {
    lightboxImageId = null;
    if (imageLightbox) imageLightbox.classList.remove('open');
}

async function copyImageCardToClipboard(imgCard) {
    if (!imgCard) return false;
    const dataUrl = getImageDataUrl(imgCard);
    if (!dataUrl) {
        showToast('복사할 이미지 데이터가 없습니다.');
        return false;
    }
    if (typeof Image !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.write === 'function' && typeof ClipboardItem !== 'undefined') {
        try {
            const pngBlob = await new Promise((resolve, reject) => {
                const img = new Image();
                img.onload = () => {
                    try {
                        const canvas = document.createElement('canvas');
                        canvas.width = img.naturalWidth || imgCard.naturalWidth || 1;
                        canvas.height = img.naturalHeight || imgCard.naturalHeight || 1;
                        const ctx = canvas.getContext('2d');
                        if (!ctx) { reject(new Error('no-ctx')); return; }
                        ctx.drawImage(img, 0, 0);
                        canvas.toBlob((blob) => {
                            if (blob) resolve(blob);
                            else reject(new Error('no-blob'));
                        }, 'image/png');
                    } catch (err) { reject(err); }
                };
                img.onerror = () => reject(new Error('img-load'));
                img.src = dataUrl;
            });
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
            showToast(`'${imgCard.title || '이미지'}'가 클립보드에 이미지로 복사되었습니다.`);
            return 'image';
        } catch (e) { /* fallback to Data URL text copy below */ }
    }
    copyText(dataUrl, '브라우저 환경 제한으로 이미지 대신 Base64 데이터로 복사되었습니다.');
    return 'dataUrl';
}

// =========================================================================
// #5 그리드 열 정렬 (자연어/숫자 정렬 · 빈 셀 하단 고정 · 행 높이 동반 이동)
// =========================================================================
function sortGridByColumn(grid, colIdx, dir = 'asc', skipHeader = true) {
    if (!grid) return false;
    const rows = getGridRows(grid);
    const cols = getGridCols(grid);
    if (colIdx < 0 || colIdx >= cols) return false;
    const startRow = (skipHeader && rows > 1) ? 1 : 0;
    if (rows - startRow < 2) {
        showToast('정렬할 데이터 행이 2개 이상 필요합니다.');
        return false;
    }
    pushHistory();
    const rowData = [];
    for (let r = startRow; r < rows; r++) {
        const keyCell = getCellObj(grid, r, colIdx);
        const sortText = keyCell && typeof keyCell.text === 'string' ? keyCell.text.trim() : '';
        const cellsByCol = [];
        for (let c = 0; c < cols; c++) {
            const cell = getCellObj(grid, r, c);
            cellsByCol.push(cell ? { ...cell } : null);
        }
        rowData.push({ origR: r, height: grid.rowHeights[r], sortText, cellsByCol });
    }
    const mult = dir === 'desc' ? -1 : 1;
    rowData.sort((a, b) => {
        const aEmpty = a.sortText === '';
        const bEmpty = b.sortText === '';
        if (aEmpty && bEmpty) return a.origR - b.origR;
        if (aEmpty) return 1;
        if (bEmpty) return -1;
        const cmp = a.sortText.localeCompare(b.sortText, 'ko', { numeric: true, sensitivity: 'base' });
        return cmp !== 0 ? cmp * mult : a.origR - b.origR;
    });
    const nextCells = {};
    for (let r = 0; r < startRow; r++) {
        for (let c = 0; c < cols; c++) {
            const cell = getCellObj(grid, r, c);
            if (cell) nextCells[cellKey(r, c)] = cell;
        }
    }
    rowData.forEach((item, idx) => {
        const nr = startRow + idx;
        grid.rowHeights[nr] = item.height;
        item.cellsByCol.forEach((cell, c) => {
            if (cell) nextCells[cellKey(nr, c)] = cell;
        });
    });
    grid.cells = nextCells;
    saveLocal();
    render();
    showToast(`${colLetter(colIdx)}열 기준 ${dir === 'desc' ? '내림차순' : '오름차순'}으로 정렬했습니다.`);
    return true;
}

// =========================================================================
// #6 카드 간 경량 연결선 (화살표 + 라벨)
// =========================================================================
function setLinkMode(flag) {
    linkMode = Boolean(flag);
    linkSource = null;
    if (document.body && document.body.classList) {
        document.body.classList.toggle('link-mode-active', linkMode);
    }
    if (btnLinkMode) btnLinkMode.classList.toggle('active-toggle', linkMode);
    if (linkMode) {
        showToast('연결 모드: 출발 카드 → 대상 카드를 순서대로 클릭하세요. (Esc 종료)');
    }
    renderSheets();
}

function handleLinkModeCardClick(kind, id) {
    if (!linkMode) return false;
    if (!linkSource) {
        linkSource = { kind, id };
        const srcCard = getCardByKindAndId(kind, id);
        showToast(`출발: '${(srcCard && srcCard.title) || '카드'}' → 연결할 대상 카드를 클릭하세요. (Esc 취소)`);
        renderSheets();
        return true;
    }
    if (linkSource.kind === kind && linkSource.id === id) {
        linkSource = null;
        showToast('출발 카드 선택이 해제되었습니다.');
        renderSheets();
        return true;
    }
    const created = createCardLink(linkSource.kind, linkSource.id, kind, id);
    linkSource = null;
    if (created) render();
    else renderSheets();
    return true;
}

function createCardLink(fromKind, fromId, toKind, toId, label = '') {
    if (!Array.isArray(state.links)) state.links = [];
    if (fromKind === toKind && fromId === toId) {
        showToast('같은 카드끼리는 연결할 수 없습니다.');
        return null;
    }
    const fromCard = getCardByKindAndId(fromKind, fromId);
    const toCard = getCardByKindAndId(toKind, toId);
    if (!fromCard || !toCard) return null;
    const existing = state.links.find(l => l.fromKind === fromKind && l.fromId === fromId && l.toKind === toKind && l.toId === toId);
    if (existing) {
        clearSelectionState();
        selection.linkId = existing.id;
        render();
        showToast('이미 연결된 카드입니다. 기존 연결선을 선택했습니다.');
        return existing;
    }
    pushHistory();
    const link = {
        id: 'lnk_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        fromKind,
        fromId,
        toKind,
        toId,
        label: String(label || ''),
        color: '#64748b',
        style: 'solid'
    };
    state.links.push(link);
    clearSelectionState();
    selection.linkId = link.id;
    saveLocal();
    render();
    showToast(`'${fromCard.title || '카드'}' → '${toCard.title || '카드'}' 연결선이 추가되었습니다.`);
    return link;
}

function deleteCardLink(linkId) {
    const lnk = findLink(linkId);
    if (!lnk) return;
    pushHistory();
    state.links = (state.links || []).filter(l => l.id !== linkId);
    if (selection.linkId === linkId) selection.linkId = null;
    saveLocal();
    render();
    showToast('연결선이 삭제되었습니다.');
}

function getCardLinks(kind, id) {
    return (state.links || []).filter(l => (l.fromKind === kind && l.fromId === id) || (l.toKind === kind && l.toId === id));
}

function getAllConnectableCards() {
    const out = [];
    state.grids.forEach(g => out.push({ kind: 'grid', id: g.id, title: g.title || '그리드', typeLabel: '그리드' }));
    (state.texts || []).forEach(t => out.push({ kind: 'text', id: t.id, title: t.title || '텍스트', typeLabel: '텍스트' }));
    (state.images || []).forEach(img => out.push({ kind: 'image', id: img.id, title: img.title || '이미지', typeLabel: '이미지' }));
    return out;
}

function computeLinkEndpoints(fromRect, toRect) {
    const fcx = fromRect.x + fromRect.w / 2;
    const fcy = fromRect.y + fromRect.h / 2;
    const tcx = toRect.x + toRect.w / 2;
    const tcy = toRect.y + toRect.h / 2;
    const dx = tcx - fcx;
    const dy = tcy - fcy;
    let x1, y1, x2, y2, cx1, cy1, cx2, cy2;
    if (Math.abs(dx) >= Math.abs(dy)) {
        if (dx >= 0) {
            x1 = fromRect.x + fromRect.w; y1 = fcy;
            x2 = toRect.x; y2 = tcy;
            const c = Math.max(48, Math.min(180, Math.abs(x2 - x1) * 0.45));
            cx1 = x1 + c; cy1 = y1;
            cx2 = x2 - c; cy2 = y2;
        } else {
            x1 = fromRect.x; y1 = fcy;
            x2 = toRect.x + toRect.w; y2 = tcy;
            const c = Math.max(48, Math.min(180, Math.abs(x2 - x1) * 0.45));
            cx1 = x1 - c; cy1 = y1;
            cx2 = x2 + c; cy2 = y2;
        }
    } else {
        if (dy >= 0) {
            x1 = fcx; y1 = fromRect.y + fromRect.h;
            x2 = tcx; y2 = toRect.y;
            const c = Math.max(48, Math.min(180, Math.abs(y2 - y1) * 0.45));
            cx1 = x1; cy1 = y1 + c;
            cx2 = x2; cy2 = y2 - c;
        } else {
            x1 = fcx; y1 = fromRect.y;
            x2 = tcx; y2 = toRect.y + toRect.h;
            const c = Math.max(48, Math.min(180, Math.abs(y2 - y1) * 0.45));
            cx1 = x1; cy1 = y1 - c;
            cx2 = x2; cy2 = y2 + c;
        }
    }
    const midX = 0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2;
    const midY = 0.125 * y1 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y2;
    return {
        d: `M ${Math.round(x1)} ${Math.round(y1)} C ${Math.round(cx1)} ${Math.round(cy1)}, ${Math.round(cx2)} ${Math.round(cy2)}, ${Math.round(x2)} ${Math.round(y2)}`,
        midX: Math.round(midX),
        midY: Math.round(midY)
    };
}

function renderLinks() {
    if (!linksLayer) return;
    linksLayer.innerHTML = '';
    const links = state.links || [];
    if (!links.length) return;
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const mk = (tag) => (typeof document.createElementNS === 'function'
        ? document.createElementNS(SVG_NS, tag)
        : document.createElement(tag));

    const defs = mk('defs');
    const markerIds = new Map();
    const ensureMarker = (color) => {
        const hex = /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : '#64748b';
        if (markerIds.has(hex)) return markerIds.get(hex);
        const id = 'ms-arrow-' + hex.slice(1);
        const marker = mk('marker');
        marker.setAttribute('id', id);
        marker.setAttribute('viewBox', '0 0 10 10');
        marker.setAttribute('refX', '9');
        marker.setAttribute('refY', '5');
        marker.setAttribute('markerWidth', '7');
        marker.setAttribute('markerHeight', '7');
        marker.setAttribute('orient', 'auto-start-reverse');
        const arrow = mk('path');
        arrow.setAttribute('d', 'M 0 1 L 10 5 L 0 9 z');
        arrow.setAttribute('fill', hex);
        marker.appendChild(arrow);
        defs.appendChild(marker);
        markerIds.set(hex, id);
        return id;
    };
    const frag = document.createDocumentFragment();
    frag.appendChild(defs);

    links.forEach(lnk => {
        const fromCard = getCardByKindAndId(lnk.fromKind, lnk.fromId);
        const toCard = getCardByKindAndId(lnk.toKind, lnk.toId);
        if (!fromCard || !toCard) return;
        const fsz = getCardRenderSize(lnk.fromKind, fromCard);
        const tsz = getCardRenderSize(lnk.toKind, toCard);
        const geo = computeLinkEndpoints(
            { x: fromCard.x, y: fromCard.y, w: fsz.w, h: fsz.h },
            { x: toCard.x, y: toCard.y, w: tsz.w, h: tsz.h }
        );
        const isSel = selection.linkId === lnk.id;
        const strokeColor = isSel ? '#2563eb' : (lnk.color || '#64748b');
        const markerId = ensureMarker(strokeColor);

        const g = mk('g');
        g.setAttribute('class', 'card-link-group' + (isSel ? ' selected' : ''));
        g.setAttribute('data-link-id', lnk.id);

        const hit = mk('path');
        hit.setAttribute('class', 'card-link-hit');
        hit.setAttribute('d', geo.d);

        const path = mk('path');
        path.setAttribute('class', 'card-link-path');
        path.setAttribute('d', geo.d);
        path.setAttribute('stroke', strokeColor);
        if (lnk.style === 'dashed') path.setAttribute('stroke-dasharray', '6 5');
        path.setAttribute('marker-end', `url(#${markerId})`);

        const selectThisLink = (e) => {
            e.stopPropagation();
            commitCellEdit(true);
            clearSelectionState();
            selection.linkId = lnk.id;
            render();
        };
        hit.addEventListener('pointerdown', selectThisLink);

        g.appendChild(hit);
        g.appendChild(path);

        if (lnk.label && lnk.label.trim()) {
            const labelTxt = lnk.label.trim();
            const estW = Math.max(36, Math.min(200, labelTxt.length * 8 + 18));
            const rect = mk('rect');
            rect.setAttribute('class', 'card-link-label-bg');
            rect.setAttribute('x', String(Math.round(geo.midX - estW / 2)));
            rect.setAttribute('y', String(Math.round(geo.midY - 11)));
            rect.setAttribute('width', String(Math.round(estW)));
            rect.setAttribute('height', '22');
            rect.setAttribute('rx', '6');
            rect.addEventListener('pointerdown', selectThisLink);

            const txt = mk('text');
            txt.setAttribute('class', 'card-link-label-text');
            txt.setAttribute('x', String(geo.midX));
            txt.setAttribute('y', String(geo.midY));
            txt.textContent = labelTxt;
            g.appendChild(rect);
            g.appendChild(txt);
        }
        frag.appendChild(g);
    });
    linksLayer.appendChild(frag);
}

// =========================================================================
// 엑셀형 멀티 시트 관리 (하단 시트 탭 · 추가 · 전환 · 이름 변경 · 삭제 경고)
// =========================================================================
function getSheetItemCounts(sheet) {
    if (!sheet) return { grids: 0, texts: 0, images: 0, zones: 0, total: 0 };
    const grids = Array.isArray(sheet.grids) ? sheet.grids.length : 0;
    const texts = Array.isArray(sheet.texts) ? sheet.texts.length : 0;
    const images = Array.isArray(sheet.images) ? sheet.images.length : 0;
    const zones = Array.isArray(sheet.zones) ? sheet.zones.length : 0;
    return { grids, texts, images, zones, total: grids + texts + images + zones };
}

function getNextSheetName() {
    const names = new Set((state.sheets || []).map(s => (s.name || '').trim()));
    let n = (state.sheets || []).length + 1;
    while (names.has(`시트 ${n}`)) n++;
    return `시트 ${n}`;
}

function addSheet(customName) {
    commitCellEdit(true);
    syncActiveSheetToWorkbook();
    pushHistory();
    const name = (typeof customName === 'string' && customName.trim()) ? customName.trim() : getNextSheetName();
    const sh = createEmptySheet(null, name);
    state.sheets.push(sh);
    state.activeSheetId = sh.id;
    applyWorkbookState(state, true);
    clearSelectionState();
    if (linkMode) setLinkMode(false);
    saveLocal();
    render();
    if (sheetTabsList) {
        const lastTab = sheetTabsList.querySelector(`.sheet-tab[data-sheet-id="${sh.id}"]`);
        if (lastTab && typeof lastTab.scrollIntoView === 'function') {
            lastTab.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
        }
    }
    showToast(`'${sh.name}' 시트가 추가되었습니다.`);
    return sh;
}

function switchSheet(sheetId, opts) {
    if (!sheetId || state.activeSheetId === sheetId) return false;
    const target = (state.sheets || []).find(s => s.id === sheetId);
    if (!target) return false;
    commitCellEdit(true);
    syncActiveSheetToWorkbook();
    state.activeSheetId = target.id;
    applyWorkbookState(state, true);
    clearSelectionState();
    if (linkMode) setLinkMode(false);
    saveLocal();
    if (!opts || !opts.silent) render();
    return true;
}

function renameSheet(sheetId, nextName) {
    const sh = (state.sheets || []).find(s => s.id === sheetId);
    if (!sh) return false;
    const trimmed = String(nextName || '').trim();
    if (!trimmed || trimmed === sh.name) return false;
    pushHistory();
    sh.name = trimmed;
    saveLocal();
    render();
    showToast(`시트 이름이 '${sh.name}'(으)로 변경되었습니다.`);
    return true;
}

function startSheetInlineRename(sheetId, tabEl) {
    const sh = (state.sheets || []).find(s => s.id === sheetId);
    if (!sh || !tabEl) return;
    const nameSpan = tabEl.querySelector('.sheet-tab-name');
    if (!nameSpan) return;
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'sheet-tab-input';
    inp.value = sh.name || '';
    inp.maxLength = 40;
    nameSpan.replaceWith(inp);
    inp.focus();
    inp.select();
    let doneFlag = false;
    const finish = (apply) => {
        if (doneFlag) return;
        doneFlag = true;
        if (apply) {
            const val = inp.value.trim();
            if (val && val !== sh.name) {
                renameSheet(sheetId, val);
                return;
            }
        }
        renderSheetTabs();
    };
    inp.addEventListener('pointerdown', (e) => e.stopPropagation());
    inp.addEventListener('click', (e) => e.stopPropagation());
    inp.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); finish(true); }
        else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    });
    inp.addEventListener('blur', () => finish(true));
}

function openSheetDeleteModal(sheet) {
    if (!sheet || !sheetDeleteModal) return;
    pendingDeleteSheetId = sheet.id;
    const c = getSheetItemCounts(sheet);
    const parts = [];
    if (c.grids) parts.push(`그리드 ${c.grids}개`);
    if (c.texts) parts.push(`텍스트 ${c.texts}개`);
    if (c.images) parts.push(`이미지 ${c.images}개`);
    if (c.zones) parts.push(`영역 ${c.zones}개`);
    if (sheetDeleteMsg) {
        sheetDeleteMsg.innerHTML = `<b>'${escapeHtml(sheet.name || '시트')}'</b> 시트에 <b>${parts.join(', ')}</b>가 포함되어 있습니다.<br/>시트와 내부 아이템을 모두 삭제할까요?`;
    }
    sheetDeleteModal.classList.add('open');
}

function closeSheetDeleteModal() {
    pendingDeleteSheetId = null;
    if (sheetDeleteModal) sheetDeleteModal.classList.remove('open');
}

function deleteSheetImmediate(sheetId) {
    if (!Array.isArray(state.sheets) || state.sheets.length <= 1) {
        showToast('시트가 1개 이하인 경우 삭제할 수 없습니다.');
        return false;
    }
    const idx = state.sheets.findIndex(s => s.id === sheetId);
    if (idx < 0) return false;
    commitCellEdit(true);
    syncActiveSheetToWorkbook();
    pushHistory();
    const removed = state.sheets[idx];
    state.sheets.splice(idx, 1);
    if (state.activeSheetId === sheetId) {
        const nextIdx = Math.max(0, Math.min(idx, state.sheets.length - 1));
        state.activeSheetId = state.sheets[nextIdx].id;
    }
    applyWorkbookState(state, true);
    clearSelectionState();
    if (linkMode) setLinkMode(false);
    closeSheetDeleteModal();
    saveLocal();
    render();
    showToast(`'${removed.name || '시트'}' 시트가 삭제되었습니다.`);
    return true;
}

function requestDeleteSheet(sheetId) {
    syncActiveSheetToWorkbook();
    if (!Array.isArray(state.sheets) || state.sheets.length <= 1) {
        showToast('시트가 1개 이하인 경우 삭제할 수 없습니다.');
        return 'blocked';
    }
    const target = state.sheets.find(s => s.id === sheetId);
    if (!target) return 'missing';
    const counts = getSheetItemCounts(target);
    if (counts.total > 0) {
        openSheetDeleteModal(target);
        return 'confirm';
    }
    deleteSheetImmediate(sheetId);
    return 'deleted';
}

function renderSheetTabs() {
    if (!sheetTabsList) return;
    syncActiveSheetToWorkbook();
    sheetTabsList.innerHTML = '';
    const frag = document.createDocumentFragment();
    const sheets = state.sheets || [];
    const canDelete = sheets.length > 1;
    sheets.forEach(sh => {
        const isActive = sh.id === state.activeSheetId;
        const counts = getSheetItemCounts(sh);
        const tab = document.createElement('div');
        tab.className = 'sheet-tab' + (isActive ? ' active' : '');
        tab.dataset.sheetId = sh.id;
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
        tab.title = `${sh.name || '시트'} (더블클릭하여 이름 변경)`;

        const nameSpan = document.createElement('span');
        nameSpan.className = 'sheet-tab-name';
        nameSpan.textContent = sh.name || '시트';
        tab.appendChild(nameSpan);

        if (counts.total > 0) {
            const badge = document.createElement('span');
            badge.className = 'sheet-tab-count';
            badge.textContent = String(counts.total);
            tab.appendChild(badge);
        }

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'sheet-tab-del';
        delBtn.disabled = !canDelete;
        delBtn.title = canDelete ? `'${sh.name || '시트'}' 시트 삭제` : '시트가 1개 이하인 경우 삭제할 수 없습니다';
        delBtn.setAttribute('aria-label', `'${sh.name || '시트'}' 시트 삭제`);
        delBtn.innerHTML = iconSvg('ic-close', 'icon-sm');
        delBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            requestDeleteSheet(sh.id);
        });
        tab.appendChild(delBtn);

        tab.addEventListener('click', () => {
            if (!isActive) switchSheet(sh.id);
        });
        tab.addEventListener('dblclick', (e) => {
            if (e.target.closest('.sheet-tab-del') || e.target.closest('.sheet-tab-input')) return;
            e.stopPropagation();
            startSheetInlineRename(sh.id, tab);
        });

        frag.appendChild(tab);
    });
    sheetTabsList.appendChild(frag);
}

function syncMoveSheetControls(hasMovableSelection) {
    if (!selMoveSheet || !btnMoveSheet) return;
    const otherSheets = (state.sheets || []).filter(s => s.id !== state.activeSheetId);
    if (!otherSheets.length) {
        selMoveSheet.innerHTML = '<option value="">이동할 시트 없음</option>';
        selMoveSheet.value = '';
        selMoveSheet.disabled = true;
        btnMoveSheet.disabled = true;
        return;
    }
    const prevVal = lastMoveTargetSheetId || selMoveSheet.value;
    const validTarget = otherSheets.some(s => s.id === prevVal) ? prevVal : otherSheets[0].id;
    lastMoveTargetSheetId = validTarget;
    selMoveSheet.innerHTML = otherSheets.map(s =>
        `<option value="${escapeHtml(s.id)}"${s.id === validTarget ? ' selected' : ''}>${escapeHtml(s.name || '시트')}</option>`
    ).join('');
    selMoveSheet.value = validTarget;
    selMoveSheet.disabled = false;
    btnMoveSheet.disabled = !hasMovableSelection;
}

function moveSelectedToSheet(targetSheetId) {
    const target = (state.sheets || []).find(s => s.id === targetSheetId);
    if (!target || target.id === state.activeSheetId) {
        showToast('이동할 대상 시트를 선택하세요.');
        return false;
    }

    const moveGrids = [];
    const moveTexts = [];
    const moveImages = [];
    const moveZones = [];

    if (selection.multiCards.size > 0) {
        getSelectedMultiCardItems().forEach(({ kind, item }) => {
            if (kind === 'grid') moveGrids.push(item);
            else if (kind === 'text') moveTexts.push(item);
            else if (kind === 'image') moveImages.push(item);
        });
    } else if (selection.zoneId) {
        const z = findZone(selection.zoneId);
        if (z) {
            moveZones.push(z);
            getZoneContainedCards(z).forEach(({ kind, item }) => {
                if (kind === 'grid') moveGrids.push(item);
                else if (kind === 'text') moveTexts.push(item);
                else if (kind === 'image') moveImages.push(item);
            });
        }
    } else if (selection.gridId) {
        const g = findGrid(selection.gridId);
        if (g) moveGrids.push(g);
    } else if (selection.textId) {
        const t = findText(selection.textId);
        if (t) moveTexts.push(t);
    } else if (selection.imageId) {
        const img = findImage(selection.imageId);
        if (img) moveImages.push(img);
    }

    const cardCount = moveGrids.length + moveTexts.length + moveImages.length;
    const zoneCount = moveZones.length;
    if (cardCount === 0 && zoneCount === 0) {
        showToast('이동할 카드 또는 영역을 먼저 선택하세요.');
        return false;
    }

    commitCellEdit(true);
    syncActiveSheetToWorkbook();
    pushHistory();

    // 대상 시트 기존 아이템과 ±12px 이내 완전 겹침 시 묶음 전체를 +32px씩 오프셋 보정
    const existingCoords = [
        ...(target.grids || []),
        ...(target.texts || []),
        ...(target.images || []),
        ...(target.zones || [])
    ].map(it => ({ x: Number(it.x) || 0, y: Number(it.y) || 0 }));
    const movingAll = [...moveZones, ...moveGrids, ...moveTexts, ...moveImages];
    let offset = 0;
    for (let step = 0; step < 12; step++) {
        const hasCollision = movingAll.some(m =>
            existingCoords.some(ex => Math.abs((m.x + offset) - ex.x) <= 12 && Math.abs((m.y + offset) - ex.y) <= 12)
        );
        if (!hasCollision) break;
        offset += 32;
    }
    if (offset > 0) {
        movingAll.forEach(m => {
            m.x = Math.round(m.x + offset);
            m.y = Math.round(m.y + offset);
        });
    }

    const gIds = new Set(moveGrids.map(g => g.id));
    const tIds = new Set(moveTexts.map(t => t.id));
    const iIds = new Set(moveImages.map(img => img.id));
    const zIds = new Set(moveZones.map(z => z.id));
    const isMovedCard = (kind, id) => (kind === 'grid' && gIds.has(id))
        || (kind === 'text' && tIds.has(id))
        || (kind === 'image' && iIds.has(id));

    // 현재 시트에서 제거
    state.grids = state.grids.filter(g => !gIds.has(g.id));
    state.texts = (state.texts || []).filter(t => !tIds.has(t.id));
    state.images = (state.images || []).filter(img => !iIds.has(img.id));
    state.zones = (state.zones || []).filter(z => !zIds.has(z.id));

    // 연결선 분배: 양쪽 모두 이동 시 대상 시트로 보존, 한쪽만 이동 시 정리
    const keptLinks = [];
    const movedLinks = [];
    (state.links || []).forEach(lnk => {
        const fMoved = isMovedCard(lnk.fromKind, lnk.fromId);
        const tMoved = isMovedCard(lnk.toKind, lnk.toId);
        if (fMoved && tMoved) movedLinks.push(lnk);
        else if (!fMoved && !tMoved) keptLinks.push(lnk);
    });
    state.links = keptLinks;

    // 대상 시트에 추가
    if (!Array.isArray(target.grids)) target.grids = [];
    if (!Array.isArray(target.texts)) target.texts = [];
    if (!Array.isArray(target.images)) target.images = [];
    if (!Array.isArray(target.zones)) target.zones = [];
    if (!Array.isArray(target.links)) target.links = [];
    target.grids.push(...moveGrids);
    target.texts.push(...moveTexts);
    target.images.push(...moveImages);
    target.zones.push(...moveZones);
    target.links.push(...movedLinks);

    lastMoveTargetSheetId = target.id;
    clearSelectionState();
    syncActiveSheetToWorkbook();
    saveLocal();
    render();

    const parts = [];
    if (zoneCount) parts.push(`영역 ${zoneCount}개`);
    if (cardCount) parts.push(`카드 ${cardCount}개`);
    showToast(`'${target.name || '시트'}'(으)로 ${parts.join(' · ')}를 이동했습니다.`);
    return true;
}

// =========================================================================
// #1 전역 빠른 검색 (Ctrl+F · 전체 시트 통합 검색)
// =========================================================================
function buildSnippet(text, qLower) {
    const raw = String(text || '').replace(/\s+/g, ' ').trim();
    if (!raw) return '';
    const idx = raw.toLowerCase().indexOf(qLower);
    if (idx < 0 || raw.length <= 44) return raw.slice(0, 48);
    const start = Math.max(0, idx - 14);
    const end = Math.min(raw.length, idx + qLower.length + 24);
    return (start > 0 ? '…' : '') + raw.slice(start, end) + (end < raw.length ? '…' : '');
}

function openSearchBar() {
    if (!boardSearchBar) return;
    boardSearchBar.classList.add('open');
    if (boardSearchInput) {
        boardSearchInput.focus();
        boardSearchInput.select();
        runBoardSearch(boardSearchInput.value, false);
    }
}

function closeSearchBar() {
    if (boardSearchBar) boardSearchBar.classList.remove('open');
    searchHighlight = null;
    applySearchHighlightClasses();
}

function applySearchHighlightClasses() {
    if (!sheetsContainer) return;
    sheetsContainer.querySelectorAll('.search-match').forEach(el => el.classList.remove('search-match'));
    if (!searchHighlight) return;
    const h = searchHighlight;
    if (h.sheetId && h.sheetId !== state.activeSheetId) return;
    if (h.kind === 'grid') {
        const card = sheetsContainer.querySelector(`.sheet-card[data-grid-id="${h.id}"]`);
        if (!card) return;
        if (typeof h.r === 'number' && typeof h.c === 'number') {
            const td = card.querySelector(`td[data-r="${h.r}"][data-c="${h.c}"]`);
            if (td) { td.classList.add('search-match'); return; }
        }
        card.classList.add('search-match');
    } else if (h.kind === 'text') {
        const el = sheetsContainer.querySelector(`.text-card[data-text-id="${h.id}"]`);
        if (el) el.classList.add('search-match');
    } else if (h.kind === 'image') {
        const el = sheetsContainer.querySelector(`.image-card[data-image-id="${h.id}"]`);
        if (el) el.classList.add('search-match');
    } else if (h.kind === 'zone') {
        const el = sheetsContainer.querySelector(`.zone-box[data-zone-id="${h.id}"]`);
        if (el) el.classList.add('search-match');
    }
}

function renderSearchResults() {
    if (!boardSearchCount || !boardSearchResults) return;
    boardSearchCount.textContent = searchResults.length
        ? `${searchActiveIdx + 1} / ${searchResults.length}`
        : '0 / 0';
    if (!searchResults.length) {
        boardSearchResults.innerHTML = '';
        boardSearchResults.classList.remove('has-items');
        return;
    }
    const maxShow = Math.min(searchResults.length, 40);
    let html = '';
    for (let i = 0; i < maxShow; i++) {
        const item = searchResults[i];
        html += `
            <div class="search-res-item${i === searchActiveIdx ? ' active' : ''}" data-search-idx="${i}">
                <div class="search-res-main">
                    <span class="search-res-title">${escapeHtml(item.title)}</span>
                    <span class="search-res-snippet">${escapeHtml(item.snippet)}</span>
                </div>
                <span class="search-res-tag">${escapeHtml(item.tag)}</span>
            </div>`;
    }
    boardSearchResults.innerHTML = html;
    boardSearchResults.classList.add('has-items');
    boardSearchResults.querySelectorAll('[data-search-idx]').forEach(el => {
        el.addEventListener('click', () => {
            const idx = Number(el.getAttribute('data-search-idx'));
            focusSearchResult(idx, false);
        });
    });
}

function runBoardSearch(query, autoFocusFirst = true) {
    syncActiveSheetToWorkbook();
    searchQuery = String(query || '').trim();
    const q = searchQuery.toLowerCase();
    searchResults = [];
    searchActiveIdx = -1;
    if (!q) {
        searchHighlight = null;
        renderSearchResults();
        applySearchHighlightClasses();
        return searchResults;
    }
    const sheets = state.sheets || [];
    const multiSheet = sheets.length > 1;
    sheets.forEach(sh => {
        const prefix = multiSheet ? `[${sh.name || '시트'}] ` : '';
        (sh.grids || []).forEach(g => {
            const gTitle = g.title || '그리드';
            if (gTitle.toLowerCase().includes(q)) {
                searchResults.push({ sheetId: sh.id, sheetName: sh.name, kind: 'grid', id: g.id, title: prefix + gTitle, snippet: gTitle, tag: '그리드' });
            }
            const rows = getGridRows(g), cols = getGridCols(g);
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const cell = getCellObj(g, r, c);
                    if (!cell) continue;
                    const txt = cell.text || '';
                    const url = cell.url || '';
                    if (txt.toLowerCase().includes(q) || url.toLowerCase().includes(q)) {
                        const matchedSrc = txt.toLowerCase().includes(q) ? txt : url;
                        searchResults.push({
                            sheetId: sh.id,
                            sheetName: sh.name,
                            kind: 'grid',
                            id: g.id,
                            r, c,
                            title: prefix + gTitle,
                            snippet: buildSnippet(matchedSrc, q),
                            tag: `${colLetter(c)}${r + 1}`
                        });
                    }
                }
            }
        });
        (sh.texts || []).forEach(t => {
            const tTitle = t.title || '텍스트';
            const content = t.content || '';
            if (tTitle.toLowerCase().includes(q) || content.toLowerCase().includes(q)) {
                const matchedSrc = content.toLowerCase().includes(q) ? content : tTitle;
                searchResults.push({
                    sheetId: sh.id,
                    sheetName: sh.name,
                    kind: 'text',
                    id: t.id,
                    title: prefix + tTitle,
                    snippet: buildSnippet(matchedSrc, q),
                    tag: getLangLabel(t.syntax)
                });
            }
        });
        (sh.images || []).forEach(img => {
            const iTitle = img.title || '이미지';
            const memo = img.memo || '';
            if (iTitle.toLowerCase().includes(q) || memo.toLowerCase().includes(q)) {
                const matchedSrc = memo.toLowerCase().includes(q) ? memo : iTitle;
                searchResults.push({
                    sheetId: sh.id,
                    sheetName: sh.name,
                    kind: 'image',
                    id: img.id,
                    title: prefix + iTitle,
                    snippet: buildSnippet(matchedSrc, q),
                    tag: '이미지'
                });
            }
        });
        (sh.zones || []).forEach(z => {
            const zTitle = z.title || '영역';
            const desc = z.desc || '';
            if (zTitle.toLowerCase().includes(q) || desc.toLowerCase().includes(q)) {
                const matchedSrc = desc.toLowerCase().includes(q) ? desc : zTitle;
                searchResults.push({
                    sheetId: sh.id,
                    sheetName: sh.name,
                    kind: 'zone',
                    id: z.id,
                    title: prefix + zTitle,
                    snippet: buildSnippet(matchedSrc, q),
                    tag: '영역'
                });
            }
        });
    });

    if (searchResults.length > 0 && autoFocusFirst) {
        focusSearchResult(0, true);
    } else {
        searchActiveIdx = searchResults.length > 0 ? 0 : -1;
        searchHighlight = searchResults.length > 0 ? searchResults[0] : null;
        renderSearchResults();
        applySearchHighlightClasses();
    }
    return searchResults;
}

function focusSearchResult(idx, keepInputFocus = false) {
    if (!searchResults.length) return null;
    const len = searchResults.length;
    const targetIdx = ((idx % len) + len) % len;
    searchActiveIdx = targetIdx;
    const hit = searchResults[targetIdx];
    searchHighlight = hit;

    if (hit.sheetId && hit.sheetId !== state.activeSheetId) {
        switchSheet(hit.sheetId, { silent: true });
    }

    if (hit.kind === 'grid') {
        const g = findGrid(hit.id);
        if (g) {
            if (typeof hit.r === 'number' && g.collapsed) g.collapsed = false;
            const rect = viewport.getBoundingClientRect();
            const sz = getGridApproxSize(g);
            view.panX = Math.round(rect.width / 2 - (g.x + sz.w / 2) * view.scale);
            view.panY = Math.round(rect.height / 2 - (g.y + sz.h / 2) * view.scale);
            clearSelectionState();
            selection.gridId = g.id;
            if (typeof hit.r === 'number' && typeof hit.c === 'number') {
                selection.anchor = { r: hit.r, c: hit.c };
                selection.cells = new Set([cellKey(hit.r, hit.c)]);
            }
            applyViewTransform();
            render();
        }
    } else if (hit.kind === 'text') {
        focusOnText(findText(hit.id));
    } else if (hit.kind === 'image') {
        focusOnImage(findImage(hit.id));
    } else if (hit.kind === 'zone') {
        focusOnZone(findZone(hit.id));
    }
    renderSearchResults();
    applySearchHighlightClasses();
    if (keepInputFocus && boardSearchInput) boardSearchInput.focus();
    return hit;
}

// 렌더링
function renderHeaderAndToolbar() {
    const g = findGrid(selection.gridId);
    const t = findText(selection.textId);
    const img = findImage(selection.imageId);
    const z = findZone(selection.zoneId);
    const lnk = findLink(selection.linkId);
    const hasMulti = selection.multiCards.size > 0;
    const hasGrid = Boolean(g);
    const hasSingleCard = hasGrid || Boolean(t) || Boolean(img) || Boolean(z);
    const hasCells = hasGrid && selection.cells.size > 0;
    $('btn-dup-grid').disabled = !hasSingleCard;
    $('btn-del-grid').disabled = !(hasSingleCard || hasMulti || Boolean(lnk));
    syncMoveSheetControls(hasSingleCard || hasMulti);
    $('btn-add-row').disabled = !hasGrid;
    $('btn-add-col').disabled = !hasGrid;
    $('btn-bold').disabled = !hasCells;
    $('btn-align-left').disabled = !hasCells;
    $('btn-align-center').disabled = !hasCells;
    $('btn-align-right').disabled = !hasCells;
    $('btn-clear-cells').disabled = !hasCells;
    if (btnLinkMode) btnLinkMode.classList.toggle('active-toggle', linkMode);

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
    const frag = document.createDocumentFragment();
    const sheetSearchHit = (searchHighlight && (!searchHighlight.sheetId || searchHighlight.sheetId === state.activeSheetId)) ? searchHighlight : null;

    // 영역 박스 렌더링 (모든 카드 뒤 배경 레이어)
    (state.zones || []).forEach(zone => {
        const isZoneSel = selection.zoneId === zone.id;
        const isSearchHit = Boolean(sheetSearchHit && sheetSearchHit.kind === 'zone' && sheetSearchHit.id === zone.id);
        const accent = zone.color || '#2563eb';
        const pillFg = getContrastText(accent);

        const box = document.createElement('div');
        box.className = 'zone-box' + (isZoneSel ? ' selected' : '') + (isSearchHit ? ' search-match' : '');
        box.dataset.zoneId = zone.id;
        box.style.left = zone.x + 'px';
        box.style.top = zone.y + 'px';
        box.style.width = Math.max(MIN_ZONE_W, zone.width || DEFAULT_ZONE_W) + 'px';
        box.style.height = Math.max(MIN_ZONE_H, zone.height || DEFAULT_ZONE_H) + 'px';
        box.style.borderColor = accent;
        box.style.borderStyle = zone.borderStyle || 'dashed';
        box.style.background = deriveZoneFillBg(accent);

        box.innerHTML = `
            <div class="zone-head">
                <span class="zone-title-pill" data-title-zone="${zone.id}" style="background:${accent};color:${pillFg};" title="더블클릭하여 영역 제목 수정">${iconSvg('ic-node-zone', 'icon-sm')}<span class="zone-title-label">${escapeHtml(zone.title || '영역')}</span></span>
                ${zone.desc && zone.desc.trim() ? `<span class="zone-desc-text" title="${escapeHtml(zone.desc)}">${escapeHtml(zone.desc.split('\n')[0])}</span>` : ''}
            </div>
            <button type="button" class="zone-del-btn" data-del-zone="${zone.id}" title="영역 박스 삭제" aria-label="영역 박스 삭제">${iconSvg('ic-close', 'icon-sm')}</button>
        `;

        box.addEventListener('pointerdown', (e) => {
            if (e.target.closest('button') || e.target.closest('input') || e.target.closest('.text-resize-handle')) return;
            if (e.button !== 0 || isSpacePressed) return;
            e.stopPropagation();
            commitCellEdit(true);
            selection.multiCards.clear();
            selection.gridId = null;
            selection.textId = null;
            selection.imageId = null;
            selection.zoneId = zone.id;
            selection.linkId = null;
            selection.cells.clear();
            selection.anchor = null;
            const contained = getZoneContainedCards(zone).map(({ kind, item }) => ({
                kind, item, origX: item.x, origY: item.y
            }));
            const wp = clientToWorld(e.clientX, e.clientY);
            gridDrag = { kind: 'zone', item: zone, contained, startX: wp.x, startY: wp.y, origX: zone.x, origY: zone.y, moved: false };
            renderHeaderAndToolbar();
            renderInspector();
            sheetsContainer.querySelectorAll('.sheet-card, .text-card, .image-card').forEach(el => el.classList.remove('selected'));
            sheetsContainer.querySelectorAll('.zone-box').forEach(el => el.classList.toggle('selected', el.dataset.zoneId === zone.id));
        });

        box.querySelector(`[data-del-zone="${zone.id}"]`).addEventListener('click', (e) => {
            e.stopPropagation();
            deleteZone(zone.id);
        });

        box.querySelector(`[data-title-zone="${zone.id}"]`).addEventListener('dblclick', (e) => {
            e.stopPropagation();
            const pill = e.currentTarget;
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.className = 'sheet-title-input';
            inp.value = zone.title || '';
            pill.replaceWith(inp);
            inp.focus();
            inp.select();
            let finished = false;
            const done = (apply) => {
                if (finished) return;
                finished = true;
                if (apply && inp.value.trim() !== zone.title) {
                    pushHistory();
                    zone.title = inp.value.trim() || '영역';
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

        const rzHandle = document.createElement('div');
        rzHandle.className = 'text-resize-handle';
        rzHandle.title = '드래그하여 영역 크기 조정';
        rzHandle.addEventListener('pointerdown', (e) => startZoneResize(e, zone));
        box.appendChild(rzHandle);

        frag.appendChild(box);
    });

    state.grids.forEach(grid => {
        const isGridSel = selection.gridId === grid.id || selection.multiCards.has(cardSelKey('grid', grid.id));
        const isLinkSrc = Boolean(linkSource && linkSource.kind === 'grid' && linkSource.id === grid.id);
        const isGridSearchHit = Boolean(sheetSearchHit && sheetSearchHit.kind === 'grid' && sheetSearchHit.id === grid.id && typeof sheetSearchHit.r !== 'number');
        const rows = getGridRows(grid);
        const cols = getGridCols(grid);
        const headerBg = grid.headerColor || '#2563eb';
        const headerFg = getContrastText(headerBg);

        const card = document.createElement('div');
        card.className = 'sheet-card' + (isGridSel ? ' selected' : '') + (grid.collapsed ? ' collapsed' : '') + (isLinkSrc ? ' link-source-highlight' : '') + (isGridSearchHit ? ' search-match' : '');
        card.dataset.gridId = grid.id;
        card.style.left = grid.x + 'px';
        card.style.top = grid.y + 'px';
        card.addEventListener('pointerdown', (e) => {
            if (!linkMode || e.button !== 0 || isSpacePressed) return;
            e.stopPropagation();
            e.preventDefault();
            handleLinkModeCardClick('grid', grid.id);
        }, true);

        // 헤더 바
        const head = document.createElement('div');
        head.className = 'sheet-head';
        head.style.background = headerBg;
        head.style.color = headerFg;
        head.innerHTML = `
            <div class="sheet-head-left">
                <button type="button" class="sheet-toggle-btn" data-toggle-grid="${grid.id}" title="${grid.collapsed ? '펼치기' : '접기'}" aria-label="${grid.collapsed ? '펼치기' : '접기'}">${grid.collapsed ? '&#9656;' : '&#9662;'}</button>
                <span class="card-type-icon" title="그리드 시트" aria-hidden="true">${iconSvg('ic-grid-on', 'icon-sm')}</span>
                <span class="sheet-title" data-title-grid="${grid.id}" title="더블클릭하여 제목 편집">${escapeHtml(grid.title || '제목 없음')}</span>
            </div>
            <div class="sheet-head-right">
                <span class="sheet-dim-pill">${rows}×${cols}</span>
                <button type="button" class="sheet-head-btn" data-del-grid="${grid.id}" title="그리드 삭제" aria-label="그리드 삭제">${iconSvg('ic-close', 'icon-sm')}</button>
            </div>`;

        head.addEventListener('pointerdown', (e) => {
            if (e.target.closest('button') || e.target.closest('input')) return;
            if (e.button !== 0 || isSpacePressed) return;
            e.stopPropagation();
            commitCellEdit(true);
            if (e.shiftKey) {
                toggleMultiCardSelection('grid', grid.id);
                render();
                return;
            }
            const mKey = cardSelKey('grid', grid.id);
            if (selection.multiCards.has(mKey) && selection.multiCards.size > 1) {
                const wp = clientToWorld(e.clientX, e.clientY);
                const group = getSelectedMultiCardItems().map(({ kind, item }) => ({ kind, item, origX: item.x, origY: item.y }));
                gridDrag = { kind: 'multi', group, startX: wp.x, startY: wp.y, moved: false };
                return;
            }
            selection.multiCards.clear();
            selection.gridId = grid.id;
            selection.textId = null;
            selection.imageId = null;
            selection.zoneId = null;
            selection.linkId = null;
            selection.cells.clear();
            selection.anchor = null;
            // 맨 앞으로 이동
            state.grids = state.grids.filter(item => item.id !== grid.id);
            state.grids.push(grid);
            const wp = clientToWorld(e.clientX, e.clientY);
            gridDrag = { kind: 'grid', item: grid, startX: wp.x, startY: wp.y, origX: grid.x, origY: grid.y, moved: false };
            renderHeaderAndToolbar();
            renderInspector();
            sheetsContainer.querySelectorAll('.sheet-card').forEach(el => el.classList.toggle('selected', el.dataset.gridId === grid.id));
            sheetsContainer.querySelectorAll('.text-card, .image-card, .zone-box').forEach(el => el.classList.remove('selected'));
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
            table.className = 'sheet-table' + (grid.zebra ? ' zebra' : '') + (grid.headerStyle ? ' header-row' : '');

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
                    const isCellMatch = Boolean(sheetSearchHit && sheetSearchHit.kind === 'grid' && sheetSearchHit.id === grid.id && sheetSearchHit.r === r && sheetSearchHit.c === c);
                    td.className = 'sheet-cell' + (isCellSel ? ' cell-sel' : '') + (isAnchor ? ' cell-anchor' : '') + (isCellMatch ? ' search-match' : '');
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
                            openCellLink(linkUrl);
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
                            selection.textId = null;
                            selection.imageId = null;
                            selection.zoneId = null;
                            selection.linkId = null;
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
        frag.appendChild(card);
    });

    // 텍스트 / 코드 카드 렌더링
    (state.texts || []).forEach(textCard => {
        const isTextSel = selection.textId === textCard.id || selection.multiCards.has(cardSelKey('text', textCard.id));
        const isLinkSrc = Boolean(linkSource && linkSource.kind === 'text' && linkSource.id === textCard.id);
        const isSearchHit = Boolean(sheetSearchHit && sheetSearchHit.kind === 'text' && sheetSearchHit.id === textCard.id);
        const headerBg = textCard.headerColor || '#4f46e5';
        const headerFg = getContrastText(headerBg);

        const card = document.createElement('div');
        card.className = 'text-card' + (isTextSel ? ' selected' : '') + (textCard.collapsed ? ' collapsed' : '') + (isLinkSrc ? ' link-source-highlight' : '') + (isSearchHit ? ' search-match' : '');
        card.dataset.textId = textCard.id;
        card.style.left = textCard.x + 'px';
        card.style.top = textCard.y + 'px';
        card.addEventListener('pointerdown', (e) => {
            if (!linkMode || e.button !== 0 || isSpacePressed) return;
            e.stopPropagation();
            e.preventDefault();
            handleLinkModeCardClick('text', textCard.id);
        }, true);

        const langOpts = SYNTAX_LANGUAGES.map(l =>
            `<option value="${l.id}"${l.id === textCard.syntax ? ' selected' : ''}>${l.label}</option>`
        ).join('');

        const head = document.createElement('div');
        head.className = 'sheet-head';
        head.style.background = headerBg;
        head.style.color = headerFg;
        head.innerHTML = `
            <div class="sheet-head-left">
                <button type="button" class="sheet-toggle-btn" data-toggle-text="${textCard.id}" title="${textCard.collapsed ? '펼치기' : '접기'}" aria-label="${textCard.collapsed ? '펼치기' : '접기'}">${textCard.collapsed ? '&#9656;' : '&#9662;'}</button>
                <span class="card-type-icon" title="텍스트 카드" aria-hidden="true">${iconSvg('ic-note', 'icon-sm')}</span>
                <span class="sheet-title" data-title-text="${textCard.id}" title="더블클릭하여 제목 편집">${escapeHtml(textCard.title || '제목 없음')}</span>
            </div>
            <div class="sheet-head-right">
                <span class="text-lang-wrap"><select class="text-lang-select" data-lang-text="${textCard.id}" title="문법 하이라이트 언어 선택" aria-label="문법 언어">${langOpts}</select></span>
                <button type="button" class="sheet-head-btn" data-copy-text="${textCard.id}" title="내용 복사" aria-label="내용 복사">${iconSvg('ic-copy', 'icon-sm')}</button>
                <button type="button" class="sheet-head-btn" data-del-text="${textCard.id}" title="텍스트 카드 삭제" aria-label="텍스트 카드 삭제">${iconSvg('ic-close', 'icon-sm')}</button>
            </div>`;

        head.addEventListener('pointerdown', (e) => {
            if (e.target.closest('button, input, select')) return;
            if (e.button !== 0 || isSpacePressed) return;
            e.stopPropagation();
            commitCellEdit(true);
            if (e.shiftKey) {
                toggleMultiCardSelection('text', textCard.id);
                render();
                return;
            }
            const mKey = cardSelKey('text', textCard.id);
            if (selection.multiCards.has(mKey) && selection.multiCards.size > 1) {
                const wp = clientToWorld(e.clientX, e.clientY);
                const group = getSelectedMultiCardItems().map(({ kind, item }) => ({ kind, item, origX: item.x, origY: item.y }));
                gridDrag = { kind: 'multi', group, startX: wp.x, startY: wp.y, moved: false };
                return;
            }
            selection.multiCards.clear();
            selection.gridId = null;
            selection.textId = textCard.id;
            selection.imageId = null;
            selection.zoneId = null;
            selection.linkId = null;
            selection.cells.clear();
            selection.anchor = null;
            state.texts = state.texts.filter(item => item.id !== textCard.id);
            state.texts.push(textCard);
            const wp = clientToWorld(e.clientX, e.clientY);
            gridDrag = { kind: 'text', item: textCard, startX: wp.x, startY: wp.y, origX: textCard.x, origY: textCard.y, moved: false };
            renderHeaderAndToolbar();
            renderInspector();
            sheetsContainer.querySelectorAll('.sheet-card, .image-card, .zone-box').forEach(el => el.classList.remove('selected'));
            sheetsContainer.querySelectorAll('.text-card').forEach(el => el.classList.toggle('selected', el.dataset.textId === textCard.id));
        });

        head.querySelector(`[data-toggle-text="${textCard.id}"]`).addEventListener('click', (e) => {
            e.stopPropagation();
            toggleTextCollapse(textCard.id);
        });
        head.querySelector(`[data-copy-text="${textCard.id}"]`).addEventListener('click', (e) => {
            e.stopPropagation();
            copyText(textCard.content || '', `'${textCard.title}' 내용이 복사되었습니다.`);
        });
        head.querySelector(`[data-del-text="${textCard.id}"]`).addEventListener('click', (e) => {
            e.stopPropagation();
            deleteTextCard(textCard.id);
        });
        const langSel = head.querySelector(`[data-lang-text="${textCard.id}"]`);
        langSel.addEventListener('pointerdown', (e) => e.stopPropagation());
        langSel.addEventListener('change', (e) => {
            e.stopPropagation();
            pushHistory();
            textCard.syntax = e.target.value;
            selection.gridId = null;
            selection.textId = textCard.id;
            selection.imageId = null;
            selection.cells.clear();
            selection.anchor = null;
            saveLocal();
            render();
        });
        head.querySelector(`[data-title-text="${textCard.id}"]`).addEventListener('dblclick', (e) => {
            e.stopPropagation();
            const span = e.currentTarget;
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.className = 'sheet-title-input';
            inp.value = textCard.title || '';
            span.replaceWith(inp);
            inp.focus();
            inp.select();
            let finished = false;
            const done = (apply) => {
                if (finished) return;
                finished = true;
                if (apply && inp.value.trim() !== textCard.title) {
                    pushHistory();
                    textCard.title = inp.value.trim() || '제목 없음';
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

        if (!textCard.collapsed) {
            const body = document.createElement('div');
            body.className = 'text-card-body';
            body.style.width = Math.max(MIN_TEXT_W, textCard.width || DEFAULT_TEXT_W) + 'px';
            body.style.height = Math.max(MIN_TEXT_H, textCard.height || DEFAULT_TEXT_H) + 'px';
            applyTextHlStyles(body, textCard);

            const pre = document.createElement('pre');
            pre.className = 'text-hl-layer';
            pre.setAttribute('aria-hidden', 'true');
            pre.innerHTML = renderHighlightedHtml(textCard.content, textCard.syntax);

            const ta = document.createElement('textarea');
            ta.className = 'text-edit-layer';
            ta.spellcheck = false;
            ta.placeholder = '내용을 입력하세요... (상단 언어 선택으로 문법 색상 적용)';
            ta.value = textCard.content || '';

            let contentPushed = false;
            ta.addEventListener('pointerdown', (e) => {
                e.stopPropagation();
                commitCellEdit(true);
                if (selection.textId !== textCard.id) {
                    selection.gridId = null;
                    selection.textId = textCard.id;
                    selection.imageId = null;
                    selection.zoneId = null;
                    selection.linkId = null;
                    selection.cells.clear();
                    selection.anchor = null;
                    renderHeaderAndToolbar();
                    renderInspector();
                    sheetsContainer.querySelectorAll('.sheet-card, .image-card, .zone-box').forEach(el => el.classList.remove('selected'));
                    sheetsContainer.querySelectorAll('.text-card').forEach(el => el.classList.toggle('selected', el.dataset.textId === textCard.id));
                }
            });
            ta.addEventListener('input', () => {
                if (!contentPushed) { pushHistory(); contentPushed = true; }
                textCard.content = ta.value;
                pre.innerHTML = renderHighlightedHtml(textCard.content, textCard.syntax);
                pre.scrollTop = ta.scrollTop;
                pre.scrollLeft = ta.scrollLeft;
                saveLocal();
            });
            ta.addEventListener('blur', () => { contentPushed = false; });
            ta.addEventListener('scroll', () => {
                pre.scrollTop = ta.scrollTop;
                pre.scrollLeft = ta.scrollLeft;
            });
            ta.addEventListener('keydown', (e) => {
                e.stopPropagation();
                if (e.key === 'Tab') {
                    e.preventDefault();
                    if (!contentPushed) { pushHistory(); contentPushed = true; }
                    const s = ta.selectionStart;
                    const end = ta.selectionEnd;
                    ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(end);
                    ta.selectionStart = ta.selectionEnd = s + 2;
                    textCard.content = ta.value;
                    pre.innerHTML = renderHighlightedHtml(textCard.content, textCard.syntax);
                    saveLocal();
                }
            });

            const rzHandle = document.createElement('div');
            rzHandle.className = 'text-resize-handle';
            rzHandle.title = '드래그하여 입력창 크기 조정';
            rzHandle.addEventListener('pointerdown', (e) => startTextResize(e, textCard));

            body.appendChild(pre);
            body.appendChild(ta);
            body.appendChild(rzHandle);
            card.appendChild(body);
        }
        frag.appendChild(card);
    });

    // 이미지 카드 렌더링
    (state.images || []).forEach(imgCard => {
        const isImgSel = selection.imageId === imgCard.id || selection.multiCards.has(cardSelKey('image', imgCard.id));
        const isLinkSrc = Boolean(linkSource && linkSource.kind === 'image' && linkSource.id === imgCard.id);
        const isSearchHit = Boolean(sheetSearchHit && sheetSearchHit.kind === 'image' && sheetSearchHit.id === imgCard.id);
        const headerBg = imgCard.headerColor || '#0891b2';
        const headerFg = getContrastText(headerBg);

        const card = document.createElement('div');
        card.className = 'image-card' + (isImgSel ? ' selected' : '') + (imgCard.collapsed ? ' collapsed' : '') + (isLinkSrc ? ' link-source-highlight' : '') + (isSearchHit ? ' search-match' : '');
        card.dataset.imageId = imgCard.id;
        card.style.left = imgCard.x + 'px';
        card.style.top = imgCard.y + 'px';
        card.addEventListener('pointerdown', (e) => {
            if (!linkMode || e.button !== 0 || isSpacePressed) return;
            e.stopPropagation();
            e.preventDefault();
            handleLinkModeCardClick('image', imgCard.id);
        }, true);

        const head = document.createElement('div');
        head.className = 'sheet-head';
        head.style.background = headerBg;
        head.style.color = headerFg;
        head.innerHTML = `
            <div class="sheet-head-left">
                <button type="button" class="sheet-toggle-btn" data-toggle-image="${imgCard.id}" title="${imgCard.collapsed ? '펼치기' : '접기'}" aria-label="${imgCard.collapsed ? '펼치기' : '접기'}">${imgCard.collapsed ? '&#9656;' : '&#9662;'}</button>
                <span class="card-type-icon" title="이미지 카드">${iconSvg('ic-image', 'icon-sm')}</span>
                <span class="sheet-title" data-title-image="${imgCard.id}" title="더블클릭하여 제목 수정">${escapeHtml(imgCard.title || '제목 없음')}</span>
            </div>
            <div class="sheet-head-right">
                <span class="sheet-dim-pill">${Math.round(imgCard.width)}×${Math.round(imgCard.height)}</span>
                <button type="button" class="sheet-head-btn" data-copy-image="${imgCard.id}" title="이미지 클립보드 복사" aria-label="이미지 클립보드 복사">${iconSvg('ic-copy', 'icon-sm')}</button>
                <button type="button" class="sheet-head-btn" data-del-image="${imgCard.id}" title="이미지 카드 삭제" aria-label="이미지 카드 삭제">${iconSvg('ic-close', 'icon-sm')}</button>
            </div>
        `;

        const selectImageCard = () => {
            selection.multiCards.clear();
            selection.gridId = null;
            selection.textId = null;
            selection.imageId = imgCard.id;
            selection.zoneId = null;
            selection.linkId = null;
            selection.cells.clear();
            selection.anchor = null;
            state.images = (state.images || []).filter(item => item.id !== imgCard.id);
            state.images.push(imgCard);
            renderHeaderAndToolbar();
            renderInspector();
            sheetsContainer.querySelectorAll('.sheet-card, .text-card, .zone-box').forEach(el => el.classList.remove('selected'));
            sheetsContainer.querySelectorAll('.image-card').forEach(el => el.classList.toggle('selected', el.dataset.imageId === imgCard.id));
        };

        head.addEventListener('pointerdown', (e) => {
            if (e.target.closest('button') || e.target.closest('input')) return;
            if (e.button !== 0 || isSpacePressed) return;
            e.stopPropagation();
            commitCellEdit(true);
            if (e.shiftKey) {
                toggleMultiCardSelection('image', imgCard.id);
                render();
                return;
            }
            const mKey = cardSelKey('image', imgCard.id);
            if (selection.multiCards.has(mKey) && selection.multiCards.size > 1) {
                const wp = clientToWorld(e.clientX, e.clientY);
                const group = getSelectedMultiCardItems().map(({ kind, item }) => ({ kind, item, origX: item.x, origY: item.y }));
                gridDrag = { kind: 'multi', group, startX: wp.x, startY: wp.y, moved: false };
                return;
            }
            selectImageCard();
            const wp = clientToWorld(e.clientX, e.clientY);
            gridDrag = { kind: 'image', item: imgCard, startX: wp.x, startY: wp.y, origX: imgCard.x, origY: imgCard.y, moved: false };
        });

        head.querySelector(`[data-toggle-image="${imgCard.id}"]`).addEventListener('click', (e) => {
            e.stopPropagation();
            toggleImageCollapse(imgCard.id);
        });
        head.querySelector(`[data-copy-image="${imgCard.id}"]`).addEventListener('click', (e) => {
            e.stopPropagation();
            copyImageCardToClipboard(imgCard);
        });
        head.querySelector(`[data-del-image="${imgCard.id}"]`).addEventListener('click', (e) => {
            e.stopPropagation();
            deleteImageCard(imgCard.id);
        });
        head.querySelector(`[data-title-image="${imgCard.id}"]`).addEventListener('dblclick', (e) => {
            e.stopPropagation();
            const span = e.currentTarget;
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.className = 'sheet-title-input';
            inp.value = imgCard.title || '';
            span.replaceWith(inp);
            inp.focus();
            inp.select();
            let finished = false;
            const done = (apply) => {
                if (finished) return;
                finished = true;
                if (apply && inp.value.trim() !== imgCard.title) {
                    pushHistory();
                    imgCard.title = inp.value.trim() || '제목 없음';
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

        if (!imgCard.collapsed) {
            const body = document.createElement('div');
            body.className = 'image-card-body';
            body.style.width = Math.max(MIN_IMG_W, imgCard.width || DEFAULT_IMG_W) + 'px';
            body.style.height = Math.max(MIN_IMG_H, imgCard.height || 240) + 'px';
            body.title = '더블클릭하여 원본 확대 보기';
            body.addEventListener('pointerdown', (e) => {
                if (e.target.closest('.text-resize-handle')) return;
                e.stopPropagation();
                commitCellEdit(true);
                selectImageCard();
            });
            body.addEventListener('dblclick', (e) => {
                if (e.target.closest('.text-resize-handle')) return;
                e.stopPropagation();
                openImageLightbox(imgCard);
            });

            const imgEl = document.createElement('img');
            imgEl.className = 'image-card-img';
            const imgSrc = getImageDataUrl(imgCard);
            if (imgSrc) imgEl.src = imgSrc;
            imgEl.alt = imgCard.title || '이미지';
            imgEl.draggable = false;

            const rzHandle = document.createElement('div');
            rzHandle.className = 'text-resize-handle';
            rzHandle.title = '드래그하여 이미지 크기 조정 (Shift+드래그 시 자유 비율)';
            rzHandle.addEventListener('pointerdown', (e) => startImageResize(e, imgCard));

            body.appendChild(imgEl);
            body.appendChild(rzHandle);
            card.appendChild(body);

            if (imgCard.memo && imgCard.memo.trim()) {
                const memoEl = document.createElement('div');
                memoEl.className = 'image-card-memo';
                memoEl.style.width = Math.max(MIN_IMG_W, imgCard.width || DEFAULT_IMG_W) + 'px';
                memoEl.textContent = imgCard.memo;
                memoEl.addEventListener('pointerdown', (e) => {
                    e.stopPropagation();
                    commitCellEdit(true);
                    selectImageCard();
                });
                card.appendChild(memoEl);
            }
        }
        frag.appendChild(card);
    });
    sheetsContainer.appendChild(frag);
}

function startZoneResize(e, zone) {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    commitCellEdit(true);
    pushHistory();
    selection.gridId = null;
    selection.textId = null;
    selection.imageId = null;
    selection.zoneId = zone.id;
    selection.cells.clear();
    selection.anchor = null;
    resizeDrag = {
        mode: 'zone',
        zone,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origW: Math.max(MIN_ZONE_W, zone.width || DEFAULT_ZONE_W),
        origH: Math.max(MIN_ZONE_H, zone.height || DEFAULT_ZONE_H)
    };
}

function startImageResize(e, imgCard) {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    commitCellEdit(true);
    pushHistory();
    selection.gridId = null;
    selection.textId = null;
    selection.imageId = imgCard.id;
    selection.cells.clear();
    selection.anchor = null;
    const origW = Math.max(MIN_IMG_W, imgCard.width || DEFAULT_IMG_W);
    const origH = Math.max(MIN_IMG_H, imgCard.height || 240);
    resizeDrag = {
        mode: 'image',
        imgCard,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origW,
        origH,
        aspect: (imgCard.naturalWidth && imgCard.naturalHeight) ? (imgCard.naturalWidth / imgCard.naturalHeight) : (origW / origH)
    };
}

function startTextResize(e, textCard) {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    commitCellEdit(true);
    pushHistory();
    selection.gridId = null;
    selection.textId = textCard.id;
    selection.imageId = null;
    selection.cells.clear();
    selection.anchor = null;
    resizeDrag = {
        mode: 'text',
        textCard,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origW: Math.max(MIN_TEXT_W, textCard.width || DEFAULT_TEXT_W),
        origH: Math.max(MIN_TEXT_H, textCard.height || DEFAULT_TEXT_H)
    };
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
function buildCardLinksBlock(kind, id) {
    const links = getCardLinks(kind, id);
    const others = getAllConnectableCards().filter(c => !(c.kind === kind && c.id === id));
    const rowsHtml = links.length
        ? links.map(l => {
            const isOut = l.fromKind === kind && l.fromId === id;
            const other = isOut
                ? getCardByKindAndId(l.toKind, l.toId)
                : getCardByKindAndId(l.fromKind, l.fromId);
            const arrow = isOut ? '→' : '←';
            const lbl = l.label ? ` (${escapeHtml(l.label)})` : '';
            return `<div class="conn-row">
                <span data-select-link="${l.id}" style="cursor:pointer;" title="클릭하여 연결선 속성 편집">${arrow} ${escapeHtml((other && other.title) || '카드')}${lbl}</span>
                <button type="button" data-del-link="${l.id}" title="연결 해제">해제</button>
            </div>`;
        }).join('')
        : '<div class="link-empty">연결된 카드가 없습니다.</div>';
    const optsHtml = others.map(c =>
        `<option value="${c.kind}:${c.id}">[${c.typeLabel}] ${escapeHtml(c.title)}</option>`
    ).join('');
    const addRowHtml = others.length
        ? `<div class="conn-add-row">
            <select id="insp-link-target" aria-label="연결할 대상 카드">${optsHtml}</select>
            <button type="button" id="insp-link-add" class="btn-add">${iconSvg('ic-link', 'icon-sm')}연결</button>
        </div>`
        : '';
    return `
        <div class="field">
            <label>카드 연결선 (${links.length}개)</label>
            <div class="sheet-list">${rowsHtml}</div>
            ${addRowHtml}
        </div>`;
}

function bindCardLinksBlock(kind, id) {
    inspectorContent.querySelectorAll('[data-select-link]').forEach(el => {
        el.addEventListener('click', () => {
            clearSelectionState();
            selection.linkId = el.getAttribute('data-select-link');
            render();
        });
    });
    inspectorContent.querySelectorAll('[data-del-link]').forEach(btn => {
        btn.addEventListener('click', () => deleteCardLink(btn.getAttribute('data-del-link')));
    });
    const addBtn = $('insp-link-add');
    const targetSel = $('insp-link-target');
    if (addBtn && targetSel) {
        addBtn.addEventListener('click', () => {
            const val = targetSel.value || '';
            const sep = val.indexOf(':');
            if (sep <= 0) return;
            createCardLink(kind, id, val.slice(0, sep), val.slice(sep + 1));
        });
    }
}

function renderInspector() {
    const selLink = findLink(selection.linkId);
    if (selLink) {
        selectionBadge.textContent = '연결선 속성';
        const fromCard = getCardByKindAndId(selLink.fromKind, selLink.fromId);
        const toCard = getCardByKindAndId(selLink.toKind, selLink.toId);
        const kindLabel = (k) => (k === 'grid' ? '그리드' : (k === 'text' ? '텍스트' : '이미지'));
        inspectorContent.innerHTML = `
            <div class="stat-box">
                <div>FROM: <b>[${kindLabel(selLink.fromKind)}] ${escapeHtml((fromCard && fromCard.title) || '카드')}</b></div>
                <div>TO: <b>[${kindLabel(selLink.toKind)}] ${escapeHtml((toCard && toCard.title) || '카드')}</b></div>
            </div>

            <div class="field">
                <label for="insp-link-label">연결선 라벨 (선택)</label>
                <input type="text" id="insp-link-label" value="${escapeHtml(selLink.label || '')}" placeholder="예: 참조, API 호출, 다음 단계" />
            </div>

            <div class="field">
                <label for="insp-link-style">선 스타일</label>
                <select id="insp-link-style">
                    <option value="solid" ${(selLink.style || 'solid') === 'solid' ? 'selected' : ''}>실선 (Solid)</option>
                    <option value="dashed" ${selLink.style === 'dashed' ? 'selected' : ''}>점선 (Dashed)</option>
                </select>
            </div>

            <div class="field">
                <label>연결선 색상</label>
                ${renderColorPalette({ colors: PRESET_COLORS, dataAttr: 'data-link-color', inputId: 'insp-link-color', currentColor: selLink.color || '#64748b' })}
            </div>

            <button type="button" id="insp-clear-sel">문서 정보</button>
            <button type="button" class="danger" id="insp-link-del">${iconSvg('ic-delete', 'icon-sm')}연결선 삭제 (Del)</button>
        `;

        let labelPushed = false;
        $('insp-link-label').addEventListener('input', (e) => {
            if (!labelPushed) { pushHistory(); labelPushed = true; }
            selLink.label = e.target.value;
            saveLocal();
            renderLinks();
        });
        $('insp-link-label').addEventListener('change', () => { labelPushed = false; });

        $('insp-link-style').addEventListener('change', (e) => {
            pushHistory();
            selLink.style = e.target.value === 'dashed' ? 'dashed' : 'solid';
            saveLocal();
            renderLinks();
        });

        bindColorPalette({
            container: inspectorContent,
            dataAttr: 'data-link-color',
            inputId: 'insp-link-color',
            onInput: (c) => { selLink.color = c; renderLinks(); },
            onChange: (c) => { pushHistory(); selLink.color = c; saveLocal(); renderLinks(); }
        });

        $('insp-clear-sel').addEventListener('click', () => { clearSelectionState(); render(); });
        $('insp-link-del').addEventListener('click', () => deleteCardLink(selLink.id));
        return;
    }

    const multiItems = getSelectedMultiCardItems();
    if (multiItems.length > 1) {
        selectionBadge.textContent = `다중 선택 (${multiItems.length}개)`;
        const firstColor = (multiItems[0].item && multiItems[0].item.headerColor) || '#2563eb';
        const canDist = multiItems.length >= 3;
        const listHtml = multiItems.map(({ kind, item }) => {
            const icon = kind === 'grid' ? 'ic-grid-on' : (kind === 'text' ? 'ic-note' : 'ic-image');
            const fallbackBg = kind === 'grid' ? '#2563eb' : (kind === 'text' ? '#4f46e5' : '#0891b2');
            const label = kind === 'grid' ? '그리드' : (kind === 'text' ? '텍스트' : '이미지');
            return `<div class="sheet-list-row">
                <span class="sheet-list-badge" style="background:${escapeHtml(item.headerColor || fallbackBg)}" title="${label}">${iconSvg(icon, 'icon-sm')}</span>
                <span class="sheet-list-name">${escapeHtml(item.title || '제목 없음')}</span>
                <span class="sheet-list-meta">${label}</span>
            </div>`;
        }).join('');
        inspectorContent.innerHTML = `
            <div class="field">
                <label>카드 정렬 · 균등 배분</label>
                <div class="btn-grid-4">
                    <button type="button" data-multi-align="left" title="좌측 기준 정렬">${iconSvg('ic-align-left', 'icon-sm')}좌</button>
                    <button type="button" data-multi-align="centerH" title="가로 중앙 정렬">${iconSvg('ic-align-center-h', 'icon-sm')}중앙</button>
                    <button type="button" data-multi-align="right" title="우측 기준 정렬">${iconSvg('ic-align-right', 'icon-sm')}우</button>
                    <button type="button" data-multi-align="distH" title="가로 간격 균등 배분 (3개 이상)" ${canDist ? '' : 'disabled'}>${iconSvg('ic-dist-h', 'icon-sm')}균등</button>
                    <button type="button" data-multi-align="top" title="상단 기준 정렬">${iconSvg('ic-align-top', 'icon-sm')}상</button>
                    <button type="button" data-multi-align="middleV" title="세로 중앙 정렬">${iconSvg('ic-align-middle-v', 'icon-sm')}중앙</button>
                    <button type="button" data-multi-align="bottom" title="하단 기준 정렬">${iconSvg('ic-align-bottom', 'icon-sm')}하</button>
                    <button type="button" data-multi-align="distV" title="세로 간격 균등 배분 (3개 이상)" ${canDist ? '' : 'disabled'}>${iconSvg('ic-dist-v', 'icon-sm')}균등</button>
                </div>
            </div>

            <div class="field">
                <label>선택 카드 일괄 헤더 색상 변경</label>
                ${renderColorPalette({ colors: PRESET_COLORS, dataAttr: 'data-multi-color', inputId: 'insp-multi-color', currentColor: firstColor })}
            </div>

            <button type="button" class="btn-add dashed" id="insp-multi-wrap-zone">${iconSvg('ic-node-zone', 'icon-sm')}선택 카드로 영역 감싸기</button>

            <div class="field">
                <label>선택된 카드 (${multiItems.length}개)</label>
                <div class="sheet-list">${listHtml}</div>
            </div>

            <div class="hint">
                선택된 카드 헤더를 드래그하면 <b>${multiItems.length}개 카드</b>가 함께 이동합니다.<br/>
                빈 공간에서 <code>Space + 드래그</code>로 화면을 이동할 수 있습니다.
            </div>

            <button type="button" id="insp-clear-sel">문서 정보</button>
            <button type="button" class="danger" id="insp-multi-del">${iconSvg('ic-delete', 'icon-sm')}선택 카드 ${multiItems.length}개 삭제</button>
        `;

        inspectorContent.querySelectorAll('[data-multi-align]').forEach(btn => {
            btn.addEventListener('click', () => alignMultiSelectedCards(btn.getAttribute('data-multi-align')));
        });
        bindColorPalette({
            container: inspectorContent,
            dataAttr: 'data-multi-color',
            inputId: 'insp-multi-color',
            onInput: (c) => {
                multiItems.forEach(({ item }) => { item.headerColor = c; });
                renderSheets();
            },
            onChange: (c) => {
                pushHistory();
                multiItems.forEach(({ item }) => { item.headerColor = c; });
                saveLocal();
                render();
            }
        });
        $('insp-multi-wrap-zone').addEventListener('click', () => createZone());
        $('insp-clear-sel').addEventListener('click', () => { clearSelectionState(); render(); });
        $('insp-multi-del').addEventListener('click', deleteMultiSelectedCards);
        return;
    }

    const g = findGrid(selection.gridId);
    if (g && selection.cells.size > 0) {
        const count = selection.cells.size;
        const anchor = selection.anchor || parseCellKey(Array.from(selection.cells)[0]);
        const firstCell = getCellObj(g, anchor.r, anchor.c) || { text: '', url: '', bg: '', fg: '', bold: false, align: 'left' };
        const coordLabel = count === 1 ? `${colLetter(anchor.c)}${anchor.r + 1}` : `${count}개 셀`;
        selectionBadge.textContent = count === 1 ? `셀 ${coordLabel}` : `다중 셀 (${count}개)`;

        const singleFields = count === 1 ? `
            <div class="field">
                <label for="insp-cell-text">제목</label>
                <textarea id="insp-cell-text" rows="3" placeholder="텍스트 입력 (Shift+Enter 줄바꿈)...">${escapeHtml(firstCell.text || '')}</textarea>
            </div>
            <div class="field">
                <label for="insp-cell-url">하이퍼링크 URL (선택)</label>
                <div class="url-input-row">
                    <input type="text" id="insp-cell-url" value="${escapeHtml(firstCell.url || '')}" placeholder="웹 주소, file:// 또는 mailto: 입력" />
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
                    <button type="button" id="insp-btn-bold" class="btn-toggle${firstCell.bold ? ' active-toggle' : ''}">${iconSvg('ic-format-bold', 'icon-sm')}굵게</button>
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

            <div class="field">
                <label>열 기준 정렬 (${colLetter(anchor.c)}열)</label>
                <div class="btn-grid-2">
                    <button type="button" id="insp-sort-asc">${iconSvg('ic-arrow-up', 'icon-sm')}오름차순</button>
                    <button type="button" id="insp-sort-desc">${iconSvg('ic-arrow-down', 'icon-sm')}내림차순</button>
                </div>
                <label class="insp-check-row" style="margin-top:4px;">
                    <input type="checkbox" id="insp-sort-skip-header" ${sortSkipHeader ? 'checked' : ''} />
                    <span>1행 헤더 제외하고 정렬</span>
                </label>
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
                if (isSafeUrl(url)) openCellLink(url);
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
        $('insp-sort-skip-header').addEventListener('change', (e) => { sortSkipHeader = e.target.checked; });
        $('insp-sort-asc').addEventListener('click', () => sortGridByColumn(g, anchor.c, 'asc', sortSkipHeader));
        $('insp-sort-desc').addEventListener('click', () => sortGridByColumn(g, anchor.c, 'desc', sortSkipHeader));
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
                <label for="insp-grid-title">제목</label>
                <input type="text" id="insp-grid-title" value="${escapeHtml(g.title || '')}" placeholder="예: 일정표, API 목록" />
            </div>

            <div class="field">
                <label>헤더 색상</label>
                ${renderColorPalette({ colors: PRESET_COLORS, dataAttr: 'data-grid-color', inputId: 'insp-grid-color', currentColor: g.headerColor || '#2563eb' })}
            </div>

            <div class="field">
                <label>표 스타일</label>
                <label class="insp-check-row">
                    <input type="checkbox" id="insp-grid-zebra" ${g.zebra ? 'checked' : ''} />
                    <span>줄무늬 행 (Zebra)</span>
                </label>
                <label class="insp-check-row">
                    <input type="checkbox" id="insp-grid-header-style" ${g.headerStyle ? 'checked' : ''} />
                    <span>1행 헤더 강조</span>
                </label>
            </div>

            <div class="stat-box">
                <div>크기: <b>${rows}행 × ${cols}열</b></div>
                <div>입력 셀: <b>${filledCount}개</b></div>
            </div>

            ${buildCardLinksBlock('grid', g.id)}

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
        $('insp-grid-zebra').addEventListener('change', (e) => {
            pushHistory();
            g.zebra = e.target.checked;
            saveLocal();
            renderSheets();
        });
        $('insp-grid-header-style').addEventListener('change', (e) => {
            pushHistory();
            g.headerStyle = e.target.checked;
            saveLocal();
            renderSheets();
        });
        bindCardLinksBlock('grid', g.id);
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

    const tc = findText(selection.textId);
    if (tc) {
        selectionBadge.textContent = '텍스트 카드';
        const langOptions = SYNTAX_LANGUAGES.map(l =>
            `<option value="${l.id}"${l.id === tc.syntax ? ' selected' : ''}>${escapeHtml(l.name)} (${l.label})</option>`
        ).join('');
        const themeOptions = SYNTAX_THEMES.map(th =>
            `<option value="${th.id}"${th.id === (tc.hlTheme || 'default') ? ' selected' : ''}>${escapeHtml(th.label)}</option>`
        ).join('');
        const defaultTokenColors = isDarkMode
            ? { kw: '#60a5fa', str: '#34d399', num: '#fbbf24', cmt: '#94a3b8', fn: '#c084fc', attr: '#38bdf8' }
            : { kw: '#2563eb', str: '#059669', num: '#d97706', cmt: '#64748b', fn: '#7c3aed', attr: '#0284c7' };
        const tokenInputsHtml = HL_TOKEN_FIELDS.map(({ key, label }) => {
            const cur = (tc.hlColors && tc.hlColors[key]) || defaultTokenColors[key];
            return `
                <label class="hl-color-item">
                    <span>${label}</span>
                    <input type="color" data-hl-token="${key}" value="${cur}" title="${label} 색상 변경" />
                </label>`;
        }).join('');
        const lineCount = (tc.content || '').split('\n').length;
        const charCount = (tc.content || '').length;

        inspectorContent.innerHTML = `
            <div class="field">
                <label for="insp-text-title">제목</label>
                <input type="text" id="insp-text-title" value="${escapeHtml(tc.title || '')}" placeholder="예: SQL 쿼리 메모, 배포 명령어" />
            </div>

            <div class="field">
                <label>헤더 색상</label>
                ${renderColorPalette({ colors: PRESET_COLORS, dataAttr: 'data-text-color', inputId: 'insp-text-color', currentColor: tc.headerColor || '#4f46e5' })}
            </div>

            <div class="field">
                <label for="insp-text-syntax">문법 강조 언어 (Syntax Highlight)</label>
                <select id="insp-text-syntax">${langOptions}</select>
            </div>

            <div class="field">
                <div class="field-header">
                    <label for="insp-text-hl-theme">문법 색상 프리셋</label>
                    <button type="button" class="field-action-btn" id="insp-hl-reset" title="커스텀 문법 색상을 테마 기본값으로 초기화">색상 초기화</button>
                </div>
                <select id="insp-text-hl-theme">${themeOptions}</select>
            </div>

            <div class="field">
                <label>문법 색상 세부 조정</label>
                <div class="hl-color-grid">${tokenInputsHtml}</div>
            </div>

            <div class="stat-box">
                <div>크기: <b>${Math.round(tc.width || DEFAULT_TEXT_W)}×${Math.round(tc.height || DEFAULT_TEXT_H)}</b></div>
                <div>분량: <b>${lineCount}줄 · ${charCount}자</b></div>
            </div>

            ${buildCardLinksBlock('text', tc.id)}

            <div class="btn-grid-2">
                <button type="button" id="insp-text-copy">${iconSvg('ic-copy', 'icon-sm')}내용 복사</button>
                <button type="button" id="insp-text-md">${iconSvg('ic-code', 'icon-sm')}MD 복사</button>
                <button type="button" id="insp-text-toggle">${tc.collapsed ? '카드 펼치기' : '카드 접기'}</button>
                <button type="button" id="insp-text-dup">${iconSvg('ic-copy', 'icon-sm')}복제</button>
            </div>

            <button type="button" id="insp-clear-sel">문서 정보 보기</button>
            <button type="button" class="danger" id="insp-text-del">${iconSvg('ic-delete', 'icon-sm')}텍스트 카드 삭제</button>
        `;

        let titlePushed = false;
        $('insp-text-title').addEventListener('input', (e) => {
            if (!titlePushed) { pushHistory(); titlePushed = true; }
            tc.title = e.target.value;
            saveLocal();
            const titleEl = sheetsContainer.querySelector(`.text-card[data-text-id="${tc.id}"] .sheet-title`);
            if (titleEl) titleEl.textContent = tc.title || '제목 없음';
        });
        $('insp-text-title').addEventListener('change', () => { titlePushed = false; });

        bindColorPalette({
            container: inspectorContent,
            dataAttr: 'data-text-color',
            inputId: 'insp-text-color',
            onInput: (c) => { tc.headerColor = c; renderSheets(); },
            onChange: (c) => { pushHistory(); tc.headerColor = c; saveLocal(); renderSheets(); }
        });

        $('insp-text-syntax').addEventListener('change', (e) => {
            pushHistory();
            tc.syntax = e.target.value;
            saveLocal();
            render();
        });

        $('insp-text-hl-theme').addEventListener('change', (e) => {
            pushHistory();
            tc.hlTheme = e.target.value;
            tc.hlColors = {};
            saveLocal();
            render();
        });

        inspectorContent.querySelectorAll('[data-hl-token]').forEach(inp => {
            const key = inp.getAttribute('data-hl-token');
            let pushed = false;
            const applyColor = (val, commit) => {
                if (!tc.hlColors) tc.hlColors = {};
                if (commit || !pushed) {
                    if (!pushed) { pushHistory(); pushed = true; }
                }
                tc.hlColors[key] = val;
                const bodyEl = sheetsContainer.querySelector(`.text-card[data-text-id="${tc.id}"] .text-card-body`);
                if (bodyEl) applyTextHlStyles(bodyEl, tc);
                if (commit) { pushed = false; saveLocal(); }
            };
            inp.addEventListener('input', (e) => applyColor(e.target.value, false));
            inp.addEventListener('change', (e) => applyColor(e.target.value, true));
        });

        $('insp-hl-reset').addEventListener('click', () => {
            pushHistory();
            tc.hlTheme = 'default';
            tc.hlColors = {};
            saveLocal();
            render();
            showToast('문법 색상을 기본값으로 초기화했습니다.');
        });

        bindCardLinksBlock('text', tc.id);
        $('insp-text-copy').addEventListener('click', () => copyText(tc.content || '', `'${tc.title}' 내용이 복사되었습니다.`));
        $('insp-text-md').addEventListener('click', exportSelectedMarkdown);
        $('insp-text-toggle').addEventListener('click', () => toggleTextCollapse(tc.id));
        $('insp-text-dup').addEventListener('click', duplicateSelectedText);
        $('insp-clear-sel').addEventListener('click', () => {
            selection.gridId = null;
            selection.textId = null;
            selection.imageId = null;
            selection.anchor = null;
            selection.cells.clear();
            render();
        });
        $('insp-text-del').addEventListener('click', () => deleteTextCard(tc.id));
        return;
    }

    const imgCard = findImage(selection.imageId);
    if (imgCard) {
        selectionBadge.textContent = '이미지 카드';
        const imgUrl = getImageDataUrl(imgCard);
        const kb = imgUrl ? Math.max(1, Math.round((imgUrl.length * 3) / 4 / 1024)) : 0;
        const storageLabel = useIndexedDb ? 'IndexedDB' : 'localStorage';
        inspectorContent.innerHTML = `
            <div class="field">
                <label for="insp-img-title">제목</label>
                <input type="text" id="insp-img-title" value="${escapeHtml(imgCard.title || '')}" placeholder="예: 화면 캡처, 아키텍처 도식" />
            </div>

            <div class="field">
                <label for="insp-img-memo">메모</label>
                <textarea id="insp-img-memo" rows="3" placeholder="이미지 하단에 표시할 설명 메모 (선택)...">${escapeHtml(imgCard.memo || '')}</textarea>
            </div>

            <div class="field">
                <label>헤더 색상</label>
                ${renderColorPalette({ colors: PRESET_COLORS, dataAttr: 'data-img-color', inputId: 'insp-img-color', currentColor: imgCard.headerColor || '#0891b2' })}
            </div>

            <div class="stat-box">
                <div>표시: <b>${Math.round(imgCard.width)}×${Math.round(imgCard.height)}</b> · 원본: <b>${imgCard.naturalWidth}×${imgCard.naturalHeight}</b></div>
                <div>저장: <b>${storageLabel}</b> · <b>~${kb}KB</b></div>
            </div>

            ${buildCardLinksBlock('image', imgCard.id)}

            <div class="btn-grid-2">
                <button type="button" id="insp-img-lightbox">${iconSvg('ic-zoom-in', 'icon-sm')}원본 확대</button>
                <button type="button" id="insp-img-copy">${iconSvg('ic-copy', 'icon-sm')}이미지 복사</button>
                <button type="button" id="insp-img-actual">원본 비율 맞춤</button>
                <button type="button" id="insp-img-toggle">${imgCard.collapsed ? '카드 펼치기' : '카드 접기'}</button>
                <button type="button" id="insp-img-dup">${iconSvg('ic-copy', 'icon-sm')}복제</button>
                <button type="button" id="insp-clear-sel">문서 정보</button>
            </div>

            <button type="button" class="danger" id="insp-img-del">${iconSvg('ic-delete', 'icon-sm')}이미지 카드 삭제</button>
        `;

        let titlePushed = false;
        $('insp-img-title').addEventListener('input', (e) => {
            if (!titlePushed) { pushHistory(); titlePushed = true; }
            imgCard.title = e.target.value;
            saveLocal();
            const titleEl = sheetsContainer.querySelector(`.image-card[data-image-id="${imgCard.id}"] .sheet-title`);
            if (titleEl) titleEl.textContent = imgCard.title || '제목 없음';
        });
        $('insp-img-title').addEventListener('change', () => { titlePushed = false; });

        let memoPushed = false;
        $('insp-img-memo').addEventListener('input', (e) => {
            if (!memoPushed) { pushHistory(); memoPushed = true; }
            imgCard.memo = e.target.value;
            saveLocal();
            renderSheets();
        });
        $('insp-img-memo').addEventListener('change', () => { memoPushed = false; });

        bindColorPalette({
            container: inspectorContent,
            dataAttr: 'data-img-color',
            inputId: 'insp-img-color',
            onInput: (c) => { imgCard.headerColor = c; renderSheets(); },
            onChange: (c) => { pushHistory(); imgCard.headerColor = c; saveLocal(); renderSheets(); }
        });

        bindCardLinksBlock('image', imgCard.id);
        $('insp-img-lightbox').addEventListener('click', () => openImageLightbox(imgCard));
        $('insp-img-copy').addEventListener('click', () => copyImageCardToClipboard(imgCard));
        $('insp-img-actual').addEventListener('click', () => {
            pushHistory();
            const nw = Math.max(MIN_IMG_W, imgCard.naturalWidth || DEFAULT_IMG_W);
            const nh = Math.max(MIN_IMG_H, imgCard.naturalHeight || 240);
            const ratio = Math.min(1, 720 / nw, 540 / nh);
            imgCard.width = Math.max(MIN_IMG_W, Math.round(nw * ratio));
            imgCard.height = Math.max(MIN_IMG_H, Math.round(nh * ratio));
            saveLocal();
            render();
        });
        $('insp-img-toggle').addEventListener('click', () => toggleImageCollapse(imgCard.id));
        $('insp-img-dup').addEventListener('click', duplicateSelectedImage);
        $('insp-clear-sel').addEventListener('click', () => {
            selection.gridId = null;
            selection.textId = null;
            selection.imageId = null;
            selection.anchor = null;
            selection.cells.clear();
            render();
        });
        $('insp-img-del').addEventListener('click', () => deleteImageCard(imgCard.id));
        return;
    }

    const zone = findZone(selection.zoneId);
    if (zone) {
        selectionBadge.textContent = '영역 박스 속성';
        const contained = getZoneContainedCards(zone);
        inspectorContent.innerHTML = `
            <div class="field">
                <label for="insp-zone-title">제목</label>
                <input type="text" id="insp-zone-title" value="${escapeHtml(zone.title || '')}" placeholder="예: 1단계 접수, 배포 체크 영역" />
            </div>

            <div class="field">
                <label for="insp-zone-desc">메모</label>
                <textarea id="insp-zone-desc" rows="3" placeholder="이 영역에 포함된 카드들의 역할과 요약을 입력하세요...">${escapeHtml(zone.desc || '')}</textarea>
            </div>

            <div class="field">
                <label for="insp-zone-bstyle">테두리 스타일</label>
                <select id="insp-zone-bstyle">
                    <option value="dashed" ${(zone.borderStyle || 'dashed') === 'dashed' ? 'selected' : ''}>점선 (Dashed)</option>
                    <option value="solid" ${zone.borderStyle === 'solid' ? 'selected' : ''}>실선 (Solid)</option>
                    <option value="dotted" ${zone.borderStyle === 'dotted' ? 'selected' : ''}>촘촘한 점선 (Dotted)</option>
                </select>
            </div>

            <div class="field">
                <label>영역 색상 (테두리·배경 자동 연동)</label>
                ${renderColorPalette({ colors: PRESET_COLORS, dataAttr: 'data-zone-color', inputId: 'insp-zone-color', currentColor: zone.color || '#2563eb' })}
            </div>

            <div class="stat-box">
                <div>포함 카드: <b>${contained.length}개</b></div>
                <div>크기: <b>${Math.round(zone.width)}×${Math.round(zone.height)}</b></div>
            </div>

            <div class="hint">
                영역 박스를 드래그하면 내부에 포함된 <b>${contained.length}개 카드</b>가 함께 이동합니다.<br/>
                우측 하단 모서리 핸들을 드래그해 크기를 조절할 수 있습니다.
            </div>

            <div class="btn-grid-2">
                <button type="button" id="insp-zone-dup">${iconSvg('ic-copy', 'icon-sm')}복제</button>
                <button type="button" id="insp-clear-sel">문서 정보</button>
            </div>

            <button type="button" class="danger" id="insp-zone-del">${iconSvg('ic-delete', 'icon-sm')}영역 박스 삭제</button>
        `;

        let titlePushed = false;
        $('insp-zone-title').addEventListener('input', (e) => {
            if (!titlePushed) { pushHistory(); titlePushed = true; }
            zone.title = e.target.value;
            saveLocal();
            const labelEl = sheetsContainer.querySelector(`.zone-box[data-zone-id="${zone.id}"] .zone-title-label`);
            if (labelEl) labelEl.textContent = zone.title || '영역';
        });
        $('insp-zone-title').addEventListener('change', () => { titlePushed = false; });

        let descPushed = false;
        $('insp-zone-desc').addEventListener('input', (e) => {
            if (!descPushed) { pushHistory(); descPushed = true; }
            zone.desc = e.target.value;
            saveLocal();
            renderSheets();
        });
        $('insp-zone-desc').addEventListener('change', () => { descPushed = false; });

        $('insp-zone-bstyle').addEventListener('change', (e) => {
            pushHistory();
            zone.borderStyle = e.target.value;
            saveLocal();
            renderSheets();
        });

        bindColorPalette({
            container: inspectorContent,
            dataAttr: 'data-zone-color',
            inputId: 'insp-zone-color',
            onInput: (c) => { zone.color = c; renderSheets(); },
            onChange: (c) => { pushHistory(); zone.color = c; saveLocal(); renderSheets(); }
        });

        $('insp-zone-dup').addEventListener('click', duplicateSelectedZone);
        $('insp-clear-sel').addEventListener('click', () => {
            selection.gridId = null;
            selection.textId = null;
            selection.imageId = null;
            selection.zoneId = null;
            selection.anchor = null;
            selection.cells.clear();
            render();
        });
        $('insp-zone-del').addEventListener('click', () => deleteZone(zone.id));
        return;
    }

    // 문서 정보
    selectionBadge.textContent = '문서 정보';
    const activeSheet = getActiveSheet(state);
    const totalSheets = (state.sheets || []).length;
    const totalGrids = state.grids.length;
    const totalTexts = (state.texts || []).length;
    const totalImages = (state.images || []).length;
    const totalZones = (state.zones || []).length;
    const totalLinks = (state.links || []).length;
    const totalCells = state.grids.reduce((acc, item) => acc + getGridRows(item) * getGridCols(item), 0);
    const gridListHtml = state.grids.map(item => `
        <div class="sheet-list-row" data-focus-grid="${item.id}">
            <span class="sheet-list-badge" style="background:${escapeHtml(item.headerColor || '#2563eb')}" title="그리드">${iconSvg('ic-grid-on', 'icon-sm')}</span>
            <span class="sheet-list-name">${escapeHtml(item.title || '제목 없음')}</span>
            <span class="sheet-list-meta">${getGridRows(item)}×${getGridCols(item)}${item.collapsed ? ' · 접힘' : ''}</span>
        </div>`).join('');
    const textListHtml = (state.texts || []).map(item => `
        <div class="sheet-list-row" data-focus-text="${item.id}">
            <span class="sheet-list-badge" style="background:${escapeHtml(item.headerColor || '#4f46e5')}" title="텍스트">${iconSvg('ic-note', 'icon-sm')}</span>
            <span class="sheet-list-name">${escapeHtml(item.title || '제목 없음')}</span>
            <span class="sheet-list-meta">${getLangLabel(item.syntax)}${item.collapsed ? ' · 접힘' : ''}</span>
        </div>`).join('');
    const imageListHtml = (state.images || []).map(item => `
        <div class="sheet-list-row" data-focus-image="${item.id}">
            <span class="sheet-list-badge" style="background:${escapeHtml(item.headerColor || '#0891b2')}" title="이미지">${iconSvg('ic-image', 'icon-sm')}</span>
            <span class="sheet-list-name">${escapeHtml(item.title || '제목 없음')}</span>
            <span class="sheet-list-meta">${Math.round(item.width)}×${Math.round(item.height)}${item.collapsed ? ' · 접힘' : ''}</span>
        </div>`).join('');
    const zoneListHtml = (state.zones || []).map(item => `
        <div class="sheet-list-row" data-focus-zone="${item.id}">
            <span class="sheet-list-badge" style="background:${escapeHtml(item.color || '#2563eb')}" title="영역">${iconSvg('ic-node-zone', 'icon-sm')}</span>
            <span class="sheet-list-name">${escapeHtml(item.title || '영역')}</span>
            <span class="sheet-list-meta">${Math.round(item.width)}×${Math.round(item.height)}</span>
        </div>`).join('');
    const listHtml = gridListHtml + textListHtml + imageListHtml + zoneListHtml;

    inspectorContent.innerHTML = `
        <div class="field">
            <label for="insp-doc-title">제목</label>
            <input type="text" id="insp-doc-title" value="${escapeHtml(state.title || '')}" placeholder="보드 제목 입력" />
        </div>
        <div class="field">
            <label for="insp-doc-desc">메모</label>
            <textarea id="insp-doc-desc" rows="2" placeholder="보드 목적 및 메모...">${escapeHtml(state.description || '')}</textarea>
        </div>
        <div class="field">
            <label for="insp-sheet-name">현재 시트 이름 (하단 탭 더블클릭 편집 가능)</label>
            <input type="text" id="insp-sheet-name" value="${escapeHtml((activeSheet && activeSheet.name) || '시트 1')}" placeholder="시트 이름 입력" maxlength="40" />
        </div>
        <div class="stat-box">
            <div>시트 <b>${totalSheets}</b> · 그리드 <b>${totalGrids}</b> · 텍스트 <b>${totalTexts}</b> · 이미지 <b>${totalImages}</b> · 영역 <b>${totalZones}</b> · 연결 <b>${totalLinks}</b></div>
            <div>현재 시트 셀: <b>${totalCells}개</b> · 저장: <b>${useIndexedDb ? 'IndexedDB' : 'localStorage'}</b></div>
        </div>
        <div class="field">
            <label>현재 시트 카드 · 영역 목록 (클릭 시 이동)</label>
            <div class="sheet-list">${listHtml || '<div class="link-empty">생성된 카드가 없습니다.</div>'}</div>
        </div>
        <div class="hint">
            <b>빠른 조작 팁</b><br/>
            • <b>멀티 시트</b>: 하단 탭 바에서 <code>+</code> 시트 추가 · 탭 <b>더블클릭</b> 이름 변경 · <code>×</code> 삭제<br/>
            • <b>카드·연결</b>: 상단 <b>그리드·텍스트·이미지·영역 추가</b> 또는 <b>연결</b> 모드로 카드 화살표 연결<br/>
            • <b>빠른 검색</b>: <code>Ctrl+F</code>로 전체 시트의 제목·셀·코드·메모 통합 검색 및 시트 자동 이동<br/>
            • <b>다중 선택</b>: 빈 공간 좌클릭 드래그 또는 <code>Shift+클릭</code> 후 우측 패널에서 정렬·균등 배분<br/>
            • <b>화면 이동</b>: <code>Space + 드래그</code> (또는 마우스 우클릭/휠클릭 드래그)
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
    let sheetNamePushed = false;
    $('insp-sheet-name').addEventListener('input', (e) => {
        if (!activeSheet) return;
        if (!sheetNamePushed) { pushHistory(); sheetNamePushed = true; }
        activeSheet.name = e.target.value;
        renderSheetTabs();
        saveLocal();
    });
    $('insp-sheet-name').addEventListener('change', (e) => {
        sheetNamePushed = false;
        if (activeSheet && !activeSheet.name.trim()) {
            activeSheet.name = '시트';
            e.target.value = activeSheet.name;
            renderSheetTabs();
            saveLocal();
        }
    });
    inspectorContent.querySelectorAll('[data-focus-grid]').forEach(el => {
        el.addEventListener('click', () => focusOnGrid(findGrid(el.getAttribute('data-focus-grid'))));
    });
    inspectorContent.querySelectorAll('[data-focus-text]').forEach(el => {
        el.addEventListener('click', () => focusOnText(findText(el.getAttribute('data-focus-text'))));
    });
    inspectorContent.querySelectorAll('[data-focus-image]').forEach(el => {
        el.addEventListener('click', () => focusOnImage(findImage(el.getAttribute('data-focus-image'))));
    });
    inspectorContent.querySelectorAll('[data-focus-zone]').forEach(el => {
        el.addEventListener('click', () => focusOnZone(findZone(el.getAttribute('data-focus-zone'))));
    });
}

function render() {
    renderHeaderAndToolbar();
    renderSheets();
    renderLinks();
    renderSheetTabs();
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
    if (e.target.closest('#board-search-bar')) return;

    // Space + 드래그 또는 우클릭/휠클릭 드래그 시에만 화면 이동(Pan)
    if (isSpacePressed || e.button === 2 || e.button === 1) {
        popover.classList.remove('open');
        imagePastePopover.classList.remove('open');
        commitCellEdit(true);
        e.preventDefault();
        panDrag = { startX: e.clientX - view.panX, startY: e.clientY - view.panY, moved: false };
        viewport.classList.add('pan-mode', 'panning');
        return;
    }

    if (e.target.closest('.sheet-card') || e.target.closest('.text-card') || e.target.closest('.image-card') || e.target.closest('.zone-box') || e.target.closest('.card-link-group')) return;
    popover.classList.remove('open');
    imagePastePopover.classList.remove('open');
    commitCellEdit(true);
    if (linkMode) {
        linkSource = null;
        renderSheets();
        return;
    }

    // 빈 공간 좌클릭 드래그 -> 다중 카드 선택 모드 (마퀴 선택 박스)
    if (e.button === 0) {
        const wp = clientToWorld(e.clientX, e.clientY);
        marqueeDrag = {
            startClientX: e.clientX,
            startClientY: e.clientY,
            curClientX: e.clientX,
            curClientY: e.clientY,
            startWorldX: wp.x,
            startWorldY: wp.y,
            additive: Boolean(e.shiftKey),
            moved: false
        };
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
    if (marqueeDrag) {
        marqueeDrag.curClientX = e.clientX;
        marqueeDrag.curClientY = e.clientY;
        const dist = Math.hypot(e.clientX - marqueeDrag.startClientX, e.clientY - marqueeDrag.startClientY);
        if (!marqueeDrag.moved && dist > 4) {
            marqueeDrag.moved = true;
            if (!marqueeEl) {
                marqueeEl = document.createElement('div');
                marqueeEl.className = 'sp-marquee';
                viewport.appendChild(marqueeEl);
            }
        }
        if (marqueeDrag.moved && marqueeEl) {
            const vRect = viewport.getBoundingClientRect();
            const left = Math.min(marqueeDrag.startClientX, e.clientX) - vRect.left;
            const top = Math.min(marqueeDrag.startClientY, e.clientY) - vRect.top;
            const width = Math.abs(e.clientX - marqueeDrag.startClientX);
            const height = Math.abs(e.clientY - marqueeDrag.startClientY);
            marqueeEl.style.left = left + 'px';
            marqueeEl.style.top = top + 'px';
            marqueeEl.style.width = width + 'px';
            marqueeEl.style.height = height + 'px';

            const curW = clientToWorld(e.clientX, e.clientY);
            const hits = new Set(getCardsIntersectingRect(marqueeDrag.startWorldX, marqueeDrag.startWorldY, curW.x, curW.y).map(h => h.key));
            if (marqueeDrag.additive) {
                selection.multiCards.forEach(k => hits.add(k));
                if (selection.gridId) hits.add(cardSelKey('grid', selection.gridId));
                if (selection.textId) hits.add(cardSelKey('text', selection.textId));
                if (selection.imageId) hits.add(cardSelKey('image', selection.imageId));
            }
            sheetsContainer.querySelectorAll('.sheet-card').forEach(el => el.classList.toggle('selected', hits.has(cardSelKey('grid', el.dataset.gridId))));
            sheetsContainer.querySelectorAll('.text-card').forEach(el => el.classList.toggle('selected', hits.has(cardSelKey('text', el.dataset.textId))));
            sheetsContainer.querySelectorAll('.image-card').forEach(el => el.classList.toggle('selected', hits.has(cardSelKey('image', el.dataset.imageId))));
            sheetsContainer.querySelectorAll('.zone-box').forEach(el => el.classList.remove('selected'));
        }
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
            if (gridDrag.kind === 'multi' && Array.isArray(gridDrag.group)) {
                gridDrag.group.forEach(({ kind, item, origX, origY }) => {
                    item.x = origX + dx;
                    item.y = origY + dy;
                    const childSel = kind === 'text'
                        ? `.text-card[data-text-id="${item.id}"]`
                        : kind === 'image'
                            ? `.image-card[data-image-id="${item.id}"]`
                            : `.sheet-card[data-grid-id="${item.id}"]`;
                    const childEl = sheetsContainer.querySelector(childSel);
                    if (childEl) {
                        childEl.style.left = item.x + 'px';
                        childEl.style.top = item.y + 'px';
                    }
                });
                if ((state.links || []).length) renderLinks();
                return;
            }
            gridDrag.item.x = gridDrag.origX + dx;
            gridDrag.item.y = gridDrag.origY + dy;
            const sel = gridDrag.kind === 'text'
                ? `.text-card[data-text-id="${gridDrag.item.id}"]`
                : gridDrag.kind === 'image'
                    ? `.image-card[data-image-id="${gridDrag.item.id}"]`
                    : gridDrag.kind === 'zone'
                        ? `.zone-box[data-zone-id="${gridDrag.item.id}"]`
                        : `.sheet-card[data-grid-id="${gridDrag.item.id}"]`;
            const cardEl = sheetsContainer.querySelector(sel);
            if (cardEl) {
                cardEl.style.left = gridDrag.item.x + 'px';
                cardEl.style.top = gridDrag.item.y + 'px';
            }
            if (gridDrag.kind === 'zone' && Array.isArray(gridDrag.contained)) {
                gridDrag.contained.forEach(({ kind, item, origX, origY }) => {
                    item.x = origX + dx;
                    item.y = origY + dy;
                    const childSel = kind === 'text'
                        ? `.text-card[data-text-id="${item.id}"]`
                        : kind === 'image'
                            ? `.image-card[data-image-id="${item.id}"]`
                            : `.sheet-card[data-grid-id="${item.id}"]`;
                    const childEl = sheetsContainer.querySelector(childSel);
                    if (childEl) {
                        childEl.style.left = item.x + 'px';
                        childEl.style.top = item.y + 'px';
                    }
                });
            }
            if ((state.links || []).length) renderLinks();
        }
        return;
    }
    if (resizeDrag) {
        const dx = (e.clientX - resizeDrag.startClientX) / view.scale;
        const dy = (e.clientY - resizeDrag.startClientY) / view.scale;
        if (resizeDrag.mode === 'zone') {
            const { zone, origW, origH } = resizeDrag;
            const nw = Math.max(MIN_ZONE_W, Math.round(origW + dx));
            const nh = Math.max(MIN_ZONE_H, Math.round(origH + dy));
            zone.width = nw;
            zone.height = nh;
            const boxEl = sheetsContainer.querySelector(`.zone-box[data-zone-id="${zone.id}"]`);
            if (boxEl) {
                boxEl.style.width = nw + 'px';
                boxEl.style.height = nh + 'px';
            }
            return;
        }
        if (resizeDrag.mode === 'image') {
            const { imgCard, origW, origH, aspect } = resizeDrag;
            let nw = Math.max(MIN_IMG_W, Math.round(origW + dx));
            let nh = e.shiftKey
                ? Math.max(MIN_IMG_H, Math.round(origH + dy))
                : Math.max(MIN_IMG_H, Math.round(nw / Math.max(0.1, aspect || 1)));
            imgCard.width = nw;
            imgCard.height = nh;
            const cardEl = sheetsContainer.querySelector(`.image-card[data-image-id="${imgCard.id}"]`);
            if (cardEl) {
                const bodyEl = cardEl.querySelector('.image-card-body');
                if (bodyEl) {
                    bodyEl.style.width = nw + 'px';
                    bodyEl.style.height = nh + 'px';
                }
                const memoEl = cardEl.querySelector('.image-card-memo');
                if (memoEl) memoEl.style.width = nw + 'px';
                const pillEl = cardEl.querySelector('.sheet-dim-pill');
                if (pillEl) pillEl.textContent = `${nw}×${nh}`;
            }
            if ((state.links || []).length) renderLinks();
            return;
        }
        if (resizeDrag.mode === 'text') {
            const { textCard, origW, origH } = resizeDrag;
            const nw = Math.max(MIN_TEXT_W, Math.round(origW + dx));
            const nh = Math.max(MIN_TEXT_H, Math.round(origH + dy));
            textCard.width = nw;
            textCard.height = nh;
            const bodyEl = sheetsContainer.querySelector(`.text-card[data-text-id="${textCard.id}"] .text-card-body`);
            if (bodyEl) {
                bodyEl.style.width = nw + 'px';
                bodyEl.style.height = nh + 'px';
            }
            if ((state.links || []).length) renderLinks();
            return;
        }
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
        if ((state.links || []).length) renderLinks();
    }
});

window.addEventListener('pointerup', () => {
    if (panDrag) {
        panDrag = null;
        viewport.classList.remove('panning');
        if (!isSpacePressed) viewport.classList.remove('pan-mode');
    }
    if (marqueeDrag) {
        const md = marqueeDrag;
        marqueeDrag = null;
        if (marqueeEl && marqueeEl.parentNode) marqueeEl.parentNode.removeChild(marqueeEl);
        marqueeEl = null;

        if (md.moved) {
            const endW = clientToWorld(md.curClientX, md.curClientY);
            const hits = getCardsIntersectingRect(md.startWorldX, md.startWorldY, endW.x, endW.y);
            const nextKeys = new Set();
            if (md.additive) {
                selection.multiCards.forEach(k => nextKeys.add(k));
                if (selection.gridId) nextKeys.add(cardSelKey('grid', selection.gridId));
                if (selection.textId) nextKeys.add(cardSelKey('text', selection.textId));
                if (selection.imageId) nextKeys.add(cardSelKey('image', selection.imageId));
            }
            hits.forEach(h => nextKeys.add(h.key));
            clearSelectionState();
            if (nextKeys.size === 1) {
                const onlyKey = Array.from(nextKeys)[0];
                const sep = onlyKey.indexOf(':');
                const kind = onlyKey.slice(0, sep);
                const id = onlyKey.slice(sep + 1);
                if (kind === 'grid') selection.gridId = id;
                else if (kind === 'text') selection.textId = id;
                else if (kind === 'image') selection.imageId = id;
            } else if (nextKeys.size > 1) {
                selection.multiCards = nextKeys;
            }
            render();
        } else {
            clearSelectionState();
            render();
        }
    }
    if (gridDrag) {
        if (gridDrag.moved) saveLocal();
        gridDrag = null;
        render();
    }
    if (resizeDrag) {
        const refreshInsp = resizeDrag.mode === 'text' || resizeDrag.mode === 'image' || resizeDrag.mode === 'zone';
        resizeDrag = null;
        saveLocal();
        if (refreshInsp) renderInspector();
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
    if (!e.target.closest('.popover-anchor')) {
        popover.classList.remove('open');
        imagePastePopover.classList.remove('open');
    }
});

window.addEventListener('paste', (e) => {
    const active = document.activeElement;
    const tag = active ? active.tagName : '';
    const isPastePopoverOpen = imagePastePopover.classList.contains('open');
    const inPastePopover = Boolean(active && active.closest && active.closest('#image-paste-popover'));
    const isTextInputFocused = (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(editingCell)) && !inPastePopover;

    // 1) 클립보드에 이미지 항목이 있으면 Base64 이미지 카드로 추가
    const items = e.clipboardData && e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
    const imgItem = items.find(it => it && typeof it.type === 'string' && it.type.startsWith('image/'));
    if (imgItem && (isPastePopoverOpen || !isTextInputFocused)) {
        const blob = typeof imgItem.getAsFile === 'function' ? imgItem.getAsFile() : null;
        if (blob) {
            e.preventDefault();
            const customTitle = isPastePopoverOpen ? imgPasteTitleInput.value : '';
            imgPasteTitleInput.value = '';
            imagePastePopover.classList.remove('open');
            addImageFromBlob(blob, customTitle);
            return;
        }
    }

    if (isPastePopoverOpen && active === imgPasteZone) {
        e.preventDefault();
        showToast('클립보드에 이미지가 없습니다. 이미지를 복사한 뒤 Ctrl+V 해주세요.');
        return;
    }

    // 2) 그리드 셀 선택 상태면 기존 TSV 붙여넣기
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || editingCell) return;
    if (!selection.gridId || !selection.anchor) return;
    const text = e.clipboardData ? e.clipboardData.getData('text/plain') : '';
    if (text) {
        e.preventDefault();
        pasteTsvAtAnchor(text);
    }
});

window.addEventListener('keydown', (e) => {
    // Ctrl+F / Cmd+F: 보드 전역 검색 열기
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        openSearchBar();
        return;
    }
    // 시트 삭제 모달 / 라이트박스 열려 있을 때 Esc로 닫기
    if (e.key === 'Escape' && pendingDeleteSheetId) {
        e.preventDefault();
        closeSheetDeleteModal();
        return;
    }
    if (e.key === 'Escape' && lightboxImageId) {
        e.preventDefault();
        closeImageLightbox();
        return;
    }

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
        imagePastePopover.classList.remove('open');
        if (boardSearchBar && boardSearchBar.classList.contains('open')) {
            closeSearchBar();
            return;
        }
        if (linkMode) {
            setLinkMode(false);
            return;
        }
        if (selection.cells.size > 0) {
            selection.cells.clear();
            selection.anchor = null;
        } else {
            clearSelectionState();
        }
        render();
        return;
    }

    if (selection.linkId) {
        if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            deleteCardLink(selection.linkId);
        }
        return;
    }

    if (selection.multiCards.size > 0) {
        if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            deleteMultiSelectedCards();
        }
        return;
    }

    const zSel = findZone(selection.zoneId);
    if (zSel) {
        if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            deleteZone(zSel.id);
        }
        return;
    }

    const imgCard = findImage(selection.imageId);
    if (imgCard) {
        if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            deleteImageCard(imgCard.id);
        }
        return;
    }

    const t = findText(selection.textId);
    if (t) {
        if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            deleteTextCard(t.id);
        }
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
        if (!panDrag) viewport.classList.remove('pan-mode');
    }
});

// 상단 툴바 이벤트 연결
if (btnLinkMode) {
    btnLinkMode.addEventListener('click', () => {
        popover.classList.remove('open');
        imagePastePopover.classList.remove('open');
        setLinkMode(!linkMode);
    });
}
if (btnSearch) {
    btnSearch.addEventListener('click', () => {
        popover.classList.remove('open');
        imagePastePopover.classList.remove('open');
        if (boardSearchBar && boardSearchBar.classList.contains('open')) closeSearchBar();
        else openSearchBar();
    });
}
if (boardSearchBar) {
    boardSearchBar.addEventListener('pointerdown', (e) => e.stopPropagation());
}
if (boardSearchInput) {
    boardSearchInput.addEventListener('input', (e) => runBoardSearch(e.target.value, true));
    boardSearchInput.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Escape') {
            e.preventDefault();
            closeSearchBar();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (searchResults.length) {
                focusSearchResult(searchActiveIdx + (e.shiftKey ? -1 : 1), true);
            }
        }
    });
}
const btnSearchPrev = $('btn-search-prev');
const btnSearchNext = $('btn-search-next');
const btnSearchClose = $('btn-search-close');
if (btnSearchPrev) btnSearchPrev.addEventListener('click', () => focusSearchResult(searchActiveIdx - 1, true));
if (btnSearchNext) btnSearchNext.addEventListener('click', () => focusSearchResult(searchActiveIdx + 1, true));
if (btnSearchClose) btnSearchClose.addEventListener('click', closeSearchBar);

if (imageLightbox) {
    imageLightbox.addEventListener('click', (e) => {
        if (e.target === imageLightbox) closeImageLightbox();
    });
}
const btnLightboxClose = $('btn-lightbox-close');
const btnLightboxCopy = $('btn-lightbox-copy');
if (btnLightboxClose) btnLightboxClose.addEventListener('click', closeImageLightbox);
if (btnLightboxCopy) {
    btnLightboxCopy.addEventListener('click', () => {
        const img = findImage(lightboxImageId);
        if (img) copyImageCardToClipboard(img);
    });
}

// 하단 시트 탭 바 및 삭제 확인 모달 이벤트
if (btnAddSheet) {
    btnAddSheet.addEventListener('click', () => addSheet());
}
if (sheetTabsList) {
    sheetTabsList.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            e.preventDefault();
            sheetTabsList.scrollLeft += e.deltaY;
        }
    }, { passive: false });
}
if (sheetDeleteModal) {
    sheetDeleteModal.addEventListener('click', (e) => {
        if (e.target === sheetDeleteModal) closeSheetDeleteModal();
    });
}
const btnSheetDelX = $('btn-sheet-del-x');
const btnSheetDelCancel = $('btn-sheet-del-cancel');
const btnSheetDelConfirm = $('btn-sheet-del-confirm');
if (btnSheetDelX) btnSheetDelX.addEventListener('click', closeSheetDeleteModal);
if (btnSheetDelCancel) btnSheetDelCancel.addEventListener('click', closeSheetDeleteModal);
if (btnSheetDelConfirm) {
    btnSheetDelConfirm.addEventListener('click', () => {
        if (pendingDeleteSheetId) deleteSheetImmediate(pendingDeleteSheetId);
    });
}

$('btn-add-grid').addEventListener('click', (e) => {
    e.stopPropagation();
    imagePastePopover.classList.remove('open');
    popover.classList.toggle('open');
    if (popover.classList.contains('open')) pickerTitleInput.focus();
});

$('btn-add-text').addEventListener('click', () => {
    popover.classList.remove('open');
    imagePastePopover.classList.remove('open');
    createTextCard();
});

$('btn-add-zone').addEventListener('click', () => {
    popover.classList.remove('open');
    imagePastePopover.classList.remove('open');
    createZone();
});

btnAddImage.addEventListener('click', async (e) => {
    e.stopPropagation();
    popover.classList.remove('open');
    if (imagePastePopover.classList.contains('open')) {
        imagePastePopover.classList.remove('open');
        return;
    }
    const res = await readClipboardImageDirect();
    if (res.status === 'ok' && res.blob) {
        await addImageFromBlob(res.blob, '');
        return;
    }
    if (res.status === 'empty') {
        btnAddImage.disabled = true;
        btnAddImage.title = '클립보드에 이미지가 없습니다 (이미지를 복사하면 활성화됩니다)';
        showToast('클립보드에 이미지가 없습니다.');
        return;
    }
    // file:// 또는 브라우저 권한 제한 환경: Ctrl+V 붙여넣기 미니 팝오버 표시
    imagePastePopover.classList.add('open');
    imgPasteZone.focus();
});

imgPasteZone.addEventListener('click', () => imgPasteZone.focus());

window.addEventListener('focus', () => { checkClipboardImageState(false); });
window.addEventListener('pagehide', flushPendingSave);
document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushPendingSave();
    else checkClipboardImageState(false);
});
window.addEventListener('copy', () => {
    setTimeout(() => checkClipboardImageState(false), 120);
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

$('btn-dup-grid').addEventListener('click', duplicateSelectedCard);
$('btn-del-grid').addEventListener('click', deleteSelectedCard);
if (selMoveSheet) {
    selMoveSheet.addEventListener('change', (e) => {
        lastMoveTargetSheetId = e.target.value;
    });
}
if (btnMoveSheet) {
    btnMoveSheet.addEventListener('click', () => {
        if (selMoveSheet && selMoveSheet.value) moveSelectedToSheet(selMoveSheet.value);
    });
}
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

bindInspectorToggle({ collapseBreakpoint: 900 });
bindConfirmReset({
    onConfirm: () => {
        pushHistory();
        applyWorkbookState(createDefaultState(), true);
        clearSelectionState();
        closeSearchBar();
        closeImageLightbox();
        closeSheetDeleteModal();
        if (linkMode) setLinkMode(false);
        saveLocal(true);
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
initStorage();
checkClipboardImageState(false);
