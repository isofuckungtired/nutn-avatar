/* 2D 組合式化身：以 SVG 圖層組合髮型、服裝、配件與配色。 */

let seq = 0;

export const DEFAULT_AVATAR = {
  skin: '#f2c9a8',
  hair: '#2b2b33',
  outfit: '#7c5cff',
  accent: '#22d3ee',
  hairStyle: 'bangs',
  outfitStyle: 'hoodie',
  accessory: 'none',
};

export const PALETTES = {
  skin: ['#f7d9c4', '#f2c9a8', '#e0aa82', '#c08056', '#9a6138', '#6f4527'],
  hair: ['#26262e', '#4a332a', '#75512f', '#a86b3c', '#d9b06c', '#8e7cc3', '#4c6ef5', '#e85d75'],
  outfit: ['#7c5cff', '#22d3ee', '#34d399', '#f59e0b', '#fb7185', '#e2e8f0', '#334155', '#0f172a'],
  accent: ['#22d3ee', '#f472b6', '#facc15', '#a3e635', '#fb923c', '#ffffff', '#7c5cff', '#34d399'],
};

export const HAIR_STYLES = [
  { id: 'short', label: '短髮' },
  { id: 'bangs', label: '瀏海' },
  { id: 'twin', label: '雙馬尾' },
  { id: 'bun', label: '丸子頭' },
  { id: 'long', label: '長髮' },
];

export const OUTFIT_STYLES = [
  { id: 'tee', label: 'T恤' },
  { id: 'hoodie', label: '帽T' },
  { id: 'shirt', label: '襯衫' },
  { id: 'jacket', label: '外套' },
];

export const ACCESSORIES = [
  { id: 'none', label: '無' },
  { id: 'glasses', label: '眼鏡' },
  { id: 'cap', label: '帽子' },
  { id: 'headphones', label: '耳機' },
  { id: 'scarf', label: '圍巾' },
];

