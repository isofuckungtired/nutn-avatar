import {
  CATEGORIES,
  INTERESTS,
  SPONSORS,
  SPOTS,
  SPOT_STATUS,
  TRENDING,
  categoryOf,
  statusOf,
} from '../data.js';
import { noteCardHTML, displayAuthor } from '../note-card.js';
import { distanceMeters, distanceUnits, renderMapSVG } from '../map.js';
import {
  activeCoupons,
  checkIn,
  claimCoupon,
  couponStats,
  dailyPoll,
  events,
  getCheckin,
  getState,
  isGoing,
  levelInfo,
  markNotificationsRead,
  missionList,
  myCouponClaims,
  notifications,
  streakCount,
  toggleEventRsvp,
  trackEvent,
  unreadCount,
  visibleNotes,
  votePoll,
} from '../store.js';
import { dismissInstall, installState, openInstallHelp, promptInstall } from '../pwa.js';
import { copyText, esc, openSheet, refresh, timeAgo, toast } from '../ui.js';

const SORTS = [
  { id: 'near', label: '附近' },
  { id: 'new', label: '最新' },
  { id: 'hot', label: '熱門' },
  { id: 'mine', label: '我的' },
];

const WEEK = ['日', '一', '二', '三', '四', '五', '六'];

const fmtEventTime = (iso) => {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}（${WEEK[d.getDay()]}）${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

function clusterNotes(notes) {
  const clusters = [];
  for (const note of notes) {
    let hit = null;
    for (const cluster of clusters) {
      if (Math.hypot(cluster.x - note.x, cluster.y - note.y) < 5.5) { hit = cluster; break; }
    }
    if (hit) {
      hit.notes.push(note);
      hit.x = hit.notes.reduce((s, n) => s + n.x, 0) / hit.notes.length;
      hit.y = hit.notes.reduce((s, n) => s + n.y, 0) / hit.notes.length;
    } else {
      clusters.push({ x: note.x, y: note.y, notes: [note] });
    }
  }
  return clusters;
}

function topCrowd(spotId) {
  const counts = getState().checkins?.[spotId]?.counts || {};
  return SPOT_STATUS
    .map((status) => ({ ...status, count: counts[status.id] || 0 }))
    .sort((a, b) => b.count - a.count)[0];
}

function notifSheet() {
  const list = notifications();
  openSheet({
    title: '校園通知',
    content: list.length
      ? `<div class="notif-list">${list.map((n) => `<div class="notif ${n.read ? '' : 'unread'}">
          <span class="notif-emoji">${n.emoji}</span>
          <div class="grow">
            <b>${esc(n.title)}</b>
            <p>${esc(n.body)}</p>
            <span class="small faint">${timeAgo(n.createdAt)}</span>
          </div>
        </div>`).join('')}</div>`
      : '<div class="empty"><strong>目前沒有通知</strong>去探索頁看看校園正在發生什麼。</div>',
  });
}

function spotSheet(spotId) {
  const spot = SPOTS.find((s) => s.id === spotId);
  if (!spot) return;
  const data = getState().checkins?.[spot.id] || { counts: {} };
  const counts = SPOT_STATUS.map((status) => ({ ...status, count: data.counts?.[status.id] || 0 }));
  const total = Math.max(1, counts.reduce((sum, s) => sum + s.count, 0));
  const mine = getCheckin().spots[spot.id];

  openSheet({
    title: `${spot.emoji} ${spot.name} · 即時人流`,
    content: `<div class="spot-sheet">
      <p class="small muted" style="margin:-4px 0 10px">同學們最後一次回報的現場狀況，簽到可獲得 5 XP。</p>
      <div class="crowd-bars">
        ${counts.map((s) => `<div class="crowd-row">
          <span class="crowd-label">${s.emoji} ${s.label}</span>
          <span class="crowd-track"><i class="${s.id}" style="width:${Math.round((s.count / total) * 100)}%"></i></span>
          <b>${s.count}</b>
        </div>`).join('')}
      </div>
      <div class="status-grid">
        ${SPOT_STATUS.map((s) => `<button class="status-btn ${s.id}" type="button" data-status="${s.id}" ${mine ? 'disabled' : ''}>
          <span>${s.emoji}</span><b>${s.label}</b>
        </button>`).join('')}
      </div>
      ${mine
        ? `<p class="small faint center" style="margin:10px 0 0">你今天已在這裡簽到：${statusOf(mine.status).emoji} ${statusOf(mine.status).label}</p>`
        : '<p class="small faint center" style="margin:10px 0 0">選擇現場狀況即完成簽到</p>'}
    </div>`,
    onMount(body, close) {
      body.querySelectorAll('[data-status]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const result = checkIn(spot.id, btn.dataset.status);
          if (!result.ok) { toast(result.reason, 'warn'); return; }
          toast(`簽到成功 +5 XP · 連續活躍 ${result.streak} 天`, 'ok', 2800);
          close();
          refresh();
        });
      });
    },
  });
}

