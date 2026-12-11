/* 抽象化校園地圖（示意，非實際比例）。座標為 0–100 的百分比。 */

export const MAP = { width: 100, height: 100 };
export const METERS_PER_UNIT = 4;
export const DEFAULT_HOME = { x: 50, y: 94 };
export const AR_RADIUS_UNITS = 75; // 約 300 公尺

const KIND_COLORS = {
  study: { fill: '#1f3159', stroke: '#4267a8' },
  classroom: { fill: '#292a55', stroke: '#54508f' },
  admin: { fill: '#45243a', stroke: '#8a4767' },
  activity: { fill: '#173a47', stroke: '#2f7c90' },
  food: { fill: '#3a301d', stroke: '#7a6430' },
  dorm: { fill: '#332643', stroke: '#6b4f8a' },
  construction: { fill: '#3a2e1c', stroke: '#8a6a2e' },
  toilet: { fill: '#26313d', stroke: '#4b6076' },
};

export const BUILDINGS = [
  { id: 'library', label: '圖書館', x: 7, y: 21, w: 24, h: 15, kind: 'study' },
  { id: 'chengzheng', label: '誠正大樓', x: 7, y: 46, w: 26, h: 14, kind: 'classroom' },
  { id: 'wenhui', label: '文薈樓', x: 58, y: 45, w: 28, h: 13, kind: 'classroom' },
  { id: 'red', label: '紅樓', x: 39, y: 27, w: 16, h: 10, kind: 'admin' },
  { id: 'activity', label: '活動中心', x: 69, y: 17, w: 23, h: 14, kind: 'activity' },
  { id: 'cafeteria', label: '學餐', x: 57, y: 4, w: 18, h: 10, kind: 'food' },
  { id: 'dorm', label: '宿舍', x: 78, y: 78, w: 16, h: 14, kind: 'dorm' },
  { id: 'construction', label: '施工區', x: 4, y: 4, w: 12, h: 10, kind: 'construction' },
  { id: 'toilet', label: '', x: 36, y: 42.5, w: 4.5, h: 4.5, kind: 'toilet' },
];

const BLOCKED_KINDS = new Set(['classroom', 'dorm', 'admin', 'construction', 'toilet']);

export const TRACK = { x: 37, y: 74, rx: 21, ry: 13 };

export const LANDMARKS = [
  ...BUILDINGS.filter((b) => b.kind !== 'toilet').map((b) => ({
    id: b.id,
    name: b.label,
    x: b.x + b.w / 2,
    y: b.y + b.h / 2,
  })),
  { id: 'track', name: '操場', x: TRACK.x, y: TRACK.y },
  { id: 'gate', name: '大門', x: 50, y: 96 },
];

export function isBlocked(x, y) {
  const margin = 0.8;
  for (const b of BUILDINGS) {
    if (!BLOCKED_KINDS.has(b.kind)) continue;
    if (x >= b.x - margin && x <= b.x + b.w + margin && y >= b.y - margin && y <= b.y + b.h + margin) {
      return { ...b, name: b.label || '廁所' };
    }
  }
  return null;
}

export function nearestPlace(x, y) {
  let best = LANDMARKS[0];
  let bestDist = Infinity;
  for (const spot of LANDMARKS) {
    const d = Math.hypot(spot.x - x, spot.y - y);
    if (d < bestDist) { bestDist = d; best = spot; }
  }
  return { ...best, distance: bestDist };
}

