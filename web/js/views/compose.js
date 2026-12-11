import { CATEGORIES } from '../data.js';
import { addNote, getState } from '../store.js';
import { isBlocked, placeLabel, renderMapSVG } from '../map.js';
import { esc, toast } from '../ui.js';

const EMOJIS = ['😀', '🔥', '📚', '🍜', '🎉', '❤️', '👀', '🙏'];
const QUICK_TAGS = ['揪團', '失物', '期末考', '免費', '推薦', '校狗'];
const BLOCKED_WORDS = ['幹你', '去死', '裸照', '毒品', '代寫作業', '借錢', '詐騙'];

function insertAtCursor(el, text) {
  const start = el.selectionStart ?? el.value.length;
  const end = el.selectionEnd ?? el.value.length;
  el.value = `${el.value.slice(0, start)}${text}${el.value.slice(end)}`;
  const next = start + text.length;
  el.focus();
  el.setSelectionRange(next, next);
}

export function renderCompose(root) {
  const state = getState();
  const query = new URLSearchParams(location.hash.split('?')[1] || '');
  const qx = Number(query.get('x'));
  const qy = Number(query.get('y'));
  const start = Number.isFinite(qx) && Number.isFinite(qy)
    ? { x: Math.min(98, Math.max(2, qx)), y: Math.min(98, Math.max(2, qy)) }
    : { ...state.user.home };
  let picked = start;
  let category = 'info';
  let anonymous = false;
  const quickTags = new Set();

  root.innerHTML = `<section class="view">
    <header class="appbar">
      <div>
        <div class="eyebrow">新增留言</div>
        <h1 class="title">把分身留在這裡</h1>
        <p class="subtitle">選位置、挑分類，讓對的人看見。</p>
      </div>
      <button class="icon-btn" id="compose-back" type="button" aria-label="返回">✕</button>
    </header>

    <div class="picker-map">
      <div class="map-wrap" id="picker-map">
        ${renderMapSVG()}
        <div class="pin-layer" id="picker-pins"></div>
      </div>
    </div>
    <p class="small faint" style="margin:8px 2px 14px">點擊地圖選擇位置 · 教室、宿舍、廁所、行政區與施工區不可留言。</p>

    <div id="zone-info" class="zone-info ok" style="margin-bottom:14px"></div>

    <form id="compose-form" style="display:grid;gap:14px">
      <div class="field">
        <label>分類</label>
        <div class="chip-row" id="cat-row" role="group" aria-label="留言分類">
          ${CATEGORIES.filter((c) => c.id !== 'all').map((c) => `<button class="chip" type="button" data-cat="${c.id}" aria-pressed="${c.id === category}">${c.emoji} ${c.label}</button>`).join('')}
        </div>
      </div>

      <div class="field">
        <label for="compose-text">留言內容</label>
        <textarea class="textarea" id="compose-text" maxlength="160" placeholder="想對走過這裡的人說些什麼？"></textarea>
        <div class="row">
          <span class="small faint grow" id="place-label"></span>
          <span class="counter" id="counter">0 / 160</span>
        </div>
        <div class="emoji-row" id="emoji-row">
          ${EMOJIS.map((emoji) => `<button type="button" data-emoji="${emoji}" aria-label="插入 ${emoji}">${emoji}</button>`).join('')}
        </div>
      </div>

      <div class="field">
        <label for="compose-tags">標籤（最多 3 個）</label>
        <input class="input" id="compose-tags" type="text" maxlength="40" placeholder="例如：揪團, 免費, 圖書館" autocomplete="off" />
        <div class="chip-row" id="quick-tags">
          ${QUICK_TAGS.map((tag) => `<button class="chip" type="button" data-tag="${tag}" aria-pressed="false"># ${tag}</button>`).join('')}
        </div>
      </div>

      <button class="anon-toggle" id="anon-toggle" type="button" aria-pressed="false">
        <span class="anon-ico">🕶️</span>
        <span class="grow"><b>匿名發布</b><span class="small faint">只顯示「匿名同學」，仍保留檢舉與管理紀錄</span></span>
        <span class="switch" aria-hidden="true"><i></i></span>
      </button>

      <div class="zone-info ok" style="align-items:center">
        <span class="ico">🛡️</span>
        <span>留言預設為「審核中」，僅自己可見；通過審核後才會出現在其他人的地圖與 AR 畫面。含廣告、攻擊或個資的內容會被阻擋或退回。</span>
      </div>
      <button class="btn primary block" id="compose-submit" type="submit">送出留言</button>
    </form>
  </section>`;

  const pins = root.querySelector('#picker-pins');
  const info = root.querySelector('#zone-info');
  const placeEl = root.querySelector('#place-label');
  const submit = root.querySelector('#compose-submit');
  const textEl = root.querySelector('#compose-text');
  const counter = root.querySelector('#counter');
  const tagsEl = root.querySelector('#compose-tags');

  let blocked = null;

  const paint = () => {
    pins.innerHTML = `<span class="user-dot" style="left:${state.user.home.x}%;top:${state.user.home.y}%"></span>
      <span class="map-pin ${blocked ? 'bad' : ''}" style="left:${picked.x.toFixed(2)}%;top:${picked.y.toFixed(2)}%">📍</span>`;
    placeEl.textContent = `位置：${placeLabel(picked.x, picked.y)}`;
    if (blocked) {
      info.className = 'zone-info bad';
      info.innerHTML = `<span class="ico">⛔</span><span><b>${esc(blocked.name)}</b> 屬於地理圍籬排除區，請改選其他位置。<br/>教室、宿舍、廁所、行政區與施工區不可留言。</span>`;
      submit.disabled = true;
    } else {
      info.className = 'zone-info ok';
      info.innerHTML = `<span class="ico">📍</span><span><b>${esc(placeLabel(picked.x, picked.y))}</b> · 座標 ${picked.x.toFixed(1)}, ${picked.y.toFixed(1)}（示意座標）<br/>此位置可以留言。</span>`;
      submit.disabled = false;
    }
  };

  root.querySelector('#picker-map').addEventListener('click', (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(99, Math.max(1, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(99, Math.max(1, ((e.clientY - rect.top) / rect.height) * 100));
    picked = { x, y };
    blocked = isBlocked(x, y);
    paint();
  });

  textEl.addEventListener('input', () => {
    counter.textContent = `${textEl.value.length} / 160`;
  });

  root.querySelector('#emoji-row').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-emoji]');
    if (!btn) return;
    insertAtCursor(textEl, btn.dataset.emoji);
    counter.textContent = `${textEl.value.length} / 160`;
  });

  root.querySelector('#quick-tags').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tag]');
    if (!btn) return;
    const tag = btn.dataset.tag;
    if (quickTags.has(tag)) quickTags.delete(tag);
    else quickTags.add(tag);
    btn.setAttribute('aria-pressed', String(quickTags.has(tag)));
  });

  root.querySelector('#cat-row').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    category = btn.dataset.cat;
    root.querySelectorAll('[data-cat]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  });

  root.querySelector('#anon-toggle').addEventListener('click', (e) => {
    anonymous = !anonymous;
    e.currentTarget.setAttribute('aria-pressed', String(anonymous));
  });

  root.querySelector('#compose-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = textEl.value.trim();
    if (text.length < 2) { toast('至少寫 2 個字吧', 'warn'); textEl.focus(); return; }
    if (blocked) { toast('這個位置不可留言', 'error'); return; }
    const lowered = text.toLowerCase();
    const hitWord = BLOCKED_WORDS.find((word) => lowered.includes(word));
    if (hitWord) {
      toast(`內容含有「${hitWord}」，請修改後再送出`, 'error', 3400);
      textEl.focus();
      return;
    }
    const tags = [...quickTags, ...tagsEl.value.split(/[,，\s#]+/)].filter(Boolean);
    const note = addNote({
      text,
      x: picked.x,
      y: picked.y,
      place: placeLabel(picked.x, picked.y),
      category,
      tags,
      anonymous,
    });
    toast('留言已送出，等待審核 · 任務進度 +1', 'ok', 3000);
    location.hash = `#/note/${note.id}`;
  });

  root.querySelector('#compose-back').addEventListener('click', () => {
    if (history.length > 1) history.back();
    else location.hash = '#/explore';
  });

  blocked = isBlocked(picked.x, picked.y);
  paint();
  setTimeout(() => textEl.focus(), 120);
}
