/** 最佳紀錄只存在這台裝置（localStorage），不需要帳號。 */
const KEY = 'brain-school.flip-match.best-ms';

export function loadBest(): number | null {
  try {
    const v = Number(localStorage.getItem(KEY));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

/** 比原本紀錄快才寫入；回傳是否為新紀錄。 */
export function saveBest(ms: number): boolean {
  const best = loadBest();
  if (best != null && best <= ms) return false;
  try {
    localStorage.setItem(KEY, String(Math.round(ms)));
  } catch {
    // 無痕模式等存不進去的情況，就只是不留紀錄。
  }
  return true;
}
