/* 後端選擇器：預設本機，設定完整時切換 Firebase。
 * 未設定 Firebase 時不會載入任何外部 SDK，也不會產生 console error。
 */
import { APP_CONFIG, firebaseConfig } from '../config.js';
import * as local from './local.js';
import * as firebase from './firebase.js';

let adapter = local;
let kind = 'local';
let initialized = false;
let lastError = '';

export async function initBackend() {
  if (initialized) return { kind, error: lastError };
  initialized = true;

  if (APP_CONFIG.backend === 'firebase' && firebaseConfig()) {
    try {
      await firebase.init();
      adapter = firebase;
      kind = 'firebase';
      lastError = '';
    } catch (error) {
      console.warn('[backend] Firebase 初始化失敗，改用本機模式：', error?.message || error);
      adapter = local;
      kind = 'local';
      lastError = error?.message || 'Firebase 初始化失敗';
    }
  } else {
    adapter = local;
    kind = 'local';
    if (APP_CONFIG.backend === 'firebase') {
      lastError = 'Firebase 設定不完整，已使用本機模式';
    }
  }
  return { kind, error: lastError };
}

export function backendKind() {
  return kind;
}

export function backendError() {
  return lastError;
}

/* 是否「已填設定且後端為 firebase」；UI 用來決定是否顯示帳號表單。 */
export function cloudConfigured() {
  return APP_CONFIG.backend === 'firebase' && Boolean(firebaseConfig());
}

export function cloudReady() {
  return kind === 'firebase' && adapter.isReady?.() === true;
}

export const currentUser = (...args) => adapter.currentUser(...args);
export const onAuthChange = (...args) => adapter.onAuthChange(...args);
export const signUp = (...args) => adapter.signUp(...args);
export const signIn = (...args) => adapter.signIn(...args);
export const signOut = (...args) => adapter.signOut(...args);
export const pullState = (...args) => adapter.pullState(...args);
export const pushState = (...args) => adapter.pushState(...args);
