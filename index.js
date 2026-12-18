/**
 * singlepage/index.html - IDE Activity Rail & Keep-Alive Multi-Tab Hub
 * - Offline file:// compatible (reads auto-generated ./common/apps.js, loads *.min.html)
 * - Unified Light/Dark theme sync (single localStorage key, default: dark)
 * - Keep-Alive iframe pool preserves state across tab switches
 */
const { $, escapeHtml, iconSvg, showToast, loadJson, saveJson, initTheme } = SPCommon;

const STATE_KEY = 'singlepage_hub_state_v1';

const apps = Array.isArray(window.SP_APPS) ? window.SP_APPS : [];
const appMap = new Map(apps.map(a => [a.id, a]));
const appOrder = new Map(apps.map((a, idx) => [a.id, typeof a.num === 'number' ? a.num : idx]));
const framePool = new Map(); // appId -> HTMLIFrameElement
const maximizedFrames = new Set(); // appId set currently maximized

function syncHubMaximize() {
    document.body.classList.toggle('hub-maximized', Boolean(hub.activeId && maximizedFrames.has(hub.activeId)));
}

function sortOpenTabs() {
    hub.openTabs.sort((a, b) => (appOrder.get(a) ?? 9999) - (appOrder.get(b) ?? 9999));
}

const railEl = $('activity-rail');
const railListEl = $('rail-list');
const railSearchEl = $('rail-search');
const railCountEl = $('rail-count');
const btnRailToggle = $('btn-rail-toggle');
const tabStripEl = $('tab-strip');
const activePathBadge = $('active-path-badge');
const btnReloadTab = $('btn-reload-tab');
const btnOpenExternal = $('btn-open-external');
const btnCloseOthers = $('btn-close-others');
const iframeStageEl = $('iframe-stage');

let hub = {
    railExpanded: false,
    openTabs: [],
    activeId: null,
    search: ''
};

function postThemeToFrame(frame, dark) {
    if (!frame || !frame.contentWindow) return;
    try {
        frame.contentWindow.postMessage({ type: 'sp-theme-sync', theme: dark ? 'dark' : 'light' }, '*');
    } catch (e) { }
}

function broadcastThemeToFrames(dark, excludeWin) {
    framePool.forEach((frame) => {
        if (excludeWin && frame.contentWindow === excludeWin) return;
        postThemeToFrame(frame, dark);
    });
}

const themeCtrl = initTheme({
    btn: false,
    isHub: true,
    onSyncMessage: (dark, sourceWin) => broadcastThemeToFrames(dark, sourceWin)
});

function getAppTargetPath(app) {
    if (!app) return '';
    return app.minPath || app.path;
}

function persistState() {
    saveJson(STATE_KEY, {
        railExpanded: hub.railExpanded,
        openTabs: hub.openTabs,
        activeId: hub.activeId
    });
}

function updateLocationHash(appId) {
    if (!appId) return;
    try {
        if (window.location.hash !== '#' + appId) {
            window.history.replaceState(null, '', '#' + appId);
        }
    } catch (e) {
        // file:// 일부 환경에서 replaceState 제한 시 무시
    }
}

function ensureIframe(app) {
    let iframe = framePool.get(app.id);
    const targetSrc = getAppTargetPath(app);
    if (!iframe) {
        iframe = document.createElement('iframe');
        iframe.className = 'app-frame';
        iframe.dataset.appId = app.id;
        iframe.title = `${app.name} - ${app.title || app.name}`;
        iframe.addEventListener('load', () => {
            postThemeToFrame(iframe, themeCtrl.isDark());
            if (maximizedFrames.delete(app.id)) syncHubMaximize();
        });
        iframe.src = targetSrc;
        iframe.dataset.loadedSrc = targetSrc;
        iframeStageEl.appendChild(iframe);
        framePool.set(app.id, iframe);
    } else if (iframe.dataset.loadedSrc !== targetSrc) {
        iframe.src = targetSrc;
        iframe.dataset.loadedSrc = targetSrc;
    }
    return iframe;
}