function claimedCouponIds() {
  return new Set(myCouponClaims().map((claim) => claim.couponId));
}

function couponSheet(couponId) {
  const coupon = activeCoupons().find((item) => item.id === couponId);
  if (!coupon) return;
  const sponsor = SPONSORS.find((s) => s.id === coupon.sponsorId);
  trackEvent('coupon_view', { couponId: coupon.id, sponsorId: coupon.sponsorId });
  const mine = myCouponClaims().find((claim) => claim.couponId === coupon.id);
  openSheet({
    title: `${coupon.emoji} ${coupon.title}`,
    content: `<div class="sponsor-sheet">
      <p class="small muted" style="margin:-4px 0 12px">${esc(sponsor?.name || '校園合作商家')} · ${esc(coupon.description || coupon.reward)}</p>
      <div class="coupon-card" style="--sp:${sponsor?.color || '#7c5cff'}">
        <span class="badge warn">${mine ? (mine.status === 'redeemed' ? '已核銷' : '已領取') : '校園限定優惠'}</span>
        <b>${esc(coupon.reward || coupon.title)}</b>
        <span class="coupon-code">${mine ? esc(mine.code) : '領取後產生專屬核銷碼'}</span>
      </div>
      <div class="sponsor-facts">
        <span>📍 ${esc(sponsor?.address || '校園周邊')}</span>
        <span>🎟 限量 ${coupon.quota || '不限'} 份</span>
      </div>
      ${mine
        ? `<p class="small faint center" style="margin:8px 0 0">${mine.status === 'redeemed' ? '這張優惠券已使用完畢。' : '到店出示「我的優惠券」中的核銷碼，由店家確認後折抵。'}</p>
           <a class="btn ghost block mt-12" href="#/profile">查看我的優惠券</a>`
        : `<button class="btn primary block" id="claim-coupon" type="button">領取優惠券</button>`}
      <p class="small faint center" style="margin:10px 0 0">示範合作商家與優惠，非真實交易；資料存在這台裝置。</p>
    </div>`,
    onMount(body, close) {
      const btn = body.querySelector('#claim-coupon');
      if (!btn) return;
      btn.onclick = () => {
        const result = claimCoupon(coupon.id);
        if (!result.ok) { toast(result.reason, result.already ? 'info' : 'warn'); return; }
        btn.disabled = true;
        btn.textContent = '已領取 ✓';
        toast('已領取優惠券，可在「我的」查看核銷碼', 'ok', 3000);
        setTimeout(() => { close(); refresh(); }, 500);
      };
    },
  });
}

