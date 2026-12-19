        /**
         * ERD Studio (Zero-Dependency Single HTML, Light / Dark Theme)
         * - 상단 리본 4그룹 툴바, Material Icons SVG Sprite, 좌측 상단 문서 카드, 우측 속성 패널
         * - FK / ID / CUSTOM(ID 연결 기본값, 무방향, '+' 마우스 드래그 직접 연결, 선 클릭·우측 패널 삭제)
         * - SVG / PNG / JSON 내보내기, Oracle 9i 가져오기
         */
        const STORAGE_KEY = 'erd_viewer_data_v1';
        const THEME_KEY = 'erd_viewer_theme_v1';
        const DEFAULT_TITLE = 'ERD 데이터 모델';
        const DEFAULT_DESC = '테이블 구조와 연관 관계를 시각화하는 업무용 ERD';

        const TABLE_PALETTE_30 = SPCommon.PRESET_COLORS;

        const defaultData = {
            title: DEFAULT_TITLE,
            description: DEFAULT_DESC,
            customRelations: [],
            zones: [],
            tables: [
                {
                    name: 'TB_MEMBER',
                    comment: '회원',
                    memo: '서비스 가입 회원 마스터 정보. 탈퇴 시 상태값만 변경하며 논리 삭제 정책을 따릅니다.',
                    x: 80,
                    y: 150,
                    headerColor: '#2563eb',
                    columns: [
                        { name: 'MEMBER_ID', comment: '회원 ID', type: 'PK' },
                        { name: 'DEPT_ID', comment: '부서 ID', type: 'FK', refTable: 'TB_DEPT', refColumn: 'DEPT_ID' },
                        { name: 'LOGIN_ID', comment: '로그인 ID', type: 'COL' },
                        { name: 'MEMBER_NM', comment: '회원명', type: 'COL' },
                        { name: 'EMAIL', comment: '이메일', type: 'COL' }
                    ]
                },
                {
                    name: 'TB_DEPT',
                    comment: '부서',
                    memo: '조직·부서 기준 코드 테이블. 사내 HR 배치로 매일 02:00 동기화됩니다.',
                    x: 420,
                    y: 100,
                    headerColor: '#16a34a',
                    columns: [
                        { name: 'DEPT_ID', comment: '부서 ID', type: 'PK' },
                        { name: 'DEPT_NM', comment: '부서명', type: 'COL' },
                        { name: 'USE_YN', comment: '사용 여부', type: 'COL' }
                    ]
                },
                {
                    name: 'TB_ORDER',
                    comment: '주문',
                    memo: '고객 주문 헤더 테이블. 주문 생성 시 회원 ID와 총 주문 금액이 함께 기록됩니다.',
                    x: 420,
                    y: 290,
                    headerColor: '#d97706',
                    columns: [
                        { name: 'ORDER_ID', comment: '주문 ID', type: 'PK' },
                        { name: 'MEMBER_ID', comment: '회원 ID', type: 'FK', refTable: 'TB_MEMBER', refColumn: 'MEMBER_ID' },
                        { name: 'ORDER_AMT', comment: '주문 금액', type: 'COL' },
                        { name: 'ORDER_DT', comment: '주문 일시', type: 'COL' }
                    ]
                },
                {
                    name: 'TB_ORDER_ITEM',
                    comment: '주문 상세',
                    memo: '주문별 상품 상세 내역. 1건의 주문에 N개의 품목이 연결됩니다.',
                    x: 760,
                    y: 290,
                    headerColor: '#9333ea',
                    columns: [
                        { name: 'ITEM_ID', comment: '상세 ID', type: 'PK' },
                        { name: 'ORDER_ID', comment: '주문 ID', type: 'FK', refTable: 'TB_ORDER', refColumn: 'ORDER_ID' },
                        { name: 'PRODUCT_NM', comment: '상품명', type: 'COL' },
                        { name: 'QTY', comment: '수량', type: 'COL' }
                    ]
                }
            ],
            relationMemos: {
                'TB_DEPT|TB_MEMBER|TB_ORDER': '회원 기준으로 부서 소속과 주문 이력을 함께 조회하는 핵심 연관 그룹'
            }
        };

        let erdData = JSON.parse(JSON.stringify(defaultData));

        // DOM 캐싱
        const canvasContainer = document.getElementById('canvas-container');
        const canvas = document.getElementById('erd-canvas');
        const ctx = canvas.getContext('2d');
        const relationMemoBar = document.getElementById('relation-memo-bar');
        const relationMemoMeta = document.getElementById('relation-memo-meta');
        const relationMemoBadge = document.getElementById('relation-memo-badge');
        const relationMemoInput = document.getElementById('relation-memo-input');
        const inspector = document.getElementById('inspector');
        const inspectorContent = document.getElementById('inspector-content');
        const selectionBadge = document.getElementById('selection-badge');
        const zoomLevelLabel = document.getElementById('zoom-level');
        const btnUndo = document.getElementById('btn-undo');
        const btnRedo = document.getElementById('btn-redo');
        const btnReset = document.getElementById('btn-reset');
        const resetLabel = document.getElementById('reset-label');
        const oracleModal = document.getElementById('oracle-modal');
        const btnFieldVisibility = document.getElementById('btn-field-visibility');
        const fieldVisIconUse = document.getElementById('field-vis-icon-use');
        const fieldVisLabel = document.getElementById('field-vis-label');

        const FIELD_HIDE_KEY = 'erd_viewer_field_hide_v1';
        const ROUTING_KEY = 'erd_viewer_routing_v1';
        const MAX_HISTORY = 40;
        const historyMgr = SPCommon.createHistoryManager({
            max: MAX_HISTORY,
            btnUndo: 'btn-undo',
            btnRedo: 'btn-redo',
            serialize: () => {
                ensureCustomRelations(erdData);
                return serializeWorkbook();
            },
            restore: (snap) => restoreHistorySnapshot(snap),
            undoMsg: '실행 취소되었습니다.',
            redoMsg: '다시 실행되었습니다.'
        });
        const MIN_TABLE_WIDTH = 216;
        const MAX_TABLE_WIDTH = 440;
        const HEADER_HEIGHT = 34;
        const ROW_HEIGHT = 27;
        const PLUS_BTN_SIZE = 18;
        const PLUS_BTN_AREA = 26;

        let isDarkMode = false;
        let hideUnlinkedFields = false;   // 연결된 필드가 없는 필드 숨김 여부 (UI 설정)
        let hoveredTableName = null;      // CUSTOM 모드 호버 중인 테이블 (임시 전체 표시)
        let exportLayoutMode = false;     // 내보내기 중에는 임시 전체 표시 해제
        let linkedKeyCache = null;
        let selectedTable = null;
        let selectedTables = new Set();
        let selectedZone = null;
        let isSpacePressed = false;
        let marqueeBox = null;         // { startX, startY, curX, curY, additive }
        let dragGroup = null;          // { type: 'tables'|'zone'|'zone-resize', startWorldX, startWorldY, moved, items, zone, origZone, clickTarget }
        let displayMode = 'name';      // 'name' | 'comment'
        let relationMode = 'fk';       // 'fk' | 'id' | 'custom'
        let routingMode = 'bezier';    // 'bezier' | 'orthogonal'
        let hoveredPlusBtn = null;     // { tableName, colName }
        let hoveredCustomRelIdx = -1;  // CUSTOM 모드 선 호버 시 삭제 대상 인덱스
        let hoveredZoneId = null;      // 영역 박스 호버 시 우측 상단 삭제 버튼 표시
        let hoveredZoneDelId = null;   // 영역 박스 우측 상단 삭제 버튼 직접 호버
        let linkingDrag = null;        // { fromTable, fromCol, fromIdx, curX, curY, hoverTarget }
        const btnRoutingToggle = document.getElementById('btn-routing-toggle');
        const routingIconUse = document.getElementById('routing-icon-use');
        const routingLabel = document.getElementById('routing-label');

        // 뷰포트 변환(Pan & Zoom)
        let panX = 0;
        let panY = 0;
        let scale = 1;
        let isPanning = false;
        let panStartX = 0;
        let panStartY = 0;
        let lastPinchDist = null;
        let lastTouchPos = { x: 0, y: 0 };

        const { iconSvg, escapeHtml, escapeXml, parseHexRgb } = SPCommon;
        const sanitizeFilename = (title) => SPCommon.sanitizeFilename(title, 'erd_diagram');
        const showToast = (msg) => SPCommon.showToast(msg, 2400);
        const getContrastText = (hex) => SPCommon.getContrastText(hex, 155, '#0f172a');
        const derivePastelBg = (hex, whiteMix = 0.90) => SPCommon.derivePastelBg(hex, whiteMix, '#ffffff');
        const deriveDarkTintBg = (hex, mixRatio = 0.14) => SPCommon.deriveDarkTintBg(hex, mixRatio, '#1e293b');

        function getTableBodyBg(headerColor) {
            return isDarkMode ? deriveDarkTintBg(headerColor, 0.14) : derivePastelBg(headerColor, 0.90);
        }

        // 테마 적용 (라이트 기본 / 다크모드 시 밝은 폰트 자동 전환)
        let themeReady = false;
        let marqueeColors = { fill: 'rgba(37, 99, 235, 0.12)', stroke: '#2563eb' };
        function refreshMarqueeColors() {
            const styles = typeof getComputedStyle === 'function' ? getComputedStyle(document.body) : null;
            marqueeColors = {
                fill: (styles && styles.getPropertyValue('--marquee-bg').trim()) || (isDarkMode ? 'rgba(59, 130, 246, 0.2)' : 'rgba(37, 99, 235, 0.12)'),
                stroke: (styles && styles.getPropertyValue('--marquee-border').trim()) || (isDarkMode ? '#60a5fa' : '#2563eb')
            };
        }
        SPCommon.initTheme({
            storageKey: THEME_KEY,
            onChange: (dark) => {
                isDarkMode = dark;
                refreshMarqueeColors();
                if (themeReady) draw();
            }
        });
        function loadTheme() { themeReady = true; refreshMarqueeColors(); draw(); }

        // 무방향 연결 키 및 ID 기본값 시드
        function isIdFieldName(name) {
            if (typeof name !== 'string') return false;
            const trimmed = name.trim().toUpperCase();
            return trimmed.length > 0 && trimmed.endsWith('ID');
        }

        function undirectedRelKey(t1, c1, t2, c2) {
            const a = `${t1}\u0000${c1}`;
            const b = `${t2}\u0000${c2}`;
            return a <= b ? `${a}<->${b}` : `${b}<->${a}`;
        }

        function isSameUndirectedRel(r1, r2) {
            return undirectedRelKey(r1.fromTable, r1.fromColumn, r1.toTable, r1.toColumn) ===
                undirectedRelKey(r2.fromTable, r2.fromColumn, r2.toTable, r2.toColumn);
        }

        function extractIdRelations(tables) {
            const idGroups = new Map();
            if (!Array.isArray(tables)) return [];
            tables.forEach(table => {
                if (!table || !Array.isArray(table.columns)) return;
                table.columns.forEach(col => {
                    if (!col || !isIdFieldName(col.name)) return;
                    const normKey = col.name.trim().toUpperCase();
                    if (!idGroups.has(normKey)) idGroups.set(normKey, []);
                    idGroups.get(normKey).push({ tableName: table.name, colName: col.name });
                });
            });

            const list = [];
            const seen = new Set();
            idGroups.forEach(entries => {
                if (entries.length < 2) return;
                for (let i = 0; i < entries.length; i++) {
                    for (let j = i + 1; j < entries.length; j++) {
                        const a = entries[i];
                        const b = entries[j];
                        if (a.tableName === b.tableName) continue;
                        const key = undirectedRelKey(a.tableName, a.colName, b.tableName, b.colName);
                        if (seen.has(key)) continue;
                        seen.add(key);
                        list.push({
                            fromTable: a.tableName,
                            fromColumn: a.colName,
                            toTable: b.tableName,
                            toColumn: b.colName
                        });
                    }
                }
            });
            return list;
        }

        function normalizeRelationMemoKey(rawKey) {
            if (typeof rawKey !== 'string') return '';
            return rawKey
                .split('|')
                .map(s => s.trim())
                .filter(Boolean)
                .sort((a, b) => a.localeCompare(b))
                .join('|');
        }

        function ensureCustomRelations(data) {
            if (!data || !Array.isArray(data.tables)) return;
            if (typeof data.title !== 'string') data.title = DEFAULT_TITLE;
            if (typeof data.description !== 'string') data.description = DEFAULT_DESC;
            data.tables.forEach(t => {
                if (t && typeof t.memo !== 'string') t.memo = '';
            });

            if (!data.relationMemos || typeof data.relationMemos !== 'object' || Array.isArray(data.relationMemos)) {
                data.relationMemos = {};
            } else {
                const cleanMemos = {};
                Object.keys(data.relationMemos).forEach(k => {
                    const val = data.relationMemos[k];
                    const normKey = normalizeRelationMemoKey(k);
                    if (normKey && typeof val === 'string') {
                        const singleLine = val.replace(/[\r\n]+/g, ' ');
                        if (singleLine.trim() !== '') cleanMemos[normKey] = singleLine;
                    }
                });
                data.relationMemos = cleanMemos;
            }

            if (!Array.isArray(data.zones)) {
                data.zones = [];
            } else {
                // 기존 객체 참조(selectedZone / dragGroup.zone)가 유지되도록 제자리(in-place) 정규화
                for (let i = data.zones.length - 1; i >= 0; i--) {
                    const z = data.zones[i];
                    if (!z || typeof z !== 'object') {
                        data.zones.splice(i, 1);
                        continue;
                    }
                    if (typeof z.id !== 'string' || !z.id) z.id = `z_${Date.now()}_${i}`;
                    if (typeof z.title !== 'string') z.title = '새 영역';
                    if (typeof z.desc !== 'string') z.desc = '';
                    if (typeof z.x !== 'number') z.x = 40;
                    if (typeof z.y !== 'number') z.y = 40;
                    z.w = Math.max(180, typeof z.w === 'number' ? z.w : 420);
                    z.h = Math.max(120, typeof z.h === 'number' ? z.h : 280);
                    if (typeof z.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(z.color)) z.color = '#2563eb';
                }
            }

            if (!Array.isArray(data.customRelations)) {
                data.customRelations = [];
                return;
            }
            const seen = new Set();
            data.customRelations = data.customRelations.filter(rel => {
                if (!rel || !rel.fromTable || !rel.fromColumn || !rel.toTable || !rel.toColumn) return false;
                if (rel.fromTable === rel.toTable && rel.fromColumn === rel.toColumn) return false;
                const key = undirectedRelKey(rel.fromTable, rel.fromColumn, rel.toTable, rel.toColumn);
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
            });
        }

        // 멀티 선택 & 영역 박스 관리 유틸
        function syncPrimarySelection() {
            selectedTable = selectedTables.size === 1 ? Array.from(selectedTables)[0] : null;
        }

        function clearSelection() {
            selectedTables.clear();
            selectedTable = null;
            selectedZone = null;
        }

        function selectSingleTable(table) {
            selectedTables.clear();
            selectedZone = null;
            if (table) selectedTables.add(table);
            syncPrimarySelection();
        }

        function selectZone(zone) {
            selectedTables.clear();
            selectedTable = null;
            selectedZone = zone || null;
        }

        function getZoneContainedTables(zone) {
            if (!zone || !Array.isArray(erdData.tables)) return [];
            return erdData.tables.filter(t => {
                const w = getTableWidth(t);
                const h = getTableHeight(t);
                const cx = (t.x || 0) + w / 2;
                const cy = (t.y || 0) + h / 2;
                return cx >= zone.x && cx <= zone.x + zone.w && cy >= zone.y && cy <= zone.y + zone.h;
            });
        }

        function getZoneDeleteButtonRect(zone) {
            return { x: zone.x + zone.w - 30, y: zone.y + 8, w: 22, h: 22 };
        }

        function findZoneDeleteButtonAt(wx, wy) {
            ensureCustomRelations(erdData);
            for (let i = erdData.zones.length - 1; i >= 0; i--) {
                const z = erdData.zones[i];
                const r = getZoneDeleteButtonRect(z);
                if (wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h) return z;
            }
            return null;
        }

        function isOnZoneResizeHandle(zone, wx, wy) {
            if (!zone) return false;
            const hx = zone.x + zone.w - 14;
            const hy = zone.y + zone.h - 14;
            return wx >= hx - 4 && wx <= zone.x + zone.w + 4 && wy >= hy - 4 && wy <= zone.y + zone.h + 4;
        }

        function findZoneAt(wx, wy) {
            ensureCustomRelations(erdData);
            for (let i = erdData.zones.length - 1; i >= 0; i--) {
                const z = erdData.zones[i];
                if (wx >= z.x && wx <= z.x + z.w && wy >= z.y && wy <= z.y + z.h) return z;
            }
            return null;
        }

        function addZone() {
            ensureCustomRelations(erdData);
            let x, y, w, h;
            if (selectedTables.size > 0) {
                let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                selectedTables.forEach(t => {
                    const tw = getTableWidth(t);
                    const th = getTableHeight(t);
                    minX = Math.min(minX, t.x || 0);
                    minY = Math.min(minY, t.y || 0);
                    maxX = Math.max(maxX, (t.x || 0) + tw);
                    maxY = Math.max(maxY, (t.y || 0) + th);
                });
                x = Math.round(minX - 28);
                y = Math.round(minY - 56);
                w = Math.max(240, Math.round((maxX - minX) + 56));
                h = Math.max(180, Math.round((maxY - minY) + 84));
            } else {
                const center = screenToWorld(canvasContainer.clientWidth / 2, canvasContainer.clientHeight / 2);
                w = 420;
                h = 280;
                x = Math.round(center.x - w / 2);
                y = Math.round(center.y - h / 2);
            }
            pushHistory();
            const zone = {
                id: 'z_' + Date.now(),
                title: `영역 ${erdData.zones.length + 1}`,
                desc: '',
                x, y, w, h,
                color: '#2563eb'
            };
            erdData.zones.push(zone);
            selectZone(zone);
            saveToStorage();
            draw();
            renderInspector();
            const titleInp = document.getElementById('insp-zone-title');
            if (titleInp) { titleInp.focus(); titleInp.select(); }
            showToast(`'${zone.title}' 영역 박스가 추가되었습니다.`);
        }

        function deleteTables(tablesToDelete) {
            const list = Array.isArray(tablesToDelete) ? tablesToDelete.filter(Boolean) : [];
            if (list.length === 0) return;
            pushHistory();
            const delSet = new Set(list);
            const delNames = new Set(list.map(t => t.name));
            erdData.tables = erdData.tables.filter(t => !delSet.has(t));
            ensureCustomRelations(erdData);
            erdData.customRelations = erdData.customRelations.filter(r => !delNames.has(r.fromTable) && !delNames.has(r.toTable));
            clearSelection();
            saveToStorage();
            draw();
            renderInspector();
            showToast(list.length === 1 ? `'${list[0].name}' 테이블이 삭제되었습니다.` : `선택한 테이블 ${list.length}개가 삭제되었습니다.`);
        }

        function deleteZone(zone) {
            if (!zone) return;
            ensureCustomRelations(erdData);
            pushHistory();
            erdData.zones = erdData.zones.filter(z => z !== zone && z.id !== zone.id);
            if (selectedZone && (selectedZone === zone || selectedZone.id === zone.id)) selectedZone = null;
            if (hoveredZoneId === zone.id) hoveredZoneId = null;
            if (hoveredZoneDelId === zone.id) hoveredZoneDelId = null;
            saveToStorage();
            draw();
            renderInspector();
            showToast(`'${zone.title}' 영역 박스가 삭제되었습니다.`);
        }

        function getDisplayLabel(item) {
            if (displayMode === 'comment' && item && typeof item.comment === 'string' && item.comment.trim() !== '') {
                return item.comment.trim();
            }
            return (item && item.name) ? item.name : '';
        }

        // 로컬 저장 & 멀티 시트 워크북 & 실행취소 / 다시실행 히스토리
        function createEmptyErdSheet(id, name) {
            return {
                id: id || ('sh_' + Date.now() + '_' + Math.floor(Math.random() * 1000)),
                name: name || '시트 1',
                tables: [],
                customRelations: [],
                zones: [],
                relationMemos: {},
                view: { panX: 0, panY: 0, scale: 1 }
            };
        }

        function getActiveErdSheet(data = erdData) {
            if (!data || !Array.isArray(data.sheets) || data.sheets.length === 0) return null;
            return data.sheets.find(s => s.id === data.activeSheetId) || data.sheets[0];
        }

        function ensureWorkbook(data) {
            if (!data || typeof data !== 'object') return data;
            if (!Array.isArray(data.sheets) || data.sheets.length === 0) {
                const first = {
                    id: 'sh_1',
                    name: '시트 1',
                    tables: Array.isArray(data.tables) ? data.tables : [],
                    customRelations: Array.isArray(data.customRelations) ? data.customRelations : [],
                    zones: Array.isArray(data.zones) ? data.zones : [],
                    relationMemos: (data.relationMemos && typeof data.relationMemos === 'object') ? data.relationMemos : {},
                    view: { panX: 0, panY: 0, scale: 1 }
                };
                data.sheets = [first];
                data.activeSheetId = first.id;
            }
            const seenIds = new Set();
            data.sheets = data.sheets.filter(s => s && typeof s === 'object').map((s, idx) => {
                let sid = typeof s.id === 'string' && s.id ? s.id : `sh_${Date.now()}_${idx + 1}`;
                if (seenIds.has(sid)) sid = `sh_${Date.now()}_${idx + 1}`;
                seenIds.add(sid);
                const rawView = (s.view && typeof s.view === 'object') ? s.view : {};
                s.id = sid;
                s.name = typeof s.name === 'string' && s.name.trim() ? s.name.trim() : `시트 ${idx + 1}`;
                if (!Array.isArray(s.tables)) s.tables = [];
                if (!Array.isArray(s.customRelations)) s.customRelations = [];
                if (!Array.isArray(s.zones)) s.zones = [];
                if (!s.relationMemos || typeof s.relationMemos !== 'object') s.relationMemos = {};
                s.view = {
                    panX: Number(rawView.panX) || 0,
                    panY: Number(rawView.panY) || 0,
                    scale: Math.min(2.4, Math.max(0.25, Number(rawView.scale) || 1))
                };
                return s;
            });
            if (data.sheets.length === 0) data.sheets = [createEmptyErdSheet('sh_1', '시트 1')];
            const active = getActiveErdSheet(data) || data.sheets[0];
            data.activeSheetId = active.id;
            data.tables = active.tables;
            data.customRelations = active.customRelations;
            data.zones = active.zones;
            data.relationMemos = active.relationMemos;
            return data;
        }

        function syncActiveSheetToWorkbook() {
            if (!erdData || typeof erdData !== 'object') return;
            if (!Array.isArray(erdData.sheets) || erdData.sheets.length === 0) {
                ensureWorkbook(erdData);
            }
            const active = getActiveErdSheet(erdData);
            if (!active) return;
            active.tables = Array.isArray(erdData.tables) ? erdData.tables : [];
            active.customRelations = Array.isArray(erdData.customRelations) ? erdData.customRelations : [];
            active.zones = Array.isArray(erdData.zones) ? erdData.zones : [];
            active.relationMemos = (erdData.relationMemos && typeof erdData.relationMemos === 'object') ? erdData.relationMemos : {};
            active.view = { panX: Number(panX) || 0, panY: Number(panY) || 0, scale: Number(scale) || 1 };
        }

        function serializeWorkbook() {
            syncActiveSheetToWorkbook();
            return {
                title: erdData.title,
                description: erdData.description,
                activeSheetId: erdData.activeSheetId,
                sheets: erdData.sheets
            };
        }

        function restoreActiveSheetView() {
            const active = getActiveErdSheet(erdData);
            if (active && active.view) {
                panX = Number(active.view.panX) || 0;
                panY = Number(active.view.panY) || 0;
                scale = Math.min(2.4, Math.max(0.25, Number(active.view.scale) || 1));
                updateZoomLabel();
            }
        }

        function saveToStorage() {
            SPCommon.saveJson(STORAGE_KEY, serializeWorkbook());
        }

        function updateHistoryButtons() { historyMgr.updateButtons(); }
        function pushHistory() { historyMgr.push(); }
        function undo() { return historyMgr.undo(); }
        function redo() { return historyMgr.redo(); }

        function restoreHistorySnapshot(snapshotJson) {
            const prevTableNames = Array.from(selectedTables).map(t => t.name);
            const prevPrimaryName = selectedTable ? selectedTable.name : null;
            const prevZoneId = selectedZone ? selectedZone.id : null;
            erdData = ensureWorkbook(JSON.parse(snapshotJson));
            ensureCustomRelations(erdData);
            restoreActiveSheetView();
            selectedTables.clear();
            prevTableNames.forEach(name => {
                const found = erdData.tables.find(t => t.name === name);
                if (found) selectedTables.add(found);
            });
            selectedTable = prevPrimaryName ? (erdData.tables.find(t => t.name === prevPrimaryName) || null) : null;
            if (!selectedTable && selectedTables.size > 0) {
                selectedTable = Array.from(selectedTables)[0];
            }
            selectedZone = prevZoneId ? ((erdData.zones || []).find(z => z.id === prevZoneId) || null) : null;
            hoveredPlusBtn = null;
            hoveredCustomRelIdx = -1;
            hoveredZoneId = null;
            hoveredZoneDelId = null;
            linkedKeyCache = null;
            saveToStorage();
            draw();
            renderInspector();
        }

        function addSheet(customName) {
            syncActiveSheetToWorkbook();
            pushHistory();
            const name = (typeof customName === 'string' && customName.trim()) ? customName.trim() : sheetTabsUI.getNextSheetName();
            const sh = createEmptyErdSheet(null, name);
            erdData.sheets.push(sh);
            erdData.activeSheetId = sh.id;
            ensureWorkbook(erdData);
            restoreActiveSheetView();
            clearSelection();
            linkedKeyCache = null;
            saveToStorage();
            draw();
            renderInspector();
            sheetTabsUI.scrollTabIntoView(sh.id);
            showToast(`'${sh.name}' 시트가 추가되었습니다.`);
            return sh;
        }

        function switchSheet(sheetId) {
            ensureWorkbook(erdData);
            if (!sheetId || erdData.activeSheetId === sheetId) return false;
            const target = erdData.sheets.find(s => s.id === sheetId);
            if (!target) return false;
            syncActiveSheetToWorkbook();
            erdData.activeSheetId = target.id;
            ensureWorkbook(erdData);
            restoreActiveSheetView();
            clearSelection();
            linkedKeyCache = null;
            saveToStorage();
            draw();
            renderInspector();
            return true;
        }

        function renameSheet(sheetId, nextName) {
            ensureWorkbook(erdData);
            const sh = erdData.sheets.find(s => s.id === sheetId);
            if (!sh) return false;
            const trimmed = String(nextName || '').trim();
            if (!trimmed || trimmed === sh.name) return false;
            pushHistory();
            sh.name = trimmed;
            saveToStorage();
            renderInspector();
            showToast(`시트 이름이 '${sh.name}'(으)로 변경되었습니다.`);
            return true;
        }

        function deleteSheetById(sheetId) {
            ensureWorkbook(erdData);
            if (erdData.sheets.length <= 1) {
                showToast('시트가 1개 이하인 경우 삭제할 수 없습니다.');
                return false;
            }
            const idx = erdData.sheets.findIndex(s => s.id === sheetId);
            if (idx < 0) return false;
            syncActiveSheetToWorkbook();
            pushHistory();
            const removed = erdData.sheets[idx];
            erdData.sheets.splice(idx, 1);
            if (erdData.activeSheetId === sheetId) {
                const nextIdx = Math.max(0, Math.min(idx, erdData.sheets.length - 1));
                erdData.activeSheetId = erdData.sheets[nextIdx].id;
            }
            ensureWorkbook(erdData);
            restoreActiveSheetView();
            clearSelection();
            linkedKeyCache = null;
            saveToStorage();
            draw();
            renderInspector();
            showToast(`'${removed.name || '시트'}' 시트가 삭제되었습니다.`);
            return true;
        }

        function moveSelectedToSheet(targetSheetId) {
            ensureWorkbook(erdData);
            const target = erdData.sheets.find(s => s.id === targetSheetId);
            if (!target || target.id === erdData.activeSheetId) {
                showToast('이동할 대상 시트를 선택하세요.');
                return false;
            }
            const moveZones = [];
            const moveTables = [];
            if (selectedZone) {
                moveZones.push(selectedZone);
                getZoneContainedTables(selectedZone).forEach(t => moveTables.push(t));
            } else if (selectedTables.size > 0) {
                selectedTables.forEach(t => moveTables.push(t));
            } else if (selectedTable) {
                moveTables.push(selectedTable);
            }
            if (moveTables.length === 0 && moveZones.length === 0) {
                showToast('이동할 테이블 또는 영역을 먼저 선택하세요.');
                return false;
            }

            syncActiveSheetToWorkbook();
            pushHistory();

            // 대상 시트와 ±12px 이내 완전 겹침 시 묶음 전체 +32px 자동 보정
            const existingCoords = [...(target.tables || []), ...(target.zones || [])];
            const movingAll = [...moveZones, ...moveTables];
            const offset = SPCommon.computeCollisionOffset(movingAll, existingCoords, { maxSteps: 12 });
            if (offset > 0) {
                movingAll.forEach(m => {
                    m.x = Math.round((Number(m.x) || 0) + offset);
                    m.y = Math.round((Number(m.y) || 0) + offset);
                });
            }

            const movedTableSet = new Set(moveTables);
            const movedTableNames = new Set(moveTables.map(t => t.name));
            const movedZoneSet = new Set(moveZones);
            erdData.tables = erdData.tables.filter(t => !movedTableSet.has(t));
            erdData.zones = erdData.zones.filter(z => !movedZoneSet.has(z));

            const keptRels = [];
            const movedRels = [];
            (erdData.customRelations || []).forEach(r => {
                const fIn = movedTableNames.has(r.fromTable);
                const tIn = movedTableNames.has(r.toTable);
                if (fIn && tIn) movedRels.push(r);
                else if (!fIn && !tIn) keptRels.push(r);
            });
            erdData.customRelations = keptRels;

            target.tables.push(...moveTables);
            target.zones.push(...moveZones);
            target.customRelations.push(...movedRels);

            sheetTabsUI.setLastMoveTarget(target.id);
            clearSelection();
            linkedKeyCache = null;
            syncActiveSheetToWorkbook();
            saveToStorage();
            draw();
            renderInspector();

            const parts = [];
            if (moveZones.length) parts.push(`영역 ${moveZones.length}개`);
            if (moveTables.length) parts.push(`테이블 ${moveTables.length}개`);
            showToast(`'${target.name || '시트'}'(으)로 ${parts.join(' · ')}를 이동했습니다.`);
            return true;
        }

        function copySelectedToSheet(targetSheetId) {
            ensureWorkbook(erdData);
            const target = erdData.sheets.find(s => s.id === targetSheetId);
            if (!target || target.id === erdData.activeSheetId) {
                showToast('복사할 대상 시트를 선택하세요.');
                return false;
            }
            const srcZones = [];
            const srcTables = [];
            if (selectedZone) {
                srcZones.push(selectedZone);
                getZoneContainedTables(selectedZone).forEach(t => srcTables.push(t));
            } else if (selectedTables.size > 0) {
                selectedTables.forEach(t => srcTables.push(t));
            } else if (selectedTable) {
                srcTables.push(selectedTable);
            }
            if (srcTables.length === 0 && srcZones.length === 0) {
                showToast('복사할 테이블 또는 영역을 먼저 선택하세요.');
                return false;
            }

            syncActiveSheetToWorkbook();
            pushHistory();

            const usedNames = new Set((target.tables || []).map(t => t.name));
            const tableNameMap = new Map();
            const clonedTables = srcTables.map(t => {
                const copy = JSON.parse(JSON.stringify(t));
                let nextName = copy.name;
                if (usedNames.has(nextName)) {
                    let seq = 1;
                    do {
                        nextName = seq === 1 ? `${copy.name}_COPY` : `${copy.name}_COPY_${seq}`;
                        seq++;
                    } while (usedNames.has(nextName));
                }
                usedNames.add(nextName);
                tableNameMap.set(t.name, nextName);
                copy.name = nextName;
                return copy;
            });

            const clonedZones = srcZones.map((z, idx) => {
                const copy = JSON.parse(JSON.stringify(z));
                copy.id = `z_${Date.now()}_${idx}_${Math.floor(Math.random() * 1000)}`;
                return copy;
            });

            const existingCoords = [...(target.tables || []), ...(target.zones || [])];
            const copiedAll = [...clonedZones, ...clonedTables];
            const offset = SPCommon.computeCollisionOffset(copiedAll, existingCoords, { maxSteps: 12 });
            if (offset > 0) {
                copiedAll.forEach(m => {
                    m.x = Math.round((Number(m.x) || 0) + offset);
                    m.y = Math.round((Number(m.y) || 0) + offset);
                });
            }

            const clonedRels = [];
            (erdData.customRelations || []).forEach(r => {
                if (tableNameMap.has(r.fromTable) && tableNameMap.has(r.toTable)) {
                    clonedRels.push({
                        ...JSON.parse(JSON.stringify(r)),
                        fromTable: tableNameMap.get(r.fromTable),
                        toTable: tableNameMap.get(r.toTable)
                    });
                }
            });

            target.tables.push(...clonedTables);
            target.zones.push(...clonedZones);
            target.customRelations.push(...clonedRels);

            sheetTabsUI.setLastMoveTarget(target.id);
            syncActiveSheetToWorkbook();
            saveToStorage();
            draw();
            renderInspector();

            const renamedCount = [...tableNameMap.entries()].filter(([orig, next]) => orig !== next).length;
            const parts = [];
            if (clonedZones.length) parts.push(`영역 ${clonedZones.length}개`);
            if (clonedTables.length) parts.push(`테이블 ${clonedTables.length}개`);
            const renameNote = renamedCount > 0 ? ` (중복 이름 ${renamedCount}개 자동 변경)` : '';
            showToast(`'${target.name || '시트'}'(으)로 ${parts.join(' · ')}를 복사했습니다.${renameNote}`);
            return true;
        }

        const sheetTabsUI = SPCommon.createSheetTabsUI({
            getSheets: () => { syncActiveSheetToWorkbook(); return erdData.sheets; },
            getActiveId: () => erdData.activeSheetId,
            getItemSummary: (sh) => {
                const tCnt = Array.isArray(sh.tables) ? sh.tables.length : 0;
                const zCnt = Array.isArray(sh.zones) ? sh.zones.length : 0;
                const parts = [];
                if (tCnt) parts.push(`테이블 ${tCnt}개`);
                if (zCnt) parts.push(`영역 ${zCnt}개`);
                return { total: tCnt + zCnt, detail: parts.join(', ') };
            },
            onAdd: () => addSheet(),
            onSwitch: (id) => switchSheet(id),
            onRename: (id, name) => renameSheet(id, name),
            onDelete: (id) => deleteSheetById(id),
            onMove: (targetId) => moveSelectedToSheet(targetId),
            onCopy: (targetId) => copySelectedToSheet(targetId)
        });

        function loadFromStorage() {
            const parsed = SPCommon.loadJson(STORAGE_KEY, null);
            if (parsed && (Array.isArray(parsed.sheets) || Array.isArray(parsed.tables))) {
                erdData = ensureWorkbook(parsed);
                return true;
            }
            erdData = ensureWorkbook(erdData);
            return false;
        }

        function setDisplayMode(mode) {
            if (mode !== 'name' && mode !== 'comment') return;
            displayMode = mode;
            document.getElementById('mode-btn-name').classList.toggle('active-toggle', mode === 'name');
            document.getElementById('mode-btn-comment').classList.toggle('active-toggle', mode === 'comment');
            draw();
            renderInspector();
        }

        function setRelationMode(mode) {
            if (mode !== 'fk' && mode !== 'id' && mode !== 'custom') return;
            relationMode = mode;
            document.getElementById('rel-btn-fk').classList.toggle('active-toggle', mode === 'fk');
            document.getElementById('rel-btn-id').classList.toggle('active-toggle', mode === 'id');
            document.getElementById('rel-btn-custom').classList.toggle('active-toggle', mode === 'custom');
            if (mode === 'custom') {
                const hadCustom = Array.isArray(erdData.customRelations);
                ensureCustomRelations(erdData);
                if (!hadCustom) saveToStorage();
            }
            hoveredPlusBtn = null;
            hoveredCustomRelIdx = -1;
            hoveredTableName = null;
            linkedKeyCache = null;
            linkingDrag = null;
            draw();
            renderInspector();
        }

        // 캔버스 크기 및 좌표 변환
        function resizeCanvas() {
            const dpr = window.devicePixelRatio || 1;
            canvas.width = canvasContainer.clientWidth * dpr;
            canvas.height = canvasContainer.clientHeight * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            draw();
        }

        function screenToWorld(sx, sy) {
            return { x: (sx - panX) / scale, y: (sy - panY) / scale };
        }

        function getTableWidth(table, targetCtx = ctx, includePlusBtn = (relationMode === 'custom')) {
            targetCtx.save();
            targetCtx.font = 'bold 13px "Malgun Gothic", sans-serif';
            let maxWidth = targetCtx.measureText(getDisplayLabel(table)).width + 28;
            const extraRight = includePlusBtn ? PLUS_BTN_AREA : 0;

            if (table.columns && table.columns.length > 0) {
                targetCtx.font = 'bold 12px Consolas, "Malgun Gothic", sans-serif';
                table.columns.forEach(col => {
                    const colText = getDisplayLabel(col);
                    const w = 42 + targetCtx.measureText(colText).width + 18 + extraRight;
                    if (w > maxWidth) maxWidth = w;
                });
            }
            targetCtx.restore();
            return Math.min(Math.max(Math.ceil(maxWidth), MIN_TABLE_WIDTH), MAX_TABLE_WIDTH);
        }

        // ==========================================
        // 필드 숨김(FIELD HIDE / SHOW): 연결된 필드가 없는 필드를 테이블 내에서 숨김
        // 컬럼 배열 인덱스(colIdx)와 화면 표시 행(visual row)을 분리해 좌표를 계산한다.
        // ==========================================
        function fieldLinkKey(tableName, colName) {
            return tableName + '\u0000' + colName;
        }

        function computeLinkedFieldKeys() {
            const keys = new Set();
            const tables = erdData.tables || [];
            const byName = new Map(tables.map(t => [t.name, t]));
            const hasColumn = (table, colName) => !!(table && Array.isArray(table.columns) && table.columns.some(c => c.name === colName));
            const addRel = (fromTable, fromColumn, toTable, toColumn) => {
                if (!hasColumn(byName.get(fromTable), fromColumn) || !hasColumn(byName.get(toTable), toColumn)) return;
                keys.add(fieldLinkKey(fromTable, fromColumn));
                keys.add(fieldLinkKey(toTable, toColumn));
            };

            if (relationMode === 'custom') {
                ensureCustomRelations(erdData);
                erdData.customRelations.forEach(rel => addRel(rel.fromTable, rel.fromColumn, rel.toTable, rel.toColumn));
            } else if (relationMode === 'id') {
                extractIdRelations(tables).forEach(rel => addRel(rel.fromTable, rel.fromColumn, rel.toTable, rel.toColumn));
            } else {
                tables.forEach(src => {
                    (src.columns || []).forEach(col => {
                        if (col.type !== 'FK' || !col.refTable) return;
                        const dst = byName.get(col.refTable);
                        if (!dst) return;
                        keys.add(fieldLinkKey(src.name, col.name));
                        if (col.refColumn && hasColumn(dst, col.refColumn)) keys.add(fieldLinkKey(dst.name, col.refColumn));
                    });
                });
            }
            return keys;
        }

        function getLinkedFieldKeys() {
            const c = linkedKeyCache;
            if (c && c.mode === relationMode && c.data === erdData && c.tables === erdData.tables &&
                c.tableCount === erdData.tables.length && c.custom === erdData.customRelations &&
                c.customLen === (erdData.customRelations ? erdData.customRelations.length : -1)) {
                return c.keys;
            }
            const keys = computeLinkedFieldKeys();
            linkedKeyCache = {
                mode: relationMode,
                data: erdData,
                tables: erdData.tables,
                tableCount: erdData.tables.length,
                custom: erdData.customRelations,
                customLen: erdData.customRelations ? erdData.customRelations.length : -1,
                keys
            };
            return keys;
        }

        // CUSTOM 모드: 선택 / 링크 드래그 출발 / 호버 중인 테이블은 모든 필드를 임시 표시 (+ 버튼으로 연결 가능)
        function isTableTempExpanded(table) {
            if (exportLayoutMode || relationMode !== 'custom') return false;
            return table === selectedTable ||
                !!(linkingDrag && linkingDrag.fromTable === table) ||
                (hoveredTableName !== null && table.name === hoveredTableName);
        }

        function getVisibleColIndexes(table) {
            const cols = table.columns || [];
            const all = cols.map((c, i) => i);
            if (!hideUnlinkedFields || isTableTempExpanded(table)) return all;
            const linked = getLinkedFieldKeys();
            return all.filter(i => linked.has(fieldLinkKey(table.name, cols[i].name)));
        }

        function getVisualRowIndex(table, colIdx) {
            if (!hideUnlinkedFields) return colIdx;
            return getVisibleColIndexes(table).indexOf(colIdx);
        }

        function isColumnHidden(table, colIdx) {
            return hideUnlinkedFields && getVisualRowIndex(table, colIdx) < 0;
        }

        function getVisibleRowCount(table) {
            const total = table.columns ? table.columns.length : 0;
            if (total === 0 || !hideUnlinkedFields) return total;
            const visible = getVisibleColIndexes(table).length;
            return visible === 0 ? 1 : visible; // 모두 숨겨지면 안내 행 1줄 유지
        }

        function getFieldRowCenterY(table, colIdx) {
            const row = getVisualRowIndex(table, colIdx);
            if (row < 0) return (table.y || 0) + HEADER_HEIGHT / 2;
            return (table.y || 0) + HEADER_HEIGHT + (row * ROW_HEIGHT) + (ROW_HEIGHT / 2) + 4;
        }

        function findTableAtWorld(worldX, worldY) {
            for (let i = erdData.tables.length - 1; i >= 0; i--) {
                const t = erdData.tables[i];
                const w = getTableWidth(t);
                const h = getTableHeight(t);
                if (worldX >= t.x && worldX <= t.x + w && worldY >= t.y && worldY <= t.y + h) return t;
            }
            return null;
        }

        function updateHoveredTableForHide(worldX, worldY) {
            if (!hideUnlinkedFields || relationMode !== 'custom') {
                const changed = hoveredTableName !== null;
                hoveredTableName = null;
                return changed;
            }
            const t = findTableAtWorld(worldX, worldY);
            const next = t ? t.name : null;
            if (next === hoveredTableName) return false;
            hoveredTableName = next;
            return true;
        }

        function countHiddenFields() {
            if (!hideUnlinkedFields) return 0;
            const linked = getLinkedFieldKeys();
            let n = 0;
            erdData.tables.forEach(t => (t.columns || []).forEach(c => {
                if (!linked.has(fieldLinkKey(t.name, c.name))) n++;
            }));
            return n;
        }

        function updateFieldVisibilityUI() {
            const hidden = countHiddenFields();
            btnFieldVisibility.classList.toggle('active-toggle', hideUnlinkedFields);
            fieldVisIconUse.setAttribute('href', hideUnlinkedFields ? '#ic-visibility-off' : '#ic-visibility');
            fieldVisLabel.textContent = hideUnlinkedFields ? `미연결 숨김 ${hidden}` : '필드 전체';
        }

        function setHideUnlinkedFields(flag, persist = true) {
            hideUnlinkedFields = Boolean(flag);
            hoveredTableName = null;
            linkedKeyCache = null;
            if (persist) {
                try { localStorage.setItem(FIELD_HIDE_KEY, hideUnlinkedFields ? 'hide' : 'show'); } catch (e) { }
            }
            draw();
            renderInspector();
            showToast(hideUnlinkedFields ? '연결된 필드가 없는 필드를 숨겼습니다.' : '모든 필드를 표시합니다.');
        }

        function loadFieldHidePref() {
            try {
                hideUnlinkedFields = localStorage.getItem(FIELD_HIDE_KEY) === 'hide';
            } catch (e) {
                hideUnlinkedFields = false;
            }
        }

        function withExportLayout(fn) {
            const prev = exportLayoutMode;
            exportLayoutMode = true;
            try {
                return fn();
            } finally {
                exportLayoutMode = prev;
            }
        }

        function getTableHeight(table) {
            return HEADER_HEIGHT + getVisibleRowCount(table) * ROW_HEIGHT + 8;
        }

        function getFieldPlusButtonRect(table, colIdx, tableW) {
            const row = Math.max(0, getVisualRowIndex(table, colIdx));
            const rowY = (table.y || 0) + HEADER_HEIGHT + (row * ROW_HEIGHT) + 4;
            return {
                x: (table.x || 0) + tableW - PLUS_BTN_SIZE - 7,
                y: rowY + (ROW_HEIGHT - PLUS_BTN_SIZE) / 2,
                w: PLUS_BTN_SIZE,
                h: PLUS_BTN_SIZE
            };
        }

        function findFieldPlusButtonAt(worldX, worldY) {
            if (relationMode !== 'custom') return null;
            for (let i = erdData.tables.length - 1; i >= 0; i--) {
                const t = erdData.tables[i];
                if (!t.columns || t.columns.length === 0) continue;
                const w = getTableWidth(t);
                const h = getTableHeight(t);
                if (worldX < t.x || worldX > t.x + w || worldY < t.y || worldY > t.y + h) continue;
                const visible = getVisibleColIndexes(t);
                for (let k = 0; k < visible.length; k++) {
                    const idx = visible[k];
                    const r = getFieldPlusButtonRect(t, idx, w);
                    if (worldX >= r.x - 4 && worldX <= r.x + r.w + 4 && worldY >= r.y - 4 && worldY <= r.y + r.h + 4) {
                        return { table: t, col: t.columns[idx], colIdx: idx };
                    }
                }
                return null;
            }
            return null;
        }

        function findFieldRowAt(worldX, worldY) {
            for (let i = erdData.tables.length - 1; i >= 0; i--) {
                const t = erdData.tables[i];
                if (!t.columns || t.columns.length === 0) continue;
                const w = getTableWidth(t);
                const h = getTableHeight(t);
                if (worldX < t.x || worldX > t.x + w || worldY < t.y + HEADER_HEIGHT || worldY > t.y + h) continue;
                const row = Math.floor((worldY - (t.y + HEADER_HEIGHT + 4)) / ROW_HEIGHT);
                const visible = getVisibleColIndexes(t);
                if (row >= 0 && row < visible.length) {
                    const idx = visible[row];
                    return { table: t, col: t.columns[idx], colIdx: idx };
                }
                return null;
            }
            return null;
        }

        function getFieldCustomRelations(tableName, colName) {
            ensureCustomRelations(erdData);
            return erdData.customRelations
                .map((rel, index) => ({ rel, index }))
                .filter(({ rel }) =>
                    (rel.fromTable === tableName && rel.fromColumn === colName) ||
                    (rel.toTable === tableName && rel.toColumn === colName)
                );
        }

        function getTableCustomRelations(tableName) {
            ensureCustomRelations(erdData);
            return erdData.customRelations
                .map((rel, index) => ({ rel, index }))
                .filter(({ rel }) => rel.fromTable === tableName || rel.toTable === tableName);
        }

        // 연결선 지오메트리(곡선 / 직교 꺾은선, 상하 배치 시 같은 쪽 변 우회 + 다중선 레인 분산) 및 히트테스트
        function makePairKey(nameA, nameB) {
            return nameA <= nameB ? `${nameA}\u0000${nameB}` : `${nameB}\u0000${nameA}`;
        }

        function assignPairLanes(items, getSrcName, getDstName) {
            const counts = new Map();
            return items.map(item => {
                const key = makePairKey(getSrcName(item) || '', getDstName(item) || '');
                const lane = counts.get(key) || 0;
                counts.set(key, lane + 1);
                return { item, lane };
            });
        }

        function buildCurveGeometry(srcTable, srcIdx, dstTable, dstIdx, targetCtx = ctx, includePlus = false, pairLane = 0) {
            const srcW = getTableWidth(srcTable, targetCtx, includePlus);
            const dstW = getTableWidth(dstTable, targetCtx, includePlus);
            const y1 = getFieldRowCenterY(srcTable, srcIdx);
            const y2 = dstIdx >= 0
                ? getFieldRowCenterY(dstTable, dstIdx)
                : dstTable.y + (HEADER_HEIGHT / 2);

            const srcLeft = srcTable.x || 0;
            const srcRight = srcLeft + srcW;
            const dstLeft = dstTable.x || 0;
            const dstRight = dstLeft + dstW;
            const MIN_SIDE_GAP = 36;
            const gapRightToLeft = dstLeft - srcRight;
            const gapLeftToRight = srcLeft - dstRight;

            let x1, x2, dir1, dir2, sameSide = false, turnX = 0;
            if (srcTable === dstTable) {
                x1 = srcRight;
                x2 = dstRight;
                dir1 = 1;
                dir2 = 1;
                sameSide = true;
                turnX = srcRight + 44 + pairLane * 14;
            } else if (gapRightToLeft >= MIN_SIDE_GAP) {
                x1 = srcRight;
                x2 = dstLeft;
                dir1 = 1;
                dir2 = -1;
            } else if (gapLeftToRight >= MIN_SIDE_GAP) {
                x1 = srcLeft;
                x2 = dstRight;
                dir1 = -1;
                dir2 = 1;
            } else {
                // 상하 배치(X 범위 겹침/인접): 좌우 꼬임 방지를 위해 같은 쪽(우측→우측) 변으로 깔끔하게 우회
                x1 = srcRight;
                x2 = dstRight;
                dir1 = 1;
                dir2 = 1;
                sameSide = true;
                turnX = Math.max(srcRight, dstRight) + 42 + pairLane * 14;
            }

            let cx1, cy1, cx2, cy2, midX, midY, points;
            if (sameSide) {
                const arcX = turnX + 12;
                cx1 = arcX;
                cy1 = y1;
                cx2 = arcX;
                cy2 = y2;
                points = [
                    { x: x1, y: y1 },
                    { x: turnX, y: y1 },
                    { x: turnX, y: y2 },
                    { x: x2, y: y2 }
                ];
                if (routingMode === 'orthogonal') {
                    midX = turnX;
                    midY = (y1 + y2) / 2;
                } else {
                    midX = 0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2;
                    midY = (y1 + y2) / 2;
                }
            } else {
                const laneShift = pairLane === 0 ? 0 : ((pairLane % 2 === 1 ? 1 : -1) * Math.ceil(pairLane / 2) * 12);
                const minX = Math.min(x1, x2) + 16;
                const maxX = Math.max(x1, x2) - 16;
                const midSpanX = minX <= maxX
                    ? Math.max(minX, Math.min(maxX, (x1 + x2) / 2 + laneShift))
                    : (x1 + x2) / 2;
                const cpOffset = Math.max(Math.abs(x2 - x1) * 0.45, 44);
                cx1 = x1 + cpOffset * dir1;
                cy1 = y1;
                cx2 = x2 + cpOffset * dir2;
                cy2 = y2;
                points = [
                    { x: x1, y: y1 },
                    { x: midSpanX, y: y1 },
                    { x: midSpanX, y: y2 },
                    { x: x2, y: y2 }
                ];
                if (routingMode === 'orthogonal') {
                    midX = midSpanX;
                    midY = (y1 + y2) / 2;
                } else {
                    midX = 0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2;
                    midY = 0.125 * y1 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y2;
                }
            }

            return { mode: routingMode, sameSide, x1, y1, cx1, cy1, cx2, cy2, x2, y2, dir1, dir2, midX, midY, points };
        }

        function traceRelationPath(targetCtx, g) {
            targetCtx.beginPath();
            if (g.mode === 'orthogonal' && g.points && g.points.length >= 2) {
                const pts = g.points;
                targetCtx.moveTo(pts[0].x, pts[0].y);
                for (let i = 1; i < pts.length - 1; i++) {
                    const prev = pts[i - 1], cur = pts[i], next = pts[i + 1];
                    const d1 = Math.hypot(cur.x - prev.x, cur.y - prev.y);
                    const d2 = Math.hypot(next.x - cur.x, next.y - cur.y);
                    const r = Math.min(8, d1 / 2, d2 / 2);
                    if (r > 0.5) targetCtx.arcTo(cur.x, cur.y, next.x, next.y, r);
                    else targetCtx.lineTo(cur.x, cur.y);
                }
                const last = pts[pts.length - 1];
                targetCtx.lineTo(last.x, last.y);
            } else {
                targetCtx.moveTo(g.x1, g.y1);
                targetCtx.bezierCurveTo(g.cx1, g.cy1, g.cx2, g.cy2, g.x2, g.y2);
            }
        }

        function buildRelationSvgD(g, ox, oy) {
            if (g.mode === 'orthogonal' && g.points && g.points.length >= 2) {
                const pts = g.points.map(p => ({ x: p.x + ox, y: p.y + oy }));
                let d = `M ${pts[0].x} ${pts[0].y}`;
                for (let i = 1; i < pts.length - 1; i++) {
                    const prev = pts[i - 1], cur = pts[i], next = pts[i + 1];
                    const d1 = Math.hypot(cur.x - prev.x, cur.y - prev.y);
                    const d2 = Math.hypot(next.x - cur.x, next.y - cur.y);
                    const r = Math.min(8, d1 / 2, d2 / 2);
                    if (r > 0.5) {
                        const ux1 = (cur.x - prev.x) / d1, uy1 = (cur.y - prev.y) / d1;
                        const ux2 = (next.x - cur.x) / d2, uy2 = (next.y - cur.y) / d2;
                        const sx = cur.x - ux1 * r, sy = cur.y - uy1 * r;
                        const ex = cur.x + ux2 * r, ey = cur.y + uy2 * r;
                        d += ` L ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`;
                    } else {
                        d += ` L ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`;
                    }
                }
                const last = pts[pts.length - 1];
                return d + ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
            }
            return `M ${g.x1 + ox} ${g.y1 + oy} C ${g.cx1 + ox} ${g.cy1 + oy}, ${g.cx2 + ox} ${g.cy2 + oy}, ${g.x2 + ox} ${g.y2 + oy}`;
        }

        function distToSegment(px, py, x1, y1, x2, y2) {
            const dx = x2 - x1, dy = y2 - y1;
            const lenSq = dx * dx + dy * dy;
            if (lenSq === 0) return Math.hypot(px - x1, py - y1);
            const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
            return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
        }

        function distToRelation(px, py, g) {
            if (g.mode === 'orthogonal' && g.points && g.points.length >= 2) {
                let minDist = Infinity;
                for (let i = 0; i < g.points.length - 1; i++) {
                    const d = distToSegment(px, py, g.points[i].x, g.points[i].y, g.points[i + 1].x, g.points[i + 1].y);
                    if (d < minDist) minDist = d;
                }
                return minDist;
            }
            return distToCubicBezier(px, py, g);
        }

        function distToCubicBezier(px, py, g) {
            let minDist = Infinity;
            const steps = 24;
            for (let s = 0; s <= steps; s++) {
                const t = s / steps;
                const mt = 1 - t;
                const bx = mt * mt * mt * g.x1 + 3 * mt * mt * t * g.cx1 + 3 * mt * t * t * g.cx2 + t * t * t * g.x2;
                const by = mt * mt * mt * g.y1 + 3 * mt * mt * t * g.cy1 + 3 * mt * t * t * g.cy2 + t * t * t * g.y2;
                const d = Math.hypot(px - bx, py - by);
                if (d < minDist) minDist = d;
            }
            return minDist;
        }

        function findCustomRelationAt(worldX, worldY) {
            if (relationMode !== 'custom') return -1;
            ensureCustomRelations(erdData);
            const threshold = Math.max(8, 10 / scale);
            let bestIdx = -1;
            let bestDist = threshold;

            const laned = assignPairLanes(erdData.customRelations, r => r.fromTable, r => r.toTable);
            laned.forEach(({ item: rel, lane }, idx) => {
                const srcTable = erdData.tables.find(t => t.name === rel.fromTable);
                const dstTable = erdData.tables.find(t => t.name === rel.toTable);
                if (!srcTable || !dstTable || !srcTable.columns || !dstTable.columns) return;
                const srcIdx = srcTable.columns.findIndex(c => c.name === rel.fromColumn);
                const dstIdx = dstTable.columns.findIndex(c => c.name === rel.toColumn);
                if (srcIdx < 0 || dstIdx < 0) return;

                const g = buildCurveGeometry(srcTable, srcIdx, dstTable, dstIdx, ctx, true, lane);
                const d = distToRelation(worldX, worldY, g);
                if (d < bestDist) {
                    bestDist = d;
                    bestIdx = idx;
                }
            });
            return bestIdx;
        }

        function setRoutingMode(mode, persist = true) {
            routingMode = mode === 'orthogonal' ? 'orthogonal' : 'bezier';
            if (routingIconUse) routingIconUse.setAttribute('href', routingMode === 'orthogonal' ? '#ic-route-ortho' : '#ic-route-curve');
            if (routingLabel) routingLabel.textContent = routingMode === 'orthogonal' ? '직교선' : '곡선';
            if (btnRoutingToggle) btnRoutingToggle.classList.toggle('active-toggle', routingMode === 'orthogonal');
            if (persist) {
                try { localStorage.setItem(ROUTING_KEY, routingMode); } catch (e) { }
            }
            draw();
        }

        function loadRoutingPref() {
            let saved = 'bezier';
            try { saved = localStorage.getItem(ROUTING_KEY) || 'bezier'; } catch (e) { }
            setRoutingMode(saved, false);
        }

        function getActiveRelationCount() {
            if (relationMode === 'custom') {
                ensureCustomRelations(erdData);
                return erdData.customRelations.length;
            }
            if (relationMode === 'id') {
                return extractIdRelations(erdData.tables).length;
            }
            let cnt = 0;
            erdData.tables.forEach(t => {
                if (!t.columns) return;
                t.columns.forEach(c => {
                    if (c.type === 'FK' && c.refTable && erdData.tables.some(dst => dst.name === c.refTable)) cnt++;
                });
            });
            return cnt;
        }

        function getTablesBounds(targetCtx = ctx, includePlus = (relationMode === 'custom')) {
            const hasTables = erdData.tables && erdData.tables.length > 0;
            const hasZones = erdData.zones && erdData.zones.length > 0;
            if (!hasTables && !hasZones) return null;
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            (erdData.tables || []).forEach(t => {
                const x = t.x || 0;
                const y = t.y || 0;
                const w = getTableWidth(t, targetCtx, includePlus);
                const h = getTableHeight(t);
                if (x < minX) minX = x;
                if (y < minY) minY = y;
                if (x + w > maxX) maxX = x + w;
                if (y + h > maxY) maxY = y + h;
            });
            (erdData.zones || []).forEach(z => {
                if (z.x < minX) minX = z.x;
                if (z.y < minY) minY = z.y;
                if (z.x + z.w > maxX) maxX = z.x + z.w;
                if (z.y + z.h > maxY) maxY = z.y + z.h;
            });
            return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
        }

        function fitToScreen() {
            const bounds = getTablesBounds();
            if (!bounds || canvasContainer.clientWidth === 0 || canvasContainer.clientHeight === 0) {
                panX = 0;
                panY = 0;
                scale = 1;
                updateZoomLabel();
                draw();
                return;
            }
            const padding = 56;
            const availW = Math.max(canvasContainer.clientWidth - padding * 2, 100);
            const availH = Math.max(canvasContainer.clientHeight - padding * 2, 100);
            const targetScale = Math.min(availW / Math.max(bounds.width, 1), availH / Math.max(bounds.height, 1), 1.25);
            scale = Math.min(Math.max(targetScale, 0.3), 2.5);
            panX = (canvasContainer.clientWidth - bounds.width * scale) / 2 - bounds.minX * scale;
            panY = (canvasContainer.clientHeight - bounds.height * scale) / 2 - bounds.minY * scale + 24;
            updateZoomLabel();
            draw();
        }

        function focusOnTable(table) {
            if (!table) return;
            const w = getTableWidth(table);
            const h = getTableHeight(table);
            panX = canvasContainer.clientWidth / 2 - ((table.x || 0) + w / 2) * scale;
            panY = canvasContainer.clientHeight / 2 - ((table.y || 0) + h / 2) * scale;
            selectSingleTable(table);
            draw();
            renderInspector();
        }

        function getRelatedTableNames(focusTable) {
            if (!focusTable) return null;
            const related = new Set([focusTable.name]);

            if (relationMode === 'custom') {
                ensureCustomRelations(erdData);
                erdData.customRelations.forEach(rel => {
                    if (rel.fromTable === focusTable.name) related.add(rel.toTable);
                    if (rel.toTable === focusTable.name) related.add(rel.fromTable);
                });
                return related;
            }

            if (relationMode === 'id') {
                const focusIds = new Set();
                if (focusTable.columns) {
                    focusTable.columns.forEach(col => {
                        if (isIdFieldName(col.name)) focusIds.add(col.name.trim().toUpperCase());
                    });
                }
                if (focusIds.size > 0) {
                    erdData.tables.forEach(t => {
                        if (t === focusTable || !t.columns) return;
                        if (t.columns.some(col => isIdFieldName(col.name) && focusIds.has(col.name.trim().toUpperCase()))) {
                            related.add(t.name);
                        }
                    });
                }
                return related;
            }

            if (focusTable.columns) {
                focusTable.columns.forEach(col => {
                    if (col.type === 'FK' && col.refTable) related.add(col.refTable);
                });
            }
            erdData.tables.forEach(t => {
                if (!t.columns) return;
                if (t.columns.some(col => col.type === 'FK' && col.refTable === focusTable.name)) {
                    related.add(t.name);
                }
            });
            return related;
        }

        function getRelatedTablesOrdered(focusTable) {
            if (!focusTable) return [];
            const relatedNames = getRelatedTableNames(focusTable);
            if (!relatedNames) return [];
            const others = erdData.tables
                .filter(t => t !== focusTable && relatedNames.has(t.name))
                .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
            return [focusTable, ...others];
        }

        function getRelationGroupKey(focusTable) {
            if (!focusTable) return '';
            const relatedNames = getRelatedTableNames(focusTable);
            if (!relatedNames || relatedNames.size === 0) return '';
            return Array.from(relatedNames)
                .map(s => String(s || '').trim())
                .filter(Boolean)
                .sort((a, b) => a.localeCompare(b))
                .join('|');
        }

        function getRelationMemo(focusTable) {
            const key = getRelationGroupKey(focusTable);
            if (!key || !erdData.relationMemos || typeof erdData.relationMemos !== 'object') return '';
            return typeof erdData.relationMemos[key] === 'string' ? erdData.relationMemos[key] : '';
        }

        function setRelationMemo(focusTable, text) {
            const key = getRelationGroupKey(focusTable);
            if (!key) return;
            if (!erdData.relationMemos || typeof erdData.relationMemos !== 'object') {
                erdData.relationMemos = {};
            }
            const singleLine = String(text ?? '').replace(/[\r\n]+/g, ' ');
            if (singleLine.trim() === '') {
                delete erdData.relationMemos[key];
            } else {
                erdData.relationMemos[key] = singleLine;
            }
            saveToStorage();
        }

        function renderRelationMemoBar() {
            if (!selectedTable) {
                relationMemoBar.classList.remove('open');
                relationMemoInput.value = '';
                relationMemoInput.removeAttribute('data-rel-key');
                return;
            }
            const relatedTables = getRelatedTablesOrdered(selectedTable);
            const relKey = getRelationGroupKey(selectedTable);
            relationMemoBadge.textContent = `${relatedTables.length}개 · ${relationMode.toUpperCase()}`;
            relationMemoMeta.title = `연관 테이블 (${relatedTables.length}개): ${relatedTables.map(t => getDisplayLabel(t)).join(', ')}`;

            const prevKey = relationMemoInput.getAttribute('data-rel-key') || '';
            const nextVal = getRelationMemo(selectedTable);
            if (prevKey !== relKey || document.activeElement !== relationMemoInput) {
                relationMemoInput.value = nextVal;
                relationMemoInput.setAttribute('data-rel-key', relKey);
            }
            relationMemoBar.classList.add('open');
        }

        function truncateText(targetCtx, text, maxWidth) {
            if (targetCtx.measureText(text).width <= maxWidth) return text;
            let trimmed = text;
            while (trimmed.length > 1 && targetCtx.measureText(trimmed + '…').width > maxWidth) {
                trimmed = trimmed.slice(0, -1);
            }
            return trimmed + '…';
        }

        function updateZoomLabel() {
            zoomLevelLabel.textContent = Math.round(scale * 100) + '%';
        }

        function zoomBy(factor) {
            applyZoomAt(canvasContainer.clientWidth / 2, canvasContainer.clientHeight / 2, scale * factor);
        }

        function resetZoom() {
            applyZoomAt(canvasContainer.clientWidth / 2, canvasContainer.clientHeight / 2, 1);
        }

        function applyZoomAt(sx, sy, targetScale) {
            const newScale = Math.min(Math.max(targetScale, 0.3), 2.5);
            panX = sx - (sx - panX) * (newScale / scale);
            panY = sy - (sy - panY) * (newScale / scale);
            scale = newScale;
            updateZoomLabel();
            draw();
        }

        function drawZones(targetCtx = ctx, isExport = false) {
            if (!Array.isArray(erdData.zones) || erdData.zones.length === 0) return;
            erdData.zones.forEach(z => {
                const color = z.color || '#2563eb';
                const isSel = !isExport && selectedZone === z;
                const bg = isDarkMode ? deriveDarkTintBg(color, 0.22) : derivePastelBg(color, 0.88);
                const rgb = parseHexRgb(bg);
                const fillRgba = rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isDarkMode ? 0.55 : 0.62})` : bg;

                targetCtx.save();
                targetCtx.fillStyle = fillRgba;
                roundRect(targetCtx, z.x, z.y, z.w, z.h, 12, true, false);

                targetCtx.strokeStyle = isSel ? (isDarkMode ? '#38bdf8' : '#2563eb') : color;
                targetCtx.lineWidth = isSel ? 2.4 : 1.7;
                targetCtx.setLineDash([7, 4]);
                roundRect(targetCtx, z.x, z.y, z.w, z.h, 12, false, true);
                targetCtx.setLineDash([]);

                // 상단 타이틀 배지 + 설명
                const title = (z.title || '영역').trim();
                const desc = (z.desc || '').trim();
                targetCtx.font = 'bold 12.5px "Malgun Gothic", sans-serif';
                const titleW = Math.min(z.w - 28, Math.max(54, targetCtx.measureText(title).width + 20));
                targetCtx.fillStyle = color;
                roundRect(targetCtx, z.x + 12, z.y + 10, titleW, 24, 6, true, false);
                targetCtx.fillStyle = getContrastText(color);
                targetCtx.textBaseline = 'middle';
                targetCtx.fillText(truncateText(targetCtx, title, titleW - 14), z.x + 20, z.y + 22);

                if (desc) {
                    targetCtx.font = '11.5px "Malgun Gothic", sans-serif';
                    targetCtx.fillStyle = isDarkMode ? '#cbd5e1' : '#475569';
                    const descX = z.x + 12 + titleW + 10;
                    const maxDescW = z.w - (descX - z.x) - 38;
                    if (maxDescW > 50) {
                        targetCtx.fillText(truncateText(targetCtx, desc, maxDescW), descX, z.y + 22);
                    } else {
                        targetCtx.fillText(truncateText(targetCtx, desc, z.w - 44), z.x + 14, z.y + 44);
                    }
                }

                // 호버 또는 선택 시 우측 상단 삭제 버튼 (7_minisheets와 동일 스타일/위치)
                if (!isExport && (isSel || hoveredZoneId === z.id || hoveredZoneDelId === z.id)) {
                    const dr = getZoneDeleteButtonRect(z);
                    const isDelHover = hoveredZoneDelId === z.id;
                    targetCtx.save();
                    targetCtx.globalAlpha = isDelHover ? 1 : 0.85;
                    if (isDelHover) {
                        targetCtx.fillStyle = isDarkMode ? 'rgba(239, 68, 68, 0.24)' : '#fee2e2';
                        roundRect(targetCtx, dr.x, dr.y, dr.w, dr.h, 5, true, false);
                    }
                    const cx = dr.x + dr.w / 2;
                    const cy = dr.y + dr.h / 2;
                    const arm = 4.2;
                    targetCtx.strokeStyle = isDelHover
                        ? (isDarkMode ? '#f87171' : '#dc2626')
                        : (isDarkMode ? '#94a3b8' : '#64748b');
                    targetCtx.lineWidth = 1.8;
                    targetCtx.lineCap = 'round';
                    targetCtx.beginPath();
                    targetCtx.moveTo(cx - arm, cy - arm);
                    targetCtx.lineTo(cx + arm, cy + arm);
                    targetCtx.moveTo(cx + arm, cy - arm);
                    targetCtx.lineTo(cx - arm, cy + arm);
                    targetCtx.stroke();
                    targetCtx.restore();
                }

                // 선택 시 우하단 리사이즈 핸들
                if (isSel) {
                    const hx = z.x + z.w - 12;
                    const hy = z.y + z.h - 12;
                    targetCtx.fillStyle = isDarkMode ? '#38bdf8' : '#2563eb';
                    roundRect(targetCtx, hx, hy, 10, 10, 2, true, false);
                    targetCtx.strokeStyle = '#ffffff';
                    targetCtx.lineWidth = 1.2;
                    roundRect(targetCtx, hx, hy, 10, 10, 2, false, true);
                }
                targetCtx.restore();
            });
        }

        function drawMarquee(targetCtx = ctx) {
            if (!marqueeBox) return;
            const x = Math.min(marqueeBox.startX, marqueeBox.curX);
            const y = Math.min(marqueeBox.startY, marqueeBox.curY);
            const w = Math.abs(marqueeBox.curX - marqueeBox.startX);
            const h = Math.abs(marqueeBox.curY - marqueeBox.startY);
            if (w < 3 && h < 3) return;
            const r = Math.min(4 / scale, w / 2, h / 2);
            targetCtx.save();
            targetCtx.fillStyle = marqueeColors.fill;
            targetCtx.strokeStyle = marqueeColors.stroke;
            targetCtx.lineWidth = 1.5 / scale;
            targetCtx.setLineDash([5 / scale, 3 / scale]);
            roundRect(targetCtx, x, y, w, h, r, true, true);
            targetCtx.restore();
        }

        // 캔버스 렌더링 (라이트 / 다크 완벽 대응)
        function draw() {
            linkedKeyCache = null;
            updateFieldVisibilityUI();
            ctx.clearRect(0, 0, canvasContainer.clientWidth, canvasContainer.clientHeight);
            ctx.save();
            ctx.translate(panX, panY);
            ctx.scale(scale, scale);

            drawZones(ctx, false);
            const relatedNames = getRelatedTableNames(selectedTable);
            drawRelationships(ctx, selectedTable, false);
            erdData.tables.forEach(table => drawTable(table, ctx, selectedTable, relatedNames, false));
            drawLinkingPreview(ctx);
            drawMarquee(ctx);

            ctx.restore();
        }

        function drawLinkingPreview(targetCtx) {
            if (!linkingDrag) return;
            const { fromTable, fromIdx, curX, curY, hoverTarget } = linkingDrag;
            const srcW = getTableWidth(fromTable, targetCtx, true);
            const r = getFieldPlusButtonRect(fromTable, fromIdx, srcW);
            const sx = r.x + r.w / 2;
            const sy = r.y + r.h / 2;

            targetCtx.save();
            targetCtx.setLineDash([6, 4]);
            targetCtx.strokeStyle = hoverTarget ? '#10b981' : '#3b82f6';
            targetCtx.lineWidth = 2.4;

            let ex = curX, ey = curY;
            if (hoverTarget) {
                const g = buildCurveGeometry(fromTable, fromIdx, hoverTarget.table, hoverTarget.colIdx, targetCtx, true, 0);
                traceRelationPath(targetCtx, g);
                ex = g.x2;
                ey = g.y2;
            } else {
                const cp = Math.max(Math.abs(ex - sx) * 0.45, 40);
                const dir = ex >= sx ? 1 : -1;
                targetCtx.beginPath();
                targetCtx.moveTo(sx, sy);
                targetCtx.bezierCurveTo(sx + cp * dir, sy, ex - cp * dir, ey, ex, ey);
            }
            targetCtx.stroke();
            targetCtx.setLineDash([]);

            targetCtx.beginPath();
            targetCtx.arc(ex, ey, 4.5, 0, Math.PI * 2);
            targetCtx.fillStyle = hoverTarget ? '#10b981' : '#3b82f6';
            targetCtx.fill();
            targetCtx.restore();
        }

        function drawRelationships(targetCtx = ctx, focusTable = null, isExport = false) {
            if (relationMode === 'id') {
                drawIdRelationships(targetCtx, focusTable);
                return;
            }
            if (relationMode === 'custom') {
                drawCustomRelationships(targetCtx, focusTable, isExport);
                return;
            }

            const relations = [];
            erdData.tables.forEach(srcTable => {
                if (!srcTable.columns) return;
                srcTable.columns.forEach((col, srcIdx) => {
                    if (col.type === 'FK' && col.refTable) {
                        const targetTable = erdData.tables.find(t => t.name === col.refTable);
                        if (!targetTable) return;
                        const isHighlighted = !!(focusTable && (srcTable === focusTable || targetTable === focusTable));
                        relations.push({ srcTable, targetTable, col, srcIdx, isHighlighted });
                    }
                });
            });

            const laned = assignPairLanes(relations, r => r.srcTable.name, r => r.targetTable.name);
            const ordered = [
                ...laned.filter(x => !x.item.isHighlighted),
                ...laned.filter(x => x.item.isHighlighted)
            ];

            ordered.forEach(({ item: { srcTable, targetTable, col, srcIdx, isHighlighted }, lane }) => {
                const targetIdx = (targetTable.columns && col.refColumn)
                    ? targetTable.columns.findIndex(c => c.name === col.refColumn)
                    : -1;
                const g = buildCurveGeometry(srcTable, srcIdx, targetTable, targetIdx, targetCtx, false, lane);

                targetCtx.save();
                if (focusTable && !isHighlighted) targetCtx.globalAlpha = 0.18;

                traceRelationPath(targetCtx, g);
                targetCtx.strokeStyle = isHighlighted
                    ? (isDarkMode ? '#38bdf8' : '#2563eb')
                    : (isDarkMode ? '#94a3b8' : '#64748b');
                targetCtx.lineWidth = isHighlighted ? 2.5 : 1.7;
                targetCtx.stroke();

                targetCtx.beginPath();
                targetCtx.arc(g.x1 + (4 * g.dir1), g.y1, isHighlighted ? 4 : 3.4, 0, Math.PI * 2);
                targetCtx.fillStyle = isDarkMode ? '#fb923c' : '#ea580c';
                targetCtx.fill();

                targetCtx.beginPath();
                targetCtx.moveTo(g.x2, g.y2);
                targetCtx.lineTo(g.x2 + (9 * g.dir2), g.y2 - 5);
                targetCtx.lineTo(g.x2 + (9 * g.dir2), g.y2 + 5);
                targetCtx.closePath();
                targetCtx.fillStyle = isHighlighted
                    ? (isDarkMode ? '#38bdf8' : '#2563eb')
                    : (isDarkMode ? '#cbd5e1' : '#475569');
                targetCtx.fill();

                targetCtx.restore();
            });
        }

        function drawIdRelationships(targetCtx = ctx, focusTable = null) {
            const rawRels = extractIdRelations(erdData.tables);
            const relations = [];
            rawRels.forEach(rel => {
                const srcTable = erdData.tables.find(t => t.name === rel.fromTable);
                const dstTable = erdData.tables.find(t => t.name === rel.toTable);
                if (!srcTable || !dstTable) return;
                const srcIdx = srcTable.columns.findIndex(c => c.name === rel.fromColumn);
                const dstIdx = dstTable.columns.findIndex(c => c.name === rel.toColumn);
                if (srcIdx < 0 || dstIdx < 0) return;
                const isHighlighted = !!(focusTable && (srcTable === focusTable || dstTable === focusTable));
                relations.push({ srcTable, dstTable, srcIdx, dstIdx, isHighlighted });
            });

            const laned = assignPairLanes(relations, r => r.srcTable.name, r => r.dstTable.name);
            const ordered = [
                ...laned.filter(x => !x.item.isHighlighted),
                ...laned.filter(x => x.item.isHighlighted)
            ];

            ordered.forEach(({ item: { srcTable, dstTable, srcIdx, dstIdx, isHighlighted }, lane }) => {
                const g = buildCurveGeometry(srcTable, srcIdx, dstTable, dstIdx, targetCtx, false, lane);

                targetCtx.save();
                targetCtx.globalAlpha = focusTable ? (isHighlighted ? 1 : 0.14) : 0.7;
                targetCtx.setLineDash(isHighlighted ? [6, 3] : [5, 4]);
                traceRelationPath(targetCtx, g);
                targetCtx.strokeStyle = isHighlighted
                    ? (isDarkMode ? '#38bdf8' : '#2563eb')
                    : (isDarkMode ? '#c084fc' : '#7c3aed');
                targetCtx.lineWidth = isHighlighted ? 2.5 : 1.7;
                targetCtx.stroke();
                targetCtx.setLineDash([]);

                const r = isHighlighted ? 4 : 3.2;
                targetCtx.fillStyle = isHighlighted
                    ? (isDarkMode ? '#38bdf8' : '#2563eb')
                    : (isDarkMode ? '#c084fc' : '#7c3aed');
                targetCtx.beginPath();
                targetCtx.arc(g.x1 + (4 * g.dir1), g.y1, r, 0, Math.PI * 2);
                targetCtx.fill();
                targetCtx.beginPath();
                targetCtx.arc(g.x2 + (4 * g.dir2), g.y2, r, 0, Math.PI * 2);
                targetCtx.fill();

                targetCtx.restore();
            });
        }

        function drawCustomRelationships(targetCtx = ctx, focusTable = null, isExport = false) {
            ensureCustomRelations(erdData);
            const includePlus = !isExport && relationMode === 'custom';
            const relations = [];

            erdData.customRelations.forEach((rel, idx) => {
                const srcTable = erdData.tables.find(t => t.name === rel.fromTable);
                const dstTable = erdData.tables.find(t => t.name === rel.toTable);
                if (!srcTable || !dstTable || !srcTable.columns || !dstTable.columns) return;
                const srcIdx = srcTable.columns.findIndex(c => c.name === rel.fromColumn);
                const dstIdx = dstTable.columns.findIndex(c => c.name === rel.toColumn);
                if (srcIdx < 0 || dstIdx < 0) return;
                const isHovered = !isExport && idx === hoveredCustomRelIdx;
                const isHighlighted = isHovered || !!(focusTable && (srcTable === focusTable || dstTable === focusTable));
                relations.push({ idx, srcTable, dstTable, srcIdx, dstIdx, isHovered, isHighlighted });
            });

            const laned = assignPairLanes(relations, r => r.srcTable.name, r => r.dstTable.name);
            const ordered = [
                ...laned.filter(x => !x.item.isHighlighted),
                ...laned.filter(x => x.item.isHighlighted && !x.item.isHovered),
                ...laned.filter(x => x.item.isHovered)
            ];

            ordered.forEach(({ item: { srcTable, dstTable, srcIdx, dstIdx, isHovered, isHighlighted }, lane }) => {
                const g = buildCurveGeometry(srcTable, srcIdx, dstTable, dstIdx, targetCtx, includePlus, lane);

                targetCtx.save();
                if (focusTable && !isHighlighted) targetCtx.globalAlpha = 0.18;

                const strokeColor = isHovered
                    ? '#ef4444'
                    : (isHighlighted
                        ? (isDarkMode ? '#38bdf8' : '#2563eb')
                        : (isDarkMode ? '#34d399' : '#059669'));

                traceRelationPath(targetCtx, g);
                targetCtx.strokeStyle = strokeColor;
                targetCtx.lineWidth = isHovered ? 3.2 : (isHighlighted ? 2.5 : 1.9);
                targetCtx.stroke();

                // 무방향 대칭 원형 마커 (양 끝점 동일)
                const r = isHovered ? 4.4 : (isHighlighted ? 4 : 3.5);
                targetCtx.fillStyle = strokeColor;
                targetCtx.beginPath();
                targetCtx.arc(g.x1 + (4 * g.dir1), g.y1, r, 0, Math.PI * 2);
                targetCtx.fill();
                targetCtx.beginPath();
                targetCtx.arc(g.x2 + (4 * g.dir2), g.y2, r, 0, Math.PI * 2);
                targetCtx.fill();

                // 호버 시 중앙에 삭제(×) 배지 표시
                if (isHovered) {
                    targetCtx.beginPath();
                    targetCtx.arc(g.midX, g.midY, 9, 0, Math.PI * 2);
                    targetCtx.fillStyle = '#ef4444';
                    targetCtx.fill();
                    targetCtx.strokeStyle = '#ffffff';
                    targetCtx.lineWidth = 1.6;
                    targetCtx.stroke();

                    targetCtx.fillStyle = '#ffffff';
                    targetCtx.font = 'bold 12px sans-serif';
                    targetCtx.textAlign = 'center';
                    targetCtx.textBaseline = 'middle';
                    targetCtx.fillText('×', g.midX, g.midY + 0.5);
                }

                targetCtx.restore();
            });
        }

        function drawTable(table, targetCtx = ctx, focusTable = null, relatedNames = null, isExport = false) {
            const x = table.x || 0;
            const y = table.y || 0;
            const showPlus = !isExport && relationMode === 'custom';
            const width = getTableWidth(table, targetCtx, showPlus);
            const height = getTableHeight(table);
            const headerColor = table.headerColor || '#2563eb';
            const bodyBgColor = getTableBodyBg(headerColor);
            const headerTextColor = getContrastText(headerColor);
            const isSelected = (!isExport && selectedTables.has(table)) || focusTable === table;
            const isRelated = !!(relatedNames && relatedNames.has(table.name));
            const isDimmed = !!(focusTable && selectedTables.size <= 1 && !isRelated);

            targetCtx.save();
            if (isDimmed) targetCtx.globalAlpha = 0.28;

            targetCtx.save();
            targetCtx.shadowColor = isSelected
                ? (isDarkMode ? 'rgba(56, 189, 248, 0.35)' : 'rgba(37, 99, 235, 0.24)')
                : (isDarkMode ? 'rgba(0, 0, 0, 0.45)' : 'rgba(15, 23, 42, 0.10)');
            targetCtx.shadowBlur = isSelected ? 16 : 10;
            targetCtx.shadowOffsetX = 0;
            targetCtx.shadowOffsetY = 4;

            targetCtx.fillStyle = bodyBgColor;
            roundRect(targetCtx, x, y, width, height, 8, true, false);
            targetCtx.restore();

            targetCtx.fillStyle = headerColor;
            roundRectTop(targetCtx, x, y, width, HEADER_HEIGHT, 8);

            if (isSelected) {
                targetCtx.strokeStyle = isDarkMode ? '#38bdf8' : '#2563eb';
                targetCtx.lineWidth = 2.4;
            } else if (focusTable && isRelated) {
                targetCtx.strokeStyle = isDarkMode ? '#60a5fa' : '#3b82f6';
                targetCtx.lineWidth = 1.6;
            } else {
                targetCtx.strokeStyle = isDarkMode ? '#334155' : '#cbd5e1';
                targetCtx.lineWidth = 1.2;
            }
            roundRect(targetCtx, x, y, width, height, 8, false, true);

            targetCtx.fillStyle = headerTextColor;
            targetCtx.font = 'bold 13px "Malgun Gothic", sans-serif';
            targetCtx.textBaseline = 'middle';
            const titleText = truncateText(targetCtx, getDisplayLabel(table), width - 24);
            targetCtx.fillText(titleText, x + 12, y + HEADER_HEIGHT / 2);

            if (table.columns) {
                const visibleIdxs = getVisibleColIndexes(table);
                if (hideUnlinkedFields && table.columns.length > 0 && visibleIdxs.length === 0) {
                    targetCtx.fillStyle = '#94a3b8';
                    targetCtx.font = 'italic 11.5px "Malgun Gothic", sans-serif';
                    targetCtx.fillText('연결된 필드 없음', x + 14, y + HEADER_HEIGHT + 4 + ROW_HEIGHT / 2);
                }
                visibleIdxs.forEach((idx, row) => {
                    const col = table.columns[idx];
                    const rowY = y + HEADER_HEIGHT + (row * ROW_HEIGHT) + 4;
                    const textY = rowY + ROW_HEIGHT / 2;

                    // 드래그 직접 연결 시 대상 필드 행 하이라이트
                    const isDropTargetRow = !isExport && linkingDrag && linkingDrag.hoverTarget &&
                        linkingDrag.hoverTarget.table === table && linkingDrag.hoverTarget.colIdx === idx;
                    if (isDropTargetRow) {
                        targetCtx.save();
                        targetCtx.fillStyle = isDarkMode ? 'rgba(16, 185, 129, 0.28)' : 'rgba(16, 185, 129, 0.16)';
                        roundRect(targetCtx, x + 4, rowY + 1, width - 8, ROW_HEIGHT - 2, 5, true, false);
                        targetCtx.restore();
                    }

                    if (col.type === 'PK') {
                        targetCtx.fillStyle = isDarkMode ? 'rgba(251, 191, 36, 0.22)' : '#fef3c7';
                        roundRect(targetCtx, x + 8, textY - 8, 24, 16, 4, true, false);
                        targetCtx.fillStyle = isDarkMode ? '#fde68a' : '#b45309';
                        targetCtx.font = 'bold 10px Consolas, monospace';
                        targetCtx.fillText('PK', x + 14, textY + 0.5);
                    } else if (col.type === 'FK') {
                        targetCtx.fillStyle = isDarkMode ? 'rgba(251, 146, 60, 0.22)' : '#ffedd5';
                        roundRect(targetCtx, x + 8, textY - 8, 24, 16, 4, true, false);
                        targetCtx.fillStyle = isDarkMode ? '#fed7aa' : '#c2410c';
                        targetCtx.font = 'bold 10px Consolas, monospace';
                        targetCtx.fillText('FK', x + 14, textY + 0.5);
                    } else {
                        targetCtx.fillStyle = isDarkMode ? '#94a3b8' : '#94a3b8';
                        targetCtx.font = '12px Consolas, monospace';
                        targetCtx.fillText('•', x + 17, textY);
                    }

                    // 다크모드 시 밝은 계열 폰트 (#f8fafc / #e2e8f0) 적용
                    targetCtx.fillStyle = col.type === 'PK'
                        ? (isDarkMode ? '#f8fafc' : '#0f172a')
                        : (isDarkMode ? '#e2e8f0' : '#334155');
                    targetCtx.font = col.type === 'PK'
                        ? 'bold 12px Consolas, "Malgun Gothic", sans-serif'
                        : '12px Consolas, "Malgun Gothic", sans-serif';
                    const colText = truncateText(targetCtx, getDisplayLabel(col), width - 52 - (showPlus ? PLUS_BTN_AREA : 0));
                    targetCtx.fillText(colText, x + 40, textY);

                    if (showPlus) {
                        const r = getFieldPlusButtonRect(table, idx, width);
                        const linkedCount = getFieldCustomRelations(table.name, col.name).length;
                        const isHover = hoveredPlusBtn && hoveredPlusBtn.tableName === table.name && hoveredPlusBtn.colName === col.name;
                        const isSource = linkingDrag && linkingDrag.fromTable === table && linkingDrag.fromIdx === idx;

                        targetCtx.save();
                        targetCtx.fillStyle = (isHover || isSource)
                            ? '#2563eb'
                            : (linkedCount > 0
                                ? (isDarkMode ? 'rgba(16, 185, 129, 0.28)' : '#ecfdf5')
                                : (isDarkMode ? '#334155' : '#ffffff'));
                        targetCtx.strokeStyle = (isHover || isSource)
                            ? '#3b82f6'
                            : (linkedCount > 0 ? '#10b981' : (isDarkMode ? '#475569' : '#cbd5e1'));
                        targetCtx.lineWidth = 1.2;
                        roundRect(targetCtx, r.x, r.y, r.w, r.h, 4, true, true);

                        targetCtx.fillStyle = (isHover || isSource)
                            ? '#ffffff'
                            : (linkedCount > 0 ? (isDarkMode ? '#6ee7b7' : '#047857') : (isDarkMode ? '#e2e8f0' : '#475569'));
                        targetCtx.font = 'bold 13px Consolas, sans-serif';
                        targetCtx.textAlign = 'center';
                        targetCtx.textBaseline = 'middle';
                        targetCtx.fillText('+', r.x + r.w / 2, r.y + r.h / 2 + 0.5);
                        targetCtx.restore();
                    }
                });
            }

            targetCtx.restore();
        }

        function roundRect(targetCtx, x, y, width, height, radius, fill, stroke) {
            targetCtx.beginPath();
            targetCtx.moveTo(x + radius, y);
            targetCtx.lineTo(x + width - radius, y);
            targetCtx.quadraticCurveTo(x + width, y, x + width, y + radius);
            targetCtx.lineTo(x + width, y + height - radius);
            targetCtx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
            targetCtx.lineTo(x + radius, y + height);
            targetCtx.quadraticCurveTo(x, y + height, x, y + height - radius);
            targetCtx.lineTo(x, y + radius);
            targetCtx.quadraticCurveTo(x, y, x + radius, y);
            targetCtx.closePath();
            if (fill) targetCtx.fill();
            if (stroke) targetCtx.stroke();
        }

        function roundRectTop(targetCtx, x, y, width, height, radius) {
            targetCtx.beginPath();
            targetCtx.moveTo(x + radius, y);
            targetCtx.lineTo(x + width - radius, y);
            targetCtx.quadraticCurveTo(x + width, y, x + width, y + radius);
            targetCtx.lineTo(x + width, y + height);
            targetCtx.lineTo(x, y + height);
            targetCtx.lineTo(x, y + radius);
            targetCtx.quadraticCurveTo(x, y, x + radius, y);
            targetCtx.closePath();
            targetCtx.fill();
        }

        // 우측 속성 및 문서 설정 패널 렌더링
        function renderInspector() {
            const syncSheetChrome = () => {
                sheetTabsUI.renderTabs();
                sheetTabsUI.syncMoveControls(selectedTables.size > 0 || Boolean(selectedZone));
            };
            syncSheetChrome();
            if (selectedTables.size > 1) {
                const selList = Array.from(selectedTables);
                selectionBadge.textContent = `${selList.length}개 테이블 선택됨`;
                const sampleHex = (selList[0].headerColor || '#2563eb').toLowerCase();
                const safeHex = /^#[0-9a-f]{6}$/i.test(sampleHex) ? sampleHex : '#2563eb';
                const listHtml = selList.map(t => `
          <div class="list-row">
            <div class="list-row-main">
              <span class="color-dot" style="background:${escapeHtml(t.headerColor || '#2563eb')};"></span>
              <span class="list-row-name">${escapeHtml(getDisplayLabel(t))}</span>
            </div>
            <span class="list-row-meta">${t.columns ? t.columns.length : 0} cols</span>
          </div>`).join('');

                inspectorContent.innerHTML = `
          <div class="hint">
            현재 <b>${selList.length}개 테이블</b>이 다중 선택되었습니다.<br/>
            선택된 테이블 중 하나를 드래그해 한 번에 이동할 수 있습니다.
          </div>

          <div class="field">
            <label>선택 테이블 일괄 색상 변경</label>
            ${SPCommon.renderColorPalette({ colors: TABLE_PALETTE_30, dataAttr: 'data-bulk-color', inputId: 'insp-bulk-color', currentColor: safeHex })}
          </div>

          <button type="button" class="btn-add dashed" id="btn-insp-wrap-zone">${iconSvg('ic-node-zone', 'icon-sm')}선택 테이블로 영역 감싸기</button>

          <div class="field">
            <label>선택된 테이블 (${selList.length}개)</label>
            <div class="list-box">${listHtml}</div>
          </div>

          <button type="button" id="btn-insp-clear-sel">문서 정보 및 전체 요약 보기</button>
          <button type="button" class="danger" id="btn-insp-del-multi">${iconSvg('ic-delete', 'icon-sm')}선택 테이블 ${selList.length}개 삭제</button>
        `;

                let bulkColorPushed = false;
                SPCommon.bindColorPalette({
                    container: inspectorContent,
                    dataAttr: 'data-bulk-color',
                    inputId: 'insp-bulk-color',
                    onInput: (c) => {
                        if (!bulkColorPushed) { pushHistory(); bulkColorPushed = true; }
                        selList.forEach(t => { t.headerColor = c; });
                        draw();
                    },
                    onChange: (c) => {
                        if (!bulkColorPushed) pushHistory();
                        bulkColorPushed = false;
                        selList.forEach(t => { t.headerColor = c; });
                        saveToStorage();
                        draw();
                        renderInspector();
                    }
                });
                document.getElementById('btn-insp-wrap-zone').addEventListener('click', addZone);
                document.getElementById('btn-insp-clear-sel').addEventListener('click', () => { clearSelection(); draw(); renderInspector(); });
                document.getElementById('btn-insp-del-multi').addEventListener('click', () => deleteTables(selList));
                renderRelationMemoBar();
                return;
            }

            if (selectedZone) {
                const zone = selectedZone;
                const safeHex = /^#[0-9a-f]{6}$/i.test(zone.color || '') ? zone.color.toLowerCase() : '#2563eb';
                const contained = getZoneContainedTables(zone);
                selectionBadge.textContent = '영역 박스 속성';

                inspectorContent.innerHTML = `
          <div class="field">
            <label for="insp-zone-title">제목</label>
            <input type="text" id="insp-zone-title" value="${escapeHtml(zone.title || '')}" placeholder="예: 회원 도메인, 주문/결제 영역" />
          </div>

          <div class="field">
            <label for="insp-zone-desc">메모</label>
            <textarea id="insp-zone-desc" rows="3" placeholder="이 영역에 포함된 테이블들의 역할과 업무 설명을 입력하세요...">${escapeHtml(zone.desc || '')}</textarea>
          </div>

          <div class="field">
            <label>영역 색상 (테두리·배경 자동 연동)</label>
            ${SPCommon.renderColorPalette({ colors: TABLE_PALETTE_30, dataAttr: 'data-zone-color', inputId: 'insp-zone-color', currentColor: safeHex })}
          </div>

          <div class="stat-box">
            <div>포함 테이블: <b>${contained.length}개</b></div>
            <div>크기: <b>${Math.round(zone.w)}×${Math.round(zone.h)}</b></div>
          </div>

          <div class="hint">
            영역 박스를 드래그하면 내부에 포함된 <b>${contained.length}개 테이블</b>이 함께 이동합니다.<br/>
            우측 하단 모서리 핸들을 드래그해 크기를 조절할 수 있습니다.
          </div>

          <button type="button" id="btn-insp-clear-sel">문서 정보 및 전체 요약 보기</button>
          <button type="button" class="danger" id="btn-insp-del-zone">${iconSvg('ic-delete', 'icon-sm')}영역 박스 삭제</button>
        `;

                let zoneTitlePushed = false;
                const zoneTitleInp = document.getElementById('insp-zone-title');
                zoneTitleInp.addEventListener('input', (e) => {
                    if (!zoneTitlePushed) { pushHistory(); zoneTitlePushed = true; }
                    zone.title = e.target.value;
                    saveToStorage();
                    draw();
                });
                zoneTitleInp.addEventListener('change', () => { zoneTitlePushed = false; });

                let zoneDescPushed = false;
                const zoneDescInp = document.getElementById('insp-zone-desc');
                zoneDescInp.addEventListener('input', (e) => {
                    if (!zoneDescPushed) { pushHistory(); zoneDescPushed = true; }
                    zone.desc = e.target.value;
                    saveToStorage();
                    draw();
                });
                zoneDescInp.addEventListener('change', () => { zoneDescPushed = false; });

                let zoneColorPushed = false;
                SPCommon.bindColorPalette({
                    container: inspectorContent,
                    dataAttr: 'data-zone-color',
                    inputId: 'insp-zone-color',
                    onInput: (c) => {
                        if (!zoneColorPushed) { pushHistory(); zoneColorPushed = true; }
                        zone.color = c;
                        draw();
                    },
                    onChange: (c) => {
                        if (!zoneColorPushed) pushHistory();
                        zoneColorPushed = false;
                        zone.color = c;
                        saveToStorage();
                        draw();
                    }
                });
                document.getElementById('btn-insp-clear-sel').addEventListener('click', () => { clearSelection(); draw(); renderInspector(); });
                document.getElementById('btn-insp-del-zone').addEventListener('click', () => deleteZone(zone));
                renderRelationMemoBar();
                return;
            }

            if (selectedTable) {
                const table = selectedTable;
                const colCount = table.columns ? table.columns.length : 0;
                const currentHex = (table.headerColor || '#2563eb').toLowerCase();
                const safeHex = /^#[0-9a-f]{6}$/i.test(currentHex) ? currentHex : '#2563eb';
                selectionBadge.textContent = '테이블 속성';

                const columnsHtml = (table.columns || []).map((col, colIdx) => {
                    const badgeClass = col.type === 'PK' ? 'pk' : (col.type === 'FK' ? 'fk' : 'col');
                    const badgeLabel = col.type === 'PK' ? 'PK' : (col.type === 'FK' ? 'FK' : 'COL');
                    const linkedCount = relationMode === 'custom' ? getFieldCustomRelations(table.name, col.name).length : 0;
                    const baseMeta = relationMode === 'custom'
                        ? (linkedCount > 0 ? `연결 ${linkedCount}` : '')
                        : (col.type === 'FK' && col.refTable ? `→ ${col.refTable}` : '');
                    let hideTag = '';
                    if (hideUnlinkedFields && !getLinkedFieldKeys().has(fieldLinkKey(table.name, col.name))) {
                        hideTag = isColumnHidden(table, colIdx) ? '숨김' : '미연결';
                    }
                    const metaText = [baseMeta, hideTag].filter(Boolean).join(' · ');

                    return `<div class="list-row">
                        <div class="list-row-main">
                            <span class="col-badge ${badgeClass}">${badgeLabel}</span>
                            <span class="list-row-name" title="${escapeHtml(col.name)}${col.comment ? ' (' + escapeHtml(col.comment) + ')' : ''}">${escapeHtml(getDisplayLabel(col))}</span>
                        </div>
                        ${metaText ? `<span class="list-row-meta">${escapeHtml(metaText)}</span>` : ''}
                    </div>`;
                }).join('');

                let customSectionHtml = '';
                if (relationMode === 'custom') {
                    const rels = getTableCustomRelations(table.name);
                    const relListHtml = rels.length === 0
                        ? '<div class="link-empty">연결된 커스텀 관계가 없습니다.<br/>필드 우측 <b>+</b> 에서 다른 필드로 드래그하세요.</div>'
                        : rels.map(({ rel, index }) => {
                            const isFrom = rel.fromTable === table.name;
                            const myCol = isFrom ? rel.fromColumn : rel.toColumn;
                            const otherTName = isFrom ? rel.toTable : rel.fromTable;
                            const otherCName = isFrom ? rel.toColumn : rel.fromColumn;
                            const otherT = erdData.tables.find(t => t.name === otherTName);
                            const otherC = otherT && otherT.columns ? otherT.columns.find(c => c.name === otherCName) : null;
                            const myColObj = table.columns ? table.columns.find(c => c.name === myCol) : null;
                            const leftLabel = myColObj ? getDisplayLabel(myColObj) : myCol;
                            const rightLabel = `${otherT ? getDisplayLabel(otherT) : otherTName}.${otherC ? getDisplayLabel(otherC) : otherCName}`;
                            return `<div class="list-row">
                                <span class="list-row-name" title="${escapeHtml(table.name)}.${escapeHtml(myCol)} — ${escapeHtml(otherTName)}.${escapeHtml(otherCName)}">${escapeHtml(leftLabel)}<span class="link-sep">—</span>${escapeHtml(rightLabel)}</span>
                                <button type="button" class="danger link-del-btn" data-del-custom="${index}">${iconSvg('ic-delete', 'icon-sm')}삭제</button>
                            </div>`;
                        }).join('');

                    customSectionHtml = `
          <div class="field">
            <label>CUSTOM 연결 목록 (${rels.length}건 · 무방향)</label>
            <div class="list-box">${relListHtml}</div>
          </div>`;
                }

                inspectorContent.innerHTML = `
          <div class="summary-card">
            <div class="summary-title">
              <span class="color-dot" id="insp-table-dot" style="background:${safeHex};"></span>
              <span>${escapeHtml(getDisplayLabel(table))}</span>
            </div>
            <div class="summary-sub">${escapeHtml(table.name)}${table.comment ? ` · ${escapeHtml(table.comment)}` : ''} (${colCount}개 컬럼)</div>
          </div>

          <div class="field">
            <label for="insp-table-memo">메모</label>
            <textarea id="insp-table-memo" rows="3" placeholder="테이블 역할, 배치 주기, 주의사항 등을 입력하세요...">${escapeHtml(table.memo || '')}</textarea>
          </div>

          <div class="field">
            <label>테이블 색상 (헤더·본문 자동 연동)</label>
            ${SPCommon.renderColorPalette({ colors: TABLE_PALETTE_30, dataAttr: 'data-insp-color', inputId: 'insp-table-color', currentColor: safeHex })}
          </div>

          ${customSectionHtml}

          <div class="field">
            <label>컬럼 목록 (${colCount}개)</label>
            <div class="list-box">${columnsHtml || '<div class="link-empty">컬럼이 없습니다.</div>'}</div>
          </div>

          <button type="button" id="btn-insp-clear-sel">문서 정보 및 전체 요약 보기</button>
          <button type="button" class="danger" id="btn-insp-del-table">${iconSvg('ic-delete', 'icon-sm')}테이블 삭제</button>
        `;

                let tableMemoPushed = false;
                const inspMemo = document.getElementById('insp-table-memo');
                inspMemo.addEventListener('input', (e) => {
                    if (!tableMemoPushed) { pushHistory(); tableMemoPushed = true; }
                    selectedTable.memo = e.target.value;
                    saveToStorage();
                });
                inspMemo.addEventListener('change', () => { tableMemoPushed = false; });

                let tableColorPushed = false;
                SPCommon.bindColorPalette({
                    container: inspectorContent,
                    dataAttr: 'data-insp-color',
                    inputId: 'insp-table-color',
                    onInput: (c) => {
                        if (!tableColorPushed) { pushHistory(); tableColorPushed = true; }
                        const dot = document.getElementById('insp-table-dot');
                        if (dot) dot.style.background = c;
                        selectedTable.headerColor = c;
                        draw();
                    },
                    onChange: (c) => {
                        if (!tableColorPushed) pushHistory();
                        tableColorPushed = false;
                        const dot = document.getElementById('insp-table-dot');
                        if (dot) dot.style.background = c;
                        selectedTable.headerColor = c;
                        saveToStorage();
                        draw();
                    }
                });

                inspectorContent.querySelectorAll('button[data-del-custom]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        removeCustomRelation(parseInt(btn.getAttribute('data-del-custom'), 10));
                    });
                });

                document.getElementById('btn-insp-clear-sel').addEventListener('click', () => {
                    clearSelection();
                    draw();
                    renderInspector();
                });

                document.getElementById('btn-insp-del-table').addEventListener('click', () => {
                    deleteTables([selectedTable]);
                });

            } else {
                selectionBadge.textContent = '문서 정보';
                const activeSheet = getActiveErdSheet(erdData);
                const totalSheets = (erdData.sheets || []).length;
                const totalTables = erdData.tables.length;
                const totalCols = erdData.tables.reduce((acc, t) => acc + (t.columns ? t.columns.length : 0), 0);
                const totalZones = (erdData.zones || []).length;
                const relCount = getActiveRelationCount();
                const modeLabel = relationMode.toUpperCase();

                const tableListHtml = erdData.tables.map((t, idx) => `
          <div class="list-row clickable" data-focus-table="${idx}">
            <div class="list-row-main">
              <span class="color-dot" style="background:${escapeHtml(t.headerColor || '#2563eb')};"></span>
              <span class="list-row-name" title="${escapeHtml(t.name)}">${escapeHtml(getDisplayLabel(t))}</span>
            </div>
            <span class="list-row-meta">${t.columns ? t.columns.length : 0} cols</span>
          </div>
        `).join('');

                inspectorContent.innerHTML = `
          <div class="field">
            <label>제목</label>
            <input type="text" id="insp-doc-title" value="${escapeHtml(erdData.title || '')}" placeholder="예: 회원·주문 ERD" />
          </div>

          <div class="field">
            <label>메모</label>
            <textarea id="insp-doc-desc" rows="2" placeholder="도메인 범위, 버전, 담당 업무 설명...">${escapeHtml(erdData.description || '')}</textarea>
          </div>

          <div class="field">
            <label for="insp-sheet-name">현재 시트 이름 (하단 탭 더블클릭 편집 가능)</label>
            <input type="text" id="insp-sheet-name" value="${escapeHtml((activeSheet && activeSheet.name) || '시트 1')}" placeholder="시트 이름 입력" maxlength="40" />
          </div>

          <div class="stat-box">
            <div>시트: <b>${totalSheets}개</b> · 테이블: <b>${totalTables}개</b></div>
            <div>컬럼: <b>${totalCols}개</b> · 영역: <b>${totalZones}개</b></div>
            <div>연결 (${modeLabel}): <b>${relCount}건</b></div>
          </div>

          <div class="field">
            <label>테이블 빠른 이동 (클릭 시 중앙 포커스)</label>
            <div class="list-box">${tableListHtml || '<div class="link-empty">표시할 테이블이 없습니다.</div>'}</div>
          </div>

          <div class="hint">
            <b>빠른 조작 팁</b><br/>
            • <b>멀티 시트</b>: 하단 <code>+</code> 시트 추가 · 탭 더블클릭 이름 변경 · 상단 콤보로 시트 간 이동<br/>
            • <b>실행취소</b>: <code>Ctrl+Z</code> / <code>Ctrl+Y</code>로 작업 되돌리기<br/>
            • <b>멀티 선택</b>: 빈 공간 드래그 또는 <code>Shift + 클릭</code>으로 여러 테이블 동시 이동<br/>
            • <b>영역 박스</b>: 상단 <b>영역 추가</b> 후 드래그 시 내부 테이블 일괄 이동<br/>
            • <b>CUSTOM 연결</b>: 필드 우측 <b>+</b> 에서 대상 필드로 드래그 연결 / 선 클릭 삭제
          </div>
        `;

                let docTitlePushed = false;
                const docTitleInp = document.getElementById('insp-doc-title');
                docTitleInp.addEventListener('input', (e) => {
                    if (!docTitlePushed) { pushHistory(); docTitlePushed = true; }
                    erdData.title = e.target.value;
                    saveToStorage();
                });
                docTitleInp.addEventListener('change', () => { docTitlePushed = false; });

                let docDescPushed = false;
                const docDescInp = document.getElementById('insp-doc-desc');
                docDescInp.addEventListener('input', (e) => {
                    if (!docDescPushed) { pushHistory(); docDescPushed = true; }
                    erdData.description = e.target.value;
                    saveToStorage();
                });
                docDescInp.addEventListener('change', () => { docDescPushed = false; });

                let sheetNamePushed = false;
                const sheetNameInp = document.getElementById('insp-sheet-name');
                sheetNameInp.addEventListener('input', (e) => {
                    if (!activeSheet) return;
                    if (!sheetNamePushed) { pushHistory(); sheetNamePushed = true; }
                    activeSheet.name = e.target.value;
                    sheetTabsUI.renderTabs();
                    sheetTabsUI.syncMoveControls(false);
                    saveToStorage();
                });
                sheetNameInp.addEventListener('change', (e) => {
                    sheetNamePushed = false;
                    if (activeSheet && !activeSheet.name.trim()) {
                        activeSheet.name = '시트';
                        e.target.value = activeSheet.name;
                        sheetTabsUI.renderTabs();
                        saveToStorage();
                    }
                });

                inspectorContent.querySelectorAll('[data-focus-table]').forEach(row => {
                    row.addEventListener('click', () => {
                        const idx = parseInt(row.getAttribute('data-focus-table'), 10);
                        if (erdData.tables[idx]) focusOnTable(erdData.tables[idx]);
                    });
                });
            }
            renderRelationMemoBar();
        }

        function addCustomRelation(fromTable, fromColumn, toTable, toColumn) {
            if (fromTable === toTable && fromColumn === toColumn) return false;
            ensureCustomRelations(erdData);
            const candidate = { fromTable, fromColumn, toTable, toColumn };
            if (erdData.customRelations.some(r => isSameUndirectedRel(r, candidate))) {
                showToast('이미 연결된 필드입니다.');
                return false;
            }
            pushHistory();
            erdData.customRelations.push(candidate);
            saveToStorage();
            draw();
            renderInspector();
            showToast(`${fromTable}.${fromColumn} — ${toTable}.${toColumn} 연결됨`);
            return true;
        }

        function removeCustomRelation(index) {
            ensureCustomRelations(erdData);
            if (index < 0 || index >= erdData.customRelations.length) return;
            pushHistory();
            erdData.customRelations.splice(index, 1);
            hoveredCustomRelIdx = -1;
            saveToStorage();
            draw();
            renderInspector();
            showToast('커스텀 연결이 삭제되었습니다.');
        }

        // 포인터(마우스/터치) 처리
        function handlePointerDown(sx, sy, opts = {}) {
            const worldPos = screenToWorld(sx, sy);
            const button = opts.button ?? 0;
            const shiftKey = Boolean(opts.shiftKey);
            const isTouch = Boolean(opts.isTouch);

            // 0) 우클릭 / 중클릭 / Pan 모드 / Space 누름 시 캔버스 팬
            if (button === 2 || button === 1 || isSpacePressed) {
                isPanning = true;
                panStartX = sx - panX;
                panStartY = sy - panY;
                canvas.style.cursor = 'grabbing';
                return;
            }

            // 1) CUSTOM 모드: 필드 우측 '+' 버튼에서 드래그 직접 연결 시작
            const plusHit = findFieldPlusButtonAt(worldPos.x, worldPos.y);
            if (plusHit) {
                selectSingleTable(plusHit.table);
                linkingDrag = {
                    fromTable: plusHit.table,
                    fromCol: plusHit.col,
                    fromIdx: plusHit.colIdx,
                    curX: worldPos.x,
                    curY: worldPos.y,
                    hoverTarget: null
                };
                hoveredCustomRelIdx = -1;
                canvas.style.cursor = 'crosshair';
                draw();
                renderInspector();
                return;
            }

            // 2) 테이블 히트 판정 (멀티 선택 + 동시 이동 지원)
            let hitTable = null;
            for (let i = erdData.tables.length - 1; i >= 0; i--) {
                const t = erdData.tables[i];
                const w = getTableWidth(t);
                const h = getTableHeight(t);
                if (worldPos.x >= t.x && worldPos.x <= t.x + w &&
                    worldPos.y >= t.y && worldPos.y <= t.y + h) {
                    hitTable = t;
                    break;
                }
            }

            if (hitTable) {
                selectedZone = null;
                if (shiftKey) {
                    if (selectedTables.has(hitTable)) selectedTables.delete(hitTable);
                    else selectedTables.add(hitTable);
                    syncPrimarySelection();
                    draw();
                    renderInspector();
                    return;
                }
                const wasInMulti = selectedTables.size > 1 && selectedTables.has(hitTable);
                if (!selectedTables.has(hitTable)) {
                    selectSingleTable(hitTable);
                }
                erdData.tables = erdData.tables.filter(t => t !== hitTable);
                erdData.tables.push(hitTable);
                const groupTables = Array.from(selectedTables);
                dragGroup = {
                    type: 'tables',
                    startWorldX: worldPos.x,
                    startWorldY: worldPos.y,
                    moved: false,
                    clickTarget: hitTable,
                    wasInMulti,
                    items: groupTables.map(t => ({ table: t, origX: t.x || 0, origY: t.y || 0 }))
                };
                hoveredCustomRelIdx = -1;
                draw();
                return;
            }

            // 3) CUSTOM 모드: 캔버스 위 CUSTOM 연결선 클릭 시 삭제
            if (relationMode === 'custom') {
                const relIdx = findCustomRelationAt(worldPos.x, worldPos.y);
                if (relIdx >= 0) {
                    removeCustomRelation(relIdx);
                    return;
                }
            }

            // 4) 영역 박스 우측 상단 삭제 버튼, 리사이즈 핸들 및 영역 본체 히트 판정
            const delZoneHit = findZoneDeleteButtonAt(worldPos.x, worldPos.y);
            if (delZoneHit) {
                deleteZone(delZoneHit);
                return;
            }

            if (selectedZone && isOnZoneResizeHandle(selectedZone, worldPos.x, worldPos.y)) {
                dragGroup = {
                    type: 'zone-resize',
                    startWorldX: worldPos.x,
                    startWorldY: worldPos.y,
                    moved: false,
                    zone: selectedZone,
                    origZone: { x: selectedZone.x, y: selectedZone.y, w: selectedZone.w, h: selectedZone.h }
                };
                canvas.style.cursor = 'nwse-resize';
                return;
            }

            const hitZone = findZoneAt(worldPos.x, worldPos.y);
            if (hitZone) {
                selectZone(hitZone);
                const contained = getZoneContainedTables(hitZone);
                dragGroup = {
                    type: 'zone',
                    startWorldX: worldPos.x,
                    startWorldY: worldPos.y,
                    moved: false,
                    zone: hitZone,
                    origZone: { x: hitZone.x, y: hitZone.y, w: hitZone.w, h: hitZone.h },
                    items: contained.map(t => ({ table: t, origX: t.x || 0, origY: t.y || 0 }))
                };
                canvas.style.cursor = 'move';
                draw();
                renderInspector();
                return;
            }

            // 5) 빈 캔버스: 터치는 팬, 데스크톱 좌클릭은 멀티 선택 사각 박스(Marquee)
            if (isTouch) {
                clearSelection();
                isPanning = true;
                panStartX = sx - panX;
                panStartY = sy - panY;
                draw();
                renderInspector();
                return;
            }

            if (!shiftKey) clearSelection();
            marqueeBox = {
                startX: worldPos.x,
                startY: worldPos.y,
                curX: worldPos.x,
                curY: worldPos.y,
                additive: shiftKey
            };
            draw();
            renderInspector();
        }

        function handlePointerMove(sx, sy) {
            const worldPos = screenToWorld(sx, sy);

            if (linkingDrag) {
                linkingDrag.curX = worldPos.x;
                linkingDrag.curY = worldPos.y;
                updateHoveredTableForHide(worldPos.x, worldPos.y);
                const hitField = findFieldRowAt(worldPos.x, worldPos.y);
                if (hitField && !(hitField.table === linkingDrag.fromTable && hitField.col === linkingDrag.fromCol)) {
                    linkingDrag.hoverTarget = hitField;
                } else {
                    linkingDrag.hoverTarget = null;
                }
                canvas.style.cursor = 'crosshair';
                draw();
                return;
            }

            if (dragGroup) {
                const dx = Math.round(worldPos.x - dragGroup.startWorldX);
                const dy = Math.round(worldPos.y - dragGroup.startWorldY);
                if (!dragGroup.moved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
                    pushHistory();
                    dragGroup.moved = true;
                }
                if (dragGroup.moved) {
                    if (dragGroup.type === 'tables') {
                        dragGroup.items.forEach(it => {
                            it.table.x = it.origX + dx;
                            it.table.y = it.origY + dy;
                        });
                    } else if (dragGroup.type === 'zone') {
                        dragGroup.zone.x = dragGroup.origZone.x + dx;
                        dragGroup.zone.y = dragGroup.origZone.y + dy;
                        dragGroup.items.forEach(it => {
                            it.table.x = it.origX + dx;
                            it.table.y = it.origY + dy;
                        });
                    } else if (dragGroup.type === 'zone-resize') {
                        dragGroup.zone.w = Math.max(180, dragGroup.origZone.w + dx);
                        dragGroup.zone.h = Math.max(120, dragGroup.origZone.h + dy);
                    }
                    draw();
                }
                return;
            }

            if (marqueeBox) {
                marqueeBox.curX = worldPos.x;
                marqueeBox.curY = worldPos.y;
                canvas.style.cursor = 'crosshair';
                draw();
                return;
            }

            if (isPanning) {
                panX = sx - panStartX;
                panY = sy - panStartY;
                draw();
                return;
            }

            if (isSpacePressed) {
                canvas.style.cursor = 'grab';
                return;
            }

            const overAnyTable = erdData.tables.some(t => {
                const w = getTableWidth(t);
                const h = getTableHeight(t);
                return worldPos.x >= t.x && worldPos.x <= t.x + w && worldPos.y >= t.y && worldPos.y <= t.y + h;
            });
            const nextDelZone = overAnyTable ? null : findZoneDeleteButtonAt(worldPos.x, worldPos.y);
            const nextHoverZone = overAnyTable ? null : (nextDelZone || findZoneAt(worldPos.x, worldPos.y));
            const nextZoneId = nextHoverZone ? nextHoverZone.id : null;
            const nextZoneDelId = nextDelZone ? nextDelZone.id : null;
            let zoneHoverChanged = false;
            if (nextZoneId !== hoveredZoneId || nextZoneDelId !== hoveredZoneDelId) {
                hoveredZoneId = nextZoneId;
                hoveredZoneDelId = nextZoneDelId;
                zoneHoverChanged = true;
            }

            if (relationMode === 'custom') {
                const hoverTableChanged = updateHoveredTableForHide(worldPos.x, worldPos.y);
                const plusHit = findFieldPlusButtonAt(worldPos.x, worldPos.y);
                const prevPlusKey = hoveredPlusBtn ? `${hoveredPlusBtn.tableName}.${hoveredPlusBtn.colName}` : '';
                const nextPlusKey = plusHit ? `${plusHit.table.name}.${plusHit.col.name}` : '';
                let needRedraw = hoverTableChanged || zoneHoverChanged;

                if (prevPlusKey !== nextPlusKey) {
                    hoveredPlusBtn = plusHit ? { tableName: plusHit.table.name, colName: plusHit.col.name } : null;
                    needRedraw = true;
                }

                let nextRelIdx = -1;
                if (!plusHit && !overAnyTable) {
                    nextRelIdx = findCustomRelationAt(worldPos.x, worldPos.y);
                }

                if (nextRelIdx !== hoveredCustomRelIdx) {
                    hoveredCustomRelIdx = nextRelIdx;
                    needRedraw = true;
                }

                const onResize = selectedZone && isOnZoneResizeHandle(selectedZone, worldPos.x, worldPos.y);
                canvas.style.cursor = plusHit ? 'crosshair' : ((nextRelIdx >= 0 || nextZoneDelId) ? 'pointer' : (onResize ? 'nwse-resize' : 'default'));
                if (needRedraw) draw();
            } else {
                const onResize = selectedZone && isOnZoneResizeHandle(selectedZone, worldPos.x, worldPos.y);
                canvas.style.cursor = nextZoneDelId ? 'pointer' : (onResize ? 'nwse-resize' : 'default');
                if (zoneHoverChanged) draw();
            }
        }

        function handlePointerUp() {
            if (linkingDrag) {
                const drag = linkingDrag;
                linkingDrag = null;
                canvas.style.cursor = isSpacePressed ? 'grab' : 'default';
                if (drag.hoverTarget) {
                    addCustomRelation(
                        drag.fromTable.name,
                        drag.fromCol.name,
                        drag.hoverTarget.table.name,
                        drag.hoverTarget.col.name
                    );
                } else {
                    draw();
                }
                return;
            }

            if (dragGroup) {
                const dg = dragGroup;
                dragGroup = null;
                if (dg.moved) {
                    saveToStorage();
                    if (dg.type === 'zone' || dg.type === 'zone-resize') renderInspector();
                } else if (dg.type === 'tables') {
                    if (dg.wasInMulti) selectSingleTable(dg.clickTarget);
                    draw();
                    renderInspector();
                }
            }

            if (marqueeBox) {
                const box = marqueeBox;
                marqueeBox = null;
                const x1 = Math.min(box.startX, box.curX);
                const y1 = Math.min(box.startY, box.curY);
                const x2 = Math.max(box.startX, box.curX);
                const y2 = Math.max(box.startY, box.curY);
                if (x2 - x1 > 4 || y2 - y1 > 4) {
                    if (!box.additive) selectedTables.clear();
                    selectedZone = null;
                    erdData.tables.forEach(t => {
                        const w = getTableWidth(t);
                        const h = getTableHeight(t);
                        const tx1 = t.x || 0, ty1 = t.y || 0, tx2 = tx1 + w, ty2 = ty1 + h;
                        if (tx1 <= x2 && tx2 >= x1 && ty1 <= y2 && ty2 >= y1) {
                            selectedTables.add(t);
                        }
                    });
                    syncPrimarySelection();
                }
                draw();
                renderInspector();
            }

            isPanning = false;
            canvas.style.cursor = isPanMode || isSpacePressed ? 'grab' : 'default';
        }

        // 자동 정렬
        function getOrderedTablesForLayout() {
            const tables = erdData.tables;
            const n = tables.length;
            const adj = Array.from({ length: n }, () => new Map());

            const addEdge = (i, j) => {
                if (i === j || i < 0 || j < 0) return;
                adj[i].set(j, (adj[i].get(j) || 0) + 1);
                adj[j].set(i, (adj[j].get(i) || 0) + 1);
            };

            const nameToIdx = new Map(tables.map((t, idx) => [t.name, idx]));
            if (relationMode === 'custom') {
                ensureCustomRelations(erdData);
                erdData.customRelations.forEach(rel => {
                    if (nameToIdx.has(rel.fromTable) && nameToIdx.has(rel.toTable)) {
                        addEdge(nameToIdx.get(rel.fromTable), nameToIdx.get(rel.toTable));
                    }
                });
            } else if (relationMode === 'id') {
                extractIdRelations(tables).forEach(rel => {
                    if (nameToIdx.has(rel.fromTable) && nameToIdx.has(rel.toTable)) {
                        addEdge(nameToIdx.get(rel.fromTable), nameToIdx.get(rel.toTable));
                    }
                });
            } else {
                tables.forEach((t, idx) => {
                    if (!t.columns) return;
                    t.columns.forEach(col => {
                        if (col.type === 'FK' && col.refTable && nameToIdx.has(col.refTable)) {
                            addEdge(idx, nameToIdx.get(col.refTable));
                        }
                    });
                });
            }

            const totalWeight = (idx) => {
                let sum = 0;
                adj[idx].forEach(w => { sum += w; });
                return sum;
            };

            const visited = new Array(n).fill(false);
            const components = [];
            for (let i = 0; i < n; i++) {
                if (visited[i]) continue;
                const comp = [];
                const queue = [i];
                visited[i] = true;
                while (queue.length > 0) {
                    const cur = queue.shift();
                    comp.push(cur);
                    adj[cur].forEach((_, next) => {
                        if (!visited[next]) {
                            visited[next] = true;
                            queue.push(next);
                        }
                    });
                }
                components.push(comp);
            }

            components.sort((a, b) => (b.length !== a.length ? b.length - a.length : a[0] - b[0]));

            const ordered = [];
            components.forEach(comp => {
                comp.sort((a, b) => totalWeight(b) - totalWeight(a) || a - b);
                const compVisited = new Set([comp[0]]);
                const queue = [comp[0]];
                while (queue.length > 0) {
                    const cur = queue.shift();
                    ordered.push(tables[cur]);
                    Array.from(adj[cur].entries())
                        .filter(([next]) => !compVisited.has(next))
                        .sort((a, b) => b[1] - a[1] || totalWeight(b[0]) - totalWeight(a[0]) || a[0] - b[0])
                        .forEach(([next]) => {
                            if (!compVisited.has(next)) {
                                compVisited.add(next);
                                queue.push(next);
                            }
                        });
                }
            });
            return ordered;
        }

        function autoLayout(recordHistory = true) {
            if (!erdData.tables || erdData.tables.length === 0) return;
            if (recordHistory) pushHistory();
            const orderedTables = getOrderedTablesForLayout();
            const cols = window.innerWidth <= 768 ? 2 : 3;
            const gapX = 68;
            const gapY = 54;
            const startX = 48;
            const startY = 100;

            const rows = Math.ceil(orderedTables.length / cols);
            const colWidths = new Array(cols).fill(MIN_TABLE_WIDTH);
            const rowHeights = new Array(rows).fill(0);

            orderedTables.forEach((t, idx) => {
                const c = idx % cols;
                const r = Math.floor(idx / cols);
                colWidths[c] = Math.max(colWidths[c], getTableWidth(t));
                rowHeights[r] = Math.max(rowHeights[r], getTableHeight(t));
            });

            const colOffsets = [startX];
            for (let c = 1; c < cols; c++) colOffsets[c] = colOffsets[c - 1] + colWidths[c - 1] + gapX;
            const rowOffsets = [startY];
            for (let r = 1; r < rows; r++) rowOffsets[r] = rowOffsets[r - 1] + rowHeights[r - 1] + gapY;

            orderedTables.forEach((t, idx) => {
                t.x = colOffsets[idx % cols];
                t.y = rowOffsets[Math.floor(idx / cols)];
            });

            saveToStorage();
            fitToScreen();
            showToast('연관 테이블 기준으로 자동 정렬되었습니다.');
        }

        function resetToDefaultData() {
            pushHistory();
            erdData = ensureWorkbook(JSON.parse(JSON.stringify(defaultData)));
            ensureCustomRelations(erdData);
            clearSelection();
            sheetTabsUI.closeDeleteModal();
            saveToStorage();
            fitToScreen();
            renderInspector();
            showToast('샘플 ERD 데이터로 초기화되었습니다.');
        }

        // 내보내기 (JSON / SVG / PNG)
        const triggerDownload = SPCommon.downloadBlob;

        function exportJSON() {
            ensureCustomRelations(erdData);
            const jsonStr = JSON.stringify(serializeWorkbook(), null, 2);
            saveToStorage();
            const base = sanitizeFilename(erdData.title);
            SPCommon.downloadText(`${base}_${new Date().toISOString().slice(0, 10)}.json`, jsonStr, 'application/json');
            showToast('JSON 파일로 저장되었습니다.');
        }

        function importJSONText(rawText) {
            try {
                const parsed = JSON.parse(rawText);
                if (!parsed || (!Array.isArray(parsed.sheets) && !Array.isArray(parsed.tables))) {
                    showToast('올바른 ERD JSON 형식이 아닙니다. ("tables" 또는 "sheets" 배열 필요)');
                    return;
                }
                ensureWorkbook(parsed);
                parsed.sheets.forEach(sh => {
                    sh.tables.forEach((t, idx) => {
                        if (typeof t.x !== 'number') t.x = 60 + (idx % 3) * 280;
                        if (typeof t.y !== 'number') t.y = 100 + Math.floor(idx / 3) * 220;
                        if (!t.headerColor) t.headerColor = TABLE_PALETTE_30[(10 + idx) % TABLE_PALETTE_30.length];
                    });
                });
                ensureCustomRelations(parsed);
                pushHistory();
                erdData = parsed;
                clearSelection();
                saveToStorage();
                fitToScreen();
                renderInspector();
                showToast(`ERD를 불러왔습니다. (시트 ${erdData.sheets.length}개 · 현재 시트 테이블 ${erdData.tables.length}개)`);
            } catch (err) {
                showToast('JSON 파일 파싱 오류: ' + err.message);
            }
        }

        function buildExportSVGString() {
            const bounds = getTablesBounds(ctx, false);
            if (!bounds) return null;

            const pad = 72;
            const titleStr = (erdData.title || '').trim();
            const descStr = (erdData.description || '').trim();
            const hasHeader = titleStr.length > 0 || descStr.length > 0;
            const headerH = hasHeader ? (26 + (titleStr ? 26 : 0) + (descStr ? 22 : 0) + 16) : 0;

            const totalW = Math.ceil(Math.max(460, bounds.width + pad * 2));
            const totalH = Math.ceil(bounds.height + pad * 2 + headerH);
            const ox = Math.round(-bounds.minX + pad);
            const oy = Math.round(-bounds.minY + pad + headerH);

            const bgFill = isDarkMode ? '#0f172a' : '#ffffff';
            const cardBg = isDarkMode ? '#1e293b' : '#f8fafc';
            const cardStroke = isDarkMode ? '#334155' : '#cbd5e1';
            const titleFill = isDarkMode ? '#f8fafc' : '#0f172a';
            const descFill = isDarkMode ? '#cbd5e1' : '#64748b';

            let headerXml = '';
            if (hasHeader) {
                headerXml += `<rect x="${pad}" y="20" width="${totalW - pad * 2}" height="${headerH - 14}" rx="10" fill="${cardBg}" stroke="${cardStroke}" stroke-width="1.4" />`;
                headerXml += `<rect x="${pad}" y="20" width="5" height="${headerH - 14}" rx="2" fill="#2563eb" />`;
                let cy = 46;
                if (titleStr) {
                    headerXml += `<text x="${pad + 16}" y="${cy}" font-family="Malgun Gothic, sans-serif" font-size="17" font-weight="800" fill="${titleFill}">${escapeXml(titleStr)}</text>`;
                    cy += 23;
                }
                if (descStr) {
                    headerXml += `<text x="${pad + 16}" y="${cy}" font-family="Malgun Gothic, sans-serif" font-size="12" fill="${descFill}">${escapeXml(descStr)}</text>`;
                }
            }

            let zonesXml = '';
            (erdData.zones || []).forEach(z => {
                const zx = z.x + ox;
                const zy = z.y + oy;
                const color = z.color || '#2563eb';
                const bg = isDarkMode ? deriveDarkTintBg(color, 0.22) : derivePastelBg(color, 0.88);
                const title = (z.title || '영역').trim();
                const desc = (z.desc || '').trim();
                const titleW = Math.min(z.w - 28, Math.max(54, title.length * 10 + 24));
                zonesXml += `<g>`;
                zonesXml += `<rect x="${zx}" y="${zy}" width="${z.w}" height="${z.h}" rx="12" fill="${bg}" fill-opacity="${isDarkMode ? '0.55' : '0.62'}" stroke="${color}" stroke-width="1.7" stroke-dasharray="7,4" />`;
                zonesXml += `<rect x="${zx + 12}" y="${zy + 10}" width="${titleW}" height="24" rx="6" fill="${color}" />`;
                zonesXml += `<text x="${zx + 20}" y="${zy + 26}" font-family="Malgun Gothic, sans-serif" font-size="12.5" font-weight="700" fill="${getContrastText(color)}">${escapeXml(title)}</text>`;
                if (desc) {
                    zonesXml += `<text x="${zx + 12 + titleW + 10}" y="${zy + 26}" font-family="Malgun Gothic, sans-serif" font-size="11.5" fill="${descFill}">${escapeXml(desc)}</text>`;
                }
                zonesXml += `</g>`;
            });

            let relXml = '';
            if (relationMode === 'fk') {
                const fkList = [];
                erdData.tables.forEach(srcTable => {
                    if (!srcTable.columns) return;
                    srcTable.columns.forEach((col, srcIdx) => {
                        if (col.type !== 'FK' || !col.refTable) return;
                        const dstTable = erdData.tables.find(t => t.name === col.refTable);
                        if (!dstTable) return;
                        fkList.push({ srcTable, dstTable, col, srcIdx });
                    });
                });
                assignPairLanes(fkList, r => r.srcTable.name, r => r.dstTable.name).forEach(({ item: { srcTable, dstTable, col, srcIdx }, lane }) => {
                    const dstIdx = (dstTable.columns && col.refColumn) ? dstTable.columns.findIndex(c => c.name === col.refColumn) : -1;
                    const g = buildCurveGeometry(srcTable, srcIdx, dstTable, dstIdx, ctx, false, lane);
                    const stroke = isDarkMode ? '#94a3b8' : '#64748b';
                    const arrowFill = isDarkMode ? '#cbd5e1' : '#475569';
                    const dotFill = isDarkMode ? '#fb923c' : '#ea580c';
                    relXml += `<path d="${buildRelationSvgD(g, ox, oy)}" fill="none" stroke="${stroke}" stroke-width="1.7" />`;
                    relXml += `<circle cx="${g.x1 + ox + 4 * g.dir1}" cy="${g.y1 + oy}" r="3.4" fill="${dotFill}" />`;
                    relXml += `<polygon points="${g.x2 + ox},${g.y2 + oy} ${g.x2 + ox + 9 * g.dir2},${g.y2 + oy - 5} ${g.x2 + ox + 9 * g.dir2},${g.y2 + oy + 5}" fill="${arrowFill}" />`;
                });
            } else if (relationMode === 'id') {
                const stroke = isDarkMode ? '#c084fc' : '#7c3aed';
                const idRels = extractIdRelations(erdData.tables);
                assignPairLanes(idRels, r => r.fromTable, r => r.toTable).forEach(({ item: rel, lane }) => {
                    const srcTable = erdData.tables.find(t => t.name === rel.fromTable);
                    const dstTable = erdData.tables.find(t => t.name === rel.toTable);
                    if (!srcTable || !dstTable) return;
                    const srcIdx = srcTable.columns.findIndex(c => c.name === rel.fromColumn);
                    const dstIdx = dstTable.columns.findIndex(c => c.name === rel.toColumn);
                    if (srcIdx < 0 || dstIdx < 0) return;
                    const g = buildCurveGeometry(srcTable, srcIdx, dstTable, dstIdx, ctx, false, lane);
                    relXml += `<path d="${buildRelationSvgD(g, ox, oy)}" fill="none" stroke="${stroke}" stroke-width="1.7" stroke-dasharray="5,4" opacity="0.75" />`;
                    relXml += `<circle cx="${g.x1 + ox + 4 * g.dir1}" cy="${g.y1 + oy}" r="3.2" fill="${stroke}" />`;
                    relXml += `<circle cx="${g.x2 + ox + 4 * g.dir2}" cy="${g.y2 + oy}" r="3.2" fill="${stroke}" />`;
                });
            } else {
                ensureCustomRelations(erdData);
                const stroke = isDarkMode ? '#34d399' : '#059669';
                assignPairLanes(erdData.customRelations, r => r.fromTable, r => r.toTable).forEach(({ item: rel, lane }) => {
                    const srcTable = erdData.tables.find(t => t.name === rel.fromTable);
                    const dstTable = erdData.tables.find(t => t.name === rel.toTable);
                    if (!srcTable || !dstTable || !srcTable.columns || !dstTable.columns) return;
                    const srcIdx = srcTable.columns.findIndex(c => c.name === rel.fromColumn);
                    const dstIdx = dstTable.columns.findIndex(c => c.name === rel.toColumn);
                    if (srcIdx < 0 || dstIdx < 0) return;
                    const g = buildCurveGeometry(srcTable, srcIdx, dstTable, dstIdx, ctx, false, lane);
                    relXml += `<path d="${buildRelationSvgD(g, ox, oy)}" fill="none" stroke="${stroke}" stroke-width="1.9" />`;
                    relXml += `<circle cx="${g.x1 + ox + 4 * g.dir1}" cy="${g.y1 + oy}" r="3.5" fill="${stroke}" />`;
                    relXml += `<circle cx="${g.x2 + ox + 4 * g.dir2}" cy="${g.y2 + oy}" r="3.5" fill="${stroke}" />`;
                });
            }

            let tablesXml = '';
            const borderStroke = isDarkMode ? '#334155' : '#cbd5e1';
            erdData.tables.forEach(t => {
                const tx = (t.x || 0) + ox;
                const ty = (t.y || 0) + oy;
                const w = getTableWidth(t, ctx, false);
                const h = getTableHeight(t);
                const hc = t.headerColor || '#2563eb';
                const bodyBg = getTableBodyBg(hc);
                const hTextColor = getContrastText(hc);
                const tTitle = getDisplayLabel(t);

                tablesXml += `<g>`;
                tablesXml += `<rect x="${tx}" y="${ty}" width="${w}" height="${h}" rx="8" fill="${bodyBg}" stroke="${borderStroke}" stroke-width="1.2" />`;
                tablesXml += `<path d="M ${tx + 8} ${ty} H ${tx + w - 8} Q ${tx + w} ${ty} ${tx + w} ${ty + 8} V ${ty + HEADER_HEIGHT} H ${tx} V ${ty + 8} Q ${tx} ${ty} ${tx + 8} ${ty} Z" fill="${hc}" />`;
                tablesXml += `<text x="${tx + 12}" y="${ty + HEADER_HEIGHT / 2 + 4.5}" font-family="Malgun Gothic, sans-serif" font-size="13" font-weight="700" fill="${hTextColor}">${escapeXml(tTitle)}</text>`;

                if (t.columns) {
                    const visibleIdxs = getVisibleColIndexes(t);
                    if (hideUnlinkedFields && t.columns.length > 0 && visibleIdxs.length === 0) {
                        tablesXml += `<text x="${tx + 14}" y="${ty + HEADER_HEIGHT + 4 + ROW_HEIGHT / 2 + 4}" font-family="Malgun Gothic, sans-serif" font-size="11.5" font-style="italic" fill="#94a3b8">연결된 필드 없음</text>`;
                    }
                    visibleIdxs.forEach((colIdx, row) => {
                        const col = t.columns[colIdx];
                        const rowY = ty + HEADER_HEIGHT + (row * ROW_HEIGHT) + 4;
                        const textY = rowY + ROW_HEIGHT / 2;
                        if (col.type === 'PK') {
                            const pBg = isDarkMode ? 'rgba(251,191,36,0.22)' : '#fef3c7';
                            const pFg = isDarkMode ? '#fde68a' : '#b45309';
                            tablesXml += `<rect x="${tx + 8}" y="${textY - 8}" width="24" height="16" rx="4" fill="${pBg}" />`;
                            tablesXml += `<text x="${tx + 20}" y="${textY + 3.5}" text-anchor="middle" font-family="Consolas, monospace" font-size="10" font-weight="700" fill="${pFg}">PK</text>`;
                        } else if (col.type === 'FK') {
                            const fBg = isDarkMode ? 'rgba(251,146,60,0.22)' : '#ffedd5';
                            const fFg = isDarkMode ? '#fed7aa' : '#c2410c';
                            tablesXml += `<rect x="${tx + 8}" y="${textY - 8}" width="24" height="16" rx="4" fill="${fBg}" />`;
                            tablesXml += `<text x="${tx + 20}" y="${textY + 3.5}" text-anchor="middle" font-family="Consolas, monospace" font-size="10" font-weight="700" fill="${fFg}">FK</text>`;
                        } else {
                            tablesXml += `<text x="${tx + 19}" y="${textY + 4}" text-anchor="middle" font-family="Consolas, monospace" font-size="12" fill="#94a3b8">•</text>`;
                        }
                        const colFill = col.type === 'PK'
                            ? (isDarkMode ? '#f8fafc' : '#0f172a')
                            : (isDarkMode ? '#e2e8f0' : '#334155');
                        const colWeight = col.type === 'PK' ? '700' : '400';
                        tablesXml += `<text x="${tx + 40}" y="${textY + 4}" font-family="Consolas, Malgun Gothic, sans-serif" font-size="12" font-weight="${colWeight}" fill="${colFill}">${escapeXml(getDisplayLabel(col))}</text>`;
                    });
                }
                tablesXml += `</g>`;
            });

            return {
                svg: `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">\n  <rect width="100%" height="100%" fill="${bgFill}" />\n  ${headerXml}\n  ${zonesXml}\n  ${relXml}\n  ${tablesXml}\n</svg>`,
                width: totalW,
                height: totalH
            };
        }

        function exportSVG() {
            const res = withExportLayout(buildExportSVGString);
            if (!res) {
                showToast('내보낼 테이블이 없습니다.');
                return;
            }
            const base = sanitizeFilename(erdData.title);
            triggerDownload(new Blob([res.svg], { type: 'image/svg+xml;charset=utf-8' }), `${base}.svg`);
            showToast('SVG 벡터 이미지로 저장되었습니다.');
        }

        function exportPNG() {
            withExportLayout(exportPNGBody);
        }

        function exportPNGBody() {
            const bounds = getTablesBounds(ctx, false);
            if (!bounds) {
                showToast('내보낼 테이블이 없습니다.');
                return;
            }
            const pad = 72;
            const titleStr = (erdData.title || '').trim();
            const descStr = (erdData.description || '').trim();
            const hasHeader = titleStr.length > 0 || descStr.length > 0;
            const headerH = hasHeader ? (26 + (titleStr ? 26 : 0) + (descStr ? 22 : 0) + 16) : 0;

            const exportScale = 2;
            const width = Math.ceil(Math.max(460, bounds.width + pad * 2));
            const height = Math.ceil(bounds.height + pad * 2 + headerH);

            const offCanvas = document.createElement('canvas');
            offCanvas.width = width * exportScale;
            offCanvas.height = height * exportScale;
            const offCtx = offCanvas.getContext('2d');
            offCtx.scale(exportScale, exportScale);

            offCtx.fillStyle = isDarkMode ? '#0f172a' : '#ffffff';
            offCtx.fillRect(0, 0, width, height);
            offCtx.strokeStyle = isDarkMode ? '#1e293b' : '#f1f5f9';
            offCtx.lineWidth = 1;
            for (let gx = 0; gx < width; gx += 20) {
                offCtx.beginPath(); offCtx.moveTo(gx, 0); offCtx.lineTo(gx, height); offCtx.stroke();
            }
            for (let gy = 0; gy < height; gy += 20) {
                offCtx.beginPath(); offCtx.moveTo(0, gy); offCtx.lineTo(width, gy); offCtx.stroke();
            }

            if (hasHeader) {
                offCtx.fillStyle = isDarkMode ? '#1e293b' : '#f8fafc';
                offCtx.strokeStyle = isDarkMode ? '#334155' : '#cbd5e1';
                offCtx.lineWidth = 1.4;
                roundRect(offCtx, pad, 20, width - pad * 2, headerH - 14, 10, true, true);
                offCtx.fillStyle = '#2563eb';
                roundRect(offCtx, pad, 20, 5, headerH - 14, 2, true, false);
                let cy = 44;
                if (titleStr) {
                    offCtx.fillStyle = isDarkMode ? '#f8fafc' : '#0f172a';
                    offCtx.font = 'bold 17px "Malgun Gothic", sans-serif';
                    offCtx.fillText(titleStr, pad + 16, cy);
                    cy += 23;
                }
                if (descStr) {
                    offCtx.fillStyle = isDarkMode ? '#cbd5e1' : '#64748b';
                    offCtx.font = '12px "Malgun Gothic", sans-serif';
                    offCtx.fillText(descStr, pad + 16, cy);
                }
            }

            offCtx.save();
            offCtx.translate(-bounds.minX + pad, -bounds.minY + pad + headerH);
            drawZones(offCtx, true);
            drawRelationships(offCtx, null, true);
            erdData.tables.forEach(table => drawTable(table, offCtx, null, null, true));
            offCtx.restore();

            const base = sanitizeFilename(erdData.title);
            if (offCanvas.toBlob) {
                offCanvas.toBlob((blob) => {
                    if (!blob) return;
                    triggerDownload(blob, `${base}.png`);
                    showToast('PNG 고해상도 이미지로 저장되었습니다.');
                }, 'image/png');
            } else {
                const a = document.createElement('a');
                a.href = offCanvas.toDataURL('image/png');
                a.download = `${base}.png`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                showToast('PNG 고해상도 이미지로 저장되었습니다.');
            }
        }

        // ==========================================
        // Oracle 9i SQL 생성기 & Orange 결과 파서
        // ==========================================
        function openOracleModal() {
            oracleModal.classList.add('open');
            setOracleModalStatus('');
            updateOracleSQL();
        }

        function closeOracleModal() {
            oracleModal.classList.remove('open');
        }

        function setOracleModalStatus(message, isError = false) {
            const el = document.getElementById('oracle-modal-status');
            el.textContent = message;
            el.className = isError ? 'modal-status error' : 'modal-status';
        }

        function updateOracleSQL() {
            const ownerRaw = document.getElementById('oracle-owner-input').value.trim().toUpperCase().replace(/'/g, '');
            const tablesRaw = document.getElementById('oracle-tables-input').value;
            const tableNames = tablesRaw
                .split(/[\s,;]+/)
                .map(s => s.trim().replace(/^['"]|['"]$/g, '').toUpperCase())
                .filter(Boolean);

            const uniqueTables = Array.from(new Set(tableNames));
            const inList = uniqueTables.length > 0
                ? uniqueTables.map(t => `      '${t}'`).join(',\n')
                : `      'TB_EXAMPLE'`;

            const pkOwnerFilter = ownerRaw ? `\n           AND UC.OWNER = '${ownerRaw}'` : '';
            const fkOwnerFilter = ownerRaw ? `\n           AND UC.OWNER = '${ownerRaw}'` : '';
            const mainOwnerFilter = ownerRaw ? `C.OWNER = '${ownerRaw}'\n  AND ` : '';

            const sql = `SELECT
    C.TABLE_NAME,
    REPLACE(REPLACE(NVL(TC.COMMENTS, ''), CHR(13), ' '), CHR(10), ' ') AS TABLE_COMMENT,
    C.COLUMN_NAME,
    REPLACE(REPLACE(NVL(CC.COMMENTS, ''), CHR(13), ' '), CHR(10), ' ') AS COLUMN_COMMENT,
    CASE
        WHEN FK.REF_TABLE IS NOT NULL THEN 'FK'
        WHEN PK.COLUMN_NAME IS NOT NULL THEN 'PK'
        ELSE 'COL'
    END AS COL_TYPE,
    NVL(FK.REF_TABLE, '') AS REF_TABLE,
    NVL(FK.REF_COLUMN, '') AS REF_COLUMN
FROM ALL_TAB_COLUMNS C,
     ALL_TAB_COMMENTS TC,
     ALL_COL_COMMENTS CC,
     (
         SELECT UC.OWNER, UC.TABLE_NAME, UCC.COLUMN_NAME
         FROM ALL_CONSTRAINTS UC, ALL_CONS_COLUMNS UCC
         WHERE UC.OWNER = UCC.OWNER
           AND UC.CONSTRAINT_NAME = UCC.CONSTRAINT_NAME
           AND UC.CONSTRAINT_TYPE = 'P'${pkOwnerFilter}
         GROUP BY UC.OWNER, UC.TABLE_NAME, UCC.COLUMN_NAME
     ) PK,
     (
         SELECT
             UC.OWNER,
             UC.TABLE_NAME,
             UCC.COLUMN_NAME,
             MAX(R_UCC.TABLE_NAME) AS REF_TABLE,
             MAX(R_UCC.COLUMN_NAME) AS REF_COLUMN
         FROM ALL_CONSTRAINTS UC,
              ALL_CONS_COLUMNS UCC,
              ALL_CONS_COLUMNS R_UCC
         WHERE UC.OWNER = UCC.OWNER
           AND UC.CONSTRAINT_NAME = UCC.CONSTRAINT_NAME
           AND UC.R_OWNER = R_UCC.OWNER
           AND UC.R_CONSTRAINT_NAME = R_UCC.CONSTRAINT_NAME
           AND UCC.POSITION = R_UCC.POSITION
           AND UC.CONSTRAINT_TYPE = 'R'${fkOwnerFilter}
         GROUP BY UC.OWNER, UC.TABLE_NAME, UCC.COLUMN_NAME
     ) FK
WHERE ${mainOwnerFilter}C.OWNER = TC.OWNER(+)
  AND C.TABLE_NAME = TC.TABLE_NAME(+)
  AND C.OWNER = CC.OWNER(+)
  AND C.TABLE_NAME = CC.TABLE_NAME(+)
  AND C.COLUMN_NAME = CC.COLUMN_NAME(+)
  AND C.OWNER = PK.OWNER(+)
  AND C.TABLE_NAME = PK.TABLE_NAME(+)
  AND C.COLUMN_NAME = PK.COLUMN_NAME(+)
  AND C.OWNER = FK.OWNER(+)
  AND C.TABLE_NAME = FK.TABLE_NAME(+)
  AND C.COLUMN_NAME = FK.COLUMN_NAME(+)
  AND C.TABLE_NAME IN (
${inList}
  )
ORDER BY C.OWNER, C.TABLE_NAME, C.COLUMN_ID;`;

            document.getElementById('oracle-sql-output').value = sql;
        }

        function copyOracleSQL() {
            const sqlArea = document.getElementById('oracle-sql-output');
            SPCommon.copyText(sqlArea.value, () => {
                setOracleModalStatus('✓ Oracle 9i SQL이 클립보드에 복사되었습니다. Orange에서 실행해 주세요.');
            });
        }

        function parseDelimitedLine(line, delimiter) {
            if (delimiter === '\t') {
                return line.split('\t').map(v => v.trim().replace(/^"(.*)"$/, '$1'));
            }
            const result = [];
            let cur = '';
            let inQuotes = false;
            for (let i = 0; i < line.length; i++) {
                const ch = line[i];
                if (ch === '"') {
                    if (inQuotes && line[i + 1] === '"') {
                        cur += '"';
                        i++;
                    } else {
                        inQuotes = !inQuotes;
                    }
                } else if (ch === delimiter && !inQuotes) {
                    result.push(cur.trim());
                    cur = '';
                } else {
                    cur += ch;
                }
            }
            result.push(cur.trim());
            return result;
        }

        function oracleResultToErdJson(rawText, inferFk = true) {
            const colors = ['#2563eb', '#16a34a', '#d97706', '#9333ea', '#0284c7', '#dc2626', '#0d9488', '#4f46e5'];
            const lines = rawText
                .replace(/\r\n/g, '\n')
                .replace(/\r/g, '\n')
                .split('\n')
                .filter(line => line.trim() !== '');

            if (lines.length === 0) return { tables: [], inferredCount: 0 };

            const delimiter = lines[0].includes('\t') ? '\t' : ',';
            const tableMap = new Map();

            lines.forEach((line, idx) => {
                let cols = parseDelimitedLine(line, delimiter);
                if (cols.length >= 8) {
                    const first = cols[0];
                    const secondUpper = (cols[1] || '').toUpperCase();
                    if (/^\d+$/.test(first) || first === '' || first === '#' || secondUpper === 'TABLE_NAME') {
                        cols = cols.slice(1);
                    }
                }

                const [tableName, tableComment, colName, colComment, colTypeRaw, refTable, refColumn] = cols;
                if (idx === 0 && (tableName || '').toUpperCase() === 'TABLE_NAME') return;
                if (!tableName || !colName) return;

                const colType = ['PK', 'FK', 'COL'].includes((colTypeRaw || '').toUpperCase())
                    ? colTypeRaw.toUpperCase()
                    : 'COL';

                if (!tableMap.has(tableName)) {
                    const tIdx = tableMap.size;
                    const tableObj = {
                        name: tableName,
                        memo: '',
                        x: 60 + (tIdx % 3) * 300,
                        y: 100 + Math.floor(tIdx / 3) * 260,
                        headerColor: colors[tIdx % colors.length],
                        columns: []
                    };
                    if (tableComment) tableObj.comment = tableComment;
                    tableMap.set(tableName, tableObj);
                }

                const colObj = { name: colName, type: colType };
                if (colComment) colObj.comment = colComment;
                if (colType === 'FK' && refTable) {
                    colObj.refTable = refTable;
                    if (refColumn) colObj.refColumn = refColumn;
                }
                tableMap.get(tableName).columns.push(colObj);
            });

            const tables = Array.from(tableMap.values());
            let inferredCount = 0;

            if (inferFk && tables.length > 1) {
                const ignoredGenericNames = new Set(['ID', 'SEQ', 'NO', 'IDX', 'CODE', 'CD', 'NUM', 'SN']);
                const pkOwnerMap = new Map();
                const pkCountMap = new Map();

                tables.forEach(t => {
                    const pkCols = t.columns.filter(c => c.type === 'PK');
                    pkCountMap.set(t.name, pkCols.length);
                    pkCols.forEach(c => {
                        if (ignoredGenericNames.has(c.name.toUpperCase())) return;
                        if (!pkOwnerMap.has(c.name)) pkOwnerMap.set(c.name, []);
                        pkOwnerMap.get(c.name).push(t.name);
                    });
                });

                tables.forEach(t => {
                    const myPkCount = pkCountMap.get(t.name) || 0;
                    t.columns.forEach(col => {
                        if (col.type === 'FK' && col.refTable) return;
                        const owners = (pkOwnerMap.get(col.name) || []).filter(owner => owner !== t.name);
                        if (owners.length === 0) return;

                        if (col.type === 'COL' && owners.length === 1) {
                            col.type = 'FK';
                            col.refTable = owners[0];
                            col.refColumn = col.name;
                            inferredCount++;
                        } else if (col.type === 'PK' && myPkCount > 1) {
                            const singlePkOwners = owners.filter(owner => pkCountMap.get(owner) === 1);
                            if (singlePkOwners.length === 1) {
                                col.type = 'FK';
                                col.refTable = singlePkOwners[0];
                                col.refColumn = col.name;
                                inferredCount++;
                            }
                        }
                    });
                });
            }

            return { tables, inferredCount };
        }

        function applyOracleImport() {
            const rawText = document.getElementById('oracle-result-input').value;
            if (!rawText.trim()) {
                setOracleModalStatus('✕ Orange에서 복사한 쿼리 결과를 먼저 붙여넣어 주세요.', true);
                return;
            }
            const inferFk = document.getElementById('oracle-infer-fk').checked;
            const shouldAutoLayout = document.getElementById('oracle-auto-layout').checked;
            const replaceAll = document.getElementById('oracle-replace-all').checked;
            const { tables, inferredCount } = oracleResultToErdJson(rawText, inferFk);

            if (tables.length === 0) {
                setOracleModalStatus('✕ 인식된 테이블이 없습니다. 1단계 SQL의 7개 컬럼 결과를 그대로 복사했는지 확인해 주세요.', true);
                return;
            }

            let addedCount = tables.length;
            let skippedCount = 0;

            if (replaceAll) {
                pushHistory();
                erdData.tables = tables;
                erdData.customRelations = [];
                erdData.zones = [];
                erdData.relationMemos = {};
                syncActiveSheetToWorkbook();
            } else {
                ensureCustomRelations(erdData);
                const existingNames = new Set(erdData.tables.map(t => String(t.name || '').trim().toUpperCase()));
                const newTables = [];
                tables.forEach(t => {
                    const key = String(t.name || '').trim().toUpperCase();
                    if (existingNames.has(key)) {
                        skippedCount++;
                    } else {
                        existingNames.add(key);
                        newTables.push(t);
                    }
                });
                addedCount = newTables.length;

                if (addedCount === 0) {
                    setOracleModalStatus(`이미 모든 테이블(${skippedCount}개)이 현재 ERD에 존재합니다. 새로 덮어쓰려면 '기존 ERD 비우고 새로 적용'을 체크하세요.`, false);
                    showToast(`이미 존재하는 테이블 ${skippedCount}개 유지 (신규 추가 없음)`);
                    return;
                }

                // 기존 테이블 우측 여백에 겹치지 않도록 배치
                const bounds = getTablesBounds(ctx, false);
                const baseX = bounds ? Math.round(bounds.maxX + 80) : 60;
                const baseY = bounds ? Math.round(bounds.minY) : 100;
                const existingLen = erdData.tables.length;
                newTables.forEach((t, idx) => {
                    const col = idx % 3;
                    const row = Math.floor(idx / 3);
                    t.x = baseX + col * 290;
                    t.y = baseY + row * 240;
                    t.headerColor = TABLE_PALETTE_30[(10 + existingLen + idx) % TABLE_PALETTE_30.length];
                });

                // 기존 테이블과 신규 테이블 간 동일 PK명 FK 추가 추론 (옵션 체크 시)
                if (inferFk) {
                    const pkMap = new Map();
                    erdData.tables.concat(newTables).forEach(t => {
                        (t.columns || []).forEach(c => {
                            if (c.type === 'PK' && !pkMap.has(c.name)) pkMap.set(c.name, { table: t.name, col: c.name });
                        });
                    });
                    newTables.forEach(t => {
                        (t.columns || []).forEach(c => {
                            if (c.type === 'COL' && pkMap.has(c.name)) {
                                const ref = pkMap.get(c.name);
                                if (ref.table !== t.name) {
                                    c.type = 'FK';
                                    c.refTable = ref.table;
                                    c.refColumn = ref.col;
                                }
                            }
                        });
                    });
                }

                pushHistory();
                erdData.tables.push(...newTables);
            }

            ensureCustomRelations(erdData);
            clearSelection();

            if (shouldAutoLayout) {
                autoLayout(false);
            } else {
                saveToStorage();
                fitToScreen();
            }
            renderInspector();
            closeOracleModal();
            const fkMsg = inferredCount > 0 ? ` · FK 자동 추론 ${inferredCount}건` : '';
            if (replaceAll) {
                showToast(`ERD 새로 적용됨 (테이블 ${addedCount}개${fkMsg})`);
            } else {
                const skipMsg = skippedCount > 0 ? ` (기존 ${skippedCount}개 유지)` : '';
                showToast(`신규 테이블 ${addedCount}개 추가됨${skipMsg}${fkMsg}`);
            }
        }

        // 이벤트 바인딩
        ['pointerdown', 'mousedown', 'touchstart', 'wheel'].forEach(ev => {
            relationMemoBar.addEventListener(ev, (e) => e.stopPropagation());
        });
        let relMemoPushed = false;
        relationMemoInput.addEventListener('input', (e) => {
            if (!selectedTable) return;
            if (!relMemoPushed) { pushHistory(); relMemoPushed = true; }
            setRelationMemo(selectedTable, e.target.value);
        });
        relationMemoInput.addEventListener('blur', () => { relMemoPushed = false; });
        relationMemoInput.addEventListener('change', () => { relMemoPushed = false; });
        relationMemoInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === 'Escape') {
                e.target.blur();
            }
        });

        canvas.addEventListener('contextmenu', (e) => e.preventDefault());

        canvas.addEventListener('mousedown', (e) => {
            const rect = canvas.getBoundingClientRect();
            handlePointerDown(e.clientX - rect.left, e.clientY - rect.top, {
                button: e.button,
                shiftKey: e.shiftKey
            });
        });

        canvas.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            handlePointerMove(e.clientX - rect.left, e.clientY - rect.top);
        });

        window.addEventListener('mouseup', () => {
            if (!dragGroup && !marqueeBox && !isPanning && !linkingDrag) return;
            handlePointerUp();
        });

        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const rect = canvas.getBoundingClientRect();
            applyZoomAt(e.clientX - rect.left, e.clientY - rect.top, scale * (e.deltaY < 0 ? 1.1 : 0.9));
        }, { passive: false });

        canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const rect = canvas.getBoundingClientRect();
            if (e.touches.length === 1) {
                const sx = e.touches[0].clientX - rect.left;
                const sy = e.touches[0].clientY - rect.top;
                lastTouchPos = { x: sx, y: sy };
                lastPinchDist = null;
                handlePointerDown(sx, sy, { button: 0, isTouch: true });
            } else if (e.touches.length === 2) {
                dragGroup = null;
                marqueeBox = null;
                linkingDrag = null;
                isPanning = false;
                lastPinchDist = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
            }
        }, { passive: false });

        canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const rect = canvas.getBoundingClientRect();
            if (e.touches.length === 1 && lastPinchDist === null) {
                const sx = e.touches[0].clientX - rect.left;
                const sy = e.touches[0].clientY - rect.top;
                lastTouchPos = { x: sx, y: sy };
                handlePointerMove(sx, sy);
            } else if (e.touches.length === 2 && lastPinchDist !== null) {
                const dist = Math.hypot(
                    e.touches[0].clientX - e.touches[1].clientX,
                    e.touches[0].clientY - e.touches[1].clientY
                );
                const midX = ((e.touches[0].clientX + e.touches[1].clientX) / 2) - rect.left;
                const midY = ((e.touches[0].clientY + e.touches[1].clientY) / 2) - rect.top;
                const zoomFactor = dist / lastPinchDist;
                lastPinchDist = dist;
                applyZoomAt(midX, midY, scale * zoomFactor);
            }
        }, { passive: false });

        canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            if (e.touches.length === 0) {
                if (lastPinchDist === null) handlePointerUp();
                lastPinchDist = null;
            }
        }, { passive: false });

        window.addEventListener('keydown', (e) => {
            const tag = document.activeElement ? document.activeElement.tagName : '';
            const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
            if (e.key === 'Escape') {
                if (sheetTabsUI.isDeleteModalOpen()) {
                    sheetTabsUI.closeDeleteModal();
                } else if (oracleModal.classList.contains('open')) {
                    closeOracleModal();
                } else if (linkingDrag) {
                    linkingDrag = null;
                    canvas.style.cursor = 'default';
                    draw();
                } else if (!isTyping && (selectedTables.size > 0 || selectedZone)) {
                    clearSelection();
                    draw();
                    renderInspector();
                }
                return;
            }
            if (isTyping) return;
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
            if (e.code === 'Space') {
                e.preventDefault();
                isSpacePressed = true;
                canvas.style.cursor = 'grab';
            } else if (e.key === 'Delete' || e.key === 'Backspace') {
                if (selectedTables.size > 0) {
                    e.preventDefault();
                    deleteTables(Array.from(selectedTables));
                } else if (selectedZone) {
                    e.preventDefault();
                    deleteZone(selectedZone);
                }
            }
        });

        window.addEventListener('keyup', (e) => {
            if (e.code === 'Space') {
                isSpacePressed = false;
                if (!isPanning) canvas.style.cursor = 'default';
            }
        });

        // 상단 툴바 & 모달 이벤트 연결
        document.getElementById('mode-btn-name').addEventListener('click', () => setDisplayMode('name'));
        document.getElementById('mode-btn-comment').addEventListener('click', () => setDisplayMode('comment'));
        document.getElementById('rel-btn-fk').addEventListener('click', () => setRelationMode('fk'));
        document.getElementById('rel-btn-id').addEventListener('click', () => setRelationMode('id'));
        document.getElementById('rel-btn-custom').addEventListener('click', () => setRelationMode('custom'));
        btnRoutingToggle.addEventListener('click', () => {
            setRoutingMode(routingMode === 'bezier' ? 'orthogonal' : 'bezier', true);
            showToast(routingMode === 'orthogonal' ? '연결선: 직교 꺾은선 모드' : '연결선: 부드러운 곡선 모드');
        });
        btnFieldVisibility.addEventListener('click', () => setHideUnlinkedFields(!hideUnlinkedFields, true));
        canvas.addEventListener('mouseleave', () => {
            if (hoveredTableName !== null || hoveredZoneId !== null || hoveredZoneDelId !== null) {
                hoveredTableName = null;
                hoveredZoneId = null;
                hoveredZoneDelId = null;
                draw();
            }
        });

        document.getElementById('btn-oracle').addEventListener('click', openOracleModal);
        document.getElementById('btn-add-zone').addEventListener('click', addZone);
        document.getElementById('btn-export-json').addEventListener('click', exportJSON);
        SPCommon.bindFileOpen({ btn: 'btn-import-json', input: 'file-input', onLoad: importJSONText });
        document.getElementById('btn-export-svg').addEventListener('click', exportSVG);
        document.getElementById('btn-export-png').addEventListener('click', exportPNG);

        if (btnUndo) btnUndo.addEventListener('click', undo);
        if (btnRedo) btnRedo.addEventListener('click', redo);
        document.getElementById('btn-zoom-out').addEventListener('click', () => zoomBy(1 / 1.15));
        zoomLevelLabel.addEventListener('click', resetZoom);
        document.getElementById('btn-zoom-in').addEventListener('click', () => zoomBy(1.15));
        document.getElementById('btn-fit').addEventListener('click', fitToScreen);
        SPCommon.bindInspectorToggle({
            collapseBreakpoint: 768,
            onToggle: () => setTimeout(resizeCanvas, 20)
        });
        SPCommon.bindConfirmReset({ btn: btnReset, labelEl: resetLabel, onConfirm: resetToDefaultData });

        oracleModal.addEventListener('click', (e) => {
            if (e.target === oracleModal) closeOracleModal();
        });
        document.getElementById('btn-close-oracle-modal').addEventListener('click', closeOracleModal);
        document.getElementById('btn-cancel-oracle').addEventListener('click', closeOracleModal);
        document.getElementById('btn-copy-oracle-sql').addEventListener('click', copyOracleSQL);
        document.getElementById('btn-apply-oracle').addEventListener('click', applyOracleImport);
        document.getElementById('oracle-owner-input').addEventListener('input', updateOracleSQL);
        document.getElementById('oracle-tables-input').addEventListener('input', updateOracleSQL);

        // 초기화
        function init() {
            loadTheme();
            loadFieldHidePref();
            loadRoutingPref();
            loadFromStorage();
            ensureCustomRelations(erdData);
            resizeCanvas();
            fitToScreen();
            renderInspector();
            updateHistoryButtons();
            window.addEventListener('resize', resizeCanvas);
        }

        init();
