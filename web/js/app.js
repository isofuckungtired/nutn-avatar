import { getState, init } from './store.js';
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

const app = document.getElementById('app');
const tabbar = document.getElementById('tabbar');

const TAB_OF_ROUTE = {
  explore: 'explore',
  ar: 'ar',
  compose: 'compose',
  avatar: 'avatar',
  profile: 'profile',
  missions: 'profile',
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

init();

if (!location.hash) {
  history.replaceState(null, '', `${location.pathname}${location.search}#/explore`);
}

window.addEventListener('hashchange', () => render({ scroll: true }));
window.addEventListener('app:refresh', () => render({ scroll: false }));

render();

// 方便除錯：在 console 查看目前示範資料
window.NUTNAvatar = { getState };