function clampColor(value, fallback) {
  return /^#[0-9a-f]{6}$/i.test(value || '') ? value : fallback;
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

function hairBack(style, hair) {
  switch (style) {
    case 'long':
      return `<path d="M33 52C33 29 45 20 60 20s27 9 27 32l2 34c0 10-10 14-18 12l-2-26H51l-2 26c-8 2-18-2-18-12Z" fill="${hair}"/>`;
    case 'twin':
      return `
        <circle cx="27" cy="66" r="12" fill="${hair}"/>
        <circle cx="93" cy="66" r="12" fill="${hair}"/>
        <circle cx="27" cy="66" r="12" fill="url(#hairShine)" opacity=".35"/>
        <circle cx="93" cy="66" r="12" fill="url(#hairShine)" opacity=".35"/>`;
    case 'bun':
      return `<circle cx="60" cy="23" r="11" fill="${hair}"/><circle cx="60" cy="23" r="11" fill="url(#hairShine)" opacity=".3"/>`;
    default:
      return '';
  }
}

function hairFront(style, hair) {
  const cap = `<path d="M34 57C34 35 45 26 60 26s26 9 26 31c-6-12-15-17-26-17s-20 5-26 17Z" fill="${hair}"/>`;
  switch (style) {
    case 'bangs':
      return `<path d="M34 58C34 35 45 25 60 25s26 10 26 33c-3-10-7-15-12-10-3-8-9-10-14-3-5-7-11-5-14 3-5-5-9 0-12 10Z" fill="${hair}"/>
        <path d="M38 50c4 8 8 10 12 2M50 44c4 9 9 11 13 2M63 44c4 9 9 8 12 0M75 48c3 8 6 9 9 3" stroke="url(#hairShine)" stroke-width="2" fill="none" stroke-linecap="round" opacity=".35"/>`;
    case 'long':
      return `${cap}<path d="M36 58c2-12 10-19 24-19s22 7 24 19c-6-9-14-13-24-13s-18 4-24 13Z" fill="${hair}"/>`;
    case 'twin':
      return `${cap}<path d="M35 51c6-14 15-20 25-20s19 6 25 20c-6-7-13-10-25-10s-19 3-25 10Z" fill="${hair}"/>`;
    case 'bun':
      return `${cap}<path d="M37 52c5-13 14-19 23-19s18 6 23 19c-6-7-13-10-23-10s-17 3-23 10Z" fill="${hair}"/>`;
    default:
      return `${cap}<path d="M38 49c5-11 13-16 22-16s17 5 22 16c-6-6-13-9-22-9s-16 3-22 9Z" fill="url(#hairShine)" opacity=".22"/>`;
  }
}

function outfit(style, color, accent) {
  const dark = shade(color, -28);
  const light = shade(color, 18);
  const body = `<path d="M27 124c0-20 13-32 33-32s33 12 33 32Z" fill="${color}"/>`;
  switch (style) {
    case 'hoodie':
      return `${body}
        <path d="M45 94c4 12 26 12 30 0 6 3 9 8 10 13-14 8-36 8-50 0 1-5 4-10 10-13Z" fill="${dark}"/>
        <path d="M53 101v13M67 101v13" stroke="${light}" stroke-width="2" stroke-linecap="round"/>
        <circle cx="53" cy="116" r="2" fill="${accent}"/><circle cx="67" cy="116" r="2" fill="${accent}"/>`;
    case 'shirt':
      return `${body}
        <path d="m53 94 7 8 7-8-7-3Z" fill="#eef2ff" opacity=".9"/>
        <path d="M60 100v19" stroke="${dark}" stroke-width="1.6"/>
        <circle cx="60" cy="106" r="1.5" fill="${dark}"/><circle cx="60" cy="113" r="1.5" fill="${dark}"/>`;
    case 'jacket':
      return `${body}
        <path d="M46 96c7 2 12 6 14 12v16H44c-1-12 0-21 2-28Z" fill="${light}"/>
        <path d="M74 96c-7 2-12 6-14 12v16h16c1-12 0-21-2-28Z" fill="${light}"/>
        <path d="M60 100v24" stroke="${dark}" stroke-width="2"/>
        <path d="m50 98 10 6-6 6Z" fill="${dark}"/><path d="m70 98-10 6 6 6Z" fill="${dark}"/>`;
    default:
      return `${body}
        <path d="M51 93c3 6 15 6 18 0" stroke="${dark}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <path d="M43 116c0-8 3-14 8-17" stroke="${light}" stroke-width="2" opacity=".5" fill="none"/>`;
  }
}

function accessory(id, accent, hairColor) {
  switch (id) {
    case 'glasses':
      return `<g fill="rgba(255,255,255,.06)" stroke="#1f2533" stroke-width="2">
        <circle cx="51" cy="56" r="7.4"/><circle cx="69" cy="56" r="7.4"/>
        <path d="M58.4 56h3.2M43.6 54l-4-2M76.4 54l4-2" fill="none" stroke-linecap="round"/>
      </g>`;
    case 'cap':
      return `<g>
        <path d="M34 50c0-15 8-25 26-25s26 10 26 25Z" fill="${accent}"/>
        <path d="M84 46c10 0 16 4 17 9-9 5-17 4-23-3Z" fill="${shade(accent, -32)}"/>
        <path d="M34 50h26" stroke="${shade(accent, 30)}" stroke-width="2" opacity=".6"/>
      </g>`;
    case 'headphones':
      return `<g>
        <path d="M33 55c0-18 12-28 27-28s27 10 27 28" stroke="${accent}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <rect x="26" y="50" width="10" height="18" rx="4.5" fill="${shade(accent, -22)}"/>
        <rect x="84" y="50" width="10" height="18" rx="4.5" fill="${shade(accent, -22)}"/>
      </g>`;
    case 'scarf':
      return `<g>
        <path d="M45 85c9 7 21 7 30 0l2 9c-11 8-23 8-34 0Z" fill="${accent}"/>
        <path d="M68 93l6 14-8 1-4-13Z" fill="${shade(accent, -20)}"/>
      </g>`;
    default:
      return '';
  }
}

/**
 * @param {object} config AvatarConfig
 * @returns {string} inline SVG markup
 */
export function avatarSVG(config = {}) {
  const cfg = { ...DEFAULT_AVATAR, ...config };
  const skin = clampColor(cfg.skin, DEFAULT_AVATAR.skin);
  const hair = clampColor(cfg.hair, DEFAULT_AVATAR.hair);
  const color = clampColor(cfg.outfit, DEFAULT_AVATAR.outfit);
  const accent = clampColor(cfg.accent, DEFAULT_AVATAR.accent);
  const id = `av${++seq}`;
  const skinShade = shade(skin, -22);
  const hairShadow = shade(hair, 20);

  return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="校園化身">
    <defs>
      <radialGradient id="bg${id}" cx="50%" cy="32%" r="72%">
        <stop offset="0%" stop-color="${accent}" stop-opacity=".42"/>
        <stop offset="60%" stop-color="${accent}" stop-opacity=".08"/>
        <stop offset="100%" stop-color="#0b1020" stop-opacity=".9"/>
      </radialGradient>
      <linearGradient id="shirt${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${shade(color, 24)}"/>
        <stop offset="100%" stop-color="${color}"/>
      </linearGradient>
      <linearGradient id="hs${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${hairShadow}"/>
        <stop offset="100%" stop-color="${hair}"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="60" fill="url(#bg${id})"/>
    <circle cx="60" cy="60" r="58" fill="none" stroke="rgba(255,255,255,.08)"/>
    ${hairBack(cfg.hairStyle, hair).replaceAll('url(#hairShine)', `url(#hs${id})`)}
    ${outfit(cfg.outfitStyle, color, accent).replaceAll('fill="' + color + '"', 'fill="url(#shirt' + id + ')"')}
    <path d="M54 76h12v12H54z" fill="${skinShade}"/>
    <circle cx="34" cy="58" r="5" fill="${skin}"/>
    <circle cx="86" cy="58" r="5" fill="${skin}"/>
    <circle cx="60" cy="55" r="25" fill="${skin}"/>
    <ellipse cx="60" cy="66" rx="16" ry="12" fill="${skinShade}" opacity=".18"/>
    ${hairFront(cfg.hairStyle, hair).replaceAll('url(#hairShine)', `url(#hs${id})`)}
    <ellipse cx="43" cy="64" rx="5" ry="3" fill="#ff8fa3" opacity=".38"/>
    <ellipse cx="77" cy="64" rx="5" ry="3" fill="#ff8fa3" opacity=".38"/>
    <circle cx="51.5" cy="56" r="3.1" fill="#20222b"/>
    <circle cx="68.5" cy="56" r="3.1" fill="#20222b"/>
    <circle cx="52.4" cy="55.1" r="1" fill="#fff"/>
    <circle cx="69.4" cy="55.1" r="1" fill="#fff"/>
    <path d="M48 49.5c1.6-1.4 4-1.6 5.7-.5M66.3 49c1.7-1.1 4.1-.9 5.7.5" stroke="${hairShadow}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M56.6 65.4c2 2.2 4.8 2.2 6.8 0" stroke="#b4555f" stroke-width="1.7" fill="none" stroke-linecap="round"/>
    ${accessory(cfg.accessory, accent, hair)}
  </svg>`;
}

export function randomAvatar() {
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  return {
    skin: pick(PALETTES.skin),
    hair: pick(PALETTES.hair),
    outfit: pick(PALETTES.outfit),
    accent: pick(PALETTES.accent),
    hairStyle: pick(HAIR_STYLES).id,
    outfitStyle: pick(OUTFIT_STYLES).id,
    accessory: pick(ACCESSORIES).id,
  };
}
