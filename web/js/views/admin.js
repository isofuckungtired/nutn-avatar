/* v4 內容治理後台：自動標記、檢舉升級、隔離、停權、申訴、稽核與合作名單。 */
import { SEED_USERS, leadStageOf } from '../data.js';
import { displayAuthor } from '../note-card.js';
import { ROLES, roleCan, roleOf } from '../roles.js';
import {
  adminStats,
  approveNote,
  appealsQueue,
  auditLog,
  currentDemoRole,
  getState,
  leadFunnel,
  leads,
  liftSanction,
  pendingNotes,
  quarantineNote,
  quarantinedNotes,
  rejectNote,
  rejectedNotes,
  removeNote,
  reportsQueue,
  resolveAppeal,
  resolveReport,
  restoreNote,
  sanctionsList,
  setDemoRole,
  suspendUser,
  updateLeadStage,
} from '../store.js';
import { downloadCSV, stamp } from '../csv.js';
import { askConfirm, askText, avatarHTML, esc, refresh, timeAgo, toast } from '../ui.js';

const ACTION_LABELS = {
  role_switch: '切換示範身分',
  note_create: '新留言建立',
  note_block: '留言被規則阻擋',
  reply_block: '回覆被規則阻擋',
  note_approve: '留言通過',
  note_reject: '留言退回',
  note_quarantine: '留言隔離',
  note_restore: '留言恢復',
  note_remove: '留言刪除',
  report_escalate: '檢舉自動升級',
  report_resolve: '檢舉結案',
  sanction_create: '停權',
  sanction_lift: '解除停權',
  appeal_create: '提出申訴',
  appeal_resolve: '申訴結果',
  lead_create: '新合作洽詢',
  lead_stage: '名單階段更新',
  coupon_claim: '優惠券領取',
  coupon_create: '建立優惠券',
  coupon_enable: '啟用優惠券',
  coupon_disable: '停用優惠券',
  coupon_redeem: '優惠券核銷',
  roi_save: '更新 ROI 設定',
};

function userName(userId) {
  if (!userId) return '未知使用者';
  if (SEED_USERS[userId]?.nickname) return SEED_USERS[userId].nickname;
  const fromNote = getState().notes.find((note) => note.author.id === userId);
  if (fromNote) return fromNote.author.nickname;
  if (getState().user?.id === userId) return getState().user.nickname;
  return '使用者 ' + String(userId).slice(-4);
}

function roleBarHTML() {
  const current = currentDemoRole();
  const role = roleOf(current);
  return `<div class="card role-switch">
    <div class="row">
      <b class="grow">示範身分 · 權限展示</b>
      <span class="badge brand">${role.emoji} ${esc(role.label)}</span>
    </div>
    <p class="small faint" style="margin:4px 0 10px">正式版由登入帳號與伺服器權限決定；示範版可在這裡一鍵切換，體驗 RBAC。</p>
    <div class="role-grid">
      ${ROLES.map((item) => `<button class="role-btn ${item.id === current ? 'on' : ''}" type="button" data-role="${item.id}" aria-pressed="${item.id === current}">
        <span>${item.emoji}</span><b>${esc(item.label)}</b><i>${esc(item.desc)}</i>
      </button>`).join('')}
    </div>
  </div>`;
}

function flagsHTML(note) {
  const flags = Array.isArray(note.moderation?.flags) ? note.moderation.flags : [];
  if (!flags.length) return '<span class="badge ok">規則未標記</span>';
  return `<div class="mod-flags">${flags.map((flag) => `<span class="mod-flag sev-${flag.severity || 1}"><b>${esc(flag.label)}</b><i>${esc(flag.detail || '')}</i></span>`).join('')}</div>`;
}

