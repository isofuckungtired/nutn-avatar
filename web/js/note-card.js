import { avatarHTML, esc, timeAgo } from './ui.js';

export function noteCardHTML(note, { showPlace = true } = {}) {
  const pending = note.status !== 'approved';
  return `<button class="note-card" type="button" data-note="${esc(note.id)}">
    <div class="note-head">
      ${avatarHTML(note.author.avatar, 40)}
      <div class="note-who">
        <div class="note-name">${esc(note.author.nickname)}
          ${pending ? '<span class="badge warn">審核中</span>' : ''}
        </div>
        <div class="note-time">${timeAgo(note.createdAt)}</div>
      </div>
      <span class="badge">${note.status === 'approved' ? '已發布' : '僅自己可見'}</span>
    </div>
    <p class="note-body">${esc(note.text)}</p>
    <div class="note-foot">
      <span class="stat">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-9.4A3.6 3.6 0 0 1 12 8a3.6 3.6 0 0 1 7 2.6c0 5-7 9.4-7 9.4Z"/></svg>
        ${note.likedBy.length}
      </span>
      <span class="stat">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a7 7 0 0 1-7 7H8l-4 3v-6.5A7 7 0 0 1 11 5h2a7 7 0 0 1 7 7Z"/></svg>
        ${note.replies.length}
      </span>
      ${showPlace ? `<span class="where">📍 ${esc(note.place)}</span>` : ''}
    </div>
  </button>`;
}
