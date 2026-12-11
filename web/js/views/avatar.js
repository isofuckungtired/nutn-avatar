import { mountEditor } from '../editor.js';
import { getState, updateUser } from '../store.js';
import { esc, toast } from '../ui.js';

export function renderAvatar(root) {
  const state = getState();
  root.innerHTML = `<section class="view">
    <header class="appbar">
      <div>
        <div class="eyebrow">我的分身</div>
        <h1 class="title">捏製造型</h1>
        <p class="subtitle">${esc(state.user.nickname)} 的校園分身</p>
      </div>
      <span class="badge brand">2D 立繪</span>
    </header>
    <div id="avatar-editor"></div>
  </section>`;

  mountEditor(root.querySelector('#avatar-editor'), {
    initial: state.user.avatar,
    saveLabel: '儲存我的分身',
    onSave: (avatar) => {
      updateUser({ avatar });
      toast('分身造型已更新', 'ok');
    },
  });
}
