import { avatarSVG } from './avatar.js';
import { haptic } from './haptic.js';

export const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

export const refresh = () => window.dispatchEvent(new Event('app:refresh'));

export function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diff) || diff < 0) return '剛剛';
  const min = Math.floor(diff / 60000);
  if (min < 1) return '剛剛';
  if (min < 60) return `${min} 分鐘前`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} 小時前`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} 天前`;
  const d = new Date(iso);
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

export function fmtDate(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
}

export function avatarHTML(config, size = 44, extraClass = '') {
  return `<span class="ava ${extraClass}" style="--s:${size}px">${avatarSVG(config)}</span>`;
}

export function toast(message, type = 'info', ms = 2600) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  if (type === 'ok') haptic(8);
  else if (type === 'warn' || type === 'error') haptic([14, 30, 14]);
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity .25s, transform .25s';
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    setTimeout(() => el.remove(), 260);
  }, ms);
}

const sheetClosers = new Set();
let sheetCount = 0;

function lockBody() {
  sheetCount += 1;
  document.body.classList.add('sheet-open');
}

function unlockBody() {
  sheetCount = Math.max(0, sheetCount - 1);
  if (!sheetCount) document.body.classList.remove('sheet-open');
}

function focusableWithin(el) {
  return Array.from(el.querySelectorAll(
    'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])',
  )).filter((node) => node.getClientRects().length > 0);
}

/* 關閉所有底部 sheet；路由切換或登出時使用，避免殘留鎖住滾動。 */
export function closeAllSheets() {
  Array.from(sheetClosers).forEach((close) => {
    try { close(); } catch (err) { console.warn(err); }
  });
}