function openApp(appId, opts) {
    const cfg = opts || {};
    const app = appMap.get(appId);
    if (!app) return;
    if (!hub.openTabs.includes(app.id)) {
        hub.openTabs.push(app.id);
        sortOpenTabs();
    }
    hub.activeId = app.id;
    ensureIframe(app);
    syncFrames();
    syncHubMaximize();
    renderRail();
    renderTabs();
    updateHeaderMeta();
    persistState();
    if (!cfg.skipHash) updateLocationHash(app.id);
}

function closeTab(appId) {
    if (hub.openTabs.length <= 1) {
        showToast('최소 1개의 앱 탭은 유지됩니다.');
        return;
    }
    const idx = hub.openTabs.indexOf(appId);
    if (idx < 0) return;
    hub.openTabs.splice(idx, 1);

    const frame = framePool.get(appId);
    if (frame) {
        frame.remove();
        framePool.delete(appId);
    }
    maximizedFrames.delete(appId);

    if (hub.activeId === appId) {
        const nextId = hub.openTabs[Math.min(idx, hub.openTabs.length - 1)] || hub.openTabs[0];
        hub.activeId = nextId;
        const nextApp = appMap.get(nextId);
        if (nextApp) ensureIframe(nextApp);
        updateLocationHash(nextId);
    }
    syncFrames();
    syncHubMaximize();
    renderRail();
    renderTabs();
    updateHeaderMeta();
    persistState();
}

function closeOtherTabs() {
    if (!hub.activeId || hub.openTabs.length <= 1) return;
    const keep = hub.activeId;
    const removed = hub.openTabs.filter(id => id !== keep);
    removed.forEach(id => {
        const frame = framePool.get(id);
        if (frame) {
            frame.remove();
            framePool.delete(id);
        }
        maximizedFrames.delete(id);
    });
    hub.openTabs = [keep];
    syncFrames();
    syncHubMaximize();
    renderRail();
    renderTabs();
    updateHeaderMeta();
    persistState();
    showToast(`다른 열린 탭 ${removed.length}개를 닫았습니다.`);
}

function reloadActiveTab() {
    const app = appMap.get(hub.activeId);
    if (!app) return;
    const frame = framePool.get(app.id);
    const targetSrc = getAppTargetPath(app);
    if (frame) {
        maximizedFrames.delete(app.id);
        syncHubMaximize();
        // file:// 안전 리로드: contentWindow 접근 없이 src 재할당
        frame.src = 'about:blank';
        setTimeout(() => {
            frame.src = targetSrc;
            frame.dataset.loadedSrc = targetSrc;
        }, 0);
    } else {
        ensureIframe(app);
    }
    showToast(`'${app.name}' 새로고침`);
}

function syncFrames() {
    framePool.forEach((frame, id) => {
        frame.classList.toggle('active', id === hub.activeId);
    });
}

function updateHeaderMeta() {
    railEl.classList.toggle('expanded', hub.railExpanded);
    railCountEl.textContent = String(apps.length);
    railCountEl.title = `등록된 앱 ${apps.length}개`;

    const activeApp = appMap.get(hub.activeId);
    if (activeApp) {
        const targetPath = getAppTargetPath(activeApp);
        activePathBadge.textContent = targetPath;
        document.title = `${activeApp.name} · singlepage`;
        btnReloadTab.disabled = false;
        btnOpenExternal.disabled = false;
    } else {
        activePathBadge.textContent = '-';
        document.title = 'singlepage';
        btnReloadTab.disabled = true;
        btnOpenExternal.disabled = true;
    }
    btnCloseOthers.disabled = hub.openTabs.length <= 1;
}

