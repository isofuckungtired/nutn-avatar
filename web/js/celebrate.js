/* 得獎級回饋：升級、解鎖徽章與彩帶動畫，全部零依賴。 */
import { haptic } from './haptic.js';
import { esc } from './ui.js';

const COLORS = ['#7c5cff', '#22d3ee', '#34d399', '#fbbf24', '#fb7185', '#ffffff'];
const queue = [];
let active = false;

function reducedMotion() {
  try {
    return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  } catch {
    return false;
  }
}

function confettiBurst() {
  if (reducedMotion()) return;
  const root = document.getElementById('celebrate-root') || document.body;
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti-canvas';
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(dpr, dpr);
  root.appendChild(canvas);

  const particles = Array.from({ length: 120 }, () => ({
    x: w * (0.18 + Math.random() * 0.64),
    y: h * 0.3 + Math.random() * 30,
    vx: (Math.random() - 0.5) * 9,
    vy: -Math.random() * 9 - 2,
    g: 0.22,
    size: 4 + Math.random() * 7,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.35,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    round: Math.random() < 0.5,
  }));
  const start = performance.now();

  const step = (now) => {
    const t = (now - start) / 1800;
    ctx.clearRect(0, 0, w, h);
    for (const p of particles) {
      p.vy += p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.995;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      ctx.restore();
    }
    if (t < 1) requestAnimationFrame(step);
    else canvas.remove();
  };
  requestAnimationFrame(step);
}

function show(item) {
  const root = document.getElementById('celebrate-root');
  if (!root) {
    active = false;
    return;
  }
  const layer = document.createElement('div');
  layer.className = 'celebrate-layer';
  const badgeLine = item.badges?.length
    ? `<div class="celebrate-badges">${item.badges.map((badge) => `<span class="celebrate-badge">${esc(badge.emoji)} ${esc(badge.name)}</span>`).join('')}</div>`
    : '';
  layer.innerHTML = `<div class="celebrate-card" role="status" aria-live="polite">
    <span class="celebrate-spark s1"></span>
    <span class="celebrate-spark s2"></span>
    <span class="celebrate-spark s3"></span>
    <div class="celebrate-emoji">${item.emoji || '🎉'}</div>
    <h2>${esc(item.title)}</h2>
    <p>${esc(item.subtitle || '')}</p>
    ${badgeLine}
    <button class="btn primary block" type="button">太棒了</button>
  </div>`;

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    window.removeEventListener('keydown', onKey);
    layer.classList.add('out');
    setTimeout(() => {
      layer.remove();
      active = false;
      next();
    }, 240);
  };
  const onKey = (event) => { if (event.key === 'Escape') close(); };

  layer.addEventListener('click', (event) => {
    if (event.target === layer) close();
  });
  layer.querySelector('button').addEventListener('click', close);
  window.addEventListener('keydown', onKey);
  const timer = setTimeout(close, 4200);

  root.appendChild(layer);
  confettiBurst();
  haptic([12, 40, 22]);
  active = true;
}

function next() {
  if (active || !queue.length) return;
  const item = queue.shift();
  show(item);
}

function enqueue(item) {
  queue.push(item);
  if (!active) next();
}

export function celebrate({ title, subtitle = '', emoji = '🎉', badges = [] } = {}) {
  if (!title) return;
  enqueue({ title, subtitle, emoji, badges });
}

export function initCelebrations() {
  if (initCelebrations.done) return;
  initCelebrations.done = true;
  window.addEventListener('app:achievement', (event) => {
    const { badges = [], levelUp = null } = event.detail || {};
    if (levelUp) {
      enqueue({
        emoji: '🚀',
        title: `升級 Lv.${levelUp.level}`,
        subtitle: `${levelUp.title}・你的校園影響力又往前一步了`,
        badges,
      });
    } else if (badges.length) {
      enqueue({
        emoji: badges.length > 1 ? '🏆' : '🏅',
        title: badges.length > 1 ? `解鎖 ${badges.length} 個徽章` : '解鎖新徽章',
        subtitle: badges.map((badge) => `${badge.emoji} ${badge.name}`).join('・'),
        badges,
      });
    }
  });
}
