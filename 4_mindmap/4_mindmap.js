/**
 * Mindmap Studio (Zero-Dependency Single HTML)
 * - 3_flowchart 디자인 시스템 계승 (리본 4그룹 툴바, Material Icons SVG Sprite, 10x3+Custom 색상 자동 연동)
 * - 양방향/우측/좌측 자동 트리 배치, 브랜치 접기/펼치기, 드래그 부모 변경(재배치), JSON/SVG/PNG/Markdown 내보내기
 */
const STORAGE_KEY = 'mindmap_studio_pro_v1';
const WORLD_W = 4400;
const WORLD_H = 3400;
const ROOT_CENTER_X = WORLD_W / 2;
const ROOT_CENTER_Y = WORLD_H / 2;

const DEFAULT_TITLE = '업무 기획 마인드맵';
const DEFAULT_DESC = '핵심 주제에서 세부 실행 항목까지 구조화하는 업무용 마인드맵';

// 10계열 x 3명도 공통 색상 팔레트 (공통 SPCommon)
const BORDER_PALETTE_30 = SPCommon.PRESET_COLORS;

// 신규 1차 브랜치 자동 배정 대표색 순환표
const BRANCH_AUTO_COLORS = ['#2563eb', '#16a34a', '#d97706', '#9333ea', '#0284c7', '#dc2626', '#0d9488', '#4f46e5'];

function createDefaultSheetData(id = 'sh_1', name = '시트 1') {
    return {
        id,
        name,
        title: DEFAULT_TITLE,
        description: DEFAULT_DESC,
        layoutMode: 'both',
        routingMode: 'bezier',
        rootId: 'm_root',
        nodes: {
            m_root: { id: 'm_root', parentId: null, text: DEFAULT_TITLE, color: '#2563eb', note: DEFAULT_DESC, collapsed: false, children: ['m_b1', 'm_b2', 'm_b3', 'm_b4'] },
            m_b1: { id: 'm_b1', parentId: 'm_root', text: '요구사항 분석', color: '#0284c7', note: '', collapsed: false, side: 1, children: ['m_b1_1', 'm_b1_2'] },
            m_b1_1: { id: 'm_b1_1', parentId: 'm_b1', text: '핵심 사용자 정의', color: '#0284c7', note: '', collapsed: false, children: [] },
            m_b1_2: { id: 'm_b1_2', parentId: 'm_b1', text: '기능 우선순위 도출', color: '#0284c7', note: '', collapsed: false, children: [] },
            m_b2: { id: 'm_b2', parentId: 'm_root', text: '설계 및 아키텍처', color: '#16a34a', note: '', collapsed: false, side: -1, children: ['m_b2_1', 'm_b2_2'] },
            m_b2_1: { id: 'm_b2_1', parentId: 'm_b2', text: '화면 흐름 설계', color: '#16a34a', note: '', collapsed: false, children: [] },
            m_b2_2: { id: 'm_b2_2', parentId: 'm_b2', text: '데이터 구조 확정', color: '#16a34a', note: '', collapsed: false, children: [] },
            m_b3: { id: 'm_b3', parentId: 'm_root', text: '개발 및 검증', color: '#d97706', note: '', collapsed: false, side: 1, children: ['m_b3_1', 'm_b3_2'] },
            m_b3_1: { id: 'm_b3_1', parentId: 'm_b3', text: '핵심 기능 구현', color: '#d97706', note: '', collapsed: false, children: [] },
            m_b3_2: { id: 'm_b3_2', parentId: 'm_b3', text: '사용성 테스트', color: '#d97706', note: '', collapsed: false, children: [] },
            m_b4: { id: 'm_b4', parentId: 'm_root', text: '배포 및 운영', color: '#9333ea', note: '', collapsed: false, side: -1, children: ['m_b4_1'] },
            m_b4_1: { id: 'm_b4_1', parentId: 'm_b4', text: '릴리즈 및 피드백 반영', color: '#9333ea', note: '', collapsed: false, children: [] }
        },
        view: null
    };
}