function sponsorSheet(sponsorId) {
  const sponsor = SPONSORS.find((s) => s.id === sponsorId);
  if (!sponsor) return;
  trackEvent('coupon_view', { sponsorId: sponsor.id, source: 'sponsor_sheet' });
  const coupons = activeCoupons().filter((coupon) => coupon.sponsorId === sponsor.id);
  const mineIds = claimedCouponIds();
  openSheet({
    title: `${sponsor.emoji} ${sponsor.name}`,
    content: `<div class="sponsor-sheet">
      <p class="small muted" style="margin:-4px 0 12px">${esc(sponsor.tagline)}</p>
      ${coupons.length
        ? `<div class="coupon-list">
            ${coupons.map((coupon) => {
              const mine = mineIds.has(coupon.id);
              return `<div class="coupon-card" style="--sp:${sponsor.color}">
                <span class="badge ${mine ? 'ok' : 'warn'}">${mine ? '已領取' : '校園限定優惠'}</span>
                <b>${esc(coupon.title)}</b>
                <span class="small faint">${esc(coupon.description || coupon.reward)}</span>
                <div class="row" style="gap:8px;margin-top:6px">
                  <code class="coupon-code grow">${mine ? esc(myCouponClaims().find((c) => c.couponId === coupon.id)?.code || coupon.code) : esc(coupon.code)}</code>
                  <button class="btn small ${mine ? 'ghost' : 'soft'}" type="button" data-claim="${esc(coupon.id)}" ${mine ? 'disabled' : ''}>${mine ? '已領取' : '領取'}</button>
                </div>
              </div>`;
            }).join('')}
          </div>`
        : '<div class="empty" style="padding:18px"><strong>目前沒有優惠券</strong>商家正在準備新的校園優惠。</div>'}
      <div class="sponsor-facts">
        <span>📍 ${esc(sponsor.address)}</span>
        <span>⭐ ${sponsor.stats.rating}</span>
        <span>🎟 已領 ${sponsor.stats.coupons} 次（示範）</span>
      </div>
      <p class="small faint center" style="margin:10px 0 0">示範合作商家與優惠，非真實交易。</p>
    </div>`,
    onMount(body) {
      body.querySelectorAll('[data-claim]').forEach((btn) => {
        btn.onclick = () => {
          const result = claimCoupon(btn.dataset.claim);
          if (!result.ok) { toast(result.reason, result.already ? 'info' : 'warn'); return; }
          btn.disabled = true;
          btn.textContent = '已領取';
          btn.classList.add('ghost');
          toast('已領取優惠券，可在「我的」查看核銷碼', 'ok', 3000);
          refresh();
        };
      });
    },
  });
}

function eventSheet(eventId) {
  const ev = events().find((e) => e.id === eventId);
  if (!ev) return;
  const going = isGoing(ev.id);
  openSheet({
    title: `${ev.emoji} ${ev.title}`,
    content: `<div class="event-sheet">
      <div class="event-facts">
        <span>🕒 ${fmtEventTime(ev.startAt)}</span>
        <span>📍 ${esc(ev.place)}</span>
        <span>🎪 ${esc(ev.host)}</span>
      </div>
      <p class="small muted">${esc(ev.description)}</p>
      <div class="event-capacity">
        <div class="row"><span class="small faint grow">已報名 ${ev.going} / ${ev.capacity} 人</span><b>${Math.round((ev.going / ev.capacity) * 100)}%</b></div>
        <span class="progress"><i style="width:${Math.min(100, Math.round((ev.going / ev.capacity) * 100))}%"></i></span>
      </div>
      <button class="btn ${going ? 'ghost' : 'primary'} block" id="sheet-rsvp" type="button">${going ? '取消報名' : '我要報名'}</button>
    </div>`,
    onMount(body, close) {
      body.querySelector('#sheet-rsvp').onclick = () => {
        const nowGoing = toggleEventRsvp(ev.id);
        toast(nowGoing ? '已報名，活動前會提醒你' : '已取消報名', nowGoing ? 'ok' : 'info');
        close();
        refresh();
      };
    },
  });
}

function pollBodyHTML(poll) {
  return `<div class="poll-head">
    <span class="poll-emoji">${poll.emoji}</span>
    <div class="grow">
      <span class="eyebrow">每日校園投票</span>
      <b>${esc(poll.question)}</b>
    </div>
    <span class="badge ${poll.voted ? 'ok' : 'brand'}">${poll.voted ? '已投票' : `${poll.total} 票`}</span>
  </div>
  <div class="poll-options">
    ${poll.options.map((option) => {
      const mine = poll.choice === option.id;
      if (poll.voted) {
        return `<div class="poll-option voted ${mine ? 'mine' : ''}">
          <span class="poll-option-top"><span>${option.emoji} ${esc(option.label)}</span><b>${option.pct}%</b></span>
          <span class="poll-bar"><i style="width:${option.pct}%"></i></span>
        </div>`;
      }
      return `<button class="poll-option" type="button" data-option="${esc(option.id)}">
        <span>${option.emoji} ${esc(option.label)}</span>
        <span class="poll-pick">投票</span>
      </button>`;
    }).join('')}
  </div>
  <p class="small faint poll-foot">${poll.voted
    ? `今天已投票 · +3 XP · 共 ${poll.total} 票（示範數據）`
    : '投下今天的一票，完成每日任務 +3 XP（示範數據）'}</p>`;
}

