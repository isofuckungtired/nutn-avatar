import { addNote, getState } from '../store.js';
import { isBlocked, placeLabel, renderMapSVG } from '../map.js';
import { esc, toast } from '../ui.js';

export function renderCompose(root) {
  const state = getState();
  const query = new URLSearchParams(location.hash.split('?')[1] || '');
  const qx = Number(query.get('x'));
  const qy = Number(query.get('y'));
  const start = Number.isFinite(qx) && Number.isFinite(qy)
    ? { x: Math.min(98, Math.max(2, qx)), y: Math.min(98, Math.max(2, qy)) }
    : { ...state.user.home };
  let picked = start;

  root.innerHTML = `<section class="view">
    <header class="appbar">
      <div>
        <div class="eyebrow">新增留言</div>
        <h1 class="title">把分身留在這裡</h1>
        <p class="subtitle">在地圖上選一個位置，寫下想說的話。</p>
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
        <label for="compose-text">留言內容</label>
        <textarea class="textarea" id="compose-text" maxlength="120" placeholder="想對走過這裡的人說些什麼？"></textarea>
        <div class="row">
          <span class="small faint grow" id="place-label"></span>
          <span class="counter" id="counter">0 / 120</span>
        </div>
      </div>
      <div class="zone-info ok" style="align-items:center">
        <span class="ico">🛡️</span>
        <span>留言預設為「審核中」，僅自己可見；通過審核後才會出現在其他人的地圖與 AR 畫面。</span>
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
    counter.textContent = `${textEl.value.length} / 120`;
  });

  root.querySelector('#compose-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = textEl.value.trim();
    if (!text) { toast('先寫點內容吧', 'warn'); textEl.focus(); return; }
    if (blocked) { toast('這個位置不可留言', 'error'); return; }
    const note = addNote({ text, x: picked.x, y: picked.y, place: placeLabel(picked.x, picked.y) });
    toast('留言已送出，等待審核', 'ok');
    location.hash = `#/note/${note.id}`;
  });

  root.querySelector('#compose-back').addEventListener('click', () => {
    location.hash = '#/explore';
  });

  blocked = isBlocked(picked.x, picked.y);
  paint();
  setTimeout(() => textEl.focus(), 120);
}
