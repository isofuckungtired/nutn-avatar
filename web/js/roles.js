/* 角色與權限（示範）：之後可由 Firebase Custom Claims 或 users/{uid}.role 提供。 */
export const ROLES = [
  { id: 'student', label: '學生', emoji: '🎓', perms: ['read'], desc: '瀏覽、留言與使用學生功能' },
  { id: 'moderator', label: '內容管理員', emoji: '🛡️', perms: ['read', 'moderate'], desc: '審核留言、處理檢舉與申訴' },
  { id: 'merchant', label: '合作商家', emoji: '🏪', perms: ['read', 'commerce'], desc: '查看成效、管理優惠券與核銷' },
  { id: 'admin', label: '平台管理員', emoji: '👑', perms: ['read', 'moderate', 'commerce', 'admin'], desc: '完整治理、商家與平台設定' },
];

export const PERMISSIONS = [
  { id: 'read', label: '瀏覽與使用' },
  { id: 'moderate', label: '內容治理' },
  { id: 'commerce', label: '商家營運' },
  { id: 'admin', label: '平台設定' },
];

export function roleOf(id) {
  return ROLES.find((role) => role.id === id) || ROLES[0];
}

export function roleCan(roleId, perm) {
  return roleOf(roleId).perms.includes(perm);
}
