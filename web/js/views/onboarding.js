import { DEFAULT_AVATAR, avatarSVG } from '../avatar.js';
import { mountEditor } from '../editor.js';
import { createUser, isSchoolEmail } from '../store.js';
import { esc, toast } from '../ui.js';

export function renderOnboarding(root) {
  let step = 1;
  const draft = {
    email: '',
    nickname: '',
    avatar: { ...DEFAULT_AVATAR, hairStyle: 'bangs', outfitStyle: 'hoodie', accessory: 'glasses' },
  };

  const heroAvatar = avatarSVG({
    ...DEFAULT_AVATAR,
    hairStyle: 'twin',
    outfit: '#7c5cff',
    accent: '#22d3ee',
    accessory: 'headphones',
  });

  const paint = () => {
    if (step === 1) {
      root.innerHTML = `<section class="onboarding">
        <div class="brand-hero">
          <div class="logo">${heroAvatar}</div>
          <h1>南大<span>分身</span></h1>
          <p>國立臺南大學 · 校園 AR 社交<br/>把化身與留言，留在真實的校園角落。</p>
        </div>

        <div class="steps"><i class="on"></i><i></i></div>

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
          <button class="btn primary block" type="submit">建立我的分身 →</button>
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

    root.innerHTML = `<section class="onboarding">
      <div class="appbar" style="padding-top:0">
        <div>
          <div class="eyebrow">步驟 2 / 2</div>
          <h1 class="title">捏一個你的分身</h1>
          <p class="subtitle">${esc(draft.nickname)}，挑選喜歡的造型吧。</p>
        </div>
        <button class="btn small ghost" id="ob-back" type="button">返回</button>
      </div>
      <div id="ob-editor"></div>
    </section>`;

    root.querySelector('#ob-back').addEventListener('click', () => {
      step = 1;
      paint();
    });

    mountEditor(root.querySelector('#ob-editor'), {
      initial: draft.avatar,
      saveLabel: '建立分身並進入',
      onSave: (avatar) => {
        createUser({ email: draft.email, nickname: draft.nickname, avatar });
        toast(`歡迎加入，${draft.nickname}！`, 'ok');
        if (location.hash === '#/explore' || location.hash === '') {
          window.dispatchEvent(new Event('app:refresh'));
        } else {
          location.hash = '#/explore';
        }
      },
    });
  };

  paint();
}