function renderRail() {
    const q = hub.search.trim().toLowerCase();
    const list = apps.filter(a => {
        if (!q) return true;
        return a.name.toLowerCase().includes(q)
            || String(a.title || '').toLowerCase().includes(q)
            || String(a.num).includes(q);
    });

    if (list.length === 0) {
        railListEl.innerHTML = `<div class="rail-empty">${apps.length === 0 ? '등록된 앱이 없습니다.' : '검색 결과가 없습니다.'}</div>`;
        return;
    }

    const openSet = new Set(hub.openTabs);
    railListEl.innerHTML = list.map(app => {
        const isActive = app.id === hub.activeId;
        const isOpen = openSet.has(app.id);
        const shortcut = app.num >= 1 && app.num <= 9 ? ` [Alt+${app.num}]` : '';
        const tip = `${app.name}${app.title && app.title !== app.name ? ' · ' + app.title : ''} (v${app.version})${shortcut}`;
        return `
            <button type="button" class="rail-item${isActive ? ' active' : ''}${isOpen ? ' is-open' : ''}" data-app-id="${escapeHtml(app.id)}" title="${escapeHtml(tip)}" aria-label="${escapeHtml(tip)}">
                <span class="rail-app-badge" style="background:${escapeHtml(app.color || '#2563eb')}">
                    ${iconSvg(app.icon || 'ic-data-object')}
                    <span class="rail-num-pill">${escapeHtml(String(app.num))}</span>
                    <span class="rail-open-dot" aria-hidden="true"></span>
                </span>
                <span class="rail-app-info">
                    <span class="rail-app-name-row">
                        <span class="rail-app-name">${escapeHtml(app.name)}</span>
                        <span class="rail-app-ver">v${escapeHtml(app.version)}</span>
                    </span>
                    <span class="rail-app-title">${escapeHtml(app.title || app.name)}</span>
                </span>
            </button>`;
    }).join('');
}

function renderTabs() {
    const canClose = hub.openTabs.length > 1;
    tabStripEl.innerHTML = hub.openTabs.map(id => {
        const app = appMap.get(id);
        if (!app) return '';
        const isActive = id === hub.activeId;
        const closeBtn = canClose
            ? `<button type="button" class="tab-close" data-close-tab="${escapeHtml(id)}" title="탭 닫기 (Alt+W)" aria-label="${escapeHtml(app.name)} 탭 닫기">${iconSvg('ic-close')}</button>`
            : '';
        return `
            <div class="hub-tab${isActive ? ' active' : ''}" role="tab" aria-selected="${isActive}" tabindex="0" data-tab-id="${escapeHtml(id)}" title="${escapeHtml(app.name + (app.title && app.title !== app.name ? ' · ' + app.title : ''))}">
                <span class="tab-dot" style="background:${escapeHtml(app.color || '#2563eb')}"></span>
                <span class="tab-label">${escapeHtml(app.name)}</span>
                <span class="tab-ver">v${escapeHtml(app.version)}</span>
                ${closeBtn}
            </div>`;
    }).join('');

    const activeTab = tabStripEl.querySelector('.hub-tab.active');
    if (activeTab && typeof activeTab.scrollIntoView === 'function') {
        activeTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
}

// 이벤트 위임 (레일/탭 재렌더 시 리스너 중복 등록 방지)
railListEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.rail-item[data-app-id]');
    if (btn) openApp(btn.dataset.appId);
});

tabStripEl.addEventListener('click', (e) => {
    const closeBtn = e.target.closest('.tab-close[data-close-tab]');
    if (closeBtn) {
        e.stopPropagation();
        closeTab(closeBtn.dataset.closeTab);
        return;
    }
    const tabEl = e.target.closest('.hub-tab[data-tab-id]');
    if (tabEl) openApp(tabEl.dataset.tabId);
});

tabStripEl.addEventListener('auxclick', (e) => {
    if (e.button !== 1) return;
    const tabEl = e.target.closest('.hub-tab[data-tab-id]');
    if (tabEl) {
        e.preventDefault();
        closeTab(tabEl.dataset.tabId);
    }
});

tabStripEl.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const tabEl = e.target.closest('.hub-tab[data-tab-id]');
    if (tabEl) {
        e.preventDefault();
        openApp(tabEl.dataset.tabId);
    }
});

