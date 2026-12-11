import { DEFAULT_AVATAR, avatarSVG } from '../avatar.js';
import { INTERESTS } from '../data.js';
import { mountEditor } from '../editor.js';
import { createUser, isSchoolEmail } from '../store.js';
import { esc, toast } from '../ui.js';

export function renderOnboarding(root) {
  let step = 1;
  const draft = {
    email: '',
    nickname: '',
    avatar: { ...DEFAULT_AVATAR, hairStyle: 'bangs', outfitStyle: 'hoodie', accessory: 'glasses' },
    interests: new Set(),
  };

  const heroAvatar = avatarSVG({
    ...DEFAULT_AVATAR,
    hairStyle: 'twin',
    outfit: '#7c5cff',
    accent: '#22d3ee',
    accessory: 'headphones',
  });

  const stepsHTML = `<div class="steps three">
    ${[1, 2, 3].map((n) => `<i class="${n < step ? 'done' : n === step ? 'on' : ''}"></i>`).join('')}
    <span class="steps-label">步驟 ${step} / 3</span>
  </div>`;

  const finish = () => {
    if (finish.done) return;
    finish.done = true;
    createUser({
      email: draft.email,
      nickname: draft.nickname,
      avatar: draft.avatar,
      interests: [...draft.interests],
    });
    toast(`歡迎加入，${draft.nickname}！已完成每日任務起點`, 'ok', 3000);
    if (location.hash === '#/explore' || location.hash === '') {
      window.dispatchEvent(new Event('app:refresh'));
    } else {
      location.hash = '#/explore';
    }
  };

  const paint = () => {
    if (step === 1) {
      root.innerHTML = `<section class="onboarding">
        <div class="brand-hero">
          <div class="logo">${heroAvatar}</div>
          <h1>南大<span>分身</span></h1>
          <p>國立臺南大學 · 校園 AR 社交<br/>把化身與留言，留在真實的校園角落。</p>
        </div>

        <div class="steps three"><i class="on"></i><i></i><i></i><span class="steps-label">步驟 1 / 3</span></div>

        <form class="card onboard-card" id="ob-form" novalidate>
          <div class="field">
            <label for="ob-email">校內信箱</label>
            <input class="input" id="ob-email" type="email" inputmode="email" autocomplete="email"
              placeholder="例如 a1121234@mail.nutn.edu.tw" value="${esc(draft.email)}" />
          </div>
          <div class="field">
            <label for="ob-name">顯示暱稱</label>
            <input class="input" id="ob-name" type="text" maxlength="12" autocomplete="nickname"
              placeholder="2–12 個字，介面只會顯示暱稱" value="${esc(draft.nickname)}" />
          </div>
          <p class="form-error" id="ob-error"></p>
          <button class="btn primary block" type="submit">下一步：捏分身 →</button>
          <div class="hr-label">或</div>
          <button class="btn ghost block" type="button" id="ob-guest">以訪客身分試玩</button>
          <p class="onboard-note">
            僅限校內信箱使用；本 Web 版為示範，資料只存在你的瀏覽器，<br/>
            不會上傳到任何伺服器，也不會開啟相機直到你允許。
          </p>
        </form>
      </section>`;

      const form = root.querySelector('#ob-form');
      const error = root.querySelector('#ob-error');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = root.querySelector('#ob-email').value.trim();
        const name = root.querySelector('#ob-name').value.trim();
        if (!isSchoolEmail(email)) {
          error.textContent = '請使用 @nutn.edu.tw 或 @mail.nutn.edu.tw 校內信箱。';
          return;
        }
        if (name.length < 2 || name.length > 12) {
          error.textContent = '暱稱請填 2–12 個字。';
          return;
        }
        error.textContent = '';
        draft.email = email;
        draft.nickname = name;
        step = 2;
        paint();
      });

      root.querySelector('#ob-guest').addEventListener('click', () => {
        draft.email = '';
        draft.nickname = `訪客${Math.floor(Math.random() * 90 + 10)}`;
        step = 2;
        paint();
      });
      return;
    }

    if (step === 2) {
      root.innerHTML = `<section class="onboarding">
        <div class="appbar" style="padding-top:0">
          <div>
            <div class="eyebrow">步驟 2 / 3</div>
            <h1 class="title">捏一個你的分身</h1>
            <p class="subtitle">${esc(draft.nickname)}，挑選喜歡的造型吧。</p>
          </div>
          <button class="btn small ghost" id="ob-back" type="button">返回</button>
        </div>
        ${stepsHTML}
        <div id="ob-editor"></div>
      </section>`;

      root.querySelector('#ob-back').addEventListener('click', () => {
        step = 1;
        paint();
      });

      mountEditor(root.querySelector('#ob-editor'), {
        initial: draft.avatar,
        saveLabel: '下一步：選擇興趣',
        onSave: (avatar) => {
          draft.avatar = avatar;
          step = 3;
          paint();
        },
      });
      return;
    }

    root.innerHTML = `<section class="onboarding">
      <div class="appbar" style="padding-top:0">
        <div>
          <div class="eyebrow">步驟 3 / 3</div>
          <h1 class="title">你對什麼有興趣？</h1>
          <p class="subtitle">最多選 6 個，首頁會優先推薦相關留言與活動。</p>
        </div>
        <button class="btn small ghost" id="ob-back" type="button">返回</button>
      </div>
      ${stepsHTML}

      <div class="onboard-summary">
        <span class="summary-ava">${avatarSVG(draft.avatar)}</span>
        <div class="grow">
          <b>${esc(draft.nickname)}</b>
          <span class="small faint">${draft.email ? esc(draft.email) : '訪客模式（不綁定信箱）'}</span>
        </div>
        <span class="badge brand">即將加入</span>
      </div>

      <div class="interest-grid" id="interest-grid">
        ${INTERESTS.map((i) => `<button class="interest-btn ${draft.interests.has(i.id) ? 'on' : ''}" type="button"
          data-interest="${i.id}" aria-pressed="${draft.interests.has(i.id)}"><span>${i.emoji}</span>${esc(i.label)}</button>`).join('')}
      </div>

      <p class="small faint center" id="interest-count">已選 ${draft.interests.size} / 6</p>

      <div class="card onboard-reward">
        <span>🎁</span>
        <div class="grow">
          <b>新手禮：40 XP 與每日任務</b>
          <span class="small faint">每天簽到、留言與回覆都能升級，解鎖徽章與校園優惠。</span>
        </div>
      </div>

      <button class="btn primary block mt-12" id="ob-finish" type="button" ${draft.interests.size ? '' : 'disabled'}>建立分身並進入</button>
      <button class="btn ghost block mt-8" id="ob-skip" type="button">先跳過，稍後在個人頁選</button>
      <p class="onboard-note">本 Web 版為示範，資料只存在你的瀏覽器；你可以隨時在「我的」修改興趣。</p>
    </section>`;

    root.querySelector('#ob-back').addEventListener('click', () => {
      step = 2;
      paint();
    });

    const grid = root.querySelector('#interest-grid');
    const countEl = root.querySelector('#interest-count');
    const finishBtn = root.querySelector('#ob-finish');
    const skipBtn = root.querySelector('#ob-skip');

    const sync = () => {
      countEl.textContent = `已選 ${draft.interests.size} / 6`;
      finishBtn.disabled = draft.interests.size === 0;
    };

    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-interest]');
      if (!btn) return;
      const id = btn.dataset.interest;
      if (draft.interests.has(id)) draft.interests.delete(id);
      else if (draft.interests.size >= 6) { toast('最多選擇 6 個興趣', 'warn'); return; }
      else draft.interests.add(id);
      btn.classList.toggle('on', draft.interests.has(id));
      btn.setAttribute('aria-pressed', String(draft.interests.has(id)));
      sync();
    });

    finishBtn.addEventListener('click', () => {
      if (!draft.interests.size) { toast('請至少選一個興趣', 'warn'); return; }
      finish();
    });
    skipBtn.addEventListener('click', finish);
  };

  paint();
}
