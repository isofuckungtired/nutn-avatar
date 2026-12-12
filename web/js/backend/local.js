/* 本機後端：不需要帳號，資料只存在這台裝置的 localStorage。
 * 介面與 firebase.js 相同，讓 store.js 可以在兩種模式間切換。
 */
export async function init() {
  return { kind: 'local' };
}

export function currentUser() {
  return null;
}

export function onAuthChange() {
  return () => {};
}

export function isReady() {
  return true;
}

export async function signUp() {
  return { ok: false, local: true, reason: '本機示範模式不需要註冊；填入 Firebase 設定即可啟用雲端帳號。' };
}

export async function signIn() {
  return { ok: false, local: true, reason: '本機示範模式不需要登入；填入 Firebase 設定即可啟用雲端帳號。' };
}

export async function signOut() {
  return { ok: true, local: true };
}

export async function pullState() {
  return { ok: false, local: true, reason: '本機模式沒有雲端資料' };
}

export async function pushState() {
  return { ok: false, local: true, reason: '本機模式只儲存在瀏覽器' };
}
