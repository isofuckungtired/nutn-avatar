/* 應用設定：在本機示範與 Firebase 後端之間切換。
 *
 * 預設 backend: 'local'，不需要任何金鑰，資料只存在這台裝置。
 * 要啟用 Firebase：
 *   1. 建立 Firebase 專案，啟用 Authentication（Email/Password）與 Firestore。
 *   2. 把下列 firebase 物件換成你的專案設定，並將 backend 改為 'firebase'。
 *   3. 在 Firestore 規則限制使用者只能讀寫自己的 users/{uid} 文件。
 */
export const APP_CONFIG = {
  version: '4.0.0',
  backend: 'local', // 'local' | 'firebase'
  demoMode: true,
  firebase: null,
  // firebase: {
  //   apiKey: 'YOUR_API_KEY',
  //   authDomain: 'YOUR_PROJECT.firebaseapp.com',
  //   projectId: 'YOUR_PROJECT',
  //   storageBucket: 'YOUR_PROJECT.appspot.com',
  //   messagingSenderId: '000000000000',
  //   appId: '1:000000000000:web:xxxxxxxxxxxxxxxx',
  // },
};

export function firebaseConfig() {
  const cfg = APP_CONFIG.firebase;
  if (APP_CONFIG.backend !== 'firebase') return null;
  if (!cfg || !cfg.apiKey || !cfg.projectId || !cfg.appId) return null;
  return cfg;
}

export const isFirebaseReady = () => Boolean(firebaseConfig());
