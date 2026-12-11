import { avatarHTML, esc, toast } from '../ui.js';
import { approvedNotes, getState } from '../store.js';
import {
  AR_RADIUS_UNITS,
  bearingDegrees,
  distanceMeters,
  distanceUnits,
  normalizeAngle,
} from '../map.js';

const HALF_FOV = 70;
const MAX_VISIBLE = 3;
const DIRS = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'];

export function renderAR(root) {
  const state = getState();
  const home = state.user.home;
  const notes = approvedNotes()
    .filter((n) => distanceUnits(home, n) <= AR_RADIUS_UNITS)
    .sort((a, b) => distanceUnits(home, a) - distanceUnits(home, b));

  let heading = 0;
  let dragged = false;
  let lastDragEnd = 0;
  let gyroOn = false;
  let stream = null;

  root.innerHTML = `<section class="view ar-view">
    <div class="ar-stage" id="stage">
      <div class="ar-fallback"></div>
      <video id="video" playsinline autoplay muted></video>
      <div class="ar-overlay" id="overlay"></div>

      <div class="ar-top">
        <div>
          <div class="eyebrow">AR 分身視角 · 網頁模擬</div>
          <div class="title">校園現場</div>
          <div class="sub" id="ar-sub">半徑 300 公尺 · ${notes.length} 則留言</div>
        </div>
        <a class="icon-btn" href="#/explore" aria-label="回到地圖">🗺️</a>
      </div>

      <div class="ar-compass"><span id="heading-label">北 · 000°</span></div>
      <div class="ar-hint" id="ar-hint">拖曳畫面環顧四周，點擊化身查看留言</div>

      <div class="ar-controls">
        <button class="btn ghost" id="cam-btn" type="button">📷 開啟相機</button>
        <button class="btn ghost" id="gyro-btn" type="button" aria-pressed="false">🧭 陀螺儀</button>
      </div>
    </div>

    <div class="ar-panel">
      <div class="section-head" style="margin-top:4px"><h2>附近的留言</h2><span class="hint">由近到遠</span></div>
      <div class="ar-list" id="ar-list"></div>
      <p class="small faint mt-12">網頁版以相機畫面與方位模擬 AR 體驗；Unity 實機版會使用 ARCore Geospatial API 將化身錨定在真實座標。</p>
    </div>
  </section>`;

  const stage = root.querySelector('#stage');
  const overlay = root.querySelector('#overlay');
  const video = root.querySelector('#video');
  const hint = root.querySelector('#ar-hint');
  const headingLabel = root.querySelector('#heading-label');
  const arSub = root.querySelector('#ar-sub');
  const camBtn = root.querySelector('#cam-btn');
  const gyroBtn = root.querySelector('#gyro-btn');

  const cards = new Map();
  for (const note of notes) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'ar-note';
    card.dataset.id = note.id;
    card.innerHTML = `<span class="bubble">${esc(note.text)}</span>
      ${avatarHTML(note.author.avatar, 46)}
      <span class="meta"><b>${esc(note.author.nickname)}</b> · ${distanceMeters(home, note)} m</span>`;
    card.addEventListener('click', () => {
      if (Date.now() - lastDragEnd < 260) return;
      location.hash = `#/note/${note.id}`;
    });
    overlay.appendChild(card);
    cards.set(note.id, card);
  }

  const layout = () => {
    const inView = notes
      .map((note) => ({
        note,
        angle: normalizeAngle(bearingDegrees(home, note) - heading),
        dist: distanceMeters(home, note),
      }))
      .filter((item) => Math.abs(item.angle) <= HALF_FOV)
      .sort((a, b) => a.angle - b.angle);

    const shown = inView
      .slice()
      .sort((a, b) => a.dist - b.dist)
      .slice(0, MAX_VISIBLE)
      .sort((a, b) => a.angle - b.angle);

    cards.forEach((card) => { card.style.display = 'none'; });

    const stageWidth = stage.clientWidth || 360;
    const halfPct = (54 / stageWidth) * 100 + 1;
    shown.forEach((item, index) => {
      const card = cards.get(item.note.id);
      if (!card) return;
      const rawLeft = 50 + (item.angle / HALF_FOV) * 44;
      const left = Math.min(100 - halfPct, Math.max(halfPct, rawLeft));
      const bottom = 16 + index * 28;
      card.style.display = 'grid';
      card.style.left = `${left.toFixed(2)}%`;
      card.style.bottom = `${bottom.toFixed(2)}%`;
      card.style.opacity = String(Math.max(0.55, 1 - Math.abs(item.angle) / 120));
    });

    arSub.textContent = `半徑 300 公尺 · ${notes.length} 則留言${inView.length > shown.length ? `（畫面顯示 ${shown.length} 則）` : ''}`;

    const deg = ((heading % 360) + 360) % 360;
    headingLabel.textContent = `${DIRS[Math.round(deg / 45) % 8]} · ${String(Math.round(deg)).padStart(3, '0')}°`;
  };

  let raf = 0;
  const requestLayout = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; layout(); });
  };

  // 拖曳環顧
  let pointerId = null;
  let lastX = 0;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.target.closest('a')) return;
    pointerId = e.pointerId;
    lastX = e.clientX;
    dragged = false;
    stage.setPointerCapture?.(pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (pointerId === null) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    if (Math.abs(dx) > 0.5) dragged = true;
    heading = ((heading - dx * 0.28) % 360 + 360) % 360;
    requestLayout();
  });
  const endDrag = () => {
    if (pointerId !== null) {
      pointerId = null;
      if (dragged) {
        lastDragEnd = Date.now();
        hint.style.opacity = '0';
      }
    }
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  // 相機
  camBtn.addEventListener('click', async () => {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
      video.srcObject = null;
      video.classList.remove('on');
      camBtn.textContent = '📷 開啟相機';
      toast('已關閉相機', 'info', 1400);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      toast('此瀏覽器不支援相機，改用模擬背景', 'warn');
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();
      video.classList.add('on');
      camBtn.textContent = '⏹ 關閉相機';
      toast('相機已開啟，畫面不會上傳', 'ok', 1900);
    } catch (err) {
      toast('無法開啟相機（需要 HTTPS 與權限），改用模擬背景', 'warn', 3600);
      console.warn(err);
    }
  });

  // 陀螺儀
  const onOrient = (e) => {
    if (typeof e.webkitCompassHeading === 'number') heading = e.webkitCompassHeading;
    else if (typeof e.alpha === 'number') heading = 360 - e.alpha;
    requestLayout();
  };

  gyroBtn.addEventListener('click', async () => {
    if (!gyroOn) {
      try {
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
          const result = await DeviceOrientationEvent.requestPermission();
          if (result !== 'granted') { toast('未取得陀螺儀權限', 'warn'); return; }
        }
        window.addEventListener('deviceorientation', onOrient, true);
        gyroOn = true;
        gyroBtn.setAttribute('aria-pressed', 'true');
        gyroBtn.classList.add('soft');
        toast('陀螺儀已啟用，可轉動裝置環顧', 'ok');
      } catch {
        toast('此裝置不支援陀螺儀', 'warn');
      }
    } else {
      window.removeEventListener('deviceorientation', onOrient, true);
      gyroOn = false;
      gyroBtn.setAttribute('aria-pressed', 'false');
      gyroBtn.classList.remove('soft');
    }
  });

  // 附近列表
  const list = root.querySelector('#ar-list');
  list.innerHTML = notes.length
    ? notes.map((n) => `<button class="ar-mini" type="button" data-note="${esc(n.id)}">
        ${avatarHTML(n.author.avatar, 36)}
        <span class="who"><b>${esc(n.author.nickname)}</b><span>${esc(n.text)}</span></span>
        <span class="dist">${distanceMeters(home, n)} m</span>
      </button>`).join('')
    : `<div class="empty"><strong>附近 300 公尺內還沒有留言</strong>成為第一個在這裡留下分身的人。</div>`;

  list.querySelectorAll('[data-note]').forEach((el) => {
    el.addEventListener('click', () => { location.hash = `#/note/${el.dataset.note}`; });
  });

  layout();
  setTimeout(() => { hint.style.transition = 'opacity .5s'; hint.style.opacity = '0'; }, 5200);

  // 離開畫面時關閉相機與陀螺儀
  return () => {
    stream?.getTracks().forEach((t) => t.stop());
    window.removeEventListener('deviceorientation', onOrient, true);
  };
}
