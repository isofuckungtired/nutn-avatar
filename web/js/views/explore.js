import { esc, openSheet } from '../ui.js';
import { noteCardHTML } from '../note-card.js';
import { getState, visibleNotes } from '../store.js';
import { distanceUnits, renderMapSVG } from '../map.js';

const FILTERS = [
  { id: 'near', label: '附近' },
  { id: 'new', label: '最新' },
  { id: 'hot', label: '熱門' },
  { id: 'mine', label: '我的' },
];

function clusterNotes(notes) {
  const clusters = [];
  for (const note of notes) {
    let hit = null;
    for (const cluster of clusters) {
      if (Math.hypot(cluster.x - note.x, cluster.y - note.y) < 5.5) { hit = cluster; break; }
    }
    if (hit) {
      hit.notes.push(note);
      hit.x = hit.notes.reduce((s, n) => s + n.x, 0) / hit.notes.length;
      hit.y = hit.notes.reduce((s, n) => s + n.y, 0) / hit.notes.length;
    } else {
      clusters.push({ x: note.x, y: note.y, notes: [note] });
    }
  }
  return clusters;
}

export function renderExplore(root) {
  const state = getState();
  const user = state.user;
  const home = user.home;
  const notes = visibleNotes();
  const clusters = clusterNotes(notes);
  let filter = 'near';

  const sortedNotes = () => {
    const list = notes.slice();
    if (filter === 'mine') return list.filter((n) => n.author.id === user.id);
    if (filter === 'new') return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (filter === 'hot') return list.sort((a, b) => (b.likedBy.length * 2 + b.replies.length) - (a.likedBy.length * 2 + a.replies.length));
    return list.sort((a, b) => distanceUnits(home, a) - distanceUnits(home, b));
  };

  root.innerHTML = `<section class="view">
    <header class="appbar">
      <div>
        <div class="eyebrow">國立臺南大學 · 府城校區</div>
        <h1 class="title">南大<span class="accent">分身</span></h1>
        <p class="subtitle">${notes.length} 則校園留言正在這裡發生</p>
      </div>
      <button class="icon-btn" id="game-btn" type="button" title="塗鴉躲貓貓" aria-label="塗鴉躲貓貓">🎨</button>
    </header>

    <div class="map-card">
      <div class="map-wrap" id="map-wrap">
        ${renderMapSVG()}
        <div class="pin-layer" id="pin-layer">
          ${clusters.map((c, i) => {
            const pendingOnly = c.notes.every((n) => n.status !== 'approved');
            const cls = c.notes.length === 1 ? (pendingOnly ? 'pending' : 'single') : '';
            return `<button class="map-pin ${cls}" type="button" style="left:${c.x.toFixed(2)}%;top:${c.y.toFixed(2)}%"
              data-cluster="${i}" aria-label="${c.notes.length} 則留言">
              ${c.notes.length === 1 ? '<span class="ring"></span>' : ''}${c.notes.length}
            </button>`;
          }).join('')}
          <span class="user-dot" style="left:${home.x}%;top:${home.y}%" aria-label="你的位置"></span>
        </div>
      </div>
      <div class="map-caption">
        <span>點擊圖釘查看留言 · 示意地圖</span>
        <span class="dots">
          <span><i class="dot brand"></i>留言</span>
          <span><i class="dot cyan"></i>單則</span>
          <span><i class="dot user"></i>你</span>
        </span>
      </div>
    </div>

    <div class="section-head">
      <h2>探索留言</h2>
      <span class="hint">走近即可在 AR 中看見</span>
    </div>
    <div class="chip-row" id="filters" role="group" aria-label="留言排序">
      ${FILTERS.map((f) => `<button class="chip" type="button" data-filter="${f.id}" aria-pressed="${f.id === filter}">${f.label}</button>`).join('')}
    </div>
    <div class="note-list mt-12" id="note-list"></div>

    <div class="section-head"><h2>期間限定</h2><span class="hint">規劃中的小遊戲</span></div>
    <button class="card" id="game-banner" type="button" style="display:flex;align-items:center;gap:12px;padding:14px;width:100%;text-align:left;border-color:rgba(251,146,60,.3);background:linear-gradient(120deg,rgba(251,146,60,.14),transparent 65%),var(--surface)">
      <span style="font-size:28px">🎨</span>
      <span class="grow">
        <b style="display:block;font-size:14px">塗鴉躲貓貓</b>
        <span class="small faint">在限定區域找出偽裝的化身，25 秒挑戰</span>
      </span>
      <span class="badge warn">試玩</span>
    </button>
  </section>`;

  const listEl = root.querySelector('#note-list');

  const paintList = () => {
    const list = sortedNotes();
    listEl.innerHTML = list.length
      ? list.map((n) => noteCardHTML(n)).join('')
      : `<div class="empty"><strong>這裡還很安靜</strong>成為第一個留下分身的人吧。</div>`;
    listEl.querySelectorAll('[data-note]').forEach((el) => {
      el.addEventListener('click', () => { location.hash = `#/note/${el.dataset.note}`; });
    });
  };
  paintList();

  root.querySelector('#filters').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    filter = btn.dataset.filter;
    root.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    paintList();
  });

  root.querySelector('#pin-layer').addEventListener('click', (e) => {
    const pin = e.target.closest('[data-cluster]');
    if (!pin) return;
    const cluster = clusters[Number(pin.dataset.cluster)];
    const content = `<div class="note-list">${cluster.notes.map((n) => noteCardHTML(n)).join('')}</div>`;
    openSheet({
      title: `📍 ${esc(cluster.notes[0].place)} · ${cluster.notes.length} 則留言`,
      content,
      onMount(body, close) {
        body.querySelectorAll('[data-note]').forEach((el) => {
          el.addEventListener('click', () => {
            close();
            location.hash = `#/note/${el.dataset.note}`;
          });
        });
      },
    });
  });

  root.querySelector('#game-btn').addEventListener('click', () => { location.hash = '#/game'; });
  root.querySelector('#game-banner').addEventListener('click', () => { location.hash = '#/game'; });
}