function createEmptyMindmapSheet(id, name) {
    const label = name || '시트 1';
    return {
        id: id || ('sh_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
        name: label,
        title: label,
        description: '',
        layoutMode: 'both',
        routingMode: 'bezier',
        rootId: 'm_root',
        nodes: {
            m_root: { id: 'm_root', parentId: null, text: label, color: '#2563eb', note: '', collapsed: false, children: [] }
        },
        view: null
    };
}

function createDefaultState() {
    const sh = createDefaultSheetData('sh_1', '시트 1');
    return {
        activeSheetId: sh.id,
        sheets: [sh],
        title: sh.title,
        description: sh.description,
        layoutMode: sh.layoutMode,
        routingMode: sh.routingMode,
        rootId: sh.rootId,
        nodes: sh.nodes
    };
}

let state = createDefaultState();
let selectedNodeId = 'm_root';
let view = { scale: 1, panX: 0, panY: 0 };
let layoutMap = new Map(); // id -> { x, y, w, h, depth, side }
let viewRestoredFromSheet = false;

let undoStack = [];
let redoStack = [];

let isSpacePressed = false;
let panInfo = null;
let dragNodeInfo = null; // { id, startClientX, startClientY, active, targetId, dropSide }
let activeInlineEditor = null;

// DOM 캐싱
const viewport = document.getElementById('viewport');
const world = document.getElementById('world');
const branchesContainer = document.getElementById('branches-container');
const dragPreviewWire = document.getElementById('drag-preview-wire');
const nodesContainer = document.getElementById('nodes-container');
const inspector = document.getElementById('inspector');
const inspectorContent = document.getElementById('inspector-content');
const selectionBadge = document.getElementById('selection-badge');
const zoomDisplay = document.getElementById('zoom-display');
const btnAddChild = document.getElementById('btn-add-child');
const btnAddSibling = document.getElementById('btn-add-sibling');
const btnToggleCollapse = document.getElementById('btn-toggle-collapse');
const btnDeleteNode = document.getElementById('btn-delete-node');
const btnLayoutBoth = document.getElementById('btn-layout-both');
const btnLayoutRight = document.getElementById('btn-layout-right');
const btnLayoutLeft = document.getElementById('btn-layout-left');
const btnRoutingToggle = document.getElementById('btn-routing-toggle');
const routingIconUse = document.getElementById('routing-icon-use');
const routingLabel = document.getElementById('routing-label');
const btnUndo = document.getElementById('btn-undo');
const btnRedo = document.getElementById('btn-redo');
const btnReset = document.getElementById('btn-reset');
const resetLabel = document.getElementById('reset-label');
const dragGhost = document.getElementById('drag-ghost');

const THEME_KEY = 'mindmap_theme_v1';
let isDarkMode = false;

const { iconSvg, escapeHtml, escapeXml } = SPCommon;
const showToast = (msg) => SPCommon.showToast(msg, 2400);
const sanitizeFilename = (title) => SPCommon.sanitizeFilename(title, 'mindmap');
const getContrastText = (hex) => SPCommon.getContrastText(hex, 145, '#1e293b');
const derivePastelBg = (hex, whiteMix = 0.86) => SPCommon.derivePastelBg(hex, whiteMix, '#eff6ff');
const deriveDarkTintBg = (hex, mixRatio = 0.24) => SPCommon.deriveDarkTintBg(hex, mixRatio, '#1e293b');

function getEffectiveBranchColor(hex) {
    if (!isDarkMode || !hex || !hex.startsWith('#')) return hex || '#2563eb';
    let c = hex.replace('#', '').trim();
    if (c.length === 3) c = c.split('').map(ch => ch + ch).join('');
    if (!/^[0-9a-f]{6}$/i.test(c)) return hex;
    const r = parseInt(c.substr(0, 2), 16);
    const g = parseInt(c.substr(2, 2), 16);
    const b = parseInt(c.substr(4, 2), 16);
    const yiq = (r * 299 + g * 587 + b * 114) / 1000;
    return yiq < 95 ? '#94a3b8' : hex;
}

function getNodeVisualColors(node, depth) {
    const rawColor = node.color || '#2563eb';
    const effBorder = getEffectiveBranchColor(rawColor);
    if (depth === 0) {
        return { bg: rawColor, border: effBorder, text: getContrastText(rawColor) };
    }
    const bg = isDarkMode
        ? deriveDarkTintBg(rawColor, depth === 1 ? 0.28 : 0.20)
        : derivePastelBg(rawColor, depth === 1 ? 0.84 : 0.88);
    return { bg, border: effBorder, text: getContrastText(bg) };
}

let themeReady = false;
SPCommon.initTheme({
    storageKey: THEME_KEY,
    onChange: (dark) => {
        isDarkMode = dark;
        if (themeReady) render();
    }
});
function loadTheme() { themeReady = true; }

// 멀티 시트 워크북 유틸리티
function getActiveMindmapSheet() {
    if (!state || !Array.isArray(state.sheets) || state.sheets.length === 0) return null;
    return state.sheets.find(s => s.id === state.activeSheetId) || state.sheets[0];
}

function bindActiveSheetShortcuts() {
    const sh = getActiveMindmapSheet();
    if (!sh) return;
    state.activeSheetId = sh.id;
    state.title = sh.title;
    state.description = sh.description;
    state.layoutMode = sh.layoutMode;
    state.routingMode = sh.routingMode;
    state.rootId = sh.rootId;
    state.nodes = sh.nodes;
}

function syncActiveSheetToWorkbook() {
    const sh = getActiveMindmapSheet();
    if (!sh) return;
    sh.title = state.title;
    sh.description = state.description;
    sh.layoutMode = state.layoutMode;
    sh.routingMode = state.routingMode;
    sh.rootId = state.rootId;
    sh.nodes = state.nodes;
    if (viewRestoredFromSheet) {
        sh.view = { panX: view.panX, panY: view.panY, scale: view.scale };
    }
}

function serializeWorkbook() {
    syncActiveSheetToWorkbook();
    return {
        activeSheetId: state.activeSheetId,
        sheets: state.sheets
    };
}

function validateLoadedSheet(parsed, fallbackIdx) {
    if (!parsed || typeof parsed !== 'object' || !parsed.nodes || !parsed.rootId || !parsed.nodes[parsed.rootId]) {
        return null;
    }
    const cleanNodes = {};
    Object.entries(parsed.nodes).forEach(([id, n]) => {
        if (!n || typeof n !== 'object') return;
        cleanNodes[id] = {
            id,
            parentId: n.parentId || null,
            text: typeof n.text === 'string' ? n.text : '새 항목',
            color: typeof n.color === 'string' ? n.color : '#2563eb',
            note: typeof n.note === 'string' ? n.note : '',
            collapsed: Boolean(n.collapsed),
            side: n.side === -1 ? -1 : (n.side === 1 ? 1 : undefined),
            children: Array.isArray(n.children) ? n.children.filter(cid => parsed.nodes[cid] && cid !== id) : []
        };
    });
    if (!cleanNodes[parsed.rootId]) return null;
    const rootNode = cleanNodes[parsed.rootId];
    rootNode.parentId = null;
    const syncedTitle = rootNode.text || (typeof parsed.title === 'string' ? parsed.title : DEFAULT_TITLE);
    const syncedDesc = rootNode.note !== '' ? rootNode.note : (typeof parsed.description === 'string' ? parsed.description : '');
    rootNode.text = syncedTitle;
    rootNode.note = syncedDesc;
    const rawView = parsed.view && typeof parsed.view === 'object' ? parsed.view : null;
    const cleanView = rawView && Number.isFinite(Number(rawView.scale)) && Number.isFinite(Number(rawView.panX)) && Number.isFinite(Number(rawView.panY))
        ? {
            scale: Math.max(0.25, Math.min(2.4, Number(rawView.scale))),
            panX: Number(rawView.panX),
            panY: Number(rawView.panY)
        }
        : null;
    return {
        id: typeof parsed.id === 'string' && parsed.id.trim() ? parsed.id.trim() : ('sh_' + (fallbackIdx + 1)),
        name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : ('시트 ' + (fallbackIdx + 1)),
        title: syncedTitle,
        description: syncedDesc,
        layoutMode: ['both', 'right', 'left'].includes(parsed.layoutMode) ? parsed.layoutMode : 'both',
        routingMode: parsed.routingMode === 'orthogonal' ? 'orthogonal' : 'bezier',
        rootId: parsed.rootId,
        nodes: cleanNodes,
        view: cleanView
    };
}

function validateLoadedState(parsed) {
    if (!parsed || typeof parsed !== 'object') return null;
    let sheets = [];
    if (Array.isArray(parsed.sheets) && parsed.sheets.length > 0) {
        sheets = parsed.sheets.map((sh, i) => validateLoadedSheet(sh, i)).filter(Boolean);
    } else {
        const single = validateLoadedSheet(parsed, 0);
        if (single) sheets = [single];
    }
    if (sheets.length === 0) return null;
    const activeSheetId = sheets.some(s => s.id === parsed.activeSheetId) ? parsed.activeSheetId : sheets[0].id;
    const active = sheets.find(s => s.id === activeSheetId) || sheets[0];
    return {
        activeSheetId: active.id,
        sheets,
        title: active.title,
        description: active.description,
        layoutMode: active.layoutMode,
        routingMode: active.routingMode,
        rootId: active.rootId,
        nodes: active.nodes
    };
}

function restoreActiveSheetView() {
    const sh = getActiveMindmapSheet();
    if (sh && sh.view && Number.isFinite(sh.view.panX) && Number.isFinite(sh.view.panY) && Number.isFinite(sh.view.scale)) {
        view.scale = Math.max(0.25, Math.min(2.4, sh.view.scale));
        view.panX = sh.view.panX;
        view.panY = sh.view.panY;
        viewRestoredFromSheet = true;
        applyViewTransform();
        return true;
    }
    viewRestoredFromSheet = false;
    return false;
}

// 로컬 저장 및 히스토리
function saveLocal() {
    SPCommon.saveJson(STORAGE_KEY, serializeWorkbook());
}

function loadLocal() {
    const raw = SPCommon.loadJson(STORAGE_KEY, null);
    if (!raw) return;
    const validated = validateLoadedState(raw);
    if (validated) {
        state = validated;
        bindActiveSheetShortcuts();
        selectedNodeId = state.rootId;
    }
}

function pushHistory() {
    undoStack.push(JSON.stringify(serializeWorkbook()));
    if (undoStack.length > 60) undoStack.shift();
    redoStack = [];
    updateHistoryButtons();
}

function updateHistoryButtons() {
    btnUndo.disabled = undoStack.length === 0;
    btnRedo.disabled = redoStack.length === 0;
}

function undo() {
    if (undoStack.length === 0) return;
    redoStack.push(JSON.stringify(serializeWorkbook()));
    const restored = validateLoadedState(JSON.parse(undoStack.pop()));
    if (!restored) return;
    state = restored;
    bindActiveSheetShortcuts();
    if (selectedNodeId && !state.nodes[selectedNodeId]) selectedNodeId = state.rootId;
    viewRestoredFromSheet = false;
    render();
    if (!restoreActiveSheetView()) fitToScreen();
    saveLocal();
    updateHistoryButtons();
    showToast('실행취소 (Undo)');
}

function redo() {
    if (redoStack.length === 0) return;
    undoStack.push(JSON.stringify(serializeWorkbook()));
    const restored = validateLoadedState(JSON.parse(redoStack.pop()));
    if (!restored) return;
    state = restored;
    bindActiveSheetShortcuts();
    if (selectedNodeId && !state.nodes[selectedNodeId]) selectedNodeId = state.rootId;
    viewRestoredFromSheet = false;
    render();
    if (!restoreActiveSheetView()) fitToScreen();
    saveLocal();
    updateHistoryButtons();
    showToast('다시실행 (Redo)');
}

// 좌표 변환 및 줌/팬
function applyViewTransform() {
    world.style.transform = `translate(${view.panX}px, ${view.panY}px) scale(${view.scale})`;
    zoomDisplay.textContent = Math.round(view.scale * 100) + '%';
    const sh = getActiveMindmapSheet();
    if (sh) {
        sh.view = { panX: view.panX, panY: view.panY, scale: view.scale };
        viewRestoredFromSheet = true;
    }
}

function clientToWorld(clientX, clientY) {
    const rect = viewport.getBoundingClientRect();
    return {
        x: (clientX - rect.left - view.panX) / view.scale,
        y: (clientY - rect.top - view.panY) / view.scale
    };
}

function setZoom(newScale, centerX, centerY) {
    const clamped = Math.max(0.25, Math.min(2.4, newScale));
    const rect = viewport.getBoundingClientRect();
    const cx = centerX !== undefined ? centerX : rect.left + rect.width / 2;
    const cy = centerY !== undefined ? centerY : rect.top + rect.height / 2;
    const worldX = (cx - rect.left - view.panX) / view.scale;
    const worldY = (cy - rect.top - view.panY) / view.scale;
    view.scale = clamped;
    view.panX = (cx - rect.left) - worldX * view.scale;
    view.panY = (cy - rect.top) - worldY * view.scale;
    applyViewTransform();
}

function getLayoutBounds() {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    layoutMap.forEach(box => {
        minX = Math.min(minX, box.x);
        minY = Math.min(minY, box.y);
        maxX = Math.max(maxX, box.x + box.w);
        maxY = Math.max(maxY, box.y + box.h);
    });
    if (!isFinite(minX)) {
        return { minX: ROOT_CENTER_X - 200, minY: ROOT_CENTER_Y - 120, maxX: ROOT_CENTER_X + 200, maxY: ROOT_CENTER_Y + 120 };
    }
    return { minX, minY, maxX, maxY };
}

function fitToScreen() {
    const rect = viewport.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const b = getLayoutBounds();
    const padX = 90;
    const padY = 100;
    const contentW = Math.max(240, (b.maxX - b.minX) + padX * 2);
    const contentH = Math.max(180, (b.maxY - b.minY) + padY * 2);
    const scale = Math.max(0.3, Math.min(1.15, Math.min(rect.width / contentW, rect.height / contentH)));
    const centerX = (b.minX + b.maxX) / 2;
    const centerY = (b.minY + b.maxY) / 2;
    view.scale = scale;
    view.panX = rect.width / 2 - centerX * scale;
    view.panY = rect.height / 2 - centerY * scale + 18;
    applyViewTransform();
}

// 텍스트 너비 추정 및 자동 줄바꿈
function measureTextUnits(str) {
    let units = 0;
    for (const ch of String(str || '')) {
        units += /[\u3131-\uD79D\u4E00-\u9FFF]/.test(ch) ? 1.8 : 1.0;
    }
    return units;
}

function wrapTextLines(text, maxUnits) {
    const rawLines = String(text || '').split('\n');
    const result = [];
    rawLines.forEach(raw => {
        if (!raw) {
            result.push('');
            return;
        }
        let cur = '';
        let curUnits = 0;
        for (const ch of raw) {
            const u = /[\u3131-\uD79D\u4E00-\u9FFF]/.test(ch) ? 1.8 : 1.0;
            if (cur && curUnits + u > maxUnits) {
                result.push(cur);
                cur = ch;
                curUnits = u;
            } else {
                cur += ch;
                curUnits += u;
            }
        }
        if (cur) result.push(cur);
    });
    return result.length ? result : [''];
}

function estimateNodeBox(node, depth) {
    const maxUnits = depth === 0 ? 22 : (depth === 1 ? 20 : 19);
    const fallbackText = depth === 0 ? '제목 없는 마인드맵' : '새 항목';
    const lines = wrapTextLines(node.text && node.text.trim() ? node.text : fallbackText, maxUnits);
    const longestUnits = Math.max(...lines.map(l => measureTextUnits(l)), 4);
    const charPx = depth === 0 ? 8.4 : (depth === 1 ? 7.6 : 7.1);
    const padX = depth === 0 ? 48 : (depth === 1 ? 34 : 28);
    const noteExtra = node.note && node.note.trim() ? 18 : 0;
    const minW = depth === 0 ? 156 : (depth === 1 ? 116 : 96);
    const maxW = depth === 0 ? 280 : 250;
    const w = Math.round(Math.max(minW, Math.min(maxW, longestUnits * charPx + padX + noteExtra)));
    const lineH = depth === 0 ? 21 : (depth === 1 ? 19 : 17.5);
    const padY = depth === 0 ? 24 : (depth === 1 ? 16 : 13);
    const h = Math.round(Math.max(depth === 0 ? 46 : (depth === 1 ? 36 : 32), lines.length * lineH + padY));
    return { w, h, lines };
}

// 트리 유틸리티
function getDepth(nodeId) {
    let d = 0;
    let cur = state.nodes[nodeId];
    while (cur && cur.parentId && d < 50) {
        d++;
        cur = state.nodes[cur.parentId];
    }
    return d;
}

function countDescendants(nodeId) {
    const node = state.nodes[nodeId];
    if (!node) return 0;
    let total = 0;
    node.children.forEach(cid => {
        if (state.nodes[cid]) {
            total += 1 + countDescendants(cid);
        }
    });
    return total;
}

function isDescendant(ancestorId, candidateId) {
    let cur = state.nodes[candidateId];
    let guard = 0;
    while (cur && cur.parentId && guard++ < 100) {
        if (cur.parentId === ancestorId) return true;
        cur = state.nodes[cur.parentId];
    }
    return false;
}

// 자동 트리 레이아웃 계산 (양방향 / 우측 / 좌측)
function computeLayout() {
    layoutMap = new Map();
    const root = state.nodes[state.rootId];
    if (!root) return;

    const H_GAP_ROOT = 70;
    const H_GAP = 54;
    const V_GAP = 16;
    const V_GAP_BRANCH = 24;

    const boxCache = new Map();
    const subHeightCache = new Map();

    function measureSubtree(id, depth) {
        const node = state.nodes[id];
        if (!node) return 0;
        const box = estimateNodeBox(node, depth);
        boxCache.set(id, box);
        const visibleChildren = node.collapsed ? [] : node.children.filter(cid => state.nodes[cid]);
        if (visibleChildren.length === 0) {
            subHeightCache.set(id, box.h);
            return box.h;
        }
        const gap = depth === 0 ? V_GAP_BRANCH : V_GAP;
        let total = 0;
        visibleChildren.forEach((cid, idx) => {
            total += measureSubtree(cid, depth + 1);
            if (idx > 0) total += gap;
        });
        const finalH = Math.max(box.h, total);
        subHeightCache.set(id, finalH);
        return finalH;
    }

    const rootBox = estimateNodeBox(root, 0);
    boxCache.set(root.id, rootBox);
    const rootX = Math.round(ROOT_CENTER_X - rootBox.w / 2);
    const rootY = Math.round(ROOT_CENTER_Y - rootBox.h / 2);
    layoutMap.set(root.id, { x: rootX, y: rootY, w: rootBox.w, h: rootBox.h, lines: rootBox.lines, depth: 0, side: 0 });

    if (root.collapsed) return;

    const directChildren = root.children.filter(cid => state.nodes[cid]);
    const rightIds = [];
    const leftIds = [];

    directChildren.forEach((cid, idx) => {
        const child = state.nodes[cid];
        if (state.layoutMode === 'right') {
            rightIds.push(cid);
        } else if (state.layoutMode === 'left') {
            leftIds.push(cid);
        } else {
            const side = child.side === -1 ? -1 : (child.side === 1 ? 1 : (idx % 2 === 0 ? 1 : -1));
            child.side = side;
            if (side === 1) rightIds.push(cid);
            else leftIds.push(cid);
        }
    });

    function placeBranchList(ids, side, parentEdgeX, parentCenterY, depth) {
        if (ids.length === 0) return;
        const gap = depth === 1 ? V_GAP_BRANCH : V_GAP;
        const hGap = depth === 1 ? H_GAP_ROOT : H_GAP;
        const heights = ids.map(cid => measureSubtree(cid, depth));
        const totalH = heights.reduce((acc, h) => acc + h, 0) + gap * (ids.length - 1);
        let cursorY = parentCenterY - totalH / 2;

        ids.forEach((cid, idx) => {
            const node = state.nodes[cid];
            const box = boxCache.get(cid);
            const subH = heights[idx];
            const nodeCenterY = cursorY + subH / 2;
            const x = side === 1
                ? Math.round(parentEdgeX + hGap)
                : Math.round(parentEdgeX - hGap - box.w);
            const y = Math.round(nodeCenterY - box.h / 2);

            layoutMap.set(cid, { x, y, w: box.w, h: box.h, lines: box.lines, depth, side });

            if (!node.collapsed) {
                const visibleKids = node.children.filter(k => state.nodes[k]);
                const nextEdgeX = side === 1 ? x + box.w : x;
                placeBranchList(visibleKids, side, nextEdgeX, nodeCenterY, depth + 1);
            }
            cursorY += subH + gap;
        });
    }

    placeBranchList(rightIds, 1, rootX + rootBox.w, ROOT_CENTER_Y, 1);
    placeBranchList(leftIds, -1, rootX, ROOT_CENTER_Y, 1);
}

// 브랜치 SVG 경로 생성
function buildBranchPath(parentBox, childBox) {
    const side = childBox.side >= 0 ? 1 : -1;
    const x1 = side === 1 ? parentBox.x + parentBox.w : parentBox.x;
    const y1 = parentBox.y + parentBox.h / 2;
    const x2 = side === 1 ? childBox.x : childBox.x + childBox.w;
    const y2 = childBox.y + childBox.h / 2;

    if (state.routingMode === 'orthogonal') {
        const midX = Math.round((x1 + x2) / 2);
        return `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
    }
    const dx = Math.abs(x2 - x1) * 0.52;
    const cx1 = side === 1 ? x1 + dx : x1 - dx;
    const cx2 = side === 1 ? x2 - dx : x2 + dx;
    return `M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`;
}

// 툴바 상태 동기화
function renderHeaderAndToolbar() {
    btnLayoutBoth.classList.toggle('active-toggle', state.layoutMode === 'both');
    btnLayoutRight.classList.toggle('active-toggle', state.layoutMode === 'right');
    btnLayoutLeft.classList.toggle('active-toggle', state.layoutMode === 'left');

    routingIconUse.setAttribute('href', state.routingMode === 'orthogonal' ? '#ic-route-ortho' : '#ic-route-curve');
    routingLabel.textContent = state.routingMode === 'orthogonal' ? '직교선' : '곡선';

    const sel = selectedNodeId ? state.nodes[selectedNodeId] : null;
    const isRoot = !sel || sel.id === state.rootId;
    btnAddChild.disabled = !sel;
    btnAddSibling.disabled = !sel;
    btnDeleteNode.disabled = !sel || isRoot;
    btnToggleCollapse.disabled = !sel || sel.children.length === 0;
}

// SVG 브랜치 렌더링
function renderBranches() {
    branchesContainer.innerHTML = '';
    const frag = document.createDocumentFragment();
    layoutMap.forEach((childBox, id) => {
        const node = state.nodes[id];
        if (!node || !node.parentId) return;
        const parentBox = layoutMap.get(node.parentId);
        if (!parentBox) return;
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', buildBranchPath(parentBox, childBox));
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', getEffectiveBranchColor(node.color || '#2563eb'));
        path.setAttribute('stroke-width', childBox.depth === 1 ? '3' : (childBox.depth === 2 ? '2.2' : '1.8'));
        path.setAttribute('stroke-linecap', 'round');
        path.setAttribute('stroke-linejoin', 'round');
        frag.appendChild(path);
    });
    branchesContainer.appendChild(frag);
}

// 노드 렌더링
function renderNodes() {
    nodesContainer.innerHTML = '';
    const frag = document.createDocumentFragment();
    layoutMap.forEach((box, id) => {
        const node = state.nodes[id];
        if (!node) return;
        const colors = getNodeVisualColors(node, box.depth);
        const depthClass = box.depth === 0 ? 'depth-0' : (box.depth === 1 ? 'depth-1' : 'depth-2');
        const isSelected = id === selectedNodeId;

        const el = document.createElement('div');
        el.className = `mm-node ${depthClass}` + (isSelected ? ' selected' : '');
        el.dataset.nodeId = id;
        el.style.left = box.x + 'px';
        el.style.top = box.y + 'px';
        el.style.width = box.w + 'px';
        el.style.height = box.h + 'px';
        el.style.backgroundColor = colors.bg;
        el.style.borderColor = colors.border;
        el.style.color = colors.text;

        const textSpan = document.createElement('span');
        textSpan.className = 'mm-node-text';
        textSpan.textContent = node.text && node.text.trim() ? node.text : (box.depth === 0 ? '제목 없는 마인드맵' : '새 항목');
        el.appendChild(textSpan);

        if (node.note && node.note.trim()) {
            const noteBadge = document.createElement('span');
            noteBadge.className = 'mm-note-badge';
            noteBadge.title = node.note;
            noteBadge.innerHTML = iconSvg('ic-note', 'icon-sm');
            el.appendChild(noteBadge);
        }

        // 접기/펼치기 배지 (자식이 있는 비루트 또는 루트 노드)
        const hasKids = node.children.some(cid => state.nodes[cid]);
        const outerSide = box.side === -1 ? 'left' : 'right';
        if (hasKids && box.depth > 0) {
            const pill = document.createElement('div');
            pill.className = `mm-action-pill side-${outerSide}`;
            pill.style.backgroundColor = colors.border;
            if (node.collapsed) {
                const cnt = countDescendants(id);
                pill.textContent = `+${cnt}`;
                pill.title = `하위 ${cnt}개 펼치기`;
            } else {
                pill.textContent = '−';
                pill.title = '하위 브랜치 접기';
            }
            pill.addEventListener('pointerdown', (e) => e.stopPropagation());
            pill.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleNodeCollapse(id);
            });
            el.appendChild(pill);
        }

        // 빠른 자식 추가(+) 버튼
        const addBtn = document.createElement('div');
        addBtn.className = `mm-add-btn pos-${outerSide}` + (hasKids && box.depth > 0 ? ' has-collapse' : '');
        addBtn.textContent = '+';
        addBtn.title = '자식 노드 추가 (Tab)';
        addBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
        addBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            addChildNode(id, true);
        });
        el.appendChild(addBtn);

        // 클릭 선택 및 드래그 재배치 시작
        el.addEventListener('pointerdown', (e) => {
            if (e.button !== 0 || isSpacePressed) return;
            e.stopPropagation();
            closeInlineEditor(true);
            if (selectedNodeId !== id) {
                selectedNodeId = id;
                renderNodes();
                renderHeaderAndToolbar();
                renderInspector();
            }
            if (id !== state.rootId) {
                dragNodeInfo = {
                    id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    active: false,
                    targetId: null,
                    dropSide: null
                };
            }
        });

        // 더블클릭 인라인 편집
        el.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            selectedNodeId = id;
            openInlineEditor(id);
        });

        frag.appendChild(el);
    });
    nodesContainer.appendChild(frag);
}

// 인라인 편집기
function openInlineEditor(nodeId) {
    closeInlineEditor(true);
    const node = state.nodes[nodeId];
    const box = layoutMap.get(nodeId);
    if (!node || !box) return;

    const ta = document.createElement('textarea');
    ta.className = 'inline-editor';
    ta.value = node.text || '';
    ta.style.left = Math.max(0, box.x - 6) + 'px';
    ta.style.top = Math.max(0, box.y - 4) + 'px';
    ta.style.width = Math.max(150, box.w + 16) + 'px';
    ta.style.height = Math.max(38, box.h + 10) + 'px';

    let isComposing = false;
    ta.addEventListener('compositionstart', () => { isComposing = true; });
    ta.addEventListener('compositionend', () => { isComposing = false; });
    ta.addEventListener('pointerdown', (e) => e.stopPropagation());
    ta.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (isComposing) return;
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            closeInlineEditor(true);
        } else if (e.key === 'Escape') {
            e.preventDefault();
            closeInlineEditor(false);
        } else if (e.key === 'Tab') {
            e.preventDefault();
            closeInlineEditor(true);
            addChildNode(nodeId, true);
        }
    });
    ta.addEventListener('blur', () => {
        if (activeInlineEditor && activeInlineEditor.el === ta) {
            closeInlineEditor(true);
        }
    });

    world.appendChild(ta);
    activeInlineEditor = { el: ta, nodeId };
    ta.focus();
    ta.select();
}

function closeInlineEditor(commit) {
    if (!activeInlineEditor) return;
    const { el, nodeId } = activeInlineEditor;
    activeInlineEditor = null;
    const nextVal = el.value.trim();
    if (el.parentNode) el.parentNode.removeChild(el);
    if (commit && state.nodes[nodeId]) {
        const isRoot = nodeId === state.rootId;
        const finalText = nextVal || (isRoot ? '제목 없는 마인드맵' : '새 항목');
        if (state.nodes[nodeId].text !== finalText || (isRoot && state.title !== finalText)) {
            pushHistory();
            state.nodes[nodeId].text = finalText;
            if (isRoot) state.title = finalText;
            render();
        }
    }
}

// 10x3 + Custom 색상 팔레트 헬퍼 (공통 SPCommon)
const renderColorPalette = SPCommon.renderColorPalette;
const bindColorPalette = (opts) => SPCommon.bindColorPalette({ ...opts, container: inspectorContent });

// 우측 속성 및 문서 설정 패널 렌더링
function renderInspector() {
    const node = selectedNodeId ? state.nodes[selectedNodeId] : null;
    if (node) {
        const depth = getDepth(node.id);
        const isRoot = node.id === state.rootId;
        const descCount = countDescendants(node.id);
        selectionBadge.textContent = isRoot ? '루트 주제' : `레벨 ${depth} 노드`;

        inspectorContent.innerHTML = `
  <div class="field">
    <label>제목</label>
    <textarea id="insp-node-text" rows="2">${escapeHtml(node.text)}</textarea>
  </div>

  <div class="field">
    <label>메모</label>
    <textarea id="insp-node-note" rows="3" placeholder="상세 설명, 담당자, 일정 메모...">${escapeHtml(node.note || '')}</textarea>
  </div>

  <div class="field">
    <label>노드 색상 (테두리·배경·연결선 자동 연동)</label>
    ${renderColorPalette({ colors: BORDER_PALETTE_30, dataAttr: 'data-ncolor', inputId: 'insp-node-color', currentColor: node.color })}
  </div>

  ${descCount > 0 ? `
  <button id="btn-apply-subtree-color" title="현재 노드 색상을 하위 ${descCount}개 노드에 일괄 적용">
    ${iconSvg('ic-palette', 'icon-sm')}하위 ${descCount}개 노드에 색상 일괄 적용
  </button>` : ''}

  <div class="row-2col">
    <button class="primary" id="insp-add-child">${iconSvg('ic-add-child', 'icon-sm')}자식 추가</button>
    <button id="insp-add-sibling">${iconSvg('ic-add', 'icon-sm')}${isRoot ? '브랜치 추가' : '형제 추가'}</button>
  </div>

  ${!isRoot && descCount > 0 ? `
  <button id="insp-toggle-collapse">
    ${iconSvg('ic-unfold', 'icon-sm')}${node.collapsed ? `하위 ${descCount}개 펼치기` : '하위 브랜치 접기'}
  </button>` : ''}

  ${!isRoot ? `
  <button class="danger" id="insp-del-node">${iconSvg('ic-delete', 'icon-sm')}노드 및 하위 삭제 (Del)</button>` : ''}

  <div class="hint">
    <b>빠른 조작 단축키</b><br/>
    • <code>Tab</code> 자식 추가 / <code>Enter</code> 형제 추가<br/>
    • <code>F2</code>·더블클릭 편집 / <code>방향키</code> 이동<br/>
    • <b>드래그 &amp; 드롭</b>: 다른 노드에 올려 부모 변경<br/>
    • <b>화면 이동</b>: 우클릭 드래그 또는 <code>Space + 드래그</code>
  </div>
`;

        document.getElementById('insp-node-text').addEventListener('input', (e) => {
            updateNodeField(node.id, 'text', e.target.value, false);
        });
        document.getElementById('insp-node-text').addEventListener('change', () => saveLocal());

        document.getElementById('insp-node-note').addEventListener('input', (e) => {
            updateNodeField(node.id, 'note', e.target.value, false);
        });

        bindColorPalette({
            dataAttr: 'data-ncolor',
            inputId: 'insp-node-color',
            onInput: (val) => updateNodeField(node.id, 'color', val, false),
            onChange: (val) => updateNodeField(node.id, 'color', val, true)
        });

        const subColorBtn = document.getElementById('btn-apply-subtree-color');
        if (subColorBtn) {
            subColorBtn.addEventListener('click', () => applyColorToSubtree(node.id, node.color));
        }

        document.getElementById('insp-add-child').addEventListener('click', () => addChildNode(node.id, true));
        document.getElementById('insp-add-sibling').addEventListener('click', () => addSiblingNode(node.id, true));

        const colBtn = document.getElementById('insp-toggle-collapse');
        if (colBtn) colBtn.addEventListener('click', () => toggleNodeCollapse(node.id));

        const delBtn = document.getElementById('insp-del-node');
        if (delBtn) delBtn.addEventListener('click', () => deleteNode(node.id));

    } else {
        selectionBadge.textContent = '문서 정보';
        const totalNodes = Object.keys(state.nodes).length;
        const topBranches = state.nodes[state.rootId]?.children.length || 0;
        const activeSheet = getActiveMindmapSheet();

        inspectorContent.innerHTML = `
  <div class="field">
    <label>제목</label>
    <input type="text" id="insp-doc-title" value="${escapeHtml(state.title || '')}" placeholder="예: 2026 프로젝트 기획" />
  </div>

  <div class="field">
    <label>메모</label>
    <textarea id="insp-doc-desc" rows="3" placeholder="마인드맵의 목적, 범위 등을 입력하세요...">${escapeHtml(state.description || '')}</textarea>
  </div>

  <div class="field">
    <label>현재 시트 이름 (총 ${state.sheets.length}개)</label>
    <input type="text" id="insp-sheet-name" maxlength="40" value="${escapeHtml(activeSheet ? activeSheet.name : '시트 1')}" placeholder="시트 이름 입력" />
  </div>

  <div class="stat-box">
    <div>전체 노드: <b>${totalNodes}개</b></div>
    <div>1차 브랜치: <b>${topBranches}개</b></div>
  </div>

  <div class="hint">
    <b>빠른 조작 팁</b><br/>
    • 노드를 클릭하면 노드 색상·메모를 편집할 수 있습니다.<br/>
    • <code>Tab</code>(자식 추가), <code>Enter</code>(형제 추가), <code>Del</code>(삭제)<br/>
    • 노드를 드래그해 다른 노드 위에 놓으면 계층이 재배치됩니다.<br/>
    • <code>MD</code> 버튼으로 계층형 Markdown 문서를 바로 저장할 수 있습니다.
  </div>
`;

        document.getElementById('insp-doc-title').addEventListener('input', (e) => {
            updateDocumentMeta('title', e.target.value);
        });
        document.getElementById('insp-doc-desc').addEventListener('input', (e) => {
            updateDocumentMeta('description', e.target.value);
        });
        const sheetNameInput = document.getElementById('insp-sheet-name');
        if (sheetNameInput && activeSheet) {
            let sheetNamePushed = false;
            sheetNameInput.addEventListener('input', (e) => {
                const val = e.target.value.trim();
                if (!val) return;
                if (!sheetNamePushed) {
                    pushHistory();
                    sheetNamePushed = true;
                }
                activeSheet.name = val;
                if (sheetTabsUI) sheetTabsUI.renderTabs();
                saveLocal();
            });
            sheetNameInput.addEventListener('change', (e) => {
                sheetNamePushed = false;
                if (!e.target.value.trim()) {
                    e.target.value = activeSheet.name;
                }
            });
        }
    }
}

// 문서 설정 <-> 최상위(루트) 노드 양방향 동기화
function updateDocumentMeta(field, val) {
    const root = state.nodes[state.rootId];
    if (field === 'title') {
        state.title = val;
        if (root) root.text = val;
    } else if (field === 'description') {
        state.description = val;
        if (root) root.note = val;
    }
    computeLayout();
    renderHeaderAndToolbar();
    renderBranches();
    renderNodes();
    saveLocal();
}

// 전체 렌더링
function render() {
    computeLayout();
    renderHeaderAndToolbar();
    renderBranches();
    renderNodes();
    renderInspector();
    if (sheetTabsUI) sheetTabsUI.renderTabs();
    saveLocal();
}

// 노드 CRUD 및 트리 조작
function generateNodeId() {
    return 'm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
}

function updateNodeField(id, key, val, recordHist) {
    const node = state.nodes[id];
    if (!node) return;
    if (recordHist) pushHistory();
    node[key] = val;
    if (id === state.rootId) {
        if (key === 'text') state.title = val;
        if (key === 'note') state.description = val;
        renderHeaderAndToolbar();
    }
    computeLayout();
    renderBranches();
    renderNodes();
    if (recordHist && key === 'color') renderInspector();
    saveLocal();
}

function applyColorToSubtree(rootId, color) {
    const root = state.nodes[rootId];
    if (!root) return;
    pushHistory();
    const walk = (id) => {
        const n = state.nodes[id];
        if (!n) return;
        n.color = color;
        n.children.forEach(walk);
    };
    walk(rootId);
    render();
    showToast('하위 노드에 색상을 일괄 적용했습니다.');
}

function addChildNode(parentId, startEdit = true) {
    const parent = state.nodes[parentId || selectedNodeId || state.rootId];
    if (!parent) return;
    pushHistory();
    parent.collapsed = false;
    const id = generateNodeId();
    const isTopBranch = parent.id === state.rootId;
    const color = isTopBranch
        ? BRANCH_AUTO_COLORS[parent.children.length % BRANCH_AUTO_COLORS.length]
        : (parent.color || '#2563eb');
    const newNode = {
        id,
        parentId: parent.id,
        text: isTopBranch ? '새 브랜치' : '새 항목',
        color,
        note: '',
        collapsed: false,
        children: []
    };
    if (isTopBranch && state.layoutMode === 'both') {
        const rightCnt = parent.children.filter(cid => state.nodes[cid]?.side === 1).length;
        const leftCnt = parent.children.filter(cid => state.nodes[cid]?.side === -1).length;
        newNode.side = rightCnt <= leftCnt ? 1 : -1;
    }
    state.nodes[id] = newNode;
    parent.children.push(id);
    selectedNodeId = id;
    render();
    if (startEdit) openInlineEditor(id);
}

function addSiblingNode(nodeId, startEdit = true) {
    const target = state.nodes[nodeId || selectedNodeId];
    if (!target) return;
    if (target.id === state.rootId || !target.parentId) {
        addChildNode(state.rootId, startEdit);
        return;
    }
    const parent = state.nodes[target.parentId];
    if (!parent) return;
    pushHistory();
    const id = generateNodeId();
    const isTopBranch = parent.id === state.rootId;
    const color = isTopBranch
        ? BRANCH_AUTO_COLORS[parent.children.length % BRANCH_AUTO_COLORS.length]
        : (parent.color || '#2563eb');
    const newNode = {
        id,
        parentId: parent.id,
        text: isTopBranch ? '새 브랜치' : '새 항목',
        color,
        note: '',
        collapsed: false,
        children: []
    };
    if (isTopBranch && state.layoutMode === 'both') {
        newNode.side = target.side === -1 ? -1 : 1;
    }
    state.nodes[id] = newNode;
    const idx = parent.children.indexOf(target.id);
    parent.children.splice(idx >= 0 ? idx + 1 : parent.children.length, 0, id);
    selectedNodeId = id;
    render();
    if (startEdit) openInlineEditor(id);
}

function deleteNode(nodeId) {
    const target = state.nodes[nodeId];
    if (!target) return;
    if (target.id === state.rootId) {
        showToast('루트 주제는 삭제할 수 없습니다.');
        return;
    }
    pushHistory();
    const parent = state.nodes[target.parentId];
    let nextSelected = state.rootId;
    if (parent) {
        const idx = parent.children.indexOf(target.id);
        parent.children = parent.children.filter(cid => cid !== target.id);
        nextSelected = parent.children[Math.max(0, idx - 1)] || parent.id;
    }
    const removeSubtree = (id) => {
        const n = state.nodes[id];
        if (!n) return;
        n.children.forEach(removeSubtree);
        delete state.nodes[id];
    };
    removeSubtree(target.id);
    selectedNodeId = state.nodes[nextSelected] ? nextSelected : state.rootId;
    render();
    showToast('노드가 삭제되었습니다.');
}

function toggleNodeCollapse(nodeId) {
    const node = state.nodes[nodeId];
    if (!node || node.children.length === 0) return;
    pushHistory();
    node.collapsed = !node.collapsed;
    render();
}

function setAllCollapsed(collapsed) {
    const root = state.nodes[state.rootId];
    if (!root) return;
    pushHistory();
    Object.values(state.nodes).forEach(n => {
        if (n.id === state.rootId) {
            n.collapsed = false;
        } else if (n.children.length > 0) {
            n.collapsed = collapsed;
        }
    });
    if (selectedNodeId && !layoutMap.has(selectedNodeId)) {
        selectedNodeId = state.rootId;
    }
    render();
    showToast(collapsed ? '하위 브랜치를 모두 접었습니다.' : '모든 브랜치를 펼쳤습니다.');
}

function reparentNode(nodeId, newParentId, dropSide) {
    const node = state.nodes[nodeId];
    const newParent = state.nodes[newParentId];
    if (!node || !newParent || nodeId === state.rootId) return false;
    if (nodeId === newParentId || isDescendant(nodeId, newParentId)) return false;

    const sameParent = node.parentId === newParentId;
    const sameSide = !dropSide || node.side === dropSide;
    if (sameParent && (newParentId !== state.rootId || sameSide)) return false;

    pushHistory();
    const oldParent = state.nodes[node.parentId];
    if (oldParent) {
        oldParent.children = oldParent.children.filter(cid => cid !== nodeId);
    }
    node.parentId = newParentId;
    if (newParentId === state.rootId && state.layoutMode === 'both') {
        node.side = dropSide === -1 ? -1 : 1;
    } else {
        delete node.side;
    }
    newParent.collapsed = false;
    newParent.children.push(nodeId);
    selectedNodeId = nodeId;
    render();
    showToast(`'${node.text}' 노드를 '${newParent.text}' 하위로 이동했습니다.`);
    return true;
}

// 키보드 방향키 트리 탐색
function navigateTree(key) {
    const cur = selectedNodeId ? state.nodes[selectedNodeId] : state.nodes[state.rootId];
    if (!cur) return;
    const curBox = layoutMap.get(cur.id);
    if (!curBox) return;

    if (key === 'ArrowUp' || key === 'ArrowDown') {
        if (!cur.parentId) return;
        const parent = state.nodes[cur.parentId];
        if (!parent) return;
        const siblings = parent.children.filter(cid => {
            const b = layoutMap.get(cid);
            return b && (curBox.depth !== 1 || b.side === curBox.side);
        });
        const idx = siblings.indexOf(cur.id);
        const nextIdx = key === 'ArrowUp' ? idx - 1 : idx + 1;
        if (siblings[nextIdx]) {
            selectedNodeId = siblings[nextIdx];
            renderNodes();
            renderHeaderAndToolbar();
            renderInspector();
        }
        return;
    }

    if (key === 'ArrowRight' || key === 'ArrowLeft') {
        const dir = key === 'ArrowRight' ? 1 : -1;
        if (cur.id === state.rootId) {
            const kids = cur.children.filter(cid => layoutMap.get(cid)?.side === dir);
            if (kids.length) {
                selectedNodeId = kids[Math.floor(kids.length / 2)];
                renderNodes();
                renderHeaderAndToolbar();
                renderInspector();
            }
            return;
        }
        if (curBox.side === dir) {
            if (!cur.collapsed) {
                const kids = cur.children.filter(cid => layoutMap.has(cid));
                if (kids.length) {
                    selectedNodeId = kids[0];
                    renderNodes();
                    renderHeaderAndToolbar();
                    renderInspector();
                }
            }
        } else if (cur.parentId) {
            selectedNodeId = cur.parentId;
            renderNodes();
            renderHeaderAndToolbar();
            renderInspector();
        }
    }
}

// 내보내기 (JSON / SVG / PNG / Markdown)
function exportJSON() {
    const base = sanitizeFilename(state.title);
    SPCommon.downloadText(`${base}_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(serializeWorkbook(), null, 2), 'application/json');
    showToast('JSON 파일로 저장되었습니다.');
}

function importJSONText(rawText) {
    try {
        const parsed = JSON.parse(rawText);
        const validated = validateLoadedState(parsed);
        if (!validated) throw new Error('invalid');
        pushHistory();
        state = validated;
        bindActiveSheetShortcuts();
        selectedNodeId = state.rootId;
        viewRestoredFromSheet = false;
        render();
        if (!restoreActiveSheetView()) fitToScreen();
        saveLocal();
        showToast(`'${state.title}' 마인드맵을 불러왔습니다.`);
    } catch (err) {
        showToast('올바른 마인드맵 JSON 파일이 아닙니다.');
    }
}

function buildMarkdownOutline() {
    const lines = [];
    const root = state.nodes[state.rootId];
    if (!root) return '';
    const rootTitle = (root.text || state.title || '제목 없는 마인드맵').replace(/\n+/g, ' ').trim();
    const rootDesc = (root.note || state.description || '').trim();

    lines.push(`# ${rootTitle}`);
    if (rootDesc) {
        lines.push('');
        rootDesc.split('\n').forEach(nl => lines.push(`> ${nl}`));
    }
    lines.push('');

    const walk = (id, depth) => {
        const node = state.nodes[id];
        if (!node) return;
        const cleanText = (node.text || '').replace(/\n+/g, ' ').trim();
        const indent = '  '.repeat(depth - 1);
        lines.push(`${indent}- ${cleanText}`);
        if (node.note && node.note.trim()) {
            const noteIndent = '  '.repeat(depth);
            node.note.trim().split('\n').forEach(nl => {
                lines.push(`${noteIndent}> ${nl}`);
            });
        }
        node.children.forEach(cid => walk(cid, depth + 1));
    };
    root.children.forEach(cid => walk(cid, 1));
    return lines.join('\n') + '\n';
}

function exportMarkdown() {
    const md = buildMarkdownOutline();
    const base = sanitizeFilename(state.title);
    SPCommon.downloadText(`${base}_${new Date().toISOString().slice(0, 10)}.md`, md, 'text/markdown;charset=utf-8');
    showToast('Markdown(.md) 파일로 저장되었습니다.');
}

function buildExportSVGString() {
    computeLayout();
    const b = getLayoutBounds();
    const pad = 56;
    const titleStr = (state.title || '').trim();
    const descStr = (state.description || '').trim();
    const hasHeader = titleStr.length > 0 || descStr.length > 0;
    const headerH = hasHeader ? (26 + (titleStr ? 28 : 0) + (descStr ? 22 : 0) + 18) : 0;

    const contentW = Math.max(420, (b.maxX - b.minX) + pad * 2);
    const totalW = Math.round(contentW);
    const totalH = Math.round((b.maxY - b.minY) + pad * 2 + headerH);
    const ox = Math.round(-b.minX + pad);
    const oy = Math.round(-b.minY + pad + headerH);

    const bgFill = isDarkMode ? '#0f172a' : '#ffffff';
    const cardBg = isDarkMode ? '#1e293b' : '#f8fafc';
    const cardStroke = isDarkMode ? '#334155' : '#cbd5e1';
    const titleFill = isDarkMode ? '#f8fafc' : '#0f172a';
    const descFill = isDarkMode ? '#cbd5e1' : '#64748b';
    const badgeRing = isDarkMode ? '#0f172a' : '#ffffff';

    let headerXml = '';
    if (hasHeader) {
        headerXml += `<rect x="${pad}" y="22" width="${totalW - pad * 2}" height="${headerH - 16}" rx="10" fill="${cardBg}" stroke="${cardStroke}" stroke-width="1.4" />`;
        headerXml += `<rect x="${pad}" y="22" width="5" height="${headerH - 16}" rx="2" fill="#2563eb" />`;
        let cy = 48;
        if (titleStr) {
            headerXml += `<text x="${pad + 16}" y="${cy}" font-family="Malgun Gothic, sans-serif" font-size="18" font-weight="800" fill="${titleFill}">${escapeXml(titleStr)}</text>`;
            cy += 24;
        }
        if (descStr) {
            headerXml += `<text x="${pad + 16}" y="${cy}" font-family="Malgun Gothic, sans-serif" font-size="12.5" fill="${descFill}">${escapeXml(descStr)}</text>`;
        }
    }

    let branchesXml = '';
    layoutMap.forEach((childBox, id) => {
        const node = state.nodes[id];
        if (!node || !node.parentId) return;
        const parentBox = layoutMap.get(node.parentId);
        if (!parentBox) return;
        const shiftedParent = { ...parentBox, x: parentBox.x + ox, y: parentBox.y + oy };
        const shiftedChild = { ...childBox, x: childBox.x + ox, y: childBox.y + oy };
        const d = buildBranchPath(shiftedParent, shiftedChild);
        const sw = childBox.depth === 1 ? 3 : (childBox.depth === 2 ? 2.2 : 1.8);
        branchesXml += `<path d="${d}" fill="none" stroke="${getEffectiveBranchColor(node.color || '#2563eb')}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" />`;
    });

    let nodesXml = '';
    layoutMap.forEach((box, id) => {
        const node = state.nodes[id];
        if (!node) return;
        const nx = box.x + ox;
        const ny = box.y + oy;
        const colors = getNodeVisualColors(node, box.depth);
        const rx = box.depth === 0 ? Math.round(box.h / 2) : (box.depth === 1 ? 10 : 8);
        const sw = box.depth === 0 ? 2.5 : (box.depth === 1 ? 2.2 : 1.8);
        const fontSize = box.depth === 0 ? 15 : (box.depth === 1 ? 13.5 : 12.5);
        const fontWeight = box.depth === 0 ? 800 : (box.depth === 1 ? 700 : 600);
        nodesXml += `<rect x="${nx}" y="${ny}" width="${box.w}" height="${box.h}" rx="${rx}" fill="${colors.bg}" stroke="${colors.border}" stroke-width="${sw}" />`;

        const lineH = box.depth === 0 ? 20 : 18;
        const startY = ny + box.h / 2 - ((box.lines.length - 1) * lineH) / 2 + 4.5;
        box.lines.forEach((line, idx) => {
            nodesXml += `<text x="${nx + box.w / 2}" y="${startY + idx * lineH}" text-anchor="middle" font-family="Malgun Gothic, sans-serif" font-size="${fontSize}" font-weight="${fontWeight}" fill="${colors.text}">${escapeXml(line)}</text>`;
        });

        if (node.collapsed && node.children.length > 0) {
            const cnt = countDescendants(id);
            const bx = box.side === -1 ? nx - 12 : nx + box.w - 10;
            const by = ny + box.h / 2 - 10;
            nodesXml += `<rect x="${bx}" y="${by}" width="24" height="20" rx="10" fill="${colors.border}" stroke="${badgeRing}" stroke-width="1.5" />`;
            nodesXml += `<text x="${bx + 12}" y="${by + 13.5}" text-anchor="middle" font-family="Malgun Gothic, sans-serif" font-size="10.5" font-weight="800" fill="#ffffff">+${cnt}</text>`;
        }
    });

    return {
        svg: `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">\n  <rect width="100%" height="100%" fill="${bgFill}" />\n  ${headerXml}\n  ${branchesXml}\n  ${nodesXml}\n</svg>`,
        width: totalW,
        height: totalH
    };
}

function exportSVG() {
    const { svg } = buildExportSVGString();
    const base = sanitizeFilename(state.title);
    SPCommon.downloadText(`${base}.svg`, svg, 'image/svg+xml;charset=utf-8');
    showToast('SVG 벡터 이미지로 저장되었습니다.');
}

function exportPNG() {
    const { svg, width, height } = buildExportSVGString();
    const base = sanitizeFilename(state.title);
    SPCommon.exportSvgToPng(svg, width, height, `${base}.png`, {
        dpr: 2,
        background: isDarkMode ? '#0f172a' : '#ffffff',
        onSuccess: () => showToast('PNG 고해상도 이미지로 저장되었습니다.')
    });
}

function resetMindmap() {
    pushHistory();
    state = createDefaultState();
    bindActiveSheetShortcuts();
    selectedNodeId = state.rootId;
    viewRestoredFromSheet = false;
    render();
    fitToScreen();
    showToast('마인드맵이 기본 상태로 초기화되었습니다.');
}

// ===== 멀티 시트 관리 =====
function addSheet() {
    closeInlineEditor(true);
    pushHistory();
    syncActiveSheetToWorkbook();
    const name = sheetTabsUI ? sheetTabsUI.getNextSheetName() : ('시트 ' + (state.sheets.length + 1));
    const newSh = createEmptyMindmapSheet('sh_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), name);
    state.sheets.push(newSh);
    state.activeSheetId = newSh.id;
    bindActiveSheetShortcuts();
    selectedNodeId = state.rootId;
    viewRestoredFromSheet = false;
    render();
    fitToScreen();
    if (sheetTabsUI) sheetTabsUI.scrollTabIntoView(newSh.id);
    showToast(`'${newSh.name}' 시트가 추가되었습니다.`);
}

function switchSheet(sheetId) {
    if (!sheetId || sheetId === state.activeSheetId) return;
    if (!state.sheets.some(s => s.id === sheetId)) return;
    closeInlineEditor(true);
    syncActiveSheetToWorkbook();
    state.activeSheetId = sheetId;
    bindActiveSheetShortcuts();
    selectedNodeId = state.rootId;
    viewRestoredFromSheet = false;
    render();
    if (!restoreActiveSheetView()) fitToScreen();
    saveLocal();
}

function renameSheet(sheetId, newName) {
    const sh = state.sheets.find(s => s.id === sheetId);
    const clean = String(newName || '').trim();
    if (!sh || !clean || sh.name === clean) return;
    pushHistory();
    sh.name = clean;
    render();
    showToast(`시트 이름이 '${clean}'(으)로 변경되었습니다.`);
}

function deleteSheetById(sheetId) {
    if (state.sheets.length <= 1) {
        showToast('시트가 1개 이하인 경우 삭제할 수 없습니다.');
        return;
    }
    const idx = state.sheets.findIndex(s => s.id === sheetId);
    if (idx < 0) return;
    closeInlineEditor(true);
    pushHistory();
    syncActiveSheetToWorkbook();
    const removed = state.sheets.splice(idx, 1)[0];
    const wasActive = state.activeSheetId === sheetId;
    if (wasActive) {
        const nextIdx = Math.max(0, idx - 1);
        state.activeSheetId = state.sheets[nextIdx].id;
        bindActiveSheetShortcuts();
        selectedNodeId = state.rootId;
        viewRestoredFromSheet = false;
    }
    render();
    if (wasActive && !restoreActiveSheetView()) fitToScreen();
    if (wasActive) saveLocal();
    showToast(`'${removed.name}' 시트가 삭제되었습니다.`);
}

const sheetTabsUI = SPCommon.createSheetTabsUI({
    getSheets: () => state.sheets,
    getActiveId: () => state.activeSheetId,
    getItemSummary: (sh) => {
        const childCount = Math.max(0, Object.keys(sh.nodes || {}).length - 1);
        return {
            total: childCount,
            detail: childCount > 0 ? `하위 노드 ${childCount}개` : ''
        };
    },
    onAdd: addSheet,
    onSwitch: switchSheet,
    onRename: renameSheet,
    onDelete: deleteSheetById
});

// 뷰포트 포인터 이벤트 (팬 + 빈 영역 클릭)
viewport.addEventListener('contextmenu', (e) => e.preventDefault());

viewport.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.inline-editor')) return;
    closeInlineEditor(true);

    if (e.button === 2 || isSpacePressed) {
        panInfo = {
            startX: e.clientX - view.panX,
            startY: e.clientY - view.panY
        };
        viewport.classList.add('pan-mode', 'panning');
        return;
    }

    if (e.button === 0 && !e.target.closest('.mm-node')) {
        selectedNodeId = null;
        renderNodes();
        renderHeaderAndToolbar();
        renderInspector();
    }
});

