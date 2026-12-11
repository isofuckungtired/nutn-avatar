/* PWA：Service Worker 註冊、安裝提示、iOS 加入主畫面說明。 */
import { openSheet } from './ui.js';

const DISMISS_KEY = 'nutn-avatar:web:install-dismissed';
const listeners = new Set();
let deferredPrompt = null;
let installedFlag = false;

function isStandalone() {
  try {
    return window.matchMedia?.('(display-mode: standalone)').matches === true
      || window.matchMedia?.('(display-mode: fullscreen)').matches === true
      || window.navigator.standalone === true;
  } catch {
    return false;
  }
}

function isIOS() {
  const ua = window.navigator.userAgent || '';
  const touchMac = /Macintosh/.test(ua) && (window.navigator.maxTouchPoints || 0) > 1;
  return /iPad|iPhone|iPod/.test(ua) || touchMac;
}

function isDismissed() {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

function emit() {
  const snapshot = installState();
  listeners.forEach((fn) => {
    try { fn(snapshot); } catch { /* 忽略單一訂閱錯誤 */ }
  });
}

export function onInstallChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function installState() {
  const installed = installedFlag || isStandalone();
  const canPrompt = Boolean(deferredPrompt) && !installed;
  const ios = !installed && isIOS();
  const dismissed = isDismissed();
  return {
    installed,
    canPrompt,
    ios,
    dismissed,
    visible: !installed && !dismissed,
    manual: !installed && !canPrompt,
  };
}

export function initPWA() {
  if (initPWA.done) return;
  initPWA.done = true;

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register(new URL('../sw.js', import.meta.url))
        .catch(() => { /* 離線快取不可用時，App 仍可正常運作 */ });
    });
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    emit();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installedFlag = true;
    emit();
  });

  try {
    window.matchMedia?.('(display-mode: standalone)').addEventListener?.('change', emit);
  } catch {
    /* 舊瀏覽器不支援 MediaQueryList 事件 */
  }
}

export async function promptInstall() {
  if (installedFlag || isStandalone()) {
    installedFlag = true;
    emit();
    return { ok: false, installed: true, reason: '已經安裝過南大分身' };
  }
  if (!deferredPrompt) {
    return {
      ok: false,
      ios: isIOS(),
      manual: true,
      reason: isIOS() ? 'iOS 請用 Safari 分享選單加入主畫面' : '此瀏覽器不支援自動安裝，請使用選單加入主畫面',
    };
  }
  const prompt = deferredPrompt;
  deferredPrompt = null;
  try {
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice?.outcome === 'accepted') {
      installedFlag = true;
      emit();
      return { ok: true };
    }
    emit();
    return { ok: false, dismissed: true, reason: '已取消安裝' };
  } catch {
    emit();
    return { ok: false, reason: '無法開啟安裝提示，請使用瀏覽器選單加入主畫面' };
  }
}

export function dismissInstall() {
  try { localStorage.setItem(DISMISS_KEY, '1'); } catch { /* 私密模式 */ }
  emit();
}

export function openInstallHelp() {
  const ios = isIOS();
  openSheet({
    title: '把南大分身加到主畫面',
    label: '安裝說明',
    content: `<div class="install-help">
      <p class="small muted" style="margin:-4px 0 10px">加到主畫面後可全螢幕開啟，離線時也能查看已快取的校園情報。</p>
      ${ios
        ? `<div class="install-step"><span>1</span><div><b>用 Safari 開啟本站</b><p class="small faint">iPhone／iPad 請使用 Safari 瀏覽器。</p></div></div>
           <div class="install-step"><span>2</span><div><b>點下方「分享」圖示</b><p class="small faint">工具列中間的方框加上箭頭按鈕。</p></div></div>
           <div class="install-step"><span>3</span><div><b>選「加入主畫面」</b><p class="small faint">確認名稱「南大分身」後按加入。</p></div></div>`
        : `<div class="install-step"><span>1</span><div><b>開啟瀏覽器選單</b><p class="small faint">Chrome／Edge 點右上角的「⋮」或「⋯」。</p></div></div>
           <div class="install-step"><span>2</span><div><b>選「安裝應用程式」</b><p class="small faint">或「加到主畫面」，名稱維持「南大分身」。</p></div></div>
           <div class="install-step"><span>3</span><div><b>從主畫面啟動</b><p class="small faint">之後就能像 App 一樣一鍵打開。</p></div></div>`}
      <button class="btn primary block mt-12" type="button" data-close-help>知道了</button>
    </div>`,
    onMount(body, close) {
      body.querySelector('[data-close-help]').onclick = close;
    },
  });
}
