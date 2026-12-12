/* Firebase 後端轉接層（Firebase JS SDK v10 modular）。
 *
 * 只有在 APP_CONFIG.backend === 'firebase' 且 firebase 設定完整時，
 * backend/index.js 才會動態載入這個模組與 gstatic SDK；未設定時完全不會連線。
 *
 * 資料模型（MVP）：
 *   users/{uid} = { state: <整個本機狀態>, version, updatedAt }
 * 正式多使用者版本建議拆成 notes/{noteId}、users/{uid}/claims/{claimId}，
 * 並用 Firestore 安全規則限制讀寫，避免把整份狀態放在單一文件。
 */
import { firebaseConfig } from '../config.js';

let app = null;
let auth = null;
let db = null;
let unsubscribeAuth = null;
const listeners = new Set();

const SDK = 'https://www.gstatic.com/firebasejs/10.12.5';

function assertReady() {
  if (!auth || !db) throw new Error('Firebase 尚未初始化');
}

function friendlyError(error) {
  const code = String(error?.code || '');
  const map = {
    'auth/email-already-in-use': '這個 Email 已經註冊過了，請直接登入。',
    'auth/invalid-email': 'Email 格式不正確。',
    'auth/weak-password': '密碼至少需要 6 個字元。',
    'auth/user-not-found': '找不到這個帳號，請先註冊。',
    'auth/wrong-password': '密碼不正確。',
    'auth/invalid-credential': 'Email 或密碼不正確。',
    'auth/too-many-requests': '嘗試次數過多，請稍後再試。',
    'auth/network-request-failed': '網路連線失敗，請確認網路後再試。',
    'permission-denied': 'Firestore 規則拒絕存取，請確認已允許使用者讀寫自己的文件。',
    'unavailable': '目前無法連上 Firestore，請稍後再試。',
  };
  return map[code] || map[String(error?.message || '')] || error?.message || '雲端操作失敗，請稍後再試。';
}

export async function init() {
  const cfg = firebaseConfig();
  if (!cfg) throw new Error('Firebase 設定不完整');
  if (app) return { kind: 'firebase', user: auth.currentUser };

  const [{ initializeApp }, { getAuth, onAuthStateChanged }, { getFirestore }] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
    import(`${SDK}/firebase-firestore.js`),
  ]);

  app = initializeApp(cfg);
  auth = getAuth(app);
  db = getFirestore(app);

  unsubscribeAuth = onAuthStateChanged(auth, (user) => {
    const snapshot = user ? { uid: user.uid, email: user.email } : null;
    listeners.forEach((fn) => {
      try { fn(snapshot); } catch { /* 忽略單一訂閱錯誤 */ }
    });
  });

  return { kind: 'firebase', user: auth.currentUser };
}

export function isReady() {
  return Boolean(auth && db);
}

export function currentUser() {
  if (!auth?.currentUser) return null;
  return { uid: auth.currentUser.uid, email: auth.currentUser.email };
}

export function onAuthChange(fn) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (!listeners.size && unsubscribeAuth) {
      unsubscribeAuth();
      unsubscribeAuth = null;
    }
  };
}

export async function signUp({ email, password }) {
  assertReady();
  try {
    const { createUserWithEmailAndPassword } = await import(`${SDK}/firebase-auth.js`);
    const credential = await createUserWithEmailAndPassword(auth, String(email).trim(), String(password));
    return { ok: true, user: { uid: credential.user.uid, email: credential.user.email } };
  } catch (error) {
    return { ok: false, reason: friendlyError(error), code: error?.code };
  }
}

export async function signIn({ email, password }) {
  assertReady();
  try {
    const { signInWithEmailAndPassword } = await import(`${SDK}/firebase-auth.js`);
    const credential = await signInWithEmailAndPassword(auth, String(email).trim(), String(password));
    return { ok: true, user: { uid: credential.user.uid, email: credential.user.email } };
  } catch (error) {
    return { ok: false, reason: friendlyError(error), code: error?.code };
  }
}

export async function signOut() {
  if (!auth) return { ok: true };
  try {
    const { signOut: firebaseSignOut } = await import(`${SDK}/firebase-auth.js`);
    await firebaseSignOut(auth);
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: friendlyError(error) };
  }
}

export async function pullState(uid) {
  assertReady();
  try {
    const { doc, getDoc } = await import(`${SDK}/firebase-firestore.js`);
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return { ok: true, state: null };
    const data = snap.data() || {};
    return { ok: true, state: data.state || null, updatedAt: data.updatedAt || null };
  } catch (error) {
    return { ok: false, reason: friendlyError(error) };
  }
}

export async function pushState(uid, state) {
  assertReady();
  try {
    const { doc, setDoc, serverTimestamp } = await import(`${SDK}/firebase-firestore.js`);
    await setDoc(doc(db, 'users', uid), {
      state,
      version: state?.version || 4,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    return { ok: true, at: new Date().toISOString() };
  } catch (error) {
    return { ok: false, reason: friendlyError(error) };
  }
}