window.addEventListener('pointermove', (e) => {
    if (panInfo) {
        view.panX = e.clientX - panInfo.startX;
        view.panY = e.clientY - panInfo.startY;
        applyViewTransform();
        return;
    }

    if (dragNodeInfo) {
        const dist = Math.hypot(e.clientX - dragNodeInfo.startClientX, e.clientY - dragNodeInfo.startClientY);
        if (!dragNodeInfo.active && dist > 8) {
            dragNodeInfo.active = true;
            const srcNode = state.nodes[dragNodeInfo.id];
            dragGhost.textContent = srcNode ? srcNode.text : '';
            dragGhost.style.display = 'block';
            const srcEl = nodesContainer.querySelector(`.mm-node[data-node-id="${dragNodeInfo.id}"]`);
            if (srcEl) srcEl.classList.add('dragging-source');
        }
        if (dragNodeInfo.active) {
            dragGhost.style.left = e.clientX + 'px';
            dragGhost.style.top = e.clientY + 'px';

            const wp = clientToWorld(e.clientX, e.clientY);
            let hitId = null;
            layoutMap.forEach((box, cid) => {
                if (cid === dragNodeInfo.id || isDescendant(dragNodeInfo.id, cid)) return;
                if (wp.x >= box.x - 10 && wp.x <= box.x + box.w + 10 && wp.y >= box.y - 8 && wp.y <= box.y + box.h + 8) {
                    hitId = cid;
                }
            });

            if (dragNodeInfo.targetId !== hitId) {
                nodesContainer.querySelectorAll('.mm-node.drop-target').forEach(el => el.classList.remove('drop-target'));
                dragNodeInfo.targetId = hitId;
                if (hitId) {
                    const hitEl = nodesContainer.querySelector(`.mm-node[data-node-id="${hitId}"]`);
                    if (hitEl) hitEl.classList.add('drop-target');
                }
            }

            if (hitId) {
                const tBox = layoutMap.get(hitId);
                dragNodeInfo.dropSide = hitId === state.rootId ? (wp.x < tBox.x + tBox.w / 2 ? -1 : 1) : null;
                dragPreviewWire.style.display = 'block';
                dragPreviewWire.setAttribute('d', `M ${tBox.x + tBox.w / 2} ${tBox.y + tBox.h / 2} L ${wp.x} ${wp.y}`);
            } else {
                dragPreviewWire.style.display = 'none';
            }
        }
    }
});

