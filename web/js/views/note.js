import {
  addReply,
  approveNote,
  deleteNote,
  getNote,
  getState,
  isLiked,
  toggleLike,
} from '../store.js';
import { avatarHTML, askConfirm, copyText, esc, refresh, timeAgo, toast } from '../ui.js';

export function renderNote(root, id) {
  const state = getState();
  const note = getNote(id);
  const user = state.user;

  if (!note || (note.status !== 'approved' && note.author.id !== user.id)) {
    root.innerHTML = `<section class="view">
      <header class="appbar">
        <h1 class="title">找不到留言</h1>
        <button class="icon-btn" id="back" type="button" aria-label="返回">←</button>
      </header>
      <div class="empty"><strong>這則留言不存在或尚未通過審核</strong>回首頁看看其他校園留言。</div>
      <div class="center mt-16"><a class="btn ghost" href="#/explore">回到探索</a></div>
    </section>`;
    root.querySelector('#back').onclick = () => { location.hash = '#/explore'; };
    return;
  }

  const liked = isLiked(note);
  const mine = note.author.id === user.id;
  const pending = note.status !== 'approved';

  root.innerHTML = `<section class="view">
    <header class="appbar">
      <div>
        <div class="eyebrow">留言詳情</div>
        <h1 class="title">${esc(note.place)}</h1>
      </div>
      <button class="icon-btn" id="back" type="button" aria-label="返回">←</button>
    </header>

    ${pending ? `<div class="zone-info bad" style="margin-bottom:12px;align-items:center">
      <span class="ico">🕓</span>
      <span class="grow"><b>審核中</b>：目前只有你看得到這則留言。</span>
      ${mine ? '<button class="btn small soft" id="approve" type="button">模擬審核通過</button>' : ''}
    </div>` : ''}

    <article class="card detail-card">
      <div class="note-head">
        ${avatarHTML(note.author.avatar, 46)}
        <div class="note-who">
          <div class="note-name">${esc(note.author.nickname)} ${mine ? '<span class="badge brand">你</span>' : ''}</div>
          <div class="note-time">${timeAgo(note.createdAt)} · 📍 ${esc(note.place)}</div>
        </div>
        <span class="badge ${pending ? 'warn' : 'ok'}">${pending ? '審核中' : '已發布'}</span>
      </div>

      <p class="detail-quote">${esc(note.text)}</p>

      <div class="row" style="gap:8px">
        <button class="btn small ${liked ? 'soft' : 'ghost'}" id="like" type="button" aria-pressed="${liked}">
          ${liked ? '♥' : '♡'} ${note.likedBy.length} 個讚
        </button>
        <button class="btn small ghost" id="focus-reply" type="button">💬 ${note.replies.length} 則回覆</button>
        <button class="btn small ghost" id="share" type="button" aria-label="複製連結">↗</button>
      </div>
    </article>

    <div class="section-head"><h2>回覆</h2><span class="hint">保持在友善的校園氛圍</span></div>
    <div class="reply-list" id="replies"></div>

    <form class="reply-form mt-12" id="reply-form">
      <input class="input" id="reply-input" maxlength="80" placeholder="回覆這則留言…" autocomplete="off" />
      <button class="btn primary" type="submit">送出</button>
    </form>

    ${mine ? `<div class="center mt-16"><button class="btn small danger" id="delete" type="button">刪除這則留言</button></div>` : ''}
    <p class="small faint center mt-16">留言座標採用抽象示意圖，實際版本會對應 ARCore Geospatial 錨點。</p>
  </section>`;

  const replyList = root.querySelector('#replies');
  const paintReplies = () => {
    replyList.innerHTML = note.replies.length
      ? note.replies.map((r) => `<div class="reply">
          ${avatarHTML(r.author.avatar, 32)}
          <div class="who">
            <div><b>${esc(r.author.nickname)}</b><span>${timeAgo(r.createdAt)}</span></div>
            <p>${esc(r.text)}</p>
          </div>
        </div>`).join('')
      : '<div class="empty" style="padding:22px">還沒有人回覆，當第一個吧。</div>';
  };
  paintReplies();

  root.querySelector('#back').onclick = () => {
    if (history.length > 1) history.back();
    else location.hash = '#/explore';
  };

  root.querySelector('#like').onclick = () => {
    const nowLiked = toggleLike(note.id);
    toast(nowLiked ? '已按讚' : '已取消讚', nowLiked ? 'ok' : 'info', 1400);
    refresh();
  };

  root.querySelector('#focus-reply').onclick = () => {
    root.querySelector('#reply-input').focus();
    root.querySelector('#reply-input').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  root.querySelector('#share').onclick = async () => {
    const url = `${location.origin}${location.pathname}${location.search}#/note/${note.id}`;
    const ok = await copyText(url);
    toast(ok ? '已複製留言連結' : '複製失敗，請手動複製網址', ok ? 'ok' : 'warn');
  };

  root.querySelector('#reply-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = root.querySelector('#reply-input');
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    addReply(note.id, text);
    input.value = '';
    toast('已送出回覆', 'ok', 1500);
    refresh();
  });

  const approve = root.querySelector('#approve');
  if (approve) {
    approve.onclick = () => {
      approveNote(note.id);
      toast('示範：已模擬 Cloud Functions 審核通過', 'ok');
      refresh();
    };
  }

  const del = root.querySelector('#delete');
  if (del) {
    del.onclick = async () => {
      const yes = await askConfirm('刪除後無法復原，確定要刪除這則留言嗎？', { okText: '刪除', danger: true });
      if (!yes) return;
      deleteNote(note.id);
      toast('已刪除留言', 'info');
      if (location.hash !== '#/explore') location.hash = '#/explore';
      else refresh();
    };
  }
}
