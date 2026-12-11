/* 內容治理示範後台：待審核、檢舉佇列、未通過紀錄與合作洽詢名單。 */
import { displayAuthor } from '../note-card.js';
import {
  adminStats,
  approveNote,
  leads,
  pendingNotes,
  rejectNote,
  rejectedNotes,
  removeNote,
  reportsQueue,
  resolveReport,
} from '../store.js';
import { askConfirm, avatarHTML, esc, refresh, timeAgo, toast } from '../ui.js';

function noteReviewHTML(note) {
  const author = displayAuthor(note);
  const rejected = note.status === 'rejected';
  return `<div class="admin-note">
    <div class="admin-note-head">
      ${avatarHTML(author.avatar, 28)}
      <b>${esc(author.nickname)}</b>
      <span class="badge ${rejected ? 'danger' : 'warn'}">${rejected ? '未通過' : '待審核'}</span>
      <span class="admin-meta grow">📍 ${esc(note.place)} · ${timeAgo(note.createdAt)}</span>
    </div>
    <p class="admin-quote">${esc(note.text)}</p>
    <div class="admin-actions">
      <button class="btn small primary" data-approve="${esc(note.id)}" type="button">${rejected ? '恢復上架' : '通過'}</button>
      ${rejected ? '' : `<button class="btn small ghost" data-reject="${esc(note.id)}" type="button">退回</button>`}
      <button class="btn small danger" data-remove="${esc(note.id)}" type="button">刪除</button>
    </div>
  </div>`;
}

function reportHTML(report) {
  const note = report.note;
  return `<div class="admin-note">
    <div class="admin-note-head">
      <span class="badge danger">🚩 檢舉</span>
      <b>${esc(report.reason)}</b>
      <span class="admin-meta grow">${timeAgo(report.createdAt)}</span>
    </div>
    ${note
      ? `<p class="admin-quote">${esc(note.text)}</p>
         <div class="admin-meta">📍 ${esc(note.place)} · ${esc(displayAuthor(note).nickname)}</div>`
      : '<p class="small faint">原始留言已被刪除。</p>'}
    <div class="admin-actions">
      <button class="btn small ghost" data-report-keep="${esc(report.id)}" type="button">保留留言</button>
      ${note ? `<button class="btn small danger" data-report-remove="${esc(report.id)}" data-note="${esc(note.id)}" type="button">移除留言</button>` : ''}
    </div>
  </div>`;
}

function leadHTML(lead) {
  return `<div class="lead-row">
    <div class="row">
      <b class="grow">${esc(lead.brand)}</b>
      <span class="badge brand">${esc(lead.packageId || '未指定')}</span>
    </div>
    <span>${esc(lead.contact)}</span>
    ${lead.goal ? `<span>${esc(lead.goal)}</span>` : ''}
    <span class="faint">${timeAgo(lead.createdAt)}</span>
  </div>`;
}

export function renderAdmin(root) {
  const stats = adminStats();
  const pending = pendingNotes();
  const reports = reportsQueue();
  const rejected = rejectedNotes();
  const leadList = leads();

  root.innerHTML = `<section class="view">
    <header class="appbar">
      <div>
        <div class="eyebrow">內容治理 · 示範後台</div>
        <h1 class="title">審核與合作名單</h1>
        <p class="subtitle">真實版本由管理員角色權限控管，此頁以本機資料模擬。</p>
      </div>
      <button class="icon-btn" id="admin-back" type="button" aria-label="返回個人頁">✕</button>
    </header>

    <div class="demo-banner">
      <span class="demo-tag">示範</span>
      <span>此後台只影響這台裝置的 localStorage，不會送出任何資料。正式版需登入管理員帳號。</span>
    </div>

    <div class="stats four mt-12">
      <div class="stat-box"><b>${stats.pending}</b><span>待審核</span></div>
      <div class="stat-box"><b>${stats.reports}</b><span>待處理檢舉</span></div>
      <div class="stat-box"><b>${stats.rejected}</b><span>未通過</span></div>
      <div class="stat-box"><b>${stats.leads}</b><span>合作名單</span></div>
    </div>

    <div class="section-head"><h2>待審核留言</h2><span class="hint">${pending.length} 則</span></div>
    <div class="admin-list">
      ${pending.length ? pending.map(noteReviewHTML).join('') : '<div class="empty"><strong>沒有待審核留言</strong>新留言會先出現在這裡。</div>'}
    </div>

    <div class="section-head"><h2>檢舉佇列</h2><span class="hint">${reports.length} 件</span></div>
    <div class="admin-list">
      ${reports.length ? reports.map(reportHTML).join('') : '<div class="empty"><strong>目前沒有檢舉</strong>留言被檢舉時會集中在這裡。</div>'}
    </div>

    <div class="section-head"><h2>未通過紀錄</h2><span class="hint">${rejected.length} 則</span></div>
    <div class="admin-list">
      ${rejected.length ? rejected.map(noteReviewHTML).join('') : '<div class="empty"><strong>沒有未通過留言</strong>被退回的留言會留在這裡備查。</div>'}
    </div>

    <div class="section-head"><h2>合作洽詢名單</h2><span class="hint">${leadList.length} 筆 · 示範</span></div>
    <div class="admin-list">
      ${leadList.length ? leadList.map(leadHTML).join('') : '<div class="empty"><strong>還沒有洽詢</strong>企業可在合作頁送出示範表單。</div>'}
    </div>

    <div class="row mt-16" style="justify-content:center">
      <a class="btn small ghost" href="#/profile">← 回到個人頁</a>
    </div>
  </section>`;

  root.querySelector('#admin-back').onclick = () => { location.hash = '#/profile'; };

  root.querySelectorAll('[data-approve]').forEach((btn) => {
    btn.onclick = () => {
      approveNote(btn.dataset.approve);
      toast('已通過留言，會出現在地圖與 AR', 'ok');
      refresh();
    };
  });

  root.querySelectorAll('[data-reject]').forEach((btn) => {
    btn.onclick = async () => {
      const yes = await askConfirm('退回後這則留言只保留在後台紀錄，不會公開。', {
        title: '退回留言',
        okText: '退回',
        danger: true,
      });
      if (!yes) return;
      rejectNote(btn.dataset.reject);
      toast('已退回留言', 'info');
      refresh();
    };
  });

  root.querySelectorAll('[data-remove]').forEach((btn) => {
    btn.onclick = async () => {
      const yes = await askConfirm('刪除後無法復原，相關檢舉也會一併結案。', {
        title: '刪除留言',
        okText: '刪除',
        danger: true,
      });
      if (!yes) return;
      removeNote(btn.dataset.remove);
      toast('已刪除留言', 'info');
      refresh();
    };
  });

  root.querySelectorAll('[data-report-keep]').forEach((btn) => {
    btn.onclick = () => {
      resolveReport(btn.dataset.reportKeep, 'dismissed');
      toast('已保留留言並結案', 'ok');
      refresh();
    };
  });

  root.querySelectorAll('[data-report-remove]').forEach((btn) => {
    btn.onclick = async () => {
      const yes = await askConfirm('移除後留言與檢舉都會結案，無法復原。', {
        title: '移除被檢舉留言',
        okText: '移除',
        danger: true,
      });
      if (!yes) return;
      removeNote(btn.dataset.note);
      toast('已移除留言', 'info');
      refresh();
    };
  });
}