window.addEventListener('pointerup', () => {
    if (panInfo) {
        panInfo = null;
        viewport.classList.remove('panning');
        if (!isSpacePressed) viewport.classList.remove('pan-mode');
    }
    if (dragNodeInfo) {
        const info = dragNodeInfo;
        dragNodeInfo = null;
        dragGhost.style.display = 'none';
        dragPreviewWire.style.display = 'none';
        nodesContainer.querySelectorAll('.mm-node.drop-target, .mm-node.dragging-source')
            .forEach(el => el.classList.remove('drop-target', 'dragging-source'));
        if (info.active && info.targetId) {
            reparentNode(info.id, info.targetId, info.dropSide);
        }
    }
});

viewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    setZoom(view.scale * factor, e.clientX, e.clientY);
}, { passive: false });

// 키보드 단축키
window.addEventListener('keydown', (e) => {
    const tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.code === 'Space') {
        e.preventDefault();
        isSpacePressed = true;
        viewport.classList.add('pan-mode');
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
    } else if (e.key === 'Tab') {
        e.preventDefault();
        addChildNode(selectedNodeId || state.rootId, true);
    } else if (e.key === 'Enter') {
        e.preventDefault();
        addSiblingNode(selectedNodeId || state.rootId, true);
    } else if (e.key === 'F2') {
        e.preventDefault();
        if (selectedNodeId) openInlineEditor(selectedNodeId);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        if (selectedNodeId) deleteNode(selectedNodeId);
    } else if (e.key.toLowerCase() === 'c' && !e.ctrlKey && !e.metaKey) {
        if (selectedNodeId) toggleNodeCollapse(selectedNodeId);
    } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        navigateTree(e.key);
    } else if (e.key === 'Escape') {
        if (sheetTabsUI && sheetTabsUI.isDeleteModalOpen()) {
            sheetTabsUI.closeDeleteModal();
            return;
        }
        selectedNodeId = null;
        renderNodes();
        renderHeaderAndToolbar();
        renderInspector();
    }
});