// 이벤트 바인딩
btnRailToggle.addEventListener('click', () => {
    hub.railExpanded = !hub.railExpanded;
    updateHeaderMeta();
    persistState();
    if (hub.railExpanded) railSearchEl.focus();
});

railSearchEl.addEventListener('input', (e) => {
    hub.search = e.target.value;
    renderRail();
});

btnReloadTab.addEventListener('click', reloadActiveTab);
btnCloseOthers.addEventListener('click', closeOtherTabs);
btnOpenExternal.addEventListener('click', () => {
    const app = appMap.get(hub.activeId);
    if (!app) return;
    window.open(getAppTargetPath(app), '_blank', 'noopener');
});

window.addEventListener('message', (e) => {
    const msg = e && e.data;
    if (!msg || msg.type !== 'sp-maximize-sync') return;
    let sourceAppId = null;
    framePool.forEach((frame, id) => {
        if (frame && frame.contentWindow === e.source) sourceAppId = id;
    });
    const targetId = sourceAppId || hub.activeId;
    if (!targetId) return;
    if (msg.maximized) maximizedFrames.add(targetId);
    else maximizedFrames.delete(targetId);
    syncHubMaximize();
});

window.addEventListener('hashchange', () => {
    const hashId = decodeURIComponent(window.location.hash.replace(/^#/, ''));
    if (hashId && appMap.has(hashId) && hashId !== hub.activeId) {
        openApp(hashId, { skipHash: true });
    }
});

window.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '9') {
        const targetNum = Number(k);
        const targetApp = apps.find(a => a.num === targetNum) || apps[targetNum - 1];
        if (targetApp) {
            e.preventDefault();
            openApp(targetApp.id);
        }
    } else if (k === 'b') {
        e.preventDefault();
        btnRailToggle.click();
    } else if (k === 'w') {
        e.preventDefault();
        if (hub.activeId) closeTab(hub.activeId);
    } else if (e.key === '[' || e.key === ']') {
        if (hub.openTabs.length <= 1) return;
        e.preventDefault();
        const curIdx = hub.openTabs.indexOf(hub.activeId);
        const nextIdx = (curIdx + (e.key === ']' ? 1 : -1) + hub.openTabs.length) % hub.openTabs.length;
        openApp(hub.openTabs[nextIdx]);
    }
});

// 초기 부트스트랩
function bootstrap() {
    if (apps.length === 0) {
        iframeStageEl.innerHTML = '<div class="stage-empty"><b>표시할 앱이 없습니다.</b><span><code>node .agents/scripts/minify_html.mjs --all</code>을 실행해 <code>common/apps.js</code>를 생성해 주세요.</span></div>';
        renderRail();
        updateHeaderMeta();
        return;
    }

    const saved = loadJson(STATE_KEY, null);
    if (saved && typeof saved === 'object') {
        hub.railExpanded = Boolean(saved.railExpanded);
        if (Array.isArray(saved.openTabs)) {
            hub.openTabs = saved.openTabs.filter(id => appMap.has(id));
        }
        if (saved.activeId && appMap.has(saved.activeId)) {
            hub.activeId = saved.activeId;
        }
    }

    const hashId = decodeURIComponent(window.location.hash.replace(/^#/, ''));
    if (hashId && appMap.has(hashId)) {
        hub.activeId = hashId;
        if (!hub.openTabs.includes(hashId)) hub.openTabs.push(hashId);
    }

    if (hub.openTabs.length === 0) {
        hub.openTabs = [apps[0].id];
    }
    sortOpenTabs();
    if (!hub.activeId || !hub.openTabs.includes(hub.activeId)) {
        hub.activeId = hub.openTabs[0];
    }

    // 초기에는 활성 앱 iframe만 즉시 로드 (나머지 복원 탭은 클릭 시 지연 생성해 초기 부팅 속도 최적화)
    openApp(hub.activeId, { skipHash: !hashId });
}

bootstrap();
