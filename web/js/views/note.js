import { REPORT_REASONS, categoryOf } from '../data.js';
import { displayAuthor, noteCardHTML } from '../note-card.js';
import { distanceMeters, distanceUnits } from '../map.js';
import { openShareCard } from '../share-card.js';
import {
  activeSanctionFor,
  addReply,
  appealFor,
  approveNote,
  createAppeal,
  currentDemoRole,
  deleteNote,
  getNote,
  getState,
  isLiked,
  isSaved,
  reportNote,
  toggleLike,
  toggleSave,
  visibleNotes,
} from '../store.js';
import { askConfirm, avatarHTML, esc, openSheet, refresh, timeAgo, toast } from '../ui.js';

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
  const saved = isSaved(note);
  const mine = note.author.id === user.id;
  const rejected = note.status === 'rejected';
  const pending = note.status === 'pending';
  const quarantined = note.status === 'quarantined';
  const appeal = appealFor(note.id);
  const sanction = activeSanctionFor(user.id);
  const canModerate = ['moderator', 'admin'].includes(currentDemoRole());
  const flags = Array.isArray(note.moderation?.flags) ? note.moderation.flags : [];
  const author = displayAuthor(note);
  const category = categoryOf(note.category);
  const tags = Array.isArray(note.tags) ? note.tags : [];

  const nearby = visibleNotes()
    .filter((n) => n.id !== note.id && n.status === 'approved' && distanceUnits(note, n) < 11)
    .sort((a, b) => distanceUnits(note, a) - distanceUnits(note, b))
    .slice(0, 3);

  root.innerHTML = `<section class="view">
    <header class="appbar">
      <div>
        <div class="eyebrow">${category.emoji} ${esc(category.label)} · 留言詳情</div>
        <h1 class="title">${esc(note.place)}</h1>
      </div>
      <button class="icon-btn" id="back" type="button" aria-label="返回">←</button>
    </header>

    ${sanction ? `<div class="zone-info bad" style="margin-bottom:12px;align-items:center">
      <span class="ico">⏸️</span>
      <span class="grow"><b>帳號暫時停止發言</b>：${esc(sanction.reason)}。你仍可以瀏覽與申訴。</span>
    </div>` : ''}

    ${rejected ? `<div class="zone-info bad" style="margin-bottom:12px;align-items:flex-start">
      <span class="ico">🚫</span>
      <span class="grow"><b>未通過審核</b>：這則留言不會公開，只有你看得到。${note.moderation?.rejectReason ? `原因：${esc(note.moderation.rejectReason)}。` : ''}${mine ? '<br/>你可以提出申訴，或刪除後重新編輯再送出。' : ''}</span>
    </div>` : ''}

    ${quarantined ? `<div class="zone-info warn" style="margin-bottom:12px;align-items:flex-start">
      <span class="ico">🧊</span>
      <span class="grow"><b>已暫時隔離</b>：${esc(note.moderation?.quarantineReason || '這則留言正在重新審核，暫時不對其他人公開。')}${mine ? ' 你可以提出申訴。' : ''}</span>
    </div>` : ''}

    ${pending ? `<div class="zone-info warn" style="margin-bottom:12px;align-items:flex-start">
      <span class="ico">🕓</span>
      <span class="grow"><b>審核中</b>：目前只有${mine ? '你' : '管理員'}看得到這則留言。通過後會出現在地圖與 AR。${flags.length ? `<br/>自動標記：${flags.map((flag) => esc(flag.label)).join('、')}` : ''}</span>
      ${mine
        ? (canModerate
          ? '<button class="btn small soft" id="approve" type="button">審核通過</button>'
          : '<a class="btn small ghost" href="#/admin">切換管理員審核</a>')
        : ''}
    </span></div>` : ''}

    ${flags.length ? `<div class="card mod-flags-card">
      <div class="row"><span class="badge warn">🛡️ 內容安全標記</span><span class="small faint grow">${note.moderation?.source === 'auto' ? '自動規則命中' : '人工標記'}</span></div>
      <div class="mod-flags">
        ${flags.map((flag) => `<span class="mod-flag sev-${flag.severity || 1}"><b>${esc(flag.label)}</b><i>${esc(flag.detail || '')}</i></span>`).join('')}
      </div>
      <p class="small faint" style="margin:0">標記不代表違規成立；管理員會依情境與申訴結果處理。</p>
    </div>` : ''}

    <article class="card detail-card ${rejected ? 'is-rejected' : quarantined ? 'is-quarantined' : ''}">
      <div class="note-head">
        ${avatarHTML(author.avatar, 46)}
        <div class="note-who">
          <div class="note-name">${esc(author.nickname)}
            ${mine ? `<span class="badge brand">你${note.anonymous ? ' · 匿名' : ''}</span>` : ''}
            ${note.anonymous ? '<span class="badge">匿名發布</span>' : ''}
          </div>
          <div class="note-time">${timeAgo(note.createdAt)} · 📍 ${esc(note.place)}</div>
        </div>
        <span class="badge ${rejected ? 'danger' : quarantined ? 'warn' : pending ? 'warn' : 'ok'}">${rejected ? '未通過' : quarantined ? '已隔離' : pending ? '審核中' : '已發布'}</span>
      </div>

      <div class="tag-row">
        <span class="badge brand">${category.emoji} ${esc(category.label)}</span>
        ${tags.map((tag) => `<span class="tag">#${esc(tag)}</span>`).join('')}
      </div>

      <p class="detail-quote">${esc(note.text)}</p>

      <div class="detail-actions">
        <button class="btn small ${liked ? 'soft' : 'ghost'}" id="like" type="button" aria-pressed="${liked}">
          ${liked ? '♥' : '♡'} ${note.likedBy.length} 個讚
        </button>
        <button class="btn small ${saved ? 'soft' : 'ghost'}" id="save" type="button" aria-pressed="${saved}">
          ${saved ? '★ 已收藏' : '☆ 收藏'}
        </button>
        <button class="btn small ghost" id="share" type="button">↗ 分享卡</button>
        <button class="btn small ghost" id="report" type="button">🚩 檢舉</button>
      </div>
    </article>

    ${mine && (rejected || quarantined) ? `<div class="section-head"><h2>內容申訴</h2><span class="hint">由管理員重新檢視</span></div>
      <div class="card appeal-card">
        ${appeal
          ? `<div class="row"><span class="badge ${appeal.status === 'pending' ? 'warn' : appeal.status === 'accepted' ? 'ok' : 'danger'}">${
            appeal.status === 'pending' ? '申訴處理中' : appeal.status === 'accepted' ? '申訴成立' : '申訴未成立'
          }</span><span class="small faint grow">${timeAgo(appeal.createdAt)}</span></div>
             <p class="small muted" style="margin:8px 0 0">${esc(appeal.reason)}</p>
             ${appeal.resolution ? `<p class="small faint" style="margin:4px 0 0">${esc(appeal.resolution)}</p>` : ''}`
          : `<p class="small muted" style="margin:0 0 10px">如果你認為這是誤判，可以說明原因。示範版會把申訴送進治理後台，由管理員決定恢復或維持。</p>
             <textarea class="textarea" id="appeal-reason" maxlength="200" rows="3" placeholder="例：這是校內公開活動資訊，沒有廣告或個資…"></textarea>
             <button class="btn soft block mt-12" id="appeal-submit" type="button">提出申訴</button>`}
      </div>` : ''}

    ${nearby.length ? `<div class="section-head"><h2>同地點的留言</h2><span class="hint">順路看看吧</span></div>
      <div class="note-list" id="nearby-list">
        ${nearby.map((n) => noteCardHTML(n, { distance: distanceMeters(note, n) })).join('')}
      </div>` : ''}

    <div class="section-head"><h2>回覆</h2><span class="hint">保持在友善的校園氛圍</span></div>
    <div class="reply-list" id="replies"></div>

    <form class="reply-form mt-12" id="reply-form">
      <input class="input" id="reply-input" maxlength="80" placeholder="回覆這則留言…" autocomplete="off" />
      <button class="btn primary" type="submit">送出</button>
    </form>

    <div class="row mt-16" style="justify-content:center;gap:8px">
      <button class="btn small ghost" id="focus-reply" type="button">💬 回覆這則留言</button>
      ${mine ? '<button class="btn small danger" id="delete" type="button">刪除</button>' : ''}
    </div>
    <p class="small faint center mt-16">留言座標採用抽象示意圖，實際版本會對應 ARCore Geospatial 錨點。</p>
  </section>`;

  const replyList = root.querySelector('#replies');
  const paintReplies = () => {
    const list = note.replies.filter((r) => r.status !== 'pending' || r.author.id === user.id || canModerate);
    replyList.innerHTML = list.length
      ? list.map((r) => `<div class="reply">
          ${avatarHTML(r.author.avatar, 32)}
          <div class="who">
            <div><b>${esc(r.author.nickname)}</b><span>${timeAgo(r.createdAt)}</span>${r.status === 'pending' ? '<span class="badge warn" style="margin-left:6px">待審</span>' : ''}</div>
            <p>${esc(r.text)}</p>
          </div>
        </div>`).join('')
      : '<div class="empty" style="padding:22px">還沒有人回覆，當第一個吧。</div>';
  };
  paintReplies();

  root.querySelector('#nearby-list')?.querySelectorAll('[data-note]').forEach((el) => {
    el.addEventListener('click', () => { location.hash = `#/note/${el.dataset.note}`; });
  });

  root.querySelector('#back').onclick = () => {
    if (history.length > 1) history.back();
    else location.hash = '#/explore';
  };

  root.querySelector('#like').onclick = () => {
    const nowLiked = toggleLike(note.id);
    toast(nowLiked ? '已按讚' : '已取消讚', nowLiked ? 'ok' : 'info', 1400);
    refresh();
  };

  root.querySelector('#save').onclick = () => {
    const nowSaved = toggleSave(note);
    toast(nowSaved ? '已收藏，可在「我的」查看' : '已取消收藏', nowSaved ? 'ok' : 'info');
    refresh();
  };

  root.querySelector('#share').onclick = () => { openShareCard(note); };

  root.querySelector('#report').onclick = () => {
    openSheet({
      title: '檢舉這則留言',
      content: `<p class="small muted" style="margin:-4px 0 12px">請選擇原因。示範版會記錄檢舉，實際版本由管理員審核。</p>
        <div class="report-list">
          ${REPORT_REASONS.map((reason) => `<button class="report-item" type="button" data-reason="${esc(reason)}"><span>🚩</span>${esc(reason)}<span class="arrow">›</span></button>`).join('')}
        </div>`,
      onMount(body, close) {
        body.querySelectorAll('[data-reason]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const result = reportNote(note.id, btn.dataset.reason);
            if (!result.ok) { toast(result.reason, 'warn'); close(); return; }
            toast('已送出檢舉，謝謝你讓校園更好', 'ok');
            close();
          });
        });
      },
    });
  };

  root.querySelector('#focus-reply').onclick = () => {
    root.querySelector('#reply-input').focus();
    root.querySelector('#reply-input').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  root.querySelector('#reply-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = root.querySelector('#reply-input');
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    const result = addReply(note.id, text);
    if (!result.ok) {
      toast(result.reason, 'warn', 3600);
      return;
    }
    input.value = '';
    toast(result.review ? '回覆已送出，含敏感內容將優先人工審核' : '已送出回覆 · 任務進度 +1', result.review ? 'warn' : 'ok', 2600);
    refresh();
  });

  const appealBtn = root.querySelector('#appeal-submit');
  if (appealBtn) {
    appealBtn.onclick = () => {
      const input = root.querySelector('#appeal-reason');
      const result = createAppeal(note.id, input.value.trim());
      if (!result.ok) { toast(result.reason, 'warn'); return; }
      toast('申訴已送出，管理員會重新檢視', 'ok');
      refresh();
    };
  }

  const approve = root.querySelector('#approve');
  if (approve) {
    approve.onclick = () => {
      approveNote(note.id);
      toast('示範：已模擬審核通過', 'ok');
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