window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
        isSpacePressed = false;
        if (!panInfo) viewport.classList.remove('pan-mode');
    }
});

// 상단 툴바 이벤트 연결
btnAddChild.addEventListener('click', () => addChildNode(selectedNodeId || state.rootId, true));
btnAddSibling.addEventListener('click', () => addSiblingNode(selectedNodeId || state.rootId, true));
btnToggleCollapse.addEventListener('click', () => { if (selectedNodeId) toggleNodeCollapse(selectedNodeId); });
btnDeleteNode.addEventListener('click', () => { if (selectedNodeId) deleteNode(selectedNodeId); });

const setLayoutMode = (mode) => {
    if (state.layoutMode === mode) return;
    pushHistory();
    state.layoutMode = mode;
    render();
    fitToScreen();
};
btnLayoutBoth.addEventListener('click', () => setLayoutMode('both'));
btnLayoutRight.addEventListener('click', () => setLayoutMode('right'));
btnLayoutLeft.addEventListener('click', () => setLayoutMode('left'));
document.getElementById('btn-expand-all').addEventListener('click', () => setAllCollapsed(false));
document.getElementById('btn-collapse-all').addEventListener('click', () => setAllCollapsed(true));

btnRoutingToggle.addEventListener('click', () => {
    pushHistory();
    state.routingMode = state.routingMode === 'bezier' ? 'orthogonal' : 'bezier';
    render();
});

btnUndo.addEventListener('click', undo);
btnRedo.addEventListener('click', redo);
document.getElementById('btn-zoom-in').addEventListener('click', () => setZoom(view.scale + 0.15));
document.getElementById('btn-zoom-out').addEventListener('click', () => setZoom(view.scale - 0.15));
zoomDisplay.addEventListener('click', () => setZoom(1));
document.getElementById('btn-fit').addEventListener('click', fitToScreen);

SPCommon.bindInspectorToggle({ collapseBreakpoint: 0 });

document.getElementById('btn-export-json').addEventListener('click', exportJSON);
SPCommon.bindFileOpen({ btn: 'btn-import-json', input: 'file-input', onLoad: importJSONText });
document.getElementById('btn-export-svg').addEventListener('click', exportSVG);
document.getElementById('btn-export-png').addEventListener('click', exportPNG);
document.getElementById('btn-export-md').addEventListener('click', exportMarkdown);
SPCommon.bindConfirmReset({ btn: btnReset, labelEl: resetLabel, onConfirm: resetMindmap });

// 초기화
loadTheme();
loadLocal();
updateHistoryButtons();
render();
requestAnimationFrame(() => {
    if (!restoreActiveSheetView()) fitToScreen();
});
