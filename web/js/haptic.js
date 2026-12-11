/* 手機觸覺回饋：Android 振動 API；不支援或使用者偏好減少動態時自動略過。 */

function reducedMotion() {
  try {
    return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  } catch {
    return false;
  }
}

export function haptic(pattern = 8) {
  try {
    if (reducedMotion()) return;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    navigator.vibrate(pattern);
  } catch {
    /* 部分瀏覽器會封鎖振動，忽略即可 */
  }
}

export const tap = () => haptic(7);
export const success = () => haptic([12, 36, 18]);
export const warn = () => haptic([18, 28, 18]);
