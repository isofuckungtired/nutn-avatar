import { categoryOf } from './data.js';
import { avatarHTML, esc, timeAgo } from './ui.js';

const ANON_AVATAR = {
  skin: '#94a3b8',
  hair: '#1e293b',
  outfit: '#334155',
  accent: '#22d3ee',
  hairStyle: 'short',
  outfitStyle: 'hoodie',
  accessory: 'none',
};

export function displayAuthor(note) {
  if (!note?.anonymous) return note.author;
  return { nickname: '匿名同學', avatar: ANON_AVATAR };
}

export function noteCardHTML(note, { showPlace = true, distance = null } = {}) {
  const rejected = note.status === 'rejected';
  const pending = note.status === 'pending';
  const quarantined = note.status === 'quarantined';
  const author = displayAuthor(note);
  const category = categoryOf(note.category);
  const tags = Array.isArray(note.tags) ? note.tags.slice(0, 3) : [];
  const flagCount = Array.isArray(note.moderation?.flags) ? note.moderation.flags.length : 0;
  const stateBadge = rejected
    ? '<span class="badge danger">未通過</span>'
    : quarantined
      ? '<span class="badge warn">已隔離</span>'
      : pending
        ? '<span class="badge warn">審核中</span>'
        : '';
  const stateHint = rejected || pending || quarantined ? ' · 僅自己可見' : '';

  return `<button class="note-card ${rejected ? 'is-rejected' : quarantined ? 'is-quarantined' : ''}" type="button" data-note="${esc(note.id)}">
    <div class="note-head">
      ${avatarHTML(author.avatar, 40)}
      <div class="note-who">
        <div class="note-name">${esc(author.nickname)}
          <span class="badge brand">${category.emoji} ${esc(category.label)}</span>
          ${note.anonymous ? '<span class="badge">匿名</span>' : ''}
          ${stateBadge}
          ${flagCount ? `<span class="badge warn" title="內容安全標記">🛡️ ${flagCount}</span>` : ''}
        </div>
        <div class="note-time">${timeAgo(note.createdAt)}${stateHint}</div>
      </div>
    </div>
    <p class="note-body">${esc(note.text)}</p>
    ${tags.length ? `<div class="tag-row">${tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join('')}</div>` : ''}
    <div class="note-foot">
      <span class="stat">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-9.4A3.6 3.6 0 0 1 12 8a3.6 3.6 0 0 1 7 2.6c0 5-7 9.4-7 9.4Z"/></svg>
        ${note.likedBy.length}
      </span>
      <span class="stat">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a7 7 0 0 1-7 7H8l-4 3v-6.5A7 7 0 0 1 11 5h2a7 7 0 0 1 7 7Z"/></svg>
        ${note.replies.length}
      </span>
      ${showPlace ? `<span class="where">📍 ${esc(note.place)}${distance != null ? ` · ${distance}m` : ''}</span>` : ''}
    </div>
  </button>`;
}