export function openSheet({ title = '', content = '', onMount, onClose, dismissible = true, label = '' } = {}) {
  const root = document.getElementById('modal-root');
  if (!root) return { el: null, close: () => {} };

  const restoreFocus = document.activeElement;
  const backdrop = document.createElement('div');
  backdrop.className = 'sheet-backdrop';
  backdrop.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" ${label ? `aria-label="${esc(label)}"` : ''} tabindex="-1">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-top">
        ${title ? `<h3>${esc(title)}</h3>` : '<span></span>'}
        <button class="sheet-close" type="button" aria-label="關閉">✕</button>
      </div>
      <div class="sheet-body">${content}</div>
    </div>`;

  const sheet = backdrop.querySelector('.sheet');
  const handle = backdrop.querySelector('.sheet-handle');
  let closed = false;

  const restore = () => {
    if (restoreFocus && typeof restoreFocus.focus === 'function' && document.contains(restoreFocus)) {
      try { restoreFocus.focus({ preventScroll: true }); } catch { restoreFocus.focus(); }
    }
  };

  const close = () => {
    if (closed) return;
    closed = true;
    sheetClosers.delete(close);
    document.removeEventListener('keydown', onKey, true);
    unlockBody();
    sheet.style.transform = '';
    sheet.style.opacity = '';
    backdrop.classList.add('closing');
    const finish = () => {
      backdrop.remove();
      restore();
      if (typeof onClose === 'function') onClose();
    };
    let reduced = false;
    try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { reduced = false; }
    if (reduced) finish();
    else setTimeout(finish, 170);
  };

  const onKey = (event) => {
    if (event.key === 'Escape' && dismissible) {
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== 'Tab') return;
    const list = focusableWithin(sheet);
    if (!list.length) {
      event.preventDefault();
      sheet.focus();
      return;
    }
    const first = list[0];
    const last = list[list.length - 1];
    if (event.shiftKey && (document.activeElement === first || !sheet.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (dismissible) {
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) close();
    });
    backdrop.querySelector('.sheet-close').addEventListener('click', close);

    let startY = 0;
    let lastY = 0;
    let lastTime = 0;
    let dragging = false;
    const start = (event) => {
      if (event.button != null && event.button !== 0) return;
      if (sheet.scrollTop > 0) return;
      dragging = true;
      startY = event.clientY;
      lastY = startY;
      lastTime = performance.now();
      sheet.style.transition = 'none';
      handle.setPointerCapture?.(event.pointerId);
    };
    const move = (event) => {
      if (!dragging) return;
      const dy = Math.max(0, event.clientY - startY);
      lastY = event.clientY;
      lastTime = performance.now();
      sheet.style.transform = `translateY(${dy}px)`;
      sheet.style.opacity = String(Math.max(0.55, 1 - dy / 420));
    };
    const end = (event) => {
      if (!dragging) return;
      dragging = false;
      const dy = Math.max(0, (event?.clientY ?? lastY) - startY);
      const velocity = dy / Math.max(1, performance.now() - lastTime);
      sheet.style.transition = '';
      sheet.style.opacity = '';
      if (dy > 110 || velocity > 0.8) close();
      else sheet.style.transform = '';
    };
    handle.addEventListener('pointerdown', start);
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  } else {
    backdrop.querySelector('.sheet-close')?.remove();
  }

  document.addEventListener('keydown', onKey, true);
  lockBody();
  sheetClosers.add(close);
  root.appendChild(backdrop);

  const initial = sheet.querySelector('.sheet-body input, .sheet-body textarea, .sheet-body select, .sheet-body button')
    || sheet.querySelector('.sheet-close');
  requestAnimationFrame(() => { initial?.focus?.({ preventScroll: true }); });

  if (onMount) onMount(backdrop.querySelector('.sheet-body'), close);
  return { el: backdrop, close };
}

export function askConfirm(message, { title = '確認', okText = '確定', danger = false } = {}) {
  return new Promise((resolve) => {
    let settled = false;
    openSheet({
      title,
      content: `<p class="small muted" style="margin:-2px 0 16px">${esc(message)}</p>
        <div class="row" style="gap:8px">
          <button class="btn ghost grow" data-act="no" type="button">取消</button>
          <button class="btn ${danger ? 'danger' : 'primary'} grow" data-act="yes" type="button">${esc(okText)}</button>
        </div>`,
      onMount(body, closeSheet) {
        body.querySelector('[data-act="no"]').onclick = () => {
          if (settled) return;
          settled = true;
          resolve(false);
          closeSheet();
        };
        body.querySelector('[data-act="yes"]').onclick = () => {
          if (settled) return;
          settled = true;
          resolve(true);
          closeSheet();
        };
      },
      onClose() {
        if (settled) return;
        settled = true;
        resolve(false);
      },
    });
  });
}

/* 簡單文字輸入 sheet；治理後台與商家後台共用。 */
export function askText(message, {
  title = '輸入',
  placeholder = '',
  value = '',
  okText = '確定',
  maxlength = 200,
  multiline = false,
  hint = '',
} = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const inputHTML = multiline
      ? `<textarea class="textarea" id="ask-text" maxlength="${maxlength}" rows="3" placeholder="${esc(placeholder)}">${esc(value)}</textarea>`
      : `<input class="input" id="ask-text" maxlength="${maxlength}" value="${esc(value)}" placeholder="${esc(placeholder)}" />`;
    openSheet({
      title,
      content: `<p class="small muted" style="margin:-4px 0 12px">${esc(message)}</p>
        ${inputHTML}
        ${hint ? `<p class="small faint" style="margin:6px 0 0">${esc(hint)}</p>` : ''}
        <div class="row mt-16" style="gap:8px">
          <button class="btn ghost grow" data-act="no" type="button">取消</button>
          <button class="btn primary grow" data-act="yes" type="button">${esc(okText)}</button>
        </div>`,
      onMount(body, closeSheet) {
        const input = body.querySelector('#ask-text');
        const submit = () => {
          if (settled) return;
          const text = input.value.trim();
          if (!text) { input.focus(); return; }
          settled = true;
          resolve(text);
          closeSheet();
        };
        body.querySelector('[data-act="no"]').onclick = () => {
          if (settled) return;
          settled = true;
          resolve(null);
          closeSheet();
        };
        body.querySelector('[data-act="yes"]').onclick = submit;
        input.addEventListener('keydown', (event) => {
          if (event.key === 'Enter' && !multiline) {
            event.preventDefault();
            submit();
          }
        });
      },
      onClose() {
        if (settled) return;
        settled = true;
        resolve(null);
      },
    });
  });
}

export function copyText(text) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  ta.remove();
  return Promise.resolve(ok);
}