function installCardHTML() {
  const install = installState();
  if (!install.visible) return '';
  return `<div class="install-card" id="install-card">
    <span class="install-icon">📲</span>
    <div class="grow">
      <b>把南大分身加到主畫面</b>
      <span class="small faint">像 App 一樣全螢幕開啟，離線也能看已快取情報。</span>
    </div>
    <button class="btn small primary" id="install-action" type="button">${install.canPrompt ? '安裝' : '怎麼裝？'}</button>
    <button class="install-dismiss" id="install-dismiss" type="button" aria-label="不再顯示">✕</button>
  </div>`;
}

export function renderExplore(root) {
  const state = getState();
  const user = state.user;
  const home = user.home;
  const notes = visibleNotes();
  const publicNotes = notes.filter((n) => n.status === 'approved');
  const clusters = clusterNotes(notes);
  const checkin = getCheckin();
  const unread = unreadCount();
  const missions = missionList();
  const level = levelInfo();
  const upcoming = events();
  const activeNow = Math.round(
    Object.values(state.checkins || {}).reduce((sum, spot) => (
      sum + Object.values(spot.counts || {}).reduce((a, b) => a + b, 0)
    ), 0) / 2,
  );
  const dayAgo = Date.now() - 24 * 3600 * 1000;
  const freshCount = publicNotes.filter((n) => new Date(n.createdAt).getTime() >= dayAgo).length;
  const interestLabels = (user.interests || [])
    .map((id) => (INTERESTS.find((c) => c.id === id) || {}).label)
    .filter(Boolean);
  const streak = streakCount();
  const poll = dailyPoll();

  let sort = 'near';
  let category = 'all';
  let searchTerm = '';

  const sortedNotes = () => {
    let list = notes.slice();
    if (category !== 'all') list = list.filter((n) => n.category === category);
    if (sort === 'mine') list = list.filter((n) => n.author.id === user.id);
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      list = list.filter((n) => {
        const haystack = [
          n.text,
          n.place,
          displayAuthor(n).nickname,
          categoryOf(n.category).label,
          ...(n.tags || []),
        ].join(' ').toLowerCase();
        return haystack.includes(q);
      });
    }
    if (sort === 'new') return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (sort === 'hot') return list.sort((a, b) => (b.likedBy.length * 2 + b.replies.length) - (a.likedBy.length * 2 + a.replies.length));
    return list.sort((a, b) => distanceUnits(home, a) - distanceUnits(home, b));
  };

  const checkinCard = (spot) => {
    const crowd = topCrowd(spot.id);
    const data = state.checkins?.[spot.id] || { counts: {} };
    const total = Object.values(data.counts || {}).reduce((a, b) => a + b, 0);
    const mine = checkin.spots[spot.id];
    return `<button class="checkin-card" type="button" data-spot="${spot.id}">
      <span class="checkin-emoji">${spot.emoji}</span>
      <span class="checkin-name">${spot.name}</span>
      <span class="checkin-status ${crowd.id}">${crowd.emoji} ${crowd.label}</span>
      <span class="checkin-count">${total} 則回報</span>
      ${mine ? '<span class="checkin-done">✓ 已簽到</span>' : ''}
    </button>`;
  };

  root.innerHTML = `<section class="view">
    <header class="appbar">
      <div>
        <div class="eyebrow">國立臺南大學 · 府城校區</div>
        <h1 class="title">南大<span class="accent">分身</span></h1>
        <p class="subtitle">${publicNotes.length} 則校園留言 · 今天有 ${freshCount} 則新動態</p>
      </div>
      <div class="row" style="gap:8px">
        <button class="icon-btn" id="notif-btn" type="button" aria-label="通知">🔔${unread ? `<span class="dot-badge" id="notif-dot">${unread}</span>` : ''}</button>
        <button class="icon-btn" id="game-btn" type="button" title="塗鴉躲貓貓" aria-label="塗鴉躲貓貓">🎨</button>
      </div>
    </header>

    <div class="pulse-bar">
      <span class="pulse-live"><i class="live-dot"></i> 校園即時</span>
      <span class="pulse-stats">
        <span><b>${activeNow}</b> 人活躍</span>
        <span><b>${freshCount}</b> 則新留言</span>
        <span><b>${upcoming.length}</b> 場活動</span>
      </span>
    </div>
    ${interestLabels.length ? `<p class="small faint" style="margin:7px 2px 0">依你的興趣：${interestLabels.slice(0, 3).map((label) => `#${esc(label)}`).join(' ')}</p>` : ''}

    <div class="card poll-card" id="poll-card">${pollBodyHTML(poll)}</div>
    ${installCardHTML()}

    <div class="search-box">
      <span class="search-ico">🔍</span>
      <input class="search-input" id="search" type="search" placeholder="搜尋留言、地點、標籤…" autocomplete="off" />
      <button class="search-clear" id="clear-search" type="button" aria-label="清除搜尋" hidden>✕</button>
    </div>

    <div class="chip-row mt-8" id="categories" role="group" aria-label="留言分類">
      ${CATEGORIES.map((c) => `<button class="chip" type="button" data-cat="${c.id}" aria-pressed="${c.id === category}">${c.emoji} ${c.label}</button>`).join('')}
    </div>

    <div class="map-card mt-12">
      <div class="map-wrap" id="map-wrap">
        ${renderMapSVG()}
        <div class="pin-layer" id="pin-layer">
          ${clusters.map((c, i) => {
            const pendingOnly = c.notes.every((n) => n.status !== 'approved');
            const cls = c.notes.length === 1 ? (pendingOnly ? 'pending' : 'single') : '';
            return `<button class="map-pin ${cls}" type="button" style="left:${c.x.toFixed(2)}%;top:${c.y.toFixed(2)}%"
              data-cluster="${i}" aria-label="${c.notes.length} 則留言">
              ${c.notes.length === 1 ? '<span class="ring"></span>' : ''}${c.notes.length}
            </button>`;
          }).join('')}
          <span class="user-dot" style="left:${home.x}%;top:${home.y}%" aria-label="你的位置"></span>
        </div>
      </div>
      <div class="map-caption">
        <span>點擊圖釘查看留言 · 示意地圖</span>
        <span class="dots">
          <span><i class="dot brand"></i>留言</span>
          <span><i class="dot cyan"></i>單則</span>
          <span><i class="dot user"></i>你</span>
        </span>
      </div>
    </div>

    <div class="section-head"><h2>校園即時簽到</h2><span class="hint">告訴大家現場人多不多</span></div>
    <div class="checkin-strip" id="checkin-strip">
      ${SPOTS.map(checkinCard).join('')}
    </div>

    <button class="mission-teaser" id="mission-teaser" type="button">
      <span class="level-ring">Lv.${level.level}</span>
      <span class="grow">
        <b>${esc(level.title)} · 今日任務 ${missions.filter((m) => m.done).length}/${missions.length}</b>
        <span class="xp-line"><span class="progress"><i style="width:${Math.round(level.progress * 100)}%"></i></span><span>${level.into}/${level.need} XP</span></span>
        <span class="small faint">🔥 連續活躍 ${streak} 天 · 點我看任務與排行榜</span>
      </span>
      <span class="arrow">›</span>
    </button>

    <div class="section-head">
      <h2>探索留言</h2>
      <span class="hint" id="note-count">${notes.length} 則 · 走近即可在 AR 看見</span>
    </div>
    <div class="chip-row" id="sorts" role="group" aria-label="留言排序">
      ${SORTS.map((s) => `<button class="chip" type="button" data-sort="${s.id}" aria-pressed="${s.id === sort}">${s.label}</button>`).join('')}
    </div>
    <div class="note-list mt-12" id="note-list"></div>

    <div class="section-head"><h2>熱門話題</h2><span class="hint">點一下快速搜尋</span></div>
    <div class="chip-row" id="trending">
      ${TRENDING.map((tag) => `<button class="chip trend" type="button" data-trend="${esc(tag)}"># ${esc(tag)}</button>`).join('')}
    </div>

    <div class="section-head"><h2>校園活動</h2><span class="hint">報名後活動前提醒</span></div>
    <div class="event-list" id="events">
      ${upcoming.slice(0, 3).map((ev) => {
        const going = isGoing(ev.id);
        const d = new Date(ev.startAt);
        return `<div class="event-card" data-event="${ev.id}">
          <div class="event-date"><b>${d.getDate()}</b><span>${d.getMonth() + 1} 月</span></div>
          <div class="grow">
            <b class="event-title">${ev.emoji} ${esc(ev.title)}</b>
            <span class="small faint">${esc(ev.host)} · ${esc(ev.place)} · ${fmtEventTime(ev.startAt)}</span>
            <span class="event-going">${ev.going} 人已報名${ev.going >= ev.capacity ? ' · 已額滿' : ''}</span>
          </div>
          <button class="btn small ${going ? 'soft' : 'ghost'}" type="button" data-rsvp="${ev.id}">${going ? '已報名' : '報名'}</button>
        </div>`;
      }).join('')}
    </div>

    <div class="section-head"><h2>校園合作夥伴</h2><span class="hint">出示 App 享優惠</span></div>
    <div class="sponsor-strip" id="sponsors">
      ${SPONSORS.map((sp) => `<button class="sponsor-card" type="button" data-sponsor="${sp.id}" style="--sp:${sp.color}">
        <span class="sponsor-emoji">${sp.emoji}</span>
        <b>${esc(sp.name)}</b>
        <span class="sponsor-offer">${esc(sp.offer)}</span>
        <span class="sponsor-meta">⭐ ${sp.stats.rating} · 🎟 ${sp.stats.coupons}</span>
      </button>`).join('')}
    </div>
    <a class="partner-cta" href="#/partners">想讓你的品牌出現在這裡？看合作方案 <span>→</span></a>

    <div class="section-head">
      <h2>校園優惠券</h2>
      <a class="hint link" href="#/profile">我的優惠券 ${myCouponClaims().length} 張 ›</a>
    </div>
    ${activeCoupons().length
      ? `<div class="coupon-strip" id="coupon-strip">
          ${activeCoupons().slice(0, 5).map((coupon) => {
            const sponsor = SPONSORS.find((sp) => sp.id === coupon.sponsorId);
            const mine = myCouponClaims().find((claim) => claim.couponId === coupon.id);
            const stats = couponStats(coupon.id);
            return `<button class="coupon-tile" type="button" data-coupon="${esc(coupon.id)}" style="--sp:${sponsor?.color || '#7c5cff'}">
              <span class="coupon-tile-top">
                <span class="coupon-emoji">${coupon.emoji || '🎟️'}</span>
                <span class="badge ${mine ? 'ok' : 'warn'}">${mine ? (mine.status === 'redeemed' ? '已核銷' : '已領取') : '可領取'}</span>
              </span>
              <b>${esc(coupon.title)}</b>
              <span class="coupon-reward">${esc(coupon.reward || coupon.description)}</span>
              <span class="small faint">${esc(sponsor?.name || '校園商家')} · ${stats.remaining == null ? '不限量' : `剩 ${stats.remaining} 份`}</span>
            </button>`;
          }).join('')}
        </div>
        <p class="small faint center" style="margin:8px 0 0">點卡片領取專屬核銷碼；合作商家與優惠皆為示範資料。</p>`
      : '<div class="empty"><strong>目前沒有優惠券</strong>商家正在準備新的校園優惠。</div>'}

    <div class="section-head"><h2>期間限定</h2><span class="hint">規劃中的小遊戲</span></div>
    <button class="card" id="game-banner" type="button" style="display:flex;align-items:center;gap:12px;padding:14px;width:100%;text-align:left;border-color:rgba(251,146,60,.3);background:linear-gradient(120deg,rgba(251,146,60,.14),transparent 65%),var(--surface)">
      <span style="font-size:28px">🎨</span>
      <span class="grow">
        <b style="display:block;font-size:14px">塗鴉躲貓貓</b>
        <span class="small faint">在限定區域找出偽裝的化身，25 秒挑戰</span>
      </span>
      <span class="badge warn">試玩</span>
    </button>
  </section>`;

  const listEl = root.querySelector('#note-list');
  const countEl = root.querySelector('#note-count');
  const clearBtn = root.querySelector('#clear-search');
  const searchInput = root.querySelector('#search');

  const paintList = () => {
    const list = sortedNotes();
    listEl.innerHTML = list.length
      ? list.map((n) => noteCardHTML(n, { distance: distanceMeters(home, n) })).join('')
      : `<div class="empty"><strong>${searchTerm || category !== 'all' ? '沒有符合條件的留言' : '這裡還很安靜'}</strong>${searchTerm ? '換個關鍵字，或清除搜尋看看全部留言。' : '成為第一個留下分身的人吧。'}</div>`;
    listEl.querySelectorAll('[data-note]').forEach((el) => {
      el.addEventListener('click', () => { location.hash = `#/note/${el.dataset.note}`; });
    });
    countEl.textContent = `${list.length} 則 · ${searchTerm ? `搜尋「${searchTerm}」` : '走近即可在 AR 看見'}`;
    clearBtn.hidden = !searchTerm;
  };
  paintList();

  searchInput.addEventListener('input', () => {
    searchTerm = searchInput.value.trim();
    paintList();
  });
  clearBtn.addEventListener('click', () => {
    searchTerm = '';
    searchInput.value = '';
    paintList();
    searchInput.focus();
  });

  root.querySelector('#categories').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    category = btn.dataset.cat;
    root.querySelectorAll('[data-cat]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    paintList();
  });

  root.querySelector('#sorts').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sort]');
    if (!btn) return;
    sort = btn.dataset.sort;
    root.querySelectorAll('[data-sort]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    paintList();
  });

  root.querySelector('#trending').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-trend]');
    if (!btn) return;
    searchTerm = btn.dataset.trend;
    searchInput.value = searchTerm;
    category = 'all';
    root.querySelectorAll('[data-cat]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === 'all')));
    paintList();
    listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  root.querySelector('#pin-layer').addEventListener('click', (e) => {
    const pin = e.target.closest('[data-cluster]');
    if (!pin) return;
    const cluster = clusters[Number(pin.dataset.cluster)];
    const content = `<div class="note-list">${cluster.notes.map((n) => noteCardHTML(n, { distance: distanceMeters(home, n) })).join('')}</div>`;
    openSheet({
      title: `📍 ${esc(cluster.notes[0].place)} · ${cluster.notes.length} 則留言`,
      content,
      onMount(body, close) {
        body.querySelectorAll('[data-note]').forEach((el) => {
          el.addEventListener('click', () => {
            close();
            location.hash = `#/note/${el.dataset.note}`;
          });
        });
      },
    });
  });

  root.querySelector('#checkin-strip').addEventListener('click', (e) => {
    const card = e.target.closest('[data-spot]');
    if (card) spotSheet(card.dataset.spot);
  });

  root.querySelector('#sponsors').addEventListener('click', (e) => {
    const card = e.target.closest('[data-sponsor]');
    if (card) sponsorSheet(card.dataset.sponsor);
  });

  root.querySelector('#coupon-strip')?.addEventListener('click', (e) => {
    const tile = e.target.closest('[data-coupon]');
    if (tile) couponSheet(tile.dataset.coupon);
  });

  root.querySelector('#events').addEventListener('click', (e) => {
    const rsvp = e.target.closest('[data-rsvp]');
    if (rsvp) {
      e.stopPropagation();
      const going = toggleEventRsvp(rsvp.dataset.rsvp);
      toast(going ? '已報名，活動前會提醒你' : '已取消報名', going ? 'ok' : 'info');
      refresh();
      return;
    }
    const card = e.target.closest('[data-event]');
    if (card) eventSheet(card.dataset.event);
  });

  root.querySelector('#notif-btn').addEventListener('click', () => {
    notifSheet();
    markNotificationsRead();
    root.querySelector('#notif-dot')?.remove();
  });

  root.querySelector('#mission-teaser').addEventListener('click', () => { location.hash = '#/missions'; });
  root.querySelector('#game-btn').addEventListener('click', () => { location.hash = '#/game'; });
  root.querySelector('#game-banner').addEventListener('click', () => { location.hash = '#/game'; });

  root.querySelector('#poll-card').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-option]');
    if (!btn) return;
    const result = votePoll(btn.dataset.option);
    const card = root.querySelector('#poll-card');
    if (result.poll && card) card.innerHTML = pollBodyHTML(result.poll);
    if (!result.ok) {
      toast(result.reason, 'warn');
      return;
    }
    toast('已投票 +3 XP', 'ok');
  });

  const installBtn = root.querySelector('#install-action');
  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      const result = await promptInstall();
      if (result.ok) {
        toast('正在安裝南大分身…', 'ok');
        root.querySelector('#install-card')?.remove();
        return;
      }
      if (result.ios || result.manual) openInstallHelp();
      else toast(result.reason || '此瀏覽器暫不支援自動安裝', 'warn');
    });
    root.querySelector('#install-dismiss')?.addEventListener('click', () => {
      dismissInstall();
      root.querySelector('#install-card')?.remove();
    });
  }
}
