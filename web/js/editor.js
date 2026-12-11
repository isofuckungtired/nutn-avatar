import {
  ACCESSORIES,
  DEFAULT_AVATAR,
  HAIR_STYLES,
  OUTFIT_STYLES,
  PALETTES,
  avatarSVG,
  randomAvatar,
} from './avatar.js';

const TABS = [
  { id: 'hair', label: '髮型' },
  { id: 'outfit', label: '服裝' },
  { id: 'accessory', label: '配件' },
  { id: 'color', label: '配色' },
];

const COLOR_GROUPS = [
  { key: 'skin', label: '膚色' },
  { key: 'hair', label: '髮色' },
  { key: 'outfit', label: '衣著' },
  { key: 'accent', label: '點綴' },
];

/**
 * 將化身編輯器掛載到容器。
 * @param {HTMLElement} container
 * @param {{initial?: object, onSave?: (cfg:object)=>void, saveLabel?: string}} options
 */
export function mountEditor(container, { initial = DEFAULT_AVATAR, onSave, saveLabel = '儲存分身' } = {}) {
  let cfg = { ...DEFAULT_AVATAR, ...initial };
  let tab = 'hair';

  container.innerHTML = `<div class="editor">
    <div class="editor-stage">
      <span class="ava" id="ed-preview" style="--s:168px">${avatarSVG(cfg)}</span>
    </div>
    <div class="row">
      <div class="grow small faint">組合髮型、服裝、配件與配色，做出你的校園分身。</div>
      <button class="btn small ghost" id="ed-random" type="button">🎲 隨機</button>
    </div>
    <div class="editor-tabs" role="tablist" id="ed-tabs">
      ${TABS.map((t) => `<button role="tab" data-tab="${t.id}" aria-selected="${t.id === tab}">${t.label}</button>`).join('')}
    </div>
    <div id="ed-panel"></div>
    <div class="row" style="gap:8px">
      <button class="btn primary grow" id="ed-save" type="button">${saveLabel}</button>
    </div>
    <p class="small faint center">第一版採 2D 立繪呈現，之後可替換為 3D 模型。</p>
  </div>`;

  const preview = container.querySelector('#ed-preview');
  const panel = container.querySelector('#ed-panel');

  const paintPreview = () => {
    preview.innerHTML = avatarSVG(cfg);
  };

  const optionButton = (active, inner, attrs) =>
    `<button class="option" type="button" aria-pressed="${active}" ${attrs}>${inner}</button>`;

  const paintPanel = () => {
    if (tab === 'hair') {
      panel.innerHTML = `<div class="option-grid">${HAIR_STYLES.map((s) =>
        optionButton(cfg.hairStyle === s.id, `${avatarSVG({ ...cfg, hairStyle: s.id, accessory: 'none' })}<span>${s.label}</span>`, `data-hair="${s.id}"`),
      ).join('')}</div>`;
    } else if (tab === 'outfit') {
      panel.innerHTML = `<div class="option-grid">${OUTFIT_STYLES.map((s) =>
        optionButton(cfg.outfitStyle === s.id, `${avatarSVG({ ...cfg, outfitStyle: s.id })}<span>${s.label}</span>`, `data-outfit="${s.id}"`),
      ).join('')}</div>`;
    } else if (tab === 'accessory') {
      panel.innerHTML = `<div class="option-grid">${ACCESSORIES.map((s) =>
        optionButton(cfg.accessory === s.id, `${avatarSVG({ ...cfg, accessory: s.id })}<span>${s.label}</span>`, `data-acc="${s.id}"`),
      ).join('')}</div>`;
    } else {
      panel.innerHTML = `<div style="display:grid;gap:16px">${COLOR_GROUPS.map((group) => `
        <div class="field">
          <label>${group.label}</label>
          <div class="swatches">${PALETTES[group.key].map((color) =>
            `<button class="swatch" type="button" title="${color}" style="background:${color}"
              aria-pressed="${cfg[group.key] === color}" data-color="${group.key}" data-value="${color}"></button>`,
          ).join('')}</div>
        </div>`).join('')}</div>`;
    }
  };

  container.addEventListener('click', (e) => {
    const target = e.target.closest('button');
    if (!target) return;

    if (target.dataset.tab) {
      tab = target.dataset.tab;
      container.querySelectorAll('#ed-tabs button').forEach((b) => b.setAttribute('aria-selected', String(b === target)));
      paintPanel();
      return;
    }
    if (target.id === 'ed-random') {
      cfg = { ...cfg, ...randomAvatar() };
      paintPreview();
      paintPanel();
      return;
    }
    if (target.dataset.hair) cfg = { ...cfg, hairStyle: target.dataset.hair };
    else if (target.dataset.outfit) cfg = { ...cfg, outfitStyle: target.dataset.outfit };
    else if (target.dataset.acc) cfg = { ...cfg, accessory: target.dataset.acc };
    else if (target.dataset.color) cfg = { ...cfg, [target.dataset.color]: target.dataset.value };
    else if (target.id === 'ed-save') {
      onSave?.({ ...cfg });
      return;
    } else return;

    paintPreview();
    paintPanel();
  });

  paintPanel();
  return {
    getAvatar: () => ({ ...cfg }),
  };
}
