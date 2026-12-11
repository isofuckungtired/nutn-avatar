import { avatarSVG } from './avatar.js';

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

export function openSheet({ title = '', content = '', onMount } = {}) {
  const root = document.getElementById('modal-root');
  const backdrop = document.createElement('div');
  backdrop.className = 'sheet-backdrop';
  backdrop.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      ${title ? `<h3>${esc(title)}</h3>` : ''}
      <div class="sheet-body">${content}</div>
    </div>`;
  const close = () => {
    backdrop.remove();
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener('keydown', onKey);
  root.appendChild(backdrop);
  if (onMount) onMount(backdrop.querySelector('.sheet-body'), close);
  return { el: backdrop, close };
}

export function askConfirm(message, { title = '確認', okText = '確定', danger = false } = {}) {
  return new Promise((resolve) => {
    const { close } = openSheet({
      title,
      content: `<p class="small muted" style="margin:-2px 0 16px">${esc(message)}</p>
        <div class="row" style="gap:8px">
          <button class="btn ghost grow" data-act="no">取消</button>
          <button class="btn ${danger ? 'danger' : 'primary'} grow" data-act="yes">${esc(okText)}</button>
        </div>`,
      onMount(body) {
        body.querySelector('[data-act="no"]').onclick = () => { close(); resolve(false); };
        body.querySelector('[data-act="yes"]').onclick = () => { close(); resolve(true); };
      },
    });
    const back = document.querySelector('.sheet-backdrop:last-of-type');
    back?.addEventListener('click', (e) => {
      if (e.target === back) resolve(false);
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
