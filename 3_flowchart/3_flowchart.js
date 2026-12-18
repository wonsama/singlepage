        /**
         * Flowchart Studio Pro (Windows Desktop Optimized)
         * - 외부 라이브러리 의존성 없는 오프라인 HTML/CSS/JS 애플리케이션
         * - 마우스 우클릭 화면 이동, 러버밴드 다중 선택, 8종 정렬/균등 분배, 더블클릭 인라인 편집, 멀티 시트
         */
        const STORAGE_KEY = 'flowchart_studio_pro_win_v2';
        const SNAP_SIZE = 10;

        const DEFAULT_TITLE = '업무 승인 및 처리 프로세스';
        const DEFAULT_DESC = '요청 접수 후 조건 검증 및 분기 처리를 수행하는 표준 업무 흐름도';

        const DEFAULT_STATE = {
            title: DEFAULT_TITLE,
            description: DEFAULT_DESC,
            routingMode: 'orthogonal',
            zones: [
                {
                    id: 'z1',
                    title: '1단계: 접수 및 조건 심사 영역',
                    x: 60,
                    y: 120,
                    width: 540,
                    height: 310,
                    borderStyle: 'dashed',
                    borderColor: '#3b82f6',
                    bgColor: '#eff6ff',
                    opacity: 0.45
                },
                {
                    id: 'z2',
                    title: '2단계: 후속 처리 및 통보 영역',
                    x: 60,
                    y: 450,
                    width: 540,
                    height: 170,
                    borderStyle: 'solid',
                    borderColor: '#10b981',
                    bgColor: '#ecfdf5',
                    opacity: 0.45
                }
            ],
            nodes: [
                { id: 'n1', type: 'start_end', text: '업무 요청 시작', x: 150, y: 165, bgColor: '#e0e7ff', borderColor: '#4f46e5' },
                { id: 'n2', type: 'io', text: '신청서 데이터 입력', x: 144, y: 245, bgColor: '#f1f5f9', borderColor: '#475569' },
                { id: 'n3', type: 'decision', text: '승인 기준 충족 여부?', x: 140, y: 335, bgColor: '#fef3c7', borderColor: '#d97706' },
                { id: 'n4', type: 'subroutine', text: '결재 완료 및 DB 반영', x: 144, y: 495, bgColor: '#dcfce7', borderColor: '#16a34a' },
                { id: 'n5', type: 'process', text: '반려 사유 안내 발송', x: 390, y: 353, bgColor: '#fee2e2', borderColor: '#dc2626' }
            ],
            edges: [
                { id: 'e1', from: 'n1', to: 'n2', style: 'solid', routing: 'auto', color: '#475569', label: '' },
                { id: 'e2', from: 'n2', to: 'n3', style: 'solid', routing: 'auto', color: '#475569', label: '' },
                { id: 'e3', from: 'n3', to: 'n4', style: 'solid', routing: 'auto', color: '#16a34a', label: 'Yes' },
                { id: 'e4', from: 'n3', to: 'n5', style: 'dashed', routing: 'auto', color: '#dc2626', label: 'No' }
            ]
        };

        let state = null;

        function createEmptyFlowSheet(id, name) {
            return {
                id: id || ('sh_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
                name: name || '시트 1',
                routingMode: 'orthogonal',
                zones: [],
                nodes: [],
                edges: [],
                view: { panX: 0, panY: 0, scale: 1 }
            };
        }

        function normalizeFlowSheet(raw, fallbackIdx) {
            const sh = raw && typeof raw === 'object' ? raw : {};
            const v = sh.view && typeof sh.view === 'object' ? sh.view : {};
            const scale = Number.isFinite(Number(v.scale)) ? Math.min(2.5, Math.max(0.25, Number(v.scale))) : 1;
            const panX = Number.isFinite(Number(v.panX)) ? Number(v.panX) : 0;
            const panY = Number.isFinite(Number(v.panY)) ? Number(v.panY) : 0;
            return {
                id: typeof sh.id === 'string' && sh.id.trim() ? sh.id.trim() : ('sh_' + (fallbackIdx + 1)),
                name: typeof sh.name === 'string' && sh.name.trim() ? sh.name.trim() : ('시트 ' + (fallbackIdx + 1)),
                routingMode: sh.routingMode === 'bezier' ? 'bezier' : 'orthogonal',
                zones: Array.isArray(sh.zones) ? sh.zones : [],
                nodes: Array.isArray(sh.nodes) ? sh.nodes.map(n => ({ ...n, type: n.type === 'terminator' ? 'start_end' : n.type })) : [],
                edges: Array.isArray(sh.edges) ? sh.edges : [],
                view: { panX, panY, scale }
            };
        }

        function getActiveFlowSheet() {
            if (!state || !Array.isArray(state.sheets) || state.sheets.length === 0) return null;
            return state.sheets.find(s => s.id === state.activeSheetId) || state.sheets[0];
        }

        function bindActiveSheetShortcuts() {
            const sh = getActiveFlowSheet();
            if (!sh) return;
            state.activeSheetId = sh.id;
            state.routingMode = sh.routingMode;
            state.zones = sh.zones;
            state.nodes = sh.nodes;
            state.edges = sh.edges;
        }

        function syncActiveSheetToWorkbook() {
            const sh = getActiveFlowSheet();
            if (!sh) return;
            sh.routingMode = state.routingMode === 'bezier' ? 'bezier' : 'orthogonal';
            sh.zones = state.zones;
            sh.nodes = state.nodes;
            sh.edges = state.edges;
            sh.view = { panX: view.panX, panY: view.panY, scale: view.scale };
        }

        function ensureWorkbook(raw, fallbackTitle) {
            const src = raw && typeof raw === 'object' ? raw : JSON.parse(JSON.stringify(DEFAULT_STATE));
            let sheets;
            if (Array.isArray(src.sheets) && src.sheets.length > 0) {
                sheets = src.sheets.map((sh, i) => normalizeFlowSheet(sh, i));
            } else {
                sheets = [normalizeFlowSheet({
                    id: 'sh_1',
                    name: '시트 1',
                    routingMode: src.routingMode || 'orthogonal',
                    zones: Array.isArray(src.zones) ? src.zones : [],
                    nodes: Array.isArray(src.nodes) ? src.nodes : [],
                    edges: Array.isArray(src.edges) ? src.edges : [],
                    view: src.view || { panX: 0, panY: 0, scale: 1 }
                }, 0)];
            }
            const activeSheetId = sheets.some(s => s.id === src.activeSheetId) ? src.activeSheetId : sheets[0].id;
            const wb = {
                title: typeof src.title === 'string' ? src.title : (fallbackTitle !== undefined ? fallbackTitle : DEFAULT_TITLE),
                description: typeof src.description === 'string' ? src.description : (fallbackTitle !== undefined ? '' : DEFAULT_DESC),
                activeSheetId,
                sheets,
                routingMode: 'orthogonal',
                zones: [],
                nodes: [],
                edges: []
            };
            state = wb;
            bindActiveSheetShortcuts();
            return wb;
        }

        function serializeWorkbook() {
            syncActiveSheetToWorkbook();
            return {
                title: state.title || '',
                description: state.description || '',
                activeSheetId: state.activeSheetId,
                sheets: state.sheets
            };
        }

        function restoreActiveSheetView() {
            const sh = getActiveFlowSheet();
            const v = (sh && sh.view) ? sh.view : { panX: 0, panY: 0, scale: 1 };
            view.scale = Number.isFinite(Number(v.scale)) ? Math.min(2.5, Math.max(0.25, Number(v.scale))) : 1;
            view.panX = Number.isFinite(Number(v.panX)) ? Number(v.panX) : 0;
            view.panY = Number.isFinite(Number(v.panY)) ? Number(v.panY) : 0;
            applyViewTransform();
        }

        ensureWorkbook(JSON.parse(JSON.stringify(DEFAULT_STATE)));

        // 선택 상태 관리 (노드 다중 선택 지원)
        let selectedNodeIds = new Set();
        let selectedEdgeId = null;
        let selectedZoneId = null;

        // 실행 취소 / 다시 실행 스택
        let undoStack = [];
        let redoStack = [];
        const MAX_HISTORY = 40;

        // 뷰 변환(Zoom & Pan) 상태
        let view = { scale: 1, panX: 0, panY: 0 };
        let isSpacePressed = false;
        let addOffset = 0;

        // 포인터 인터랙션 상태
        let dragNodesInfo = null;
        let lastNodePointerDown = { id: null, time: 0 };
        let dragZoneInfo = null;
        let resizeZoneInfo = null;
        let wireInfo = null;
        let panInfo = null;
        let marqueeInfo = null;
        let activeInlineEditor = null;

        // DOM 요소 캐싱
        const viewport = document.getElementById('viewport');
        const world = document.getElementById('world');
        const zonesContainer = document.getElementById('zones-container');
        const nodesContainer = document.getElementById('nodes-container');
        const edgesContainer = document.getElementById('edges-container');
        const svgDefs = document.getElementById('svg-defs');
        const tempWire = document.getElementById('temp-wire');
        const selectionMarquee = document.getElementById('selection-marquee');
        const inspector = document.getElementById('inspector');
        const inspectorContent = document.getElementById('inspector-content');
        const selectionBadge = document.getElementById('selection-badge');
        const zoomDisplay = document.getElementById('zoom-display');
        const btnRoutingToggle = document.getElementById('btn-routing-toggle');
        const routingIconUse = document.getElementById('routing-icon-use');
        const routingLabel = document.getElementById('routing-label');
        const btnUndo = document.getElementById('btn-undo');
        const btnRedo = document.getElementById('btn-redo');
        const btnReset = document.getElementById('btn-reset');
        const resetLabel = document.getElementById('reset-label');

        const THEME_KEY = 'flowchart_theme_v1';
        let isDarkMode = false;

        const { iconSvg, escapeHtml, escapeXml } = SPCommon;
        const showToast = (msg) => SPCommon.showToast(msg, 2600);
        const sanitizeFilename = (title) => SPCommon.sanitizeFilename(title, 'flowchart');

        // 로컬 스토리지 저장 및 로드
        function saveLocal() {
            SPCommon.saveJson(STORAGE_KEY, serializeWorkbook());
        }

        function loadLocal() {
            const parsed = SPCommon.loadJson(STORAGE_KEY, null);
            if (parsed && ((Array.isArray(parsed.sheets) && parsed.sheets.length > 0) || (Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)))) {
                ensureWorkbook(parsed);
            }
            restoreActiveSheetView();
        }

        // 실행 취소 / 다시 실행 히스토리 관리
        function pushHistory() {
            undoStack.push(JSON.stringify(serializeWorkbook()));
            if (undoStack.length > MAX_HISTORY) undoStack.shift();
            redoStack = [];
            updateHistoryButtons();
        }

        function undo() {
            if (undoStack.length === 0) return;
            redoStack.push(JSON.stringify(serializeWorkbook()));
            ensureWorkbook(JSON.parse(undoStack.pop()));
            restoreActiveSheetView();
            clearSelection();
            render();
            updateHistoryButtons();
            showToast('실행 취소되었습니다.');
        }

        function redo() {
            if (redoStack.length === 0) return;
            undoStack.push(JSON.stringify(serializeWorkbook()));
            ensureWorkbook(JSON.parse(redoStack.pop()));
            restoreActiveSheetView();
            clearSelection();
            render();
            updateHistoryButtons();
            showToast('다시 실행되었습니다.');
        }

        function updateHistoryButtons() {
            btnUndo.disabled = undoStack.length === 0;
            btnRedo.disabled = redoStack.length === 0;
        }

        function clearSelection() {
            selectedNodeIds.clear();
            selectedEdgeId = null;
            selectedZoneId = null;
        }

        // 화면 좌표(clientX, clientY) -> 월드(캔버스) 좌표 변환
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
            const sh = getActiveFlowSheet();
            if (sh) sh.view = { panX: view.panX, panY: view.panY, scale: view.scale };
        }

        function setZoom(newScale, centerX, centerY) {
            const clamped = Math.min(2.5, Math.max(0.25, newScale));
            const rect = viewport.getBoundingClientRect();
            const cx = centerX !== undefined ? centerX - rect.left : rect.width / 2;
            const cy = centerY !== undefined ? centerY - rect.top : rect.height / 2;

            const wx = (cx - view.panX) / view.scale;
            const wy = (cy - view.panY) / view.scale;

            view.scale = clamped;
            view.panX = cx - wx * view.scale;
            view.panY = cy - wy * view.scale;
            applyViewTransform();
        }

        // 전체 다이어그램이 뷰포트 중앙에 들어오도록 자동 맞춤
        function fitToScreen() {
            const bounds = getDiagramBounds();
            const rect = viewport.getBoundingClientRect();
            const padding = 50;
            const contentW = Math.max(300, bounds.maxX - bounds.minX);
            const contentH = Math.max(200, bounds.maxY - bounds.minY);

            const scaleX = (rect.width - padding * 2) / contentW;
            const scaleY = (rect.height - padding * 2) / contentH;
            const targetScale = Math.min(1.15, Math.max(0.3, Math.min(scaleX, scaleY)));

            view.scale = targetScale;
            view.panX = (rect.width - contentW * targetScale) / 2 - bounds.minX * targetScale;
            view.panY = (rect.height - contentH * targetScale) / 2 - bounds.minY * targetScale;
            applyViewTransform();
        }

        // 색상 유틸리티 (공통 SPCommon 위임)
        const getContrastText = (hex) => SPCommon.getContrastText(hex, 145, '#1e293b');
        const derivePastelBg = (hex, whiteMix = 0.84) => SPCommon.derivePastelBg(hex, whiteMix, '#eff6ff');
        const deriveDarkTintBg = (hex, mixRatio = 0.24) => SPCommon.deriveDarkTintBg(hex, mixRatio, '#1e293b');

        function hexToRgba(hex, alpha) {
            const rgb = SPCommon.parseHexRgb(hex);
            if (!rgb) return `rgba(239, 246, 255, ${alpha})`;
            return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
        }

        function getEffectiveEdgeColor(hex) {
            if (!isDarkMode || !hex || !hex.startsWith('#')) return hex || '#334155';
            let c = hex.replace('#', '').trim();
            if (c.length === 3) c = c.split('').map(ch => ch + ch).join('');
            if (!/^[0-9a-f]{6}$/i.test(c)) return hex;
            const r = parseInt(c.substr(0, 2), 16);
            const g = parseInt(c.substr(2, 2), 16);
            const b = parseInt(c.substr(4, 2), 16);
            const yiq = (r * 299 + g * 587 + b * 114) / 1000;
            return yiq < 95 ? '#94a3b8' : hex;
        }

        function deriveZoneBgColor(borderHex) {
            return isDarkMode ? deriveDarkTintBg(borderHex, 0.28) : derivePastelBg(borderHex, 0.78);
        }

        function deriveNodeBgColor(borderHex) {
            return isDarkMode ? deriveDarkTintBg(borderHex, 0.24) : derivePastelBg(borderHex, 0.86);
        }

        function getZoneFillRgba(zone) {
            return hexToRgba(deriveZoneBgColor(zone.borderColor), zone.opacity ?? 0.5);
        }

        function getNodeBgColor(node) {
            return deriveNodeBgColor(node.borderColor);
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

        // 노드 타입별 크기 반환
        function getNodeSize(node) {
            switch (node.type) {
                case 'start_end':
                case 'terminator': return { w: 148, h: 54 };
                case 'decision': return { w: 168, h: 100 };
                case 'io': return { w: 160, h: 64 };
                case 'subroutine': return { w: 160, h: 64 };
                case 'process':
                default: return { w: 154, h: 64 };
            }
        }

        // 영역 박스 내부에 완전히 포함된 하위 노드 및 하위 영역 박스 추출
        function getContainedItemsForZone(parentZone) {
            const px1 = parentZone.x;
            const py1 = parentZone.y;
            const px2 = parentZone.x + parentZone.width;
            const py2 = parentZone.y + parentZone.height;

            const childNodes = [];
            state.nodes.forEach(node => {
                const s = getNodeSize(node);
                const isFullyInside =
                    node.x >= px1 &&
                    node.y >= py1 &&
                    node.x + s.w <= px2 &&
                    node.y + s.h <= py2;
                if (isFullyInside) {
                    childNodes.push({ id: node.id, origX: node.x, origY: node.y });
                }
            });

            const childZones = [];
            state.zones.forEach(z => {
                if (z.id === parentZone.id) return;
                const isSameRect =
                    z.x === parentZone.x &&
                    z.y === parentZone.y &&
                    z.width === parentZone.width &&
                    z.height === parentZone.height;
                if (isSameRect) return;

                const isFullyInside =
                    z.x >= px1 &&
                    z.y >= py1 &&
                    z.x + z.width <= px2 &&
                    z.y + z.height <= py2;
                if (isFullyInside) {
                    childZones.push({ id: z.id, origX: z.x, origY: z.y });
                }
            });

            return {
                childNodes,
                childZones,
                childNodeIdSet: new Set(childNodes.map(c => c.id)),
                childZoneIdSet: new Set(childZones.map(c => c.id))
            };
        }

        // 선 색상별 SVG 화살표 마커 동적 생성
        function ensureMarker(color) {
            const cleanId = 'arrow-' + color.replace('#', '');
            if (!document.getElementById(cleanId)) {
                const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
                marker.setAttribute('id', cleanId);
                marker.setAttribute('viewBox', '0 0 10 10');
                marker.setAttribute('refX', '9');
                marker.setAttribute('refY', '5');
                marker.setAttribute('markerWidth', '7');
                marker.setAttribute('markerHeight', '7');
                marker.setAttribute('orient', 'auto-start-reverse');

                const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                path.setAttribute('d', 'M 0 1.5 L 9 5 L 0 8.5 z');
                path.setAttribute('fill', color);
                marker.appendChild(path);
                svgDefs.appendChild(marker);
            }
            return `url(#${cleanId})`;
        }

        // 두 노드 간 최적의 상하좌우 연결 앵커 포인트 계산
        function getAnchors(fromNode, toNode) {
            const s1 = getNodeSize(fromNode);
            const s2 = getNodeSize(toNode);
            const c1 = { x: fromNode.x + s1.w / 2, y: fromNode.y + s1.h / 2 };
            const c2 = { x: toNode.x + s2.w / 2, y: toNode.y + s2.h / 2 };
            const dx = c2.x - c1.x;
            const dy = c2.y - c1.y;

            let p1, p2, dir1, dir2;
            if (Math.abs(dx) > Math.abs(dy)) {
                if (dx > 0) {
                    p1 = { x: fromNode.x + s1.w, y: c1.y };
                    p2 = { x: toNode.x, y: c2.y };
                    dir1 = 'R'; dir2 = 'L';
                } else {
                    p1 = { x: fromNode.x, y: c1.y };
                    p2 = { x: toNode.x + s2.w, y: c2.y };
                    dir1 = 'L'; dir2 = 'R';
                }
            } else {
                if (dy > 0) {
                    p1 = { x: c1.x, y: fromNode.y + s1.h };
                    p2 = { x: c2.x, y: toNode.y };
                    dir1 = 'B'; dir2 = 'T';
                } else {
                    p1 = { x: c1.x, y: fromNode.y };
                    p2 = { x: c2.x, y: toNode.y + s2.h };
                    dir1 = 'T'; dir2 = 'B';
                }
            }
            return { p1, p2, dir1, dir2 };
        }

        // 직교 꺾은선(Orthogonal) 및 곡선(Bezier) 경로 계산
        function buildEdgeGeometry(fromNode, toNode, effectiveRouting) {
            const { p1, p2, dir1, dir2 } = getAnchors(fromNode, toNode);
            let d = '';
            let mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };

            if (effectiveRouting === 'orthogonal') {
                if (dir1 === 'B' || dir1 === 'T') {
                    const midY = (p1.y + p2.y) / 2;
                    d = `M ${p1.x} ${p1.y} L ${p1.x} ${midY} L ${p2.x} ${midY} L ${p2.x} ${p2.y}`;
                    mid = { x: (p1.x + p2.x) / 2, y: midY };
                } else {
                    const midX = (p1.x + p2.x) / 2;
                    d = `M ${p1.x} ${p1.y} L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`;
                    mid = { x: midX, y: (p1.y + p2.y) / 2 };
                }
            } else {
                const dx = Math.abs(p2.x - p1.x) * 0.45;
                const dy = Math.abs(p2.y - p1.y) * 0.45;
                const isHorizontal = (dir1 === 'L' || dir1 === 'R');
                const cp1 = isHorizontal
                    ? { x: p1.x + (p2.x > p1.x ? dx : -dx), y: p1.y }
                    : { x: p1.x, y: p1.y + (p2.y > p1.y ? dy : -dy) };
                const cp2 = isHorizontal
                    ? { x: p2.x - (p2.x > p1.x ? dx : -dx), y: p2.y }
                    : { x: p2.x, y: p2.y - (p2.y > p1.y ? dy : -dy) };
                d = `M ${p1.x} ${p1.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${p2.x} ${p2.y}`;
                mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
            }
            return { d, mid, p1, p2 };
        }

        // 다중 선택 정렬 버튼 상태 동기화
        function updateAlignToolbarState() {
            const count = selectedNodeIds.size;
            document.querySelectorAll('#align-toolbar-group .align-btn').forEach(btn => {
                const mode = btn.dataset.align;
                if (mode === 'distH' || mode === 'distV') {
                    btn.disabled = count < 3;
                } else {
                    btn.disabled = count < 2;
                }
            });
        }

        // 전체 렌더링
        function render() {
            renderZones();
            renderNodes();
            renderEdges();
            renderInspector();
            updateAlignToolbarState();
            routingIconUse.setAttribute('href', state.routingMode === 'orthogonal' ? '#ic-route-ortho' : '#ic-route-curve');
            routingLabel.textContent = state.routingMode === 'orthogonal' ? '직교선' : '곡선';
            if (sheetTabsUI) {
                sheetTabsUI.renderTabs();
                sheetTabsUI.syncMoveControls(selectedNodeIds.size > 0 || Boolean(selectedZoneId));
            }
            saveLocal();
        }

        // 1) 하위 레이어: 영역 구분 박스 렌더링
        function renderZones() {
            zonesContainer.innerHTML = '';
            const frag = document.createDocumentFragment();
            state.zones.forEach(zone => {
                const isDragChild = Boolean(dragZoneInfo && dragZoneInfo.childZoneIdSet.has(zone.id));
                const el = document.createElement('div');
                el.className = 'zone-box' + (zone.id === selectedZoneId ? ' selected' : '') + (isDragChild ? ' zone-drag-child' : '');
                el.style.left = zone.x + 'px';
                el.style.top = zone.y + 'px';
                el.style.width = zone.width + 'px';
                el.style.height = zone.height + 'px';
                el.style.border = `2.2px ${zone.borderStyle} ${zone.borderColor}`;
                el.style.backgroundColor = getZoneFillRgba(zone);

                const titleBadge = document.createElement('div');
                titleBadge.className = 'zone-title';
                titleBadge.style.backgroundColor = zone.borderColor;
                titleBadge.style.color = getContrastText(zone.borderColor);
                titleBadge.textContent = zone.title || '영역 구분';
                el.appendChild(titleBadge);

                // 우측 상단 삭제 버튼 (7_minisheets와 동일 스타일/동작)
                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'zone-del-btn';
                delBtn.title = '영역 박스 삭제';
                delBtn.setAttribute('aria-label', '영역 박스 삭제');
                delBtn.innerHTML = SPCommon.iconSvg('ic-close', 'icon-sm');
                delBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
                delBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    deleteZone(zone.id);
                });
                el.appendChild(delBtn);

                // 우측 하단 크기 조절 핸들
                const resizeHandle = document.createElement('div');
                resizeHandle.className = 'zone-resize-handle';
                resizeHandle.title = '드래그하여 영역 크기 조절';
                resizeHandle.textContent = '◢';
                resizeHandle.addEventListener('pointerdown', (e) => {
                    if (e.button !== 0) return;
                    e.stopPropagation();
                    pushHistory();
                    const wp = clientToWorld(e.clientX, e.clientY);
                    selectedZoneId = zone.id;
                    selectedNodeIds.clear();
                    selectedEdgeId = null;
                    resizeZoneInfo = {
                        id: zone.id,
                        startX: wp.x,
                        startY: wp.y,
                        origW: zone.width,
                        origH: zone.height
                    };
                    render();
                });
                el.appendChild(resizeHandle);

                // 영역 박스 선택 및 이동 (완전히 포함된 하위 노드·하위 영역 박스 동시 이동)
                el.addEventListener('pointerdown', (e) => {
                    if (e.target.closest('.zone-del-btn')) return;
                    if (e.button !== 0) return;
                    e.stopPropagation();
                    closeInlineEditor();
                    pushHistory();
                    const wp = clientToWorld(e.clientX, e.clientY);
                    const contained = getContainedItemsForZone(zone);
                    selectedZoneId = zone.id;
                    selectedNodeIds.clear();
                    selectedEdgeId = null;
                    dragZoneInfo = {
                        id: zone.id,
                        origX: zone.x,
                        origY: zone.y,
                        offsetX: wp.x - zone.x,
                        offsetY: wp.y - zone.y,
                        childNodes: contained.childNodes,
                        childZones: contained.childZones,
                        childNodeIdSet: contained.childNodeIdSet,
                        childZoneIdSet: contained.childZoneIdSet
                    };
                    render();
                });

                // 영역 타이틀 더블클릭 즉시 편집
                el.addEventListener('dblclick', (e) => {
                    if (e.target.closest('.zone-del-btn')) return;
                    e.stopPropagation();
                    openInlineEditor({
                        type: 'zone',
                        id: zone.id,
                        x: zone.x + 12,
                        y: zone.y + 8,
                        w: Math.min(280, Math.max(160, zone.width - 30)),
                        h: 30,
                        value: zone.title || ''
                    });
                });

                frag.appendChild(el);
            });
            zonesContainer.appendChild(frag);
        }

        // 2) 최상단 레이어: 플로우차트 노드 렌더링
        function renderNodes() {
            nodesContainer.innerHTML = '';
            const frag = document.createDocumentFragment();
            state.nodes.forEach(node => {
                const size = getNodeSize(node);
                const isSelected = selectedNodeIds.has(node.id);
                const isDragChild = Boolean(dragZoneInfo && dragZoneInfo.childNodeIdSet.has(node.id));
                const normalizedType = node.type === 'terminator' ? 'start_end' : node.type;
                const el = document.createElement('div');
                el.className = `flow-node ${normalizedType}` + (isSelected ? ' selected' : '') + (isDragChild ? ' zone-drag-child' : '');
                const nodeBg = getNodeBgColor(node);
                el.style.left = node.x + 'px';
                el.style.top = node.y + 'px';
                el.style.width = size.w + 'px';
                el.style.height = size.h + 'px';
                el.style.color = getContrastText(nodeBg);

                if (normalizedType === 'decision') {
                    el.innerHTML = `
          <svg class="shape-bg" viewBox="0 0 168 100" preserveAspectRatio="none">
            <polygon points="84,2 166,50 84,98 2,50" fill="${nodeBg}" stroke="${node.borderColor}" stroke-width="2.4" />
          </svg>
        `;
                } else if (normalizedType === 'io') {
                    el.innerHTML = `
          <svg class="shape-bg" viewBox="0 0 160 64" preserveAspectRatio="none">
            <polygon points="24,2 158,2 136,62 2,62" fill="${nodeBg}" stroke="${node.borderColor}" stroke-width="2.4" />
          </svg>
        `;
                } else {
                    el.style.backgroundColor = nodeBg;
                    el.style.borderColor = node.borderColor;
                }

                const textDiv = document.createElement('div');
                textDiv.className = 'node-text';
                textDiv.textContent = node.text;
                el.appendChild(textDiv);

                // 4방향 연결 포트 (+ 핸들)
                const portDefs = [
                    { pos: 'top', px: node.x + size.w / 2, py: node.y },
                    { pos: 'right', px: node.x + size.w, py: node.y + size.h / 2 },
                    { pos: 'bottom', px: node.x + size.w / 2, py: node.y + size.h },
                    { pos: 'left', px: node.x, py: node.y + size.h / 2 }
                ];

                portDefs.forEach(pd => {
                    const port = document.createElement('div');
                    port.className = `connect-port port-${pd.pos}`;
                    port.title = '드래그하여 다음 노드에 연결';
                    port.textContent = '+';
                    port.addEventListener('pointerdown', (e) => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        closeInlineEditor();
                        wireInfo = {
                            fromId: node.id,
                            startX: pd.px,
                            startY: pd.py
                        };
                    });
                    el.appendChild(port);
                });

                // 노드 클릭 선택 (Shift 다중 선택 및 그룹 드래그 지원)
                el.addEventListener('pointerdown', (e) => {
                    if (e.button !== 0) return;
                    e.stopPropagation();

                    const now = Date.now();
                    const isDoubleTap = !e.shiftKey && !e.ctrlKey && !e.metaKey
                        && lastNodePointerDown.id === node.id
                        && (now - lastNodePointerDown.time) <= 400;
                    if (isDoubleTap) {
                        e.preventDefault();
                        lastNodePointerDown = { id: null, time: 0 };
                        dragNodesInfo = null;
                        selectedNodeIds.clear();
                        selectedNodeIds.add(node.id);
                        selectedEdgeId = null;
                        selectedZoneId = null;
                        openInlineEditor({
                            type: 'node',
                            id: node.id,
                            x: node.x,
                            y: node.y,
                            w: size.w,
                            h: size.h,
                            value: node.text
                        });
                        return;
                    }
                    lastNodePointerDown = { id: node.id, time: now };

                    closeInlineEditor();
                    const wp = clientToWorld(e.clientX, e.clientY);

                    selectedEdgeId = null;
                    selectedZoneId = null;

                    if (e.shiftKey) {
                        if (selectedNodeIds.has(node.id)) {
                            selectedNodeIds.delete(node.id);
                        } else {
                            selectedNodeIds.add(node.id);
                        }
                        render();
                        return;
                    }

                    if (!selectedNodeIds.has(node.id)) {
                        selectedNodeIds.clear();
                        selectedNodeIds.add(node.id);
                    }

                    pushHistory();
                    const origins = new Map();
                    selectedNodeIds.forEach(sid => {
                        const n = state.nodes.find(item => item.id === sid);
                        if (n) origins.set(sid, { x: n.x, y: n.y });
                    });

                    dragNodesInfo = {
                        startWorldX: wp.x,
                        startWorldY: wp.y,
                        origins
                    };
                    render();
                });

                // 노드 더블클릭 즉시 텍스트 편집
                el.addEventListener('dblclick', (e) => {
                    e.stopPropagation();
                    openInlineEditor({
                        type: 'node',
                        id: node.id,
                        x: node.x,
                        y: node.y,
                        w: size.w,
                        h: size.h,
                        value: node.text
                    });
                });

                // 드래그 와이어 드롭 수신
                el.addEventListener('pointerup', (e) => {
                    if (wireInfo && wireInfo.fromId !== node.id) {
                        e.stopPropagation();
                        createEdge(wireInfo.fromId, node.id);
                        wireInfo = null;
                        tempWire.style.display = 'none';
                    }
                });

                frag.appendChild(el);
            });
            nodesContainer.appendChild(frag);
        }

        // 3) 중간 레이어: SVG 연결선 렌더링
        function renderEdges() {
            edgesContainer.innerHTML = '';
            state.edges.forEach(edge => {
                const fromNode = state.nodes.find(n => n.id === edge.from);
                const toNode = state.nodes.find(n => n.id === edge.to);
                if (!fromNode || !toNode) return;

                const effectiveRouting = (!edge.routing || edge.routing === 'auto') ? state.routingMode : edge.routing;
                const { d, mid } = buildEdgeGeometry(fromNode, toNode, effectiveRouting);

                const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
                g.setAttribute('class', 'edge-group' + (edge.id === selectedEdgeId ? ' selected' : ''));

                const hit = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                hit.setAttribute('class', 'edge-hit');
                hit.setAttribute('d', d);

                const effEdgeColor = getEffectiveEdgeColor(edge.color);
                const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                path.setAttribute('class', 'edge-path');
                path.setAttribute('d', d);
                path.setAttribute('stroke', effEdgeColor);
                path.setAttribute('marker-end', ensureMarker(effEdgeColor));

                if (edge.style === 'dashed') path.setAttribute('stroke-dasharray', '7,5');
                else if (edge.style === 'dotted') path.setAttribute('stroke-dasharray', '2,4');

                g.appendChild(hit);
                g.appendChild(path);

                if (edge.label && edge.label.trim() !== '') {
                    const labelStr = edge.label.trim();
                    const boxW = Math.max(36, measureTextUnits(labelStr) * 7.5 + 16);

                    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
                    rect.setAttribute('class', 'edge-label-bg');
                    rect.setAttribute('x', mid.x - boxW / 2);
                    rect.setAttribute('y', mid.y - 11);
                    rect.setAttribute('width', boxW);
                    rect.setAttribute('height', 22);

                    const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                    txt.setAttribute('class', 'edge-label-text');
                    txt.setAttribute('x', mid.x);
                    txt.setAttribute('y', mid.y);
                    txt.textContent = labelStr;

                    g.appendChild(rect);
                    g.appendChild(txt);
                }

                g.addEventListener('pointerdown', (e) => {
                    if (e.button !== 0) return;
                    e.stopPropagation();
                    closeInlineEditor();
                    selectedEdgeId = edge.id;
                    selectedNodeIds.clear();
                    selectedZoneId = null;
                    render();
                });

                g.addEventListener('dblclick', (e) => {
                    e.stopPropagation();
                    openInlineEditor({
                        type: 'edge',
                        id: edge.id,
                        x: mid.x - 65,
                        y: mid.y - 15,
                        w: 130,
                        h: 30,
                        value: edge.label || ''
                    });
                });

                edgesContainer.appendChild(g);
            });
        }

        // 인라인 플로팅 텍스트 에디터 열기 / 닫기
        function closeInlineEditor(commit = true) {
            if (!activeInlineEditor) return;
            const { el, type, id, origValue } = activeInlineEditor;
            activeInlineEditor = null;
            const newVal = el.value;
            if (el.parentNode) el.parentNode.removeChild(el);

            if (commit && newVal !== origValue) {
                pushHistory();
                if (type === 'node') {
                    const node = state.nodes.find(n => n.id === id);
                    if (node) node.text = newVal;
                } else if (type === 'edge') {
                    const edge = state.edges.find(e => e.id === id);
                    if (edge) edge.label = newVal;
                } else if (type === 'zone') {
                    const zone = state.zones.find(z => z.id === id);
                    if (zone) zone.title = newVal;
                }
                render();
            }
        }

        function openInlineEditor({ type, id, x, y, w, h, value }) {
            closeInlineEditor(true);
            const isMultiLine = (type === 'node');
            const el = document.createElement(isMultiLine ? 'textarea' : 'input');
            if (!isMultiLine) el.type = 'text';
            el.className = 'inline-floating-editor';
            el.style.left = x + 'px';
            el.style.top = y + 'px';
            el.style.width = w + 'px';
            el.style.height = h + 'px';
            el.value = value;

            el.addEventListener('pointerdown', (e) => e.stopPropagation());
            el.addEventListener('keydown', (e) => {
                if (e.isComposing) return;
                if (e.key === 'Escape') {
                    e.preventDefault();
                    closeInlineEditor(false);
                } else if (e.key === 'Enter' && (!isMultiLine || !e.shiftKey)) {
                    e.preventDefault();
                    closeInlineEditor(true);
                }
            });
            el.addEventListener('blur', () => closeInlineEditor(true));

            world.appendChild(el);
            activeInlineEditor = { el, type, id, origValue: value };
            el.focus();
            el.select();
        }

        // 공통 색상 팔레트 템플릿 (10계열 x 3단계 + Custom 1)
        const BORDER_PALETTE_30 = SPCommon.PRESET_COLORS;
        const renderColorPalette = SPCommon.renderColorPalette;
        const bindColorPalette = (opts) => SPCommon.bindColorPalette({ ...opts, container: inspectorContent });

        // 우측 속성 및 문서 설정 패널 렌더링
        function renderInspector() {
            if (selectedNodeIds.size > 1) {
                selectionBadge.textContent = `${selectedNodeIds.size}개 노드 선택됨`;
                const firstSelected = state.nodes.find(n => selectedNodeIds.has(n.id));
                const sampleBorder = firstSelected ? firstSelected.borderColor : '#2563eb';

                inspectorContent.innerHTML = `
        <div class="hint">
          현재 <b>${selectedNodeIds.size}개의 노드</b>가 다중 선택되었습니다.<br/>
          캔버스에서 드래그하여 함께 이동하거나 상단 정렬 툴바로 줄을 맞출 수 있습니다.
        </div>

        <div class="field">
          <label>선택 노드 일괄 색상 변경 (테두리·배경 자동 연동)</label>
          ${renderColorPalette({ colors: BORDER_PALETTE_30, dataAttr: 'data-bulk-border', inputId: 'insp-bulk-border', currentColor: sampleBorder })}
        </div>

        <button class="danger" id="btn-bulk-del-nodes" style="margin-top:4px;">${iconSvg('ic-delete')}선택된 ${selectedNodeIds.size}개 노드 삭제 (Del)</button>
      `;

                bindColorPalette({
                    dataAttr: 'data-bulk-border',
                    inputId: 'insp-bulk-border',
                    onInput: (val) => bulkUpdateSelectedNodes('borderColor', val, false),
                    onChange: (val) => bulkUpdateSelectedNodes('borderColor', val, true)
                });

                document.getElementById('btn-bulk-del-nodes').addEventListener('click', deleteSelectedItems);

            } else if (selectedNodeIds.size === 1) {
                const singleId = Array.from(selectedNodeIds)[0];
                const node = state.nodes.find(n => n.id === singleId);
                if (!node) return;
                const normalizedType = node.type === 'terminator' ? 'start_end' : node.type;
                selectionBadge.textContent = '노드 속성';

                const fromEdges = state.edges.filter(e => e.to === node.id);
                const toEdges = state.edges.filter(e => e.from === node.id);
                const candidateNodes = state.nodes.filter(n => n.id !== node.id);

                inspectorContent.innerHTML = `
        <div class="field">
          <label>노드 유형</label>
          <select id="insp-node-type">
            <option value="start_end" ${normalizedType === 'start_end' ? 'selected' : ''}>시작/종료 (Start/End)</option>
            <option value="process" ${normalizedType === 'process' ? 'selected' : ''}>처리 (Process)</option>
            <option value="decision" ${normalizedType === 'decision' ? 'selected' : ''}>의사결정 (Decision)</option>
            <option value="io" ${normalizedType === 'io' ? 'selected' : ''}>입출력 (I/O)</option>
            <option value="subroutine" ${normalizedType === 'subroutine' ? 'selected' : ''}>서브루틴 (Subroutine)</option>
          </select>
        </div>

        <div class="field">
          <label>제목</label>
          <textarea id="insp-node-text">${escapeHtml(node.text)}</textarea>
        </div>

        <div class="field">
          <label for="insp-node-memo">메모</label>
          <textarea id="insp-node-memo" rows="3" placeholder="노드에 대한 상세 메모를 입력하세요...">${escapeHtml(node.memo || '')}</textarea>
        </div>

        <div class="field">
          <label>노드 색상 (테두리·배경 자동 연동)</label>
          ${renderColorPalette({ colors: BORDER_PALETTE_30, dataAttr: 'data-nborder', inputId: 'insp-node-border', currentColor: node.borderColor })}
        </div>

        <div class="field">
          <label>FROM (이전 노드에서 들어오는 연결)</label>
          <div class="conn-box">
            ${fromEdges.length === 0
                        ? '<span style="font-size:12px;color:#94a3b8;">연결된 이전 노드 없음</span>'
                        : fromEdges.map(e => {
                            const src = state.nodes.find(n => n.id === e.from);
                            const srcName = src ? escapeHtml(src.text) : e.from;
                            const lbl = e.label ? ` (${escapeHtml(e.label)})` : '';
                            return `<div class="conn-item">
                    <span>← ${srcName}${lbl}</span>
                    <button class="danger" data-del-edge="${e.id}">해제</button>
                  </div>`;
                        }).join('')}
            <div class="add-conn-row">
              <select id="sel-from">
                <option value="">+ 이전 노드 선택...</option>
                ${candidateNodes.map(n => `<option value="${n.id}">${escapeHtml(n.text)}</option>`).join('')}
              </select>
              <button id="btn-add-from">${iconSvg('ic-link', 'icon-sm')}연결</button>
            </div>
          </div>
        </div>

        <div class="field">
          <label>TO (다음 노드로 나가는 연결)</label>
          <div class="conn-box">
            ${toEdges.length === 0
                        ? '<span style="font-size:12px;color:#94a3b8;">연결된 다음 노드 없음</span>'
                        : toEdges.map(e => {
                            const dst = state.nodes.find(n => n.id === e.to);
                            const dstName = dst ? escapeHtml(dst.text) : e.to;
                            const lbl = e.label ? ` (${escapeHtml(e.label)})` : '';
                            return `<div class="conn-item">
                    <span>→ ${dstName}${lbl}</span>
                    <button class="danger" data-del-edge="${e.id}">해제</button>
                  </div>`;
                        }).join('')}
            <div class="add-conn-row">
              <select id="sel-to">
                <option value="">+ 다음 노드 선택...</option>
                ${candidateNodes.map(n => `<option value="${n.id}">${escapeHtml(n.text)}</option>`).join('')}
              </select>
              <button id="btn-add-to">${iconSvg('ic-link', 'icon-sm')}연결</button>
            </div>
          </div>
        </div>

        <button class="danger" id="btn-del-node" style="margin-top:4px;">${iconSvg('ic-delete')}현재 노드 삭제 (Del)</button>
      `;

                document.getElementById('insp-node-type').addEventListener('change', (e) => updateNode(node.id, 'type', e.target.value, true));
                document.getElementById('insp-node-text').addEventListener('input', (e) => updateNode(node.id, 'text', e.target.value, false));
                let memoPushed = false;
                document.getElementById('insp-node-memo').addEventListener('input', (e) => {
                    updateNode(node.id, 'memo', e.target.value, !memoPushed);
                    memoPushed = true;
                });
                document.getElementById('insp-node-memo').addEventListener('change', () => {
                    memoPushed = false;
                    saveLocal();
                });
                bindColorPalette({
                    dataAttr: 'data-nborder',
                    inputId: 'insp-node-border',
                    onInput: (val) => updateNode(node.id, 'borderColor', val, false),
                    onChange: (val) => updateNode(node.id, 'borderColor', val, true)
                });

                inspectorContent.querySelectorAll('button[data-del-edge]').forEach(btn => {
                    btn.addEventListener('click', () => deleteEdge(btn.dataset.delEdge));
                });
                document.getElementById('btn-add-from').addEventListener('click', () => {
                    const tid = document.getElementById('sel-from').value;
                    if (tid) createEdge(tid, node.id);
                });
                document.getElementById('btn-add-to').addEventListener('click', () => {
                    const tid = document.getElementById('sel-to').value;
                    if (tid) createEdge(node.id, tid);
                });
                document.getElementById('btn-del-node').addEventListener('click', deleteSelectedItems);

            } else if (selectedEdgeId) {
                const edge = state.edges.find(e => e.id === selectedEdgeId);
                if (!edge) return;
                selectionBadge.textContent = '연결선 속성';
                const src = state.nodes.find(n => n.id === edge.from);
                const dst = state.nodes.find(n => n.id === edge.to);

                inspectorContent.innerHTML = `
        <div class="field">
          <label>연결 경로 (FROM → TO)</label>
          <div style="font-size:12.5px; font-weight:700; padding:7px 9px; background:var(--surface-sub); color:var(--text-main); border:1px solid var(--grid-color); border-radius:7px; word-break:break-word;">
            ${escapeHtml((src && src.text ? src.text.replace(/\s+/g, ' ').trim() : '') || '(시작 노드)')} → ${escapeHtml((dst && dst.text ? dst.text.replace(/\s+/g, ' ').trim() : '') || '(대상 노드)')}
          </div>
        </div>

        <div class="field">
          <label>분기/조건 라벨 (예: Yes, No)</label>
          <input type="text" id="insp-edge-label" value="${escapeHtml(edge.label || '')}" placeholder="라벨 입력..." />
        </div>

        <div class="field">
          <label>연결선 타입 (실선/점선)</label>
          <select id="insp-edge-style">
            <option value="solid" ${edge.style === 'solid' ? 'selected' : ''}>실선 (Solid)</option>
            <option value="dashed" ${edge.style === 'dashed' ? 'selected' : ''}>점선 (Dashed)</option>
            <option value="dotted" ${edge.style === 'dotted' ? 'selected' : ''}>촘촘한 점선 (Dotted)</option>
          </select>
        </div>

        <div class="field">
          <label>경로 스타일 (직교선/곡선)</label>
          <select id="insp-edge-routing">
            <option value="auto" ${(!edge.routing || edge.routing === 'auto') ? 'selected' : ''}>전체 설정 따름</option>
            <option value="orthogonal" ${edge.routing === 'orthogonal' ? 'selected' : ''}>직교선 (꺾은선)</option>
            <option value="bezier" ${edge.routing === 'bezier' ? 'selected' : ''}>곡선 (Bezier)</option>
          </select>
        </div>

        <div class="field">
          <label>연결선 색상</label>
          ${renderColorPalette({ colors: BORDER_PALETTE_30, dataAttr: 'data-ecolor', inputId: 'insp-edge-color', currentColor: edge.color })}
        </div>

        <button class="danger" id="btn-del-edge-main" style="margin-top:4px;">${iconSvg('ic-delete')}연결선 삭제 (Del)</button>
      `;

                document.getElementById('insp-edge-label').addEventListener('input', (e) => updateEdge(edge.id, 'label', e.target.value, false));
                document.getElementById('insp-edge-style').addEventListener('change', (e) => updateEdge(edge.id, 'style', e.target.value, true));
                document.getElementById('insp-edge-routing').addEventListener('change', (e) => updateEdge(edge.id, 'routing', e.target.value, true));
                bindColorPalette({
                    dataAttr: 'data-ecolor',
                    inputId: 'insp-edge-color',
                    onInput: (val) => updateEdge(edge.id, 'color', val, false),
                    onChange: (val) => updateEdge(edge.id, 'color', val, true)
                });
                document.getElementById('btn-del-edge-main').addEventListener('click', deleteSelectedItems);

            } else if (selectedZoneId) {
                const zone = state.zones.find(z => z.id === selectedZoneId);
                if (!zone) return;
                selectionBadge.textContent = '영역 박스 속성';

                inspectorContent.innerHTML = `
        <div class="field">
          <label>제목</label>
          <input type="text" id="insp-zone-title" value="${escapeHtml(zone.title || '')}" placeholder="예: 1단계 접수 영역" />
        </div>

        <div class="field">
          <label>테두리 스타일</label>
          <select id="insp-zone-bstyle">
            <option value="solid" ${zone.borderStyle === 'solid' ? 'selected' : ''}>실선 (Solid)</option>
            <option value="dashed" ${zone.borderStyle === 'dashed' ? 'selected' : ''}>점선 (Dashed)</option>
            <option value="dotted" ${zone.borderStyle === 'dotted' ? 'selected' : ''}>촘촘한 점선 (Dotted)</option>
          </select>
        </div>

        <div class="field">
          <label>영역 색상 (테두리·타이틀·내부 자동 연동)</label>
          ${renderColorPalette({ colors: BORDER_PALETTE_30, dataAttr: 'data-zbcolor', inputId: 'insp-zone-bcolor', currentColor: zone.borderColor })}
        </div>

        <div class="row-2col">
          <div class="field">
            <label>너비 (px)</label>
            <input type="number" id="insp-zone-w" min="120" step="10" value="${zone.width}" />
          </div>
          <div class="field">
            <label>높이 (px)</label>
            <input type="number" id="insp-zone-h" min="80" step="10" value="${zone.height}" />
          </div>
        </div>

        <button class="danger" id="btn-del-zone" style="margin-top:4px;">${iconSvg('ic-delete')}영역 박스 삭제 (Del)</button>
      `;

                document.getElementById('insp-zone-title').addEventListener('input', (e) => updateZone(zone.id, 'title', e.target.value, false));
                document.getElementById('insp-zone-bstyle').addEventListener('change', (e) => updateZone(zone.id, 'borderStyle', e.target.value, true));
                bindColorPalette({
                    dataAttr: 'data-zbcolor',
                    inputId: 'insp-zone-bcolor',
                    onInput: (val) => updateZone(zone.id, 'borderColor', val, false),
                    onChange: (val) => updateZone(zone.id, 'borderColor', val, true)
                });

                document.getElementById('insp-zone-w').addEventListener('change', (e) => {
                    updateZone(zone.id, 'width', Math.max(120, parseInt(e.target.value, 10) || 120), true);
                });
                document.getElementById('insp-zone-h').addEventListener('change', (e) => {
                    updateZone(zone.id, 'height', Math.max(80, parseInt(e.target.value, 10) || 80), true);
                });
                document.getElementById('btn-del-zone').addEventListener('click', deleteSelectedItems);

            } else {
                selectionBadge.textContent = '문서 정보';
                const activeSheet = getActiveFlowSheet();

                inspectorContent.innerHTML = `
        <div class="field">
          <label>제목</label>
          <input type="text" id="insp-doc-title" value="${escapeHtml(state.title || '')}" placeholder="예: 신규 업무 승인 프로세스" />
        </div>

        <div class="field">
          <label>메모</label>
          <textarea id="insp-doc-desc" rows="3" placeholder="업무 흐름의 목적, 버전, 담당 부서 등 상세 설명을 입력하세요...">${escapeHtml(state.description || '')}</textarea>
        </div>

        <div class="field">
          <label>현재 시트 이름 (총 ${state.sheets.length}개)</label>
          <input type="text" id="insp-sheet-name" maxlength="40" value="${escapeHtml(activeSheet ? activeSheet.name : '시트 1')}" placeholder="시트 이름 입력" />
        </div>

        <div class="hint">
          <b>Windows 데스크톱 빠른 조작 팁</b><br/>
          • <b>화면 이동</b>: 마우스 <b>우클릭 드래그</b> 또는 <code>Space + 좌클릭 드래그</code><br/>
          • <b>다중 선택</b>: 빈 캔버스 <b>좌클릭 드래그</b> 또는 <code>Shift + 클릭</code><br/>
          • <b>즉시 편집</b>: 노드·연결선·영역 타이틀 <b>더블클릭</b><br/>
          • <b>단축키</b>: <code>Ctrl+Z</code>(실행취소), <code>Ctrl+Y</code>(다시실행), <code>Ctrl+D</code>(복제), <code>Del</code>(삭제)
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
                        if (sheetTabsUI) {
                            sheetTabsUI.renderTabs();
                            sheetTabsUI.syncMoveControls(false);
                        }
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

        function applyLoadedFlowchartData(parsed, fallbackTitle) {
            const hasSheets = parsed && Array.isArray(parsed.sheets) && parsed.sheets.length > 0;
            const hasLegacy = parsed && Array.isArray(parsed.nodes) && Array.isArray(parsed.edges);
            if (!hasSheets && !hasLegacy) {
                showToast('올바른 플로우차트 JSON 형식이 아닙니다.');
                return;
            }
            pushHistory();
            ensureWorkbook(parsed, fallbackTitle || DEFAULT_TITLE);
            clearSelection();
            if (hasSheets) restoreActiveSheetView();
            render();
            if (!hasSheets) fitToScreen();
            showToast(`'${state.title || fallbackTitle}' 로드 및 화면 렌더링 완료`);
        }

        // 문서 메타데이터 업데이트
        function updateDocumentMeta(key, val) {
            state[key] = val;
            saveLocal();
        }

        // 다중 선택 정렬 및 균등 분배 알고리즘
        function alignSelectedNodes(mode) {
            const targets = state.nodes.filter(n => selectedNodeIds.has(n.id));
            if (targets.length < 2) return;
            if ((mode === 'distH' || mode === 'distV') && targets.length < 3) return;

            pushHistory();
            const items = targets.map(n => ({ node: n, size: getNodeSize(n) }));

            if (mode === 'left') {
                const minX = Math.min(...items.map(i => i.node.x));
                items.forEach(i => { i.node.x = minX; });
            } else if (mode === 'centerH') {
                const minX = Math.min(...items.map(i => i.node.x));
                const maxX = Math.max(...items.map(i => i.node.x + i.size.w));
                const midX = (minX + maxX) / 2;
                items.forEach(i => {
                    i.node.x = Math.round((midX - i.size.w / 2) / SNAP_SIZE) * SNAP_SIZE;
                });
            } else if (mode === 'right') {
                const maxX = Math.max(...items.map(i => i.node.x + i.size.w));
                items.forEach(i => { i.node.x = maxX - i.size.w; });
            } else if (mode === 'top') {
                const minY = Math.min(...items.map(i => i.node.y));
                items.forEach(i => { i.node.y = minY; });
            } else if (mode === 'middleV') {
                const minY = Math.min(...items.map(i => i.node.y));
                const maxY = Math.max(...items.map(i => i.node.y + i.size.h));
                const midY = (minY + maxY) / 2;
                items.forEach(i => {
                    i.node.y = Math.round((midY - i.size.h / 2) / SNAP_SIZE) * SNAP_SIZE;
                });
            } else if (mode === 'bottom') {
                const maxY = Math.max(...items.map(i => i.node.y + i.size.h));
                items.forEach(i => { i.node.y = maxY - i.size.h; });
            } else if (mode === 'distH') {
                items.sort((a, b) => a.node.x - b.node.x);
                const firstX = items[0].node.x;
                const lastRight = items[items.length - 1].node.x + items[items.length - 1].size.w;
                const totalNodeW = items.reduce((sum, i) => sum + i.size.w, 0);
                const gap = (lastRight - firstX - totalNodeW) / (items.length - 1);
                let cursorX = firstX;
                items.forEach((i, idx) => {
                    if (idx > 0 && idx < items.length - 1) {
                        i.node.x = Math.round(cursorX / SNAP_SIZE) * SNAP_SIZE;
                    }
                    cursorX += i.size.w + gap;
                });
            } else if (mode === 'distV') {
                items.sort((a, b) => a.node.y - b.node.y);
                const firstY = items[0].node.y;
                const lastBottom = items[items.length - 1].node.y + items[items.length - 1].size.h;
                const totalNodeH = items.reduce((sum, i) => sum + i.size.h, 0);
                const gap = (lastBottom - firstY - totalNodeH) / (items.length - 1);
                let cursorY = firstY;
                items.forEach((i, idx) => {
                    if (idx > 0 && idx < items.length - 1) {
                        i.node.y = Math.round(cursorY / SNAP_SIZE) * SNAP_SIZE;
                    }
                    cursorY += i.size.h + gap;
                });
            }

            renderNodes();
            renderEdges();
            saveLocal();
            showToast('선택된 노드 정렬이 완료되었습니다.');
        }

        // 뷰포트 마우스/포인터 이벤트 (우클릭 패닝, 좌클릭 러버밴드 다중 선택)
        viewport.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });

        viewport.addEventListener('pointerdown', (e) => {
            closeInlineEditor();

            // 마우스 우클릭(2) 또는 휠 클릭(1) 또는 Space+좌클릭(0) -> 화면 이동
            if (e.button === 2 || e.button === 1 || (e.button === 0 && isSpacePressed)) {
                e.preventDefault();
                panInfo = {
                    startX: e.clientX - view.panX,
                    startY: e.clientY - view.panY
                };
                viewport.classList.add('pan-mode', 'panning');
                return;
            }

            // 빈 캔버스 좌클릭 드래그 -> 러버밴드 다중 선택 시작
            if (e.button === 0) {
                const wp = clientToWorld(e.clientX, e.clientY);
                if (!e.shiftKey) {
                    clearSelection();
                }
                marqueeInfo = {
                    startX: wp.x,
                    startY: wp.y,
                    addMode: e.shiftKey,
                    baseSelection: new Set(selectedNodeIds)
                };
                selectionMarquee.style.left = wp.x + 'px';
                selectionMarquee.style.top = wp.y + 'px';
                selectionMarquee.style.width = '0px';
                selectionMarquee.style.height = '0px';
                selectionMarquee.style.display = 'block';
                render();
            }
        });

        // 빈 캔버스 더블클릭 시 즉시 처리 노드 추가
        viewport.addEventListener('dblclick', (e) => {
            if (e.target !== viewport && e.target !== world) return;
            const wp = clientToWorld(e.clientX, e.clientY);
            addNodeAt('process', Math.round((wp.x - 77) / SNAP_SIZE) * SNAP_SIZE, Math.round((wp.y - 32) / SNAP_SIZE) * SNAP_SIZE);
        });

        // 전역 포인터 이동 및 종료 처리
        window.addEventListener('pointermove', (e) => {
            if (panInfo) {
                view.panX = e.clientX - panInfo.startX;
                view.panY = e.clientY - panInfo.startY;
                applyViewTransform();
            } else if (marqueeInfo) {
                const wp = clientToWorld(e.clientX, e.clientY);
                const minX = Math.min(marqueeInfo.startX, wp.x);
                const minY = Math.min(marqueeInfo.startY, wp.y);
                const maxX = Math.max(marqueeInfo.startX, wp.x);
                const maxY = Math.max(marqueeInfo.startY, wp.y);

                selectionMarquee.style.left = minX + 'px';
                selectionMarquee.style.top = minY + 'px';
                selectionMarquee.style.width = (maxX - minX) + 'px';
                selectionMarquee.style.height = (maxY - minY) + 'px';

                const nextSet = marqueeInfo.addMode ? new Set(marqueeInfo.baseSelection) : new Set();
                state.nodes.forEach(n => {
                    const s = getNodeSize(n);
                    const overlaps = !(n.x + s.w < minX || n.x > maxX || n.y + s.h < minY || n.y > maxY);
                    if (overlaps) nextSet.add(n.id);
                });
                selectedNodeIds = nextSet;
                renderNodes();
                updateAlignToolbarState();
            } else if (dragNodesInfo) {
                const wp = clientToWorld(e.clientX, e.clientY);
                const dx = wp.x - dragNodesInfo.startWorldX;
                const dy = wp.y - dragNodesInfo.startWorldY;
                dragNodesInfo.origins.forEach((orig, nid) => {
                    const node = state.nodes.find(n => n.id === nid);
                    if (node) {
                        node.x = Math.max(0, Math.round((orig.x + dx) / SNAP_SIZE) * SNAP_SIZE);
                        node.y = Math.max(0, Math.round((orig.y + dy) / SNAP_SIZE) * SNAP_SIZE);
                    }
                });
                renderNodes();
                renderEdges();
            } else if (dragZoneInfo) {
                const zone = state.zones.find(z => z.id === dragZoneInfo.id);
                if (zone) {
                    const wp = clientToWorld(e.clientX, e.clientY);
                    const nextX = Math.max(0, Math.round((wp.x - dragZoneInfo.offsetX) / SNAP_SIZE) * SNAP_SIZE);
                    const nextY = Math.max(0, Math.round((wp.y - dragZoneInfo.offsetY) / SNAP_SIZE) * SNAP_SIZE);
                    if (nextX !== zone.x || nextY !== zone.y) {
                        const dx = nextX - dragZoneInfo.origX;
                        const dy = nextY - dragZoneInfo.origY;
                        zone.x = nextX;
                        zone.y = nextY;

                        dragZoneInfo.childZones.forEach(item => {
                            const childZone = state.zones.find(z => z.id === item.id);
                            if (childZone) {
                                childZone.x = item.origX + dx;
                                childZone.y = item.origY + dy;
                            }
                        });

                        dragZoneInfo.childNodes.forEach(item => {
                            const childNode = state.nodes.find(n => n.id === item.id);
                            if (childNode) {
                                childNode.x = item.origX + dx;
                                childNode.y = item.origY + dy;
                            }
                        });

                        renderZones();
                        if (dragZoneInfo.childNodes.length > 0) {
                            renderNodes();
                            renderEdges();
                        }
                    }
                }
            } else if (resizeZoneInfo) {
                const zone = state.zones.find(z => z.id === resizeZoneInfo.id);
                if (zone) {
                    const wp = clientToWorld(e.clientX, e.clientY);
                    const dw = wp.x - resizeZoneInfo.startX;
                    const dh = wp.y - resizeZoneInfo.startY;
                    zone.width = Math.max(120, Math.round((resizeZoneInfo.origW + dw) / SNAP_SIZE) * SNAP_SIZE);
                    zone.height = Math.max(80, Math.round((resizeZoneInfo.origH + dh) / SNAP_SIZE) * SNAP_SIZE);
                    renderZones();
                }
            } else if (wireInfo) {
                const wp = clientToWorld(e.clientX, e.clientY);
                tempWire.style.display = 'block';
                tempWire.setAttribute('d', `M ${wireInfo.startX} ${wireInfo.startY} L ${wp.x} ${wp.y}`);
            }
        });

        window.addEventListener('pointerup', () => {
            if (panInfo) {
                panInfo = null;
                viewport.classList.remove('panning');
                if (!isSpacePressed) viewport.classList.remove('pan-mode');
            }
            if (marqueeInfo) {
                marqueeInfo = null;
                selectionMarquee.style.display = 'none';
                renderInspector();
                updateAlignToolbarState();
            }
            if (dragNodesInfo) {
                dragNodesInfo = null;
                saveLocal();
            }
            if (dragZoneInfo) {
                const hadDraggedChildren = dragZoneInfo.childNodes.length > 0 || dragZoneInfo.childZones.length > 0;
                dragZoneInfo = null;
                if (hadDraggedChildren) {
                    renderZones();
                    renderNodes();
                }
                saveLocal();
            }
            if (resizeZoneInfo) {
                resizeZoneInfo = null;
                renderInspector();
                saveLocal();
            }
            if (wireInfo) {
                wireInfo = null;
                tempWire.style.display = 'none';
            }
        });

        // 마우스 휠 확대/축소
        viewport.addEventListener('wheel', (e) => {
            e.preventDefault();
            const factor = e.deltaY < 0 ? 1.1 : 0.9;
            setZoom(view.scale * factor, e.clientX, e.clientY);
        }, { passive: false });

        // Windows 키보드 단축키
        window.addEventListener('keydown', (e) => {
            const tag = document.activeElement ? document.activeElement.tagName : '';
            const isTyping = (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT');
            if (isTyping) return;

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
            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
                e.preventDefault();
                duplicateSelected();
            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
                e.preventDefault();
                selectedNodeIds = new Set(state.nodes.map(n => n.id));
                selectedEdgeId = null;
                selectedZoneId = null;
                render();
            } else if (e.key === 'Delete' || e.key === 'Backspace') {
                e.preventDefault();
                deleteSelectedItems();
            } else if (e.key === 'Escape') {
                if (sheetTabsUI && sheetTabsUI.isDeleteModalOpen()) {
                    sheetTabsUI.closeDeleteModal();
                    return;
                }
                clearSelection();
                render();
            }
        });

        window.addEventListener('keyup', (e) => {
            if (e.code === 'Space') {
                isSpacePressed = false;
                if (!panInfo) viewport.classList.remove('pan-mode');
            }
        });

        // 노드 / 영역 박스 / 연결선 CRUD 함수
        function addNodeAt(type, x, y) {
            pushHistory();
            const id = 'n' + Date.now();
            const presets = {
                start_end: { text: '시작 / 종료', border: '#4f46e5' },
                process: { text: '새 처리 단계', border: '#475569' },
                decision: { text: '조건 분기?', border: '#d97706' },
                io: { text: '데이터 입출력', border: '#0284c7' },
                subroutine: { text: '서브루틴 호출', border: '#16a34a' }
            };
            const p = presets[type] || presets.process;
            state.nodes.push({
                id,
                type,
                text: p.text,
                x,
                y,
                bgColor: deriveNodeBgColor(p.border),
                borderColor: p.border
            });
            selectedNodeIds = new Set([id]);
            selectedEdgeId = null;
            selectedZoneId = null;
            render();
        }

        function addNode(type) {
            addOffset = (addOffset + 20) % 160;
            const x = Math.round(((180 - view.panX) / view.scale + addOffset) / SNAP_SIZE) * SNAP_SIZE;
            const y = Math.round(((160 - view.panY) / view.scale + addOffset) / SNAP_SIZE) * SNAP_SIZE;
            addNodeAt(type, Math.max(20, x), Math.max(20, y));
        }

        function addZone() {
            pushHistory();
            addOffset = (addOffset + 20) % 140;
            const id = 'z' + Date.now();
            const x = Math.round(((140 - view.panX) / view.scale + addOffset) / SNAP_SIZE) * SNAP_SIZE;
            const y = Math.round(((140 - view.panY) / view.scale + addOffset) / SNAP_SIZE) * SNAP_SIZE;
            state.zones.push({
                id,
                title: '새 영역 구분',
                x: Math.max(20, x),
                y: Math.max(20, y),
                width: 380,
                height: 240,
                borderStyle: 'dashed',
                borderColor: '#2563eb',
                bgColor: deriveZoneBgColor('#2563eb'),
                opacity: 0.5
            });
            clearSelection();
            selectedZoneId = id;
            render();
            showToast('영역 구분 박스가 하위 레이어에 추가되었습니다.');
        }

        function updateNode(id, key, val, recordHist) {
            const node = state.nodes.find(n => n.id === id);
            if (!node) return;
            if (recordHist) pushHistory();
            node[key] = val;
            if (key === 'memo') {
                saveLocal();
                return;
            }
            if (key === 'borderColor') {
                node.bgColor = deriveNodeBgColor(val);
            }
            renderNodes();
            renderEdges();
            if (key === 'type' || (recordHist && key === 'borderColor')) {
                renderInspector();
            }
            saveLocal();
        }

        function bulkUpdateSelectedNodes(key, val, recordHist = true) {
            if (selectedNodeIds.size === 0) return;
            if (recordHist) pushHistory();
            state.nodes.forEach(n => {
                if (selectedNodeIds.has(n.id)) {
                    n[key] = val;
                    if (key === 'borderColor') {
                        n.bgColor = deriveNodeBgColor(val);
                    }
                }
            });
            renderNodes();
            saveLocal();
        }

        function updateEdge(id, key, val, recordHist) {
            const edge = state.edges.find(e => e.id === id);
            if (!edge) return;
            if (recordHist) pushHistory();
            edge[key] = val;
            renderEdges();
            if (recordHist && key === 'color') renderInspector();
            saveLocal();
        }

        function updateZone(id, key, val, recordHist) {
            const zone = state.zones.find(z => z.id === id);
            if (!zone) return;
            if (recordHist) pushHistory();
            zone[key] = val;
            if (key === 'borderColor') {
                zone.bgColor = deriveZoneBgColor(val);
            }
            renderZones();
            if (recordHist && key === 'borderColor') renderInspector();
            saveLocal();
        }

        function createEdge(fromId, toId) {
            if (!fromId || !toId || fromId === toId) return;
            if (state.edges.some(e => e.from === fromId && e.to === toId)) {
                showToast('이미 연결된 경로입니다.');
                return;
            }
            pushHistory();
            state.edges.push({
                id: 'e' + Date.now(),
                from: fromId,
                to: toId,
                style: 'solid',
                routing: 'auto',
                color: '#475569',
                label: ''
            });
            render();
            showToast('노드가 연결되었습니다.');
        }

        function deleteEdge(id) {
            pushHistory();
            state.edges = state.edges.filter(e => e.id !== id);
            if (selectedEdgeId === id) selectedEdgeId = null;
            render();
            showToast('연결선이 삭제되었습니다.');
        }

        function deleteZone(zoneId) {
            const target = state.zones.find(z => z.id === zoneId);
            if (!target) return;
            pushHistory();
            state.zones = state.zones.filter(z => z.id !== zoneId);
            if (selectedZoneId === zoneId) selectedZoneId = null;
            render();
            showToast(`'${target.title || '영역'}' 영역 박스가 삭제되었습니다.`);
        }

        function deleteSelectedItems() {
            if (selectedNodeIds.size > 0) {
                pushHistory();
                const count = selectedNodeIds.size;
                state.nodes = state.nodes.filter(n => !selectedNodeIds.has(n.id));
                state.edges = state.edges.filter(e => !selectedNodeIds.has(e.from) && !selectedNodeIds.has(e.to));
                selectedNodeIds.clear();
                render();
                showToast(`${count}개 노드가 삭제되었습니다.`);
            } else if (selectedEdgeId) {
                deleteEdge(selectedEdgeId);
            } else if (selectedZoneId) {
                pushHistory();
                state.zones = state.zones.filter(z => z.id !== selectedZoneId);
                selectedZoneId = null;
                render();
                showToast('영역 박스가 삭제되었습니다.');
            }
        }

        function duplicateSelected() {
            if (selectedNodeIds.size > 0) {
                pushHistory();
                const nextSet = new Set();
                let idx = 0;
                selectedNodeIds.forEach(sid => {
                    const orig = state.nodes.find(n => n.id === sid);
                    if (orig) {
                        const copy = JSON.parse(JSON.stringify(orig));
                        copy.id = 'n' + (Date.now() + idx++);
                        copy.x += 30;
                        copy.y += 30;
                        state.nodes.push(copy);
                        nextSet.add(copy.id);
                    }
                });
                selectedNodeIds = nextSet;
                render();
                showToast(`${nextSet.size}개 노드가 복제되었습니다.`);
            } else if (selectedZoneId) {
                const orig = state.zones.find(z => z.id === selectedZoneId);
                if (!orig) return;
                pushHistory();
                const copy = JSON.parse(JSON.stringify(orig));
                copy.id = 'z' + Date.now();
                copy.x += 30;
                copy.y += 30;
                state.zones.push(copy);
                selectedZoneId = copy.id;
                render();
                showToast('영역 박스가 복제되었습니다.');
            }
        }

        // 한글/영문 너비 계산 기반 자동 줄바꿈 유틸리티 (SVG / PNG 내보내기용)
        function measureTextUnits(str) {
            let units = 0;
            for (const ch of str) {
                const code = ch.codePointAt(0);
                if (code > 0x2E80) units += 1.72;
                else if (code >= 0x41 && code <= 0x5A) units += 1.15;
                else units += 0.95;
            }
            return units;
        }

        function wrapTextByUnits(rawText, maxUnits, maxLines = 6) {
            const paragraphs = String(rawText || '').split('\n');
            const lines = [];
            for (const para of paragraphs) {
                if (para === '') {
                    lines.push('');
                    continue;
                }
                let curLine = '';
                let curUnits = 0;
                for (const ch of para) {
                    const u = measureTextUnits(ch);
                    if (curUnits + u > maxUnits && curLine.length > 0) {
                        lines.push(curLine);
                        curLine = ch;
                        curUnits = u;
                    } else {
                        curLine += ch;
                        curUnits += u;
                    }
                }
                if (curLine) lines.push(curLine);
            }
            if (lines.length > maxLines) {
                const trimmed = lines.slice(0, maxLines);
                trimmed[maxLines - 1] = trimmed[maxLines - 1].slice(0, -1) + '…';
                return trimmed;
            }
            return lines;
        }

        // 다이어그램 전체 바운딩 박스 계산
        function getDiagramBounds() {
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            state.zones.forEach(z => {
                minX = Math.min(minX, z.x);
                minY = Math.min(minY, z.y);
                maxX = Math.max(maxX, z.x + z.width);
                maxY = Math.max(maxY, z.y + z.height);
            });
            state.nodes.forEach(n => {
                const s = getNodeSize(n);
                minX = Math.min(minX, n.x);
                minY = Math.min(minY, n.y);
                maxX = Math.max(maxX, n.x + s.w);
                maxY = Math.max(maxY, n.y + s.h);
            });
            if (!isFinite(minX)) return { minX: 40, minY: 120, maxX: 640, maxY: 460 };
            return { minX, minY, maxX, maxY };
        }

        // 순수 벡터 SVG 문자열 빌드 (문서 제목/설명 상단 배너 + 한글 줄바꿈 반영)
        function buildExportSVGString() {
            const bounds = getDiagramBounds();
            const pad = 40;
            const rawDiagramW = bounds.maxX - bounds.minX;
            const rawDiagramH = bounds.maxY - bounds.minY;

            const titleStr = (state.title || '').trim();
            const descStr = (state.description || '').trim();
            const hasHeader = titleStr.length > 0 || descStr.length > 0;

            const totalW = Math.max(660, rawDiagramW + pad * 2);
            const maxHeaderUnits = (totalW - pad * 2 - 28) / 7.2;
            const descLines = descStr ? wrapTextByUnits(descStr, maxHeaderUnits, 8) : [];

            let headerHeight = 0;
            if (hasHeader) {
                headerHeight = 24 + (titleStr ? 30 : 0) + (descLines.length * 20) + 18;
            }

            const totalH = headerHeight + rawDiagramH + pad * 2;
            const offsetX = pad - bounds.minX + Math.max(0, (totalW - pad * 2 - rawDiagramW) / 2);
            const offsetY = headerHeight + pad - bounds.minY;

            const bgFill = isDarkMode ? '#0f172a' : '#ffffff';
            const headerBg = isDarkMode ? '#1e293b' : '#f8fafc';
            const headerStroke = isDarkMode ? '#334155' : '#cbd5e1';
            const titleFill = isDarkMode ? '#f8fafc' : '#0f172a';
            const descFill = isDarkMode ? '#cbd5e1' : '#475569';
            const edgeLabelBg = isDarkMode ? '#1e293b' : '#ffffff';
            const edgeLabelStroke = isDarkMode ? '#475569' : '#cbd5e1';
            const edgeLabelText = isDarkMode ? '#f1f5f9' : '#1e293b';

            const usedColors = new Set(state.edges.map(e => getEffectiveEdgeColor(e.color)));
            let defsXml = '';
            usedColors.forEach(color => {
                const cid = 'exp-arrow-' + color.replace('#', '');
                defsXml += `<marker id="${cid}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="${color}" />
      </marker>`;
            });

            let headerXml = '';
            if (hasHeader) {
                headerXml += `<rect x="0" y="0" width="${totalW}" height="${headerHeight}" fill="${headerBg}" />`;
                headerXml += `<line x1="0" y1="${headerHeight}" x2="${totalW}" y2="${headerHeight}" stroke="${headerStroke}" stroke-width="1.5" />`;
                headerXml += `<rect x="${pad}" y="20" width="5" height="${headerHeight - 36}" rx="2.5" fill="#2563eb" />`;

                let cursorY = 40;
                if (titleStr) {
                    headerXml += `<text x="${pad + 16}" y="${cursorY}" font-family="Malgun Gothic, sans-serif" font-size="20" font-weight="800" fill="${titleFill}">${escapeXml(titleStr)}</text>`;
                    cursorY += 26;
                }
                descLines.forEach(line => {
                    headerXml += `<text x="${pad + 16}" y="${cursorY}" font-family="Malgun Gothic, sans-serif" font-size="13.5" fill="${descFill}">${escapeXml(line)}</text>`;
                    cursorY += 20;
                });
            }

            let zonesXml = '';
            state.zones.forEach(z => {
                const dash = z.borderStyle === 'dashed' ? 'stroke-dasharray="8,5"' : (z.borderStyle === 'dotted' ? 'stroke-dasharray="2,4"' : '');
                const tText = z.title || '영역 구분';
                const badgeW = Math.max(60, measureTextUnits(tText) * 7.8 + 20);
                zonesXml += `<g>
        <rect x="${z.x + offsetX}" y="${z.y + offsetY}" width="${z.width}" height="${z.height}" rx="12"
              fill="${getZoneFillRgba(z)}" stroke="${z.borderColor}" stroke-width="2.2" ${dash} />
        <rect x="${z.x + offsetX + 12}" y="${z.y + offsetY + 10}" width="${badgeW}" height="24" rx="6" fill="${z.borderColor}" />
        <text x="${z.x + offsetX + 22}" y="${z.y + offsetY + 26}" font-family="Malgun Gothic, sans-serif" font-size="12.5" font-weight="700" fill="${getContrastText(z.borderColor)}">${escapeXml(tText)}</text>
      </g>`;
            });

            let edgesXml = '';
            state.edges.forEach(e => {
                const fn = state.nodes.find(n => n.id === e.from);
                const tn = state.nodes.find(n => n.id === e.to);
                if (!fn || !tn) return;
                const eff = (!e.routing || e.routing === 'auto') ? state.routingMode : e.routing;
                const { d, mid } = buildEdgeGeometry(
                    { ...fn, x: fn.x + offsetX, y: fn.y + offsetY },
                    { ...tn, x: tn.x + offsetX, y: tn.y + offsetY },
                    eff
                );
                const dash = e.style === 'dashed' ? 'stroke-dasharray="7,5"' : (e.style === 'dotted' ? 'stroke-dasharray="2,4"' : '');
                const effColor = getEffectiveEdgeColor(e.color);
                const cid = 'exp-arrow-' + effColor.replace('#', '');
                edgesXml += `<path d="${d}" fill="none" stroke="${effColor}" stroke-width="2.3" ${dash} marker-end="url(#${cid})" />`;
                if (e.label && e.label.trim()) {
                    const lbl = e.label.trim();
                    const bw = Math.max(36, measureTextUnits(lbl) * 7.5 + 16);
                    edgesXml += `<rect x="${mid.x - bw / 2}" y="${mid.y - 11}" width="${bw}" height="22" rx="6" fill="${edgeLabelBg}" stroke="${edgeLabelStroke}" stroke-width="1.3" />`;
                    edgesXml += `<text x="${mid.x}" y="${mid.y + 4}" text-anchor="middle" font-family="Malgun Gothic, sans-serif" font-size="11.5" font-weight="700" fill="${edgeLabelText}">${escapeXml(lbl)}</text>`;
                }
            });

            let nodesXml = '';
            state.nodes.forEach(n => {
                const s = getNodeSize(n);
                const nx = n.x + offsetX;
                const ny = n.y + offsetY;
                const nodeBg = getNodeBgColor(n);
                const tc = getContrastText(nodeBg);
                const normalizedType = n.type === 'terminator' ? 'start_end' : n.type;

                if (normalizedType === 'decision') {
                    nodesXml += `<polygon points="${nx + s.w / 2},${ny + 2} ${nx + s.w - 2},${ny + s.h / 2} ${nx + s.w / 2},${ny + s.h - 2} ${nx + 2},${ny + s.h / 2}" fill="${nodeBg}" stroke="${n.borderColor}" stroke-width="2.4" />`;
                } else if (normalizedType === 'io') {
                    nodesXml += `<polygon points="${nx + 24},${ny + 2} ${nx + s.w - 2},${ny + 2} ${nx + s.w - 24},${ny + s.h - 2} ${nx + 2},${ny + s.h - 2}" fill="${nodeBg}" stroke="${n.borderColor}" stroke-width="2.4" />`;
                } else if (normalizedType === 'start_end') {
                    nodesXml += `<rect x="${nx}" y="${ny}" width="${s.w}" height="${s.h}" rx="${s.h / 2}" fill="${nodeBg}" stroke="${n.borderColor}" stroke-width="2.4" />`;
                } else {
                    nodesXml += `<rect x="${nx}" y="${ny}" width="${s.w}" height="${s.h}" rx="8" fill="${nodeBg}" stroke="${n.borderColor}" stroke-width="2.4" />`;
                    if (normalizedType === 'subroutine') {
                        nodesXml += `<line x1="${nx + 10}" y1="${ny}" x2="${nx + 10}" y2="${ny + s.h}" stroke="${n.borderColor}" stroke-width="2" />`;
                        nodesXml += `<line x1="${nx + s.w - 10}" y1="${ny}" x2="${nx + s.w - 10}" y2="${ny + s.h}" stroke="${n.borderColor}" stroke-width="2" />`;
                    }
                }

                const maxUnits = normalizedType === 'decision' ? 12.5 : (normalizedType === 'io' ? 14.5 : 17.5);
                const lines = wrapTextByUnits(n.text, maxUnits, normalizedType === 'decision' ? 4 : 3);
                const lineH = 17;
                const startTextY = ny + s.h / 2 - ((lines.length - 1) * lineH) / 2 + 4.5;
                lines.forEach((line, idx) => {
                    nodesXml += `<text x="${nx + s.w / 2}" y="${startTextY + idx * lineH}" text-anchor="middle" font-family="Malgun Gothic, sans-serif" font-size="13" font-weight="600" fill="${tc}">${escapeXml(line)}</text>`;
                });
            });

            return {
                svg: `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <defs>${defsXml}</defs>
  <rect width="100%" height="100%" fill="${bgFill}" />
  ${headerXml}
  ${zonesXml}
  ${edgesXml}
  ${nodesXml}
</svg>`,
                width: totalW,
                height: totalH
            };
        }

        function exportJSON() {
            const baseName = sanitizeFilename(state.title);
            const payload = serializeWorkbook();
            SPCommon.downloadText(`${baseName}_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2), 'application/json');
            showToast('JSON 파일로 저장되었습니다.');
        }

        function exportSVG() {
            const baseName = sanitizeFilename(state.title);
            const { svg } = buildExportSVGString();
            SPCommon.downloadText(`${baseName}_${new Date().toISOString().slice(0, 10)}.svg`, svg, 'image/svg+xml;charset=utf-8');
            showToast('SVG 벡터 파일로 저장되었습니다.');
        }

        function exportPNG() {
            const baseName = sanitizeFilename(state.title);
            const { svg, width, height } = buildExportSVGString();
            SPCommon.exportSvgToPng(svg, width, height, `${baseName}_${new Date().toISOString().slice(0, 10)}.png`, {
                dpr: 2,
                background: isDarkMode ? '#0f172a' : '#ffffff',
                onSuccess: () => showToast('고해상도 PNG 이미지로 저장되었습니다.')
            });
        }

        function importJSONText(rawText, file) {
            try {
                const parsed = JSON.parse(rawText);
                applyLoadedFlowchartData(parsed, file.name.replace(/\.json$/i, ''));
            } catch (err) {
                showToast('JSON 파일을 읽는 중 오류가 발생했습니다.');
            }
        }

        function resetCanvas() {
            pushHistory();
            ensureWorkbook({
                title: '새 플로우차트',
                description: '',
                sheets: [createEmptyFlowSheet('sh_' + Date.now(), '시트 1')]
            });
            restoreActiveSheetView();
            clearSelection();
            render();
            showToast('캔버스가 초기화되었습니다.');
        }

        // ===== 멀티 시트 관리 및 시트 간 이동 =====
        function addSheet() {
            closeInlineEditor();
            pushHistory();
            syncActiveSheetToWorkbook();
            const name = sheetTabsUI ? sheetTabsUI.getNextSheetName() : ('시트 ' + (state.sheets.length + 1));
            const newSh = createEmptyFlowSheet('sh_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), name);
            state.sheets.push(newSh);
            state.activeSheetId = newSh.id;
            bindActiveSheetShortcuts();
            restoreActiveSheetView();
            clearSelection();
            render();
            if (sheetTabsUI) sheetTabsUI.scrollTabIntoView(newSh.id);
            showToast(`'${newSh.name}' 시트가 추가되었습니다.`);
        }

        function switchSheet(sheetId) {
            if (!sheetId || sheetId === state.activeSheetId) return;
            if (!state.sheets.some(s => s.id === sheetId)) return;
            closeInlineEditor();
            syncActiveSheetToWorkbook();
            state.activeSheetId = sheetId;
            bindActiveSheetShortcuts();
            restoreActiveSheetView();
            clearSelection();
            render();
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
            closeInlineEditor();
            pushHistory();
            syncActiveSheetToWorkbook();
            const removed = state.sheets.splice(idx, 1)[0];
            if (state.activeSheetId === sheetId) {
                const nextIdx = Math.max(0, idx - 1);
                state.activeSheetId = state.sheets[nextIdx].id;
                bindActiveSheetShortcuts();
                restoreActiveSheetView();
            }
            clearSelection();
            render();
            showToast(`'${removed.name}' 시트가 삭제되었습니다.`);
        }

        function computeMoveCollisionOffset(movedItems, targetSheet) {
            const occupied = [
                ...(targetSheet.zones || []).map(z => ({ x: z.x, y: z.y })),
                ...(targetSheet.nodes || []).map(n => ({ x: n.x, y: n.y }))
            ];
            let dx = 0, dy = 0;
            for (let step = 0; step < 40; step++) {
                const collides = movedItems.some(m =>
                    occupied.some(o => Math.abs((m.x + dx) - o.x) <= 12 && Math.abs((m.y + dy) - o.y) <= 12)
                );
                if (!collides) break;
                dx += 32;
                dy += 32;
            }
            return { dx, dy };
        }

        function moveSelectedToSheet(targetSheetId) {
            const target = state.sheets.find(s => s.id === targetSheetId);
            if (!target || target.id === state.activeSheetId) return;

            let moveZoneIds = new Set();
            let moveNodeIds = new Set();
            let movingZoneMode = false;

            if (selectedZoneId) {
                const zone = state.zones.find(z => z.id === selectedZoneId);
                if (!zone) return;
                movingZoneMode = true;
                const contained = getContainedItemsForZone(zone);
                moveZoneIds = new Set([zone.id, ...contained.childZoneIdSet]);
                moveNodeIds = new Set(contained.childNodeIdSet);
            } else if (selectedNodeIds.size > 0) {
                moveNodeIds = new Set(selectedNodeIds);
            } else {
                showToast('이동할 노드 또는 영역 박스를 먼저 선택하세요.');
                return;
            }

            closeInlineEditor();
            pushHistory();
            syncActiveSheetToWorkbook();

            const movedZones = state.zones.filter(z => moveZoneIds.has(z.id));
            const movedNodes = state.nodes.filter(n => moveNodeIds.has(n.id));
            const { dx, dy } = computeMoveCollisionOffset([...movedZones, ...movedNodes], target);

            movedZones.forEach(z => { z.x += dx; z.y += dy; });
            movedNodes.forEach(n => { n.x += dx; n.y += dy; });

            const remainZones = state.zones.filter(z => !moveZoneIds.has(z.id));
            const remainNodes = state.nodes.filter(n => !moveNodeIds.has(n.id));
            const remainEdges = [];
            let prunedEdges = 0;

            state.edges.forEach(e => {
                const fromIn = moveNodeIds.has(e.from);
                const toIn = moveNodeIds.has(e.to);
                if (fromIn && toIn) {
                    target.edges.push(e);
                } else if (!fromIn && !toIn) {
                    remainEdges.push(e);
                } else {
                    prunedEdges++;
                }
            });

            const activeSheet = getActiveFlowSheet();
            activeSheet.zones = remainZones;
            activeSheet.nodes = remainNodes;
            activeSheet.edges = remainEdges;
            target.zones.push(...movedZones);
            target.nodes.push(...movedNodes);
            bindActiveSheetShortcuts();

            clearSelection();
            if (sheetTabsUI) sheetTabsUI.setLastMoveTarget(targetSheetId);
            render();

            const summary = movingZoneMode
                ? (movedNodes.length > 0 ? `영역 박스 ${movedZones.length}개(포함 노드 ${movedNodes.length}개)` : `영역 박스 ${movedZones.length}개`)
                : `노드 ${movedNodes.length}개`;
            const pruneNote = prunedEdges > 0 ? ` (외부 연결선 ${prunedEdges}개 정리)` : '';
            showToast(`${summary}을(를) '${target.name}'(으)로 이동했습니다.${pruneNote}`);
        }

        const sheetTabsUI = SPCommon.createSheetTabsUI({
            getSheets: () => state.sheets,
            getActiveId: () => state.activeSheetId,
            getItemSummary: (sh) => {
                const nc = (sh.nodes || []).length;
                const zc = (sh.zones || []).length;
                const total = nc + zc;
                const parts = [];
                if (nc) parts.push(`노드 ${nc}개`);
                if (zc) parts.push(`영역 ${zc}개`);
                return { total, detail: parts.join(', ') };
            },
            onAdd: addSheet,
            onSwitch: switchSheet,
            onRename: renameSheet,
            onDelete: deleteSheetById,
            onMove: moveSelectedToSheet
        });

        // 상단 툴바 이벤트 연결
        document.getElementById('btn-add-start-end').addEventListener('click', () => addNode('start_end'));
        document.getElementById('btn-add-process').addEventListener('click', () => addNode('process'));
        document.getElementById('btn-add-decision').addEventListener('click', () => addNode('decision'));
        document.getElementById('btn-add-io').addEventListener('click', () => addNode('io'));
        document.getElementById('btn-add-subroutine').addEventListener('click', () => addNode('subroutine'));
        document.getElementById('btn-add-zone').addEventListener('click', addZone);

        document.querySelectorAll('#align-toolbar-group .align-btn').forEach(btn => {
            btn.addEventListener('click', () => alignSelectedNodes(btn.dataset.align));
        });

        btnRoutingToggle.addEventListener('click', () => {
            pushHistory();
            state.routingMode = state.routingMode === 'orthogonal' ? 'bezier' : 'orthogonal';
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
        SPCommon.bindConfirmReset({ btn: btnReset, labelEl: resetLabel, onConfirm: resetCanvas });

        // 앱 초기화
        loadTheme();
        loadLocal();
        applyViewTransform();
        updateHistoryButtons();
        render();
