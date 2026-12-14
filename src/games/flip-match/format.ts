import type { Locale } from '../../i18n';

/** 計時器顯示：0:42、1:05。 */
export function formatClock(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** 成績文字：42.3 秒、1 分 05.3 秒 / 42.3s、1m 05.3s。保留一位小數，比較容易分出高下。 */
export function formatDuration(ms: number, locale: Locale): string {
  const tenths = Math.floor(ms / 100);
  const m = Math.floor(tenths / 600);
  const sec = (tenths % 600) / 10;
  const secText = sec.toFixed(1);
  if (locale === 'en') return m ? `${m}m ${secText.padStart(4, '0')}s` : `${secText}s`;
  return m ? `${m} 分 ${secText.padStart(4, '0')} 秒` : `${secText} 秒`;
}