function noteReviewHTML(note, mode = 'pending') {
  const author = displayAuthor(note);
  const status = mode === 'rejected' ? '未通過' : mode === 'quarantined' ? '已隔離' : '待審核';
  const tone = mode === 'rejected' ? 'danger' : 'warn';
  const reason = note.moderation?.rejectReason || note.moderation?.quarantineReason || '';
  return `<div class="admin-note">
    <div class="admin-note-head">
      ${avatarHTML(author.avatar, 28)}
      <b>${esc(author.nickname)}</b>
      <span class="badge ${tone}">${status}</span>
      <span class="admin-meta grow">📍 ${esc(note.place)} · ${timeAgo(note.createdAt)}</span>
    </div>
    <p class="admin-quote">${esc(note.text)}</p>
    ${flagsHTML(note)}
    ${reason ? `<p class="small danger-text" style="margin:6px 0 0">原因：${esc(reason)}</p>` : ''}
    <div class="admin-actions">
      ${mode === 'pending'
        ? `<button class="btn small primary" data-approve="${esc(note.id)}" type="button">通過</button>
           <button class="btn small ghost" data-quarantine="${esc(note.id)}" type="button">先隔離</button>
           <button class="btn small ghost" data-reject="${esc(note.id)}" type="button">退回</button>`
        : `<button class="btn small primary" data-restore="${esc(note.id)}" type="button">恢復上架</button>
           ${mode === 'quarantined' ? `<button class="btn small ghost" data-reject="${esc(note.id)}" type="button">退回</button>` : ''}`}
      <button class="btn small soft" data-suspend="${esc(note.author.id)}" data-note="${esc(note.id)}" type="button">暫停發言</button>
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
         <div class="admin-meta">📍 ${esc(note.place)} · ${esc(displayAuthor(note).nickname)} · 狀態 ${esc(note.status)}</div>
         ${flagsHTML(note)}`
      : '<p class="small faint">原始留言已被刪除。</p>'}
    <div class="admin-actions">
      <button class="btn small ghost" data-report-keep="${esc(report.id)}" type="button">保留並結案</button>
      ${note ? `<button class="btn small ghost" data-report-quarantine="${esc(report.id)}" data-note="${esc(note.id)}" type="button">隔離留言</button>` : ''}
      ${note ? `<button class="btn small danger" data-report-remove="${esc(report.id)}" data-note="${esc(note.id)}" type="button">移除留言</button>` : ''}
    </div>
  </div>`;
}

function appealHTML(appeal) {
  const pending = appeal.status === 'pending';
  const tone = pending ? 'warn' : appeal.status === 'accepted' ? 'ok' : 'danger';
  const label = pending ? '待處理' : appeal.status === 'accepted' ? '申訴成立' : '申訴未成立';
  return `<div class="admin-note">
    <div class="admin-note-head">
      <span class="badge ${tone}">📮 ${label}</span>
      <b>${esc(userName(appeal.userId))}</b>
      <span class="admin-meta grow">${timeAgo(appeal.createdAt)}</span>
    </div>
    <p class="small muted" style="margin:6px 0">${esc(appeal.reason)}</p>
    ${appeal.note ? `<p class="admin-quote">${esc(appeal.note.text)}</p>` : '<p class="small faint">原始留言已刪除。</p>'}
    ${pending ? `<div class="admin-actions">
      <button class="btn small primary" data-appeal-accept="${esc(appeal.id)}" type="button">申訴成立・恢復</button>
      <button class="btn small ghost" data-appeal-reject="${esc(appeal.id)}" type="button">維持原處分</button>
    </div>` : (appeal.resolution ? `<p class="small faint">${esc(appeal.resolution)}</p>` : '')}
  </div>`;
}

function sanctionHTML(item) {
  const until = item.until ? new Date(item.until) : null;
  return `<div class="admin-note">
    <div class="admin-note-head">
      <span class="badge ${item.active ? 'danger' : 'ok'}">${item.active ? '停權中' : '已解除'}</span>
      <b>${esc(userName(item.userId))}</b>
      <span class="admin-meta grow">${timeAgo(item.createdAt)}</span>
    </div>
    <p class="small muted" style="margin:6px 0">${esc(item.reason)}</p>
    <p class="small faint" style="margin:0">${until ? `至 ${until.toLocaleString('zh-TW')}` : '無期限，待管理員解除'}</p>
    ${item.active ? `<div class="admin-actions"><button class="btn small ok" data-lift="${esc(item.id)}" type="button">解除停權</button></div>` : ''}
  </div>`;
}

function auditHTML(log) {
  return `<div class="audit-row">
    <span class="audit-dot"></span>
    <div class="grow">
      <div class="row"><b class="grow">${esc(ACTION_LABELS[log.action] || log.action)}</b><span class="small faint">${timeAgo(log.at)}</span></div>
      <p class="small muted" style="margin:2px 0 0">${esc(log.detail)}</p>
      <span class="small faint">${esc(log.actorName)} · ${esc(roleOf(log.actorRole).label)}</span>
    </div>
  </div>`;
}

function leadHTML(lead) {
  const stage = leadStageOf(lead.stage);
  return `<div class="lead-row">
    <div class="row">
      <b class="grow">${esc(lead.brand)}</b>
      <span class="badge brand">${stage.emoji} ${esc(stage.label)}</span>
    </div>
    <span class="small muted">${esc(lead.contact)}</span>
    ${lead.goal ? `<span class="small faint">${esc(lead.goal)}</span>` : ''}
    <div class="row" style="gap:8px;margin-top:4px">
      <select class="input small-input grow" data-lead="${esc(lead.id)}" aria-label="更新 ${esc(lead.brand)} 階段">
        ${['new', 'contacted', 'proposal', 'won', 'lost'].map((id) => `<option value="${id}" ${id === (lead.stage || 'new') ? 'selected' : ''}>${leadStageOf(id).emoji} ${leadStageOf(id).label}</option>`).join('')}
      </select>
      <span class="small faint">${timeAgo(lead.updatedAt || lead.createdAt)}</span>
    </div>
  </div>`;
}

export function renderAdmin(root) {
  const role = currentDemoRole();
  const canModerate = roleCan(role, 'moderate');
  const stats = adminStats();

  if (!canModerate) {
    root.innerHTML = `<section class="view">
      <header class="appbar">
        <div>
          <div class="eyebrow">內容治理 · 示範後台</div>
          <h1 class="title">需要治理權限</h1>
          <p class="subtitle">目前是「${esc(roleOf(role).label)}」身分，只能瀏覽。切換為內容管理員或平台管理員即可操作。</p>
        </div>
        <button class="icon-btn" id="admin-back" type="button" aria-label="返回個人頁">✕</button>
      </header>
      ${roleBarHTML()}
      <div class="card gate-card mt-12">
        <span class="gate-emoji">🛡️</span>
        <b>待處理 ${stats.pending + stats.reports + stats.appeals} 件</b>
        <p class="small muted">待審 ${stats.pending} · 檢舉 ${stats.reports} · 申訴 ${stats.appeals} · 隔離 ${stats.quarantined}</p>
        <p class="small faint">這是示範版的權限拒絕畫面；正式版會由伺服器回傳 403，並記錄嘗試操作者。</p>
      </div>
      <div class="row mt-16" style="justify-content:center"><a class="btn small ghost" href="#/profile">← 回到個人頁</a></div>
    </section>`;
    root.querySelector('#admin-back').onclick = () => { location.hash = '#/profile'; };
    root.querySelectorAll('[data-role]').forEach((btn) => {
      btn.onclick = () => {
        setDemoRole(btn.dataset.role);
        toast(`已切換為${roleOf(btn.dataset.role).label}`, 'ok');
        refresh();
      };
    });
    return;
  }

  const pending = pendingNotes();
  const reports = reportsQueue();
  const quarantined = quarantinedNotes();
  const rejected = rejectedNotes();
  const appeals = appealsQueue().sort((a, b) => (a.status === 'pending' ? -1 : 1) - (b.status === 'pending' ? -1 : 1));
  const sanctions = sanctionsList();
  const logs = auditLog(18);
  const leadList = leads();
  const funnel = leadFunnel();
  const flagged = stats.flagged;

  root.innerHTML = `<section class="view">
    <header class="appbar">
      <div>
        <div class="eyebrow">內容治理 · 示範後台</div>
        <h1 class="title">審核、申訴與名單</h1>
        <p class="subtitle">規則自動標記 → 人工複核 → 可申訴與稽核。資料只存在這台裝置。</p>
      </div>
      <button class="icon-btn" id="admin-back" type="button" aria-label="返回個人頁">✕</button>
    </header>

    ${roleBarHTML()}

    <div class="demo-banner mt-12">
      <span class="demo-tag">示範</span>
      <span>治理操作只影響本機資料；正式版需伺服器端驗證角色，並保留不可竄改的稽核紀錄。</span>
    </div>

    <div class="stats six mt-12">
      <div class="stat-box"><b>${stats.pending}</b><span>待審核</span></div>
      <div class="stat-box"><b>${stats.reports}</b><span>待處理檢舉</span></div>
      <div class="stat-box"><b>${stats.appeals}</b><span>待處理申訴</span></div>
      <div class="stat-box"><b>${stats.quarantined}</b><span>隔離中</span></div>
      <div class="stat-box"><b>${stats.suspended}</b><span>停權中</span></div>
      <div class="stat-box"><b>${flagged}</b><span>曾命中規則</span></div>
    </div>

    <div class="section-head"><h2>待審核留言</h2><span class="hint">${pending.length} 則 · 自動標記優先</span></div>
    <div class="admin-list">
      ${pending.length ? pending.map((note) => noteReviewHTML(note, 'pending')).join('') : '<div class="empty"><strong>沒有待審核留言</strong>新留言會先進入這裡。</div>'}
    </div>

    <div class="section-head"><h2>檢舉佇列</h2><span class="hint">${reports.length} 件 · 3 件自動隔離</span></div>
    <div class="admin-list">
      ${reports.length ? reports.map(reportHTML).join('') : '<div class="empty"><strong>目前沒有檢舉</strong>累積 3 件檢舉的留言會自動隔離。</div>'}
    </div>

    <div class="section-head"><h2>隔離與未通過</h2><span class="hint">${quarantined.length + rejected.length} 則</span></div>
    <div class="admin-list">
      ${quarantined.map((note) => noteReviewHTML(note, 'quarantined')).join('')}
      ${rejected.map((note) => noteReviewHTML(note, 'rejected')).join('')}
      ${quarantined.length + rejected.length ? '' : '<div class="empty"><strong>沒有隔離或退回的留言</strong>需要複核的內容會留在這裡。</div>'}
    </div>

    <div class="section-head"><h2>申訴</h2><span class="hint">${stats.appeals} 件待處理</span></div>
    <div class="admin-list">
      ${appeals.length ? appeals.map(appealHTML).join('') : '<div class="empty"><strong>沒有申訴</strong>被退回或隔離的留言，作者可以提出申訴。</div>'}
    </div>

    <div class="section-head"><h2>停權紀錄</h2><span class="hint">${stats.suspended} 位停權中</span></div>
    <div class="admin-list">
      ${sanctions.length ? sanctions.slice(0, 8).map(sanctionHTML).join('') : '<div class="empty"><strong>沒有停權紀錄</strong>可從待審留言直接暫停發言。</div>'}
    </div>

    <div class="section-head"><h2>合作名單</h2><span class="hint">${leadList.length} 筆 · 示範</span></div>
    <div class="lead-funnel">
      ${funnel.map((stage) => `<div class="funnel-step">
        <span class="funnel-emoji">${stage.emoji}</span>
        <b>${stage.count}</b>
        <span>${esc(stage.label)}</span>
      </div>`).join('')}
    </div>
    <div class="row mt-8" style="gap:8px">
      <button class="btn small ghost grow" id="export-leads" type="button">匯出 CSV</button>
      <span class="small faint grow">含階段、聯絡方式與需求</span>
    </div>
    <div class="admin-list mt-8">
      ${leadList.length ? leadList.map(leadHTML).join('') : '<div class="empty"><strong>還沒有洽詢</strong>企業可在合作頁送出示範表單。</div>'}
    </div>

    <div class="section-head"><h2>稽核紀錄</h2><span class="hint">最近 ${logs.length} 筆</span></div>
    <div class="audit-list">
      ${logs.length ? logs.map(auditHTML).join('') : '<div class="empty"><strong>尚無紀錄</strong>治理、優惠券與名單操作都會留下紀錄。</div>'}
    </div>

    <div class="row mt-16" style="justify-content:center">
      <a class="btn small ghost" href="#/profile">← 回到個人頁</a>
    </div>
  </section>`;

  root.querySelector('#admin-back').onclick = () => { location.hash = '#/profile'; };

  root.querySelectorAll('[data-role]').forEach((btn) => {
    btn.onclick = () => {
      setDemoRole(btn.dataset.role);
      toast(`已切換為${roleOf(btn.dataset.role).label}`, 'ok');
      refresh();
    };
  });

  root.querySelectorAll('[data-approve]').forEach((btn) => {
    btn.onclick = () => {
      approveNote(btn.dataset.approve);
      toast('已通過留言，會出現在地圖與 AR', 'ok');
      refresh();
    };
  });

  root.querySelectorAll('[data-restore]').forEach((btn) => {
    btn.onclick = () => {
      restoreNote(btn.dataset.restore);
      toast('已恢復上架，相關檢舉一併結案', 'ok');
      refresh();
    };
  });

  root.querySelectorAll('[data-reject]').forEach((btn) => {
    btn.onclick = async () => {
      const reason = await askText('退回後只有作者與管理員看得到。請留下原因，讓作者可以修正或申訴。', {
        title: '退回留言',
        placeholder: '例：含個人聯絡資訊，請改用站內回覆',
        okText: '退回',
        value: '未通過內容審核，請修改後再送出',
        maxlength: 120,
      });
      if (reason == null) return;
      rejectNote(btn.dataset.reject, reason);
      toast('已退回留言並記錄原因', 'info');
      refresh();
    };
  });

  root.querySelectorAll('[data-quarantine]').forEach((btn) => {
    btn.onclick = async () => {
      const reason = await askText('隔離後留言暫時不對外公開，適合需要進一步確認的內容。', {
        title: '隔離留言',
        placeholder: '例：需要確認是否為廣告',
        okText: '隔離',
        value: '需要進一步人工確認',
        maxlength: 120,
      });
      if (reason == null) return;
      quarantineNote(btn.dataset.quarantine, reason);
      toast('已隔離留言，作者可以提出申訴', 'warn');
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

  root.querySelectorAll('[data-suspend]').forEach((btn) => {
    btn.onclick = async () => {
      const reason = await askText(`暫停「${userName(btn.dataset.suspend)}」的發言權限。請填寫原因，作者可在留言詳情提出申訴。`, {
        title: '暫停發言',
        placeholder: '例：多次張貼廣告與私人聯絡方式',
        okText: '暫停 7 天',
        value: '多次違反校園社群規範',
        maxlength: 120,
      });
      if (reason == null) return;
      const result = suspendUser(btn.dataset.suspend, { reason, days: 7, noteId: btn.dataset.note || null });
      if (!result.ok) { toast(result.reason, 'warn'); return; }
      toast('已暫停該使用者發言 7 天', 'warn');
      refresh();
    };
  });

  root.querySelectorAll('[data-lift]').forEach((btn) => {
    btn.onclick = async () => {
      const yes = await askConfirm('解除後該使用者可以立即恢復留言與回覆。', {
        title: '解除停權',
        okText: '解除',
      });
      if (!yes) return;
      liftSanction(btn.dataset.lift);
      toast('已解除停權', 'ok');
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

  root.querySelectorAll('[data-report-quarantine]').forEach((btn) => {
    btn.onclick = () => {
      quarantineNote(btn.dataset.note, '檢舉待確認，先暫停公開');
      resolveReport(btn.dataset.reportQuarantine, 'quarantined');
      toast('已隔離留言並結案', 'warn');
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
      resolveReport(btn.dataset.reportRemove, 'removed');
      toast('已移除留言', 'info');
      refresh();
    };
  });

  root.querySelectorAll('[data-appeal-accept]').forEach((btn) => {
    btn.onclick = () => {
      resolveAppeal(btn.dataset.appealAccept, 'accepted');
      toast('申訴成立，留言已恢復', 'ok');
      refresh();
    };
  });

  root.querySelectorAll('[data-appeal-reject]').forEach((btn) => {
    btn.onclick = async () => {
      const yes = await askConfirm('維持原處分後，作者仍可修正後重新發布。', {
        title: '維持原處分',
        okText: '維持',
      });
      if (!yes) return;
      resolveAppeal(btn.dataset.appealReject, 'rejected');
      toast('已維持原處分', 'info');
      refresh();
    };
  });

  root.querySelectorAll('[data-lead]').forEach((select) => {
    select.onchange = () => {
      updateLeadStage(select.dataset.lead, select.value);
      toast(`名單階段已更新為「${leadStageOf(select.value).label}」`, 'ok');
      refresh();
    };
  });

  const exportLeads = root.querySelector('#export-leads');
  if (exportLeads) {
    exportLeads.onclick = () => {
      if (!leadList.length) { toast('目前沒有名單可匯出', 'warn'); return; }
      downloadCSV(`nutn-leads-${stamp()}.csv`, leadList.map((lead) => ({
        brand: lead.brand,
        contact: lead.contact,
        goal: lead.goal,
        package: lead.packageId,
        stage: leadStageOf(lead.stage).label,
        createdAt: lead.createdAt,
        updatedAt: lead.updatedAt,
      })), [
        { key: 'brand', label: '品牌' },
        { key: 'contact', label: '聯絡方式' },
        { key: 'goal', label: '需求' },
        { key: 'package', label: '方案' },
        { key: 'stage', label: '階段' },
        { key: 'createdAt', label: '建立時間' },
        { key: 'updatedAt', label: '更新時間' },
      ]);
      toast('已匯出名單 CSV', 'ok');
    };
  }
}
