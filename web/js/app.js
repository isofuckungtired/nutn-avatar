import { getState, init } from './store.js';
import { initAnalytics } from './analytics.js';
import { renderOnboarding } from './views/onboarding.js';
import { renderExplore } from './views/explore.js';
import { renderAR } from './views/ar.js';
import { renderCompose } from './views/compose.js';
import { renderNote } from './views/note.js';
import { renderAvatar } from './views/avatar.js';
import { renderProfile } from './views/profile.js';
import { renderGame } from './views/game.js';
import { renderMissions } from './views/missions.js';
import { renderPartners } from './views/partners.js';
import { renderAdmin } from './views/admin.js';
import { renderMerchant } from './views/merchant.js';
import { initPWA } from './pwa.js';
import { initCelebrations } from './celebrate.js';
import { closeAllSheets } from './ui.js';
import { haptic } from './haptic.js';

const app = document.getElementById('app');
const tabbar = document.getElementById('tabbar');

const TAB_OF_ROUTE = {
  explore: 'explore',
  ar: 'ar',
  compose: 'compose',
  avatar: 'avatar',
  profile: 'profile',
  missions: 'profile',
  admin: 'profile',
  merchant: 'profile',
  partners: 'explore',
  game: 'explore',
  note: 'explore',
};

let cleanup = null;
let lastPath = null;

function parseRoute() {
  const raw = (location.hash || '#/explore').replace(/^#/, '');
  const [pathPart] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const route = segments[0] || 'explore';
  return { route, id: segments[1] ? decodeURIComponent(segments[1]) : null, raw: raw || '/explore' };
}

function setActiveTab(route) {
  const tab = TAB_OF_ROUTE[route] || 'explore';
  tabbar.querySelectorAll('a[data-tab]').forEach((a) => {
    if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

function render({ scroll = false } = {}) {
  if (typeof cleanup === 'function') {
    try { cleanup(); } catch (err) { console.warn(err); }
  }
  cleanup = null;

  const state = getState();
  const { route, id, raw } = parseRoute();

  if (!state.user) {
    closeAllSheets();
    tabbar.hidden = true;
    renderOnboarding(app);
    lastPath = raw;
    return;
  }

  tabbar.hidden = false;
  setActiveTab(route);

  let result = null;
  switch (route) {
    case 'ar':
      result = renderAR(app);
      break;
    case 'compose':
      result = renderCompose(app);
      break;
    case 'note':
      result = renderNote(app, id);
      break;
    case 'avatar':
      result = renderAvatar(app);
      break;
    case 'profile':
      result = renderProfile(app);
      break;
    case 'missions':
      result = renderMissions(app);
      break;
    case 'admin':
      result = renderAdmin(app);
      break;
    case 'merchant':
      result = renderMerchant(app);
      break;
    case 'partners':
      result = renderPartners(app);
      break;
    case 'game':
      result = renderGame(app);
      break;
    case 'explore':
    default:
      result = renderExplore(app);
      break;
  }
  if (typeof result === 'function') cleanup = result;

  if (scroll && lastPath !== raw) window.scrollTo(0, 0);
  lastPath = raw;
}

function bindGlobalEvents() {
  window.addEventListener('hashchange', () => {
    closeAllSheets();
    render({ scroll: true });
  });
  window.addEventListener('app:refresh', () => render({ scroll: false }));

  /* 手機觸覺回饋：只在實際可點的元件上給極短震動。 */
  document.addEventListener('click', (event) => {
    const target = event.target?.closest?.('button, a, [role="button"]');
    if (target && !target.hasAttribute('disabled')) haptic(6);
  }, { passive: true });
}

async function boot() {
  try {
    await init();
  } catch (err) {
    console.warn('[app] 初始化失敗，使用記憶體示範資料：', err?.message || err);
  }

  initCelebrations();
  initPWA();

  if (!location.hash) {
    history.replaceState(null, '', `${location.pathname}${location.search}#/explore`);
  }

  initAnalytics();
  bindGlobalEvents();
  render();

  /* 方便除錯：在 console 查看目前示範資料 */
  window.NUTNAvatar = { getState };
}

boot();
