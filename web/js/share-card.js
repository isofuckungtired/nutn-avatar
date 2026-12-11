import { categoryOf } from './data.js';
import { displayAuthor } from './note-card.js';
import { avatarHTML, copyText, esc, openSheet, timeAgo, toast } from './ui.js';

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function qrCells(seed) {
  const size = 9;
  let x = hashString(seed) || 1;
  const cells = [];
  for (let i = 0; i < size * size; i += 1) {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    const row = Math.floor(i / size);
    const col = i % size;
    const finder = (row < 3 && col < 3) || (row < 3 && col > size - 4) || (row > size - 4 && col < 3);
    const inner = (row === 1 && col === 1) || (row === 1 && col === size - 2) || (row === size - 2 && col === 1);
    cells.push(`<i class="${finder || inner || ((x >>> 13) & 1) ? 'on' : ''}"></i>`);
  }
  return `<div class="qr-grid" aria-hidden="true">${cells.join('')}</div>`;
}

export function shareCardHTML(note) {
  const author = displayAuthor(note);
  const category = categoryOf(note.category);
  return `<div class="share-card">
    <div class="share-top">
      <span class="share-logo">南大<span>分身</span></span>
      <span class="share-cat">${category.emoji} ${esc(category.label)}</span>
    </div>
    <p class="share-text">${esc(note.text)}</p>
    <div class="share-person">
      ${avatarHTML(author.avatar, 42)}
      <span><b>${esc(author.nickname)}</b><span>${timeAgo(note.createdAt)}</span></span>
    </div>
    <div class="share-foot">
      <span>📍 ${esc(note.place)}</span>
      <span>NUTN Avatar</span>
    </div>
    ${qrCells(note.id)}
  </div>`;
}

export function openShareCard(note) {
  const url = `${location.origin}${location.pathname}${location.search}#/note/${note.id}`;
  openSheet({
    title: '分享這則校園留言',
    content: `<div class="share-preview">
      ${shareCardHTML(note)}
      <p class="small faint center" style="margin:0">截圖即可分享；連結只會顯示這則留言。</p>
      <div class="row share-actions" style="gap:8px">
        <button class="btn ghost grow" id="share-copy" type="button">複製連結</button>
        <button class="btn primary grow" id="share-native" type="button">分享到…</button>
      </div>
    </div>`,
    onMount(body, close) {
      body.querySelector('#share-copy').onclick = async () => {
        const ok = await copyText(url);
        toast(ok ? '已複製留言連結' : '複製失敗，請手動複製網址', ok ? 'ok' : 'warn');
      };
      const nativeBtn = body.querySelector('#share-native');
      if (!navigator.share) {
        nativeBtn.textContent = '分享卡片預覽';
        nativeBtn.onclick = () => toast('已產生分享卡，截圖即可傳給朋友', 'info', 3000);
        return;
      }
      nativeBtn.onclick = async () => {
        try {
          await navigator.share({ title: '南大分身 · 校園留言', text: note.text, url });
          close();
        } catch {
          /* 使用者取消分享 */
        }
      };
    },
  });
}