export function distanceUnits(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function distanceMeters(a, b) {
  return Math.round(distanceUnits(a, b) * METERS_PER_UNIT);
}

export function bearingDegrees(from, to) {
  const angle = (Math.atan2(to.x - from.x, -(to.y - from.y)) * 180) / Math.PI;
  return (angle + 360) % 360;
}

export function normalizeAngle(deg) {
  return ((deg + 180) % 360 + 360) % 360 - 180;
}

export function placeLabel(x, y) {
  const near = nearestPlace(x, y);
  if (near.distance < 7) return near.name;
  return `${near.name}附近`;
}

function buildingSVG(b) {
  const c = KIND_COLORS[b.kind] || KIND_COLORS.classroom;
  const stripes = b.kind === 'construction'
    ? `<pattern id="hg-${b.id}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
         <rect width="4" height="4" fill="${c.fill}"/>
         <line x1="0" y1="0" x2="0" y2="4" stroke="#a07a2e" stroke-width="1.6" opacity=".55"/>
       </pattern>`
    : '';
  const fill = b.kind === 'construction' ? `url(#hg-${b.id})` : c.fill;
  return `<g>
    ${stripes}
    <rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="1.6"
      fill="${fill}" stroke="${c.stroke}" stroke-width=".55"/>
    ${b.label ? `<text x="${b.x + b.w / 2}" y="${b.y + b.h / 2 + 1.1}" text-anchor="middle"
      font-size="${b.w < 12 ? 2.1 : 2.5}" font-weight="700" fill="#dbe4ff" opacity=".88">${b.label}</text>` : ''}
  </g>`;
}

function trees() {
  const spots = [
    [16, 40], [35, 20], [55, 22], [64, 38], [97, 45], [96, 62], [8, 67],
    [59, 66], [70, 60], [24, 88], [62, 92], [88, 70], [5, 88], [42, 4],
  ];
  return spots.map(([x, y], i) => `
    <g opacity=".9">
      <circle cx="${x}" cy="${y}" r="${1.5 + (i % 3) * 0.35}" fill="#1c4a38"/>
      <circle cx="${x + 0.6}" cy="${y - 0.6}" r="${1 + (i % 2) * 0.3}" fill="#2a6b4f"/>
    </g>`).join('');
}

export function renderMapSVG({ dim = false } = {}) {
  const footerY = 96;
  return `<svg class="map-svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-label="校園示意地圖">
    <defs>
      <linearGradient id="mg-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0b1526"/>
        <stop offset="100%" stop-color="#080f1c"/>
      </linearGradient>
      <radialGradient id="mg-glow" cx="45%" cy="38%" r="65%">
        <stop offset="0%" stop-color="#1a2b4d" stop-opacity=".55"/>
        <stop offset="100%" stop-color="#0a1222" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="100" height="100" fill="url(#mg-bg)"/>
    <rect width="100" height="100" fill="url(#mg-glow)"/>

    <!-- 綠地 -->
    <ellipse cx="37" cy="74" rx="27" ry="18" fill="#10251f" opacity=".9"/>
    <ellipse cx="20" cy="16" rx="13" ry="9" fill="#10251f" opacity=".55"/>
    <ellipse cx="84" cy="60" rx="14" ry="10" fill="#10251f" opacity=".45"/>

    <!-- 步道 -->
    <path d="M50 96V72M50 72 22 60M50 72 76 58M22 60V38M76 58V38M50 30V12M50 30 22 38M50 30 76 38"
      stroke="#1c2740" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    <path d="M50 96V72M50 72 22 60M50 72 76 58M22 60V38M76 58V38M50 30V12M50 30 22 38M50 30 76 38"
      stroke="#2a3a5e" stroke-width=".7" stroke-linecap="round" fill="none" stroke-dasharray="2 2.6"/>

    <!-- 操場 -->
    <ellipse cx="${TRACK.x}" cy="${TRACK.y}" rx="${TRACK.rx}" ry="${TRACK.ry}" fill="#3a2230" stroke="#5c3446" stroke-width=".6"/>
    <ellipse cx="${TRACK.x}" cy="${TRACK.y}" rx="${TRACK.rx - 4.5}" ry="${TRACK.ry - 4}" fill="#14301f" stroke="#2c5a3d" stroke-width=".45"/>
    <ellipse cx="${TRACK.x}" cy="${TRACK.y}" rx="${TRACK.rx - 2.2}" ry="${TRACK.ry - 2}" fill="none" stroke="#6b3c52" stroke-width=".4" stroke-dasharray="1.5 2"/>
    <text x="${TRACK.x}" y="${TRACK.y + 1}" text-anchor="middle" font-size="2.4" font-weight="700" fill="#7fd6a6" opacity=".75">操場</text>

    ${BUILDINGS.map(buildingSVG).join('')}
    ${trees()}

    <!-- 大門 -->
    <g>
      <rect x="42" y="${footerY - 1}" width="16" height="4.5" rx="1.2" fill="#1d2b47" stroke="#3a5586" stroke-width=".5"/>
      <text x="50" y="${footerY + 2.2}" text-anchor="middle" font-size="2.2" font-weight="700" fill="#9fb4dd">大門</text>
    </g>

    <text x="96" y="8" text-anchor="end" font-size="2" fill="#5c6885">N ↑</text>
    ${dim ? '<rect width="100" height="100" fill="#050912" opacity=".35"/>' : ''}
  </svg>`;
}
