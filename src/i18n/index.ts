import { zhTW, type MessageKey } from './zh-TW';
import { en } from './en';

export type Locale = 'zh-TW' | 'en';
export type { MessageKey };

export const LOCALES: { id: Locale; label: string }[] = [
  { id: 'zh-TW', label: '繁體中文' },
  { id: 'en', label: 'English' },
];

const dictionaries: Record<Locale, Record<MessageKey, string>> = {
  'zh-TW': zhTW,
  en,
};

const STORAGE_KEY = 'brain-school.locale';
const listeners = new Set<() => void>();

function isLocale(value: unknown): value is Locale {
  return value === 'zh-TW' || value === 'en';
}

function readStoredLocale(): Locale | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return isLocale(stored) ? stored : null;
  } catch {
    return null; // 例如 Safari 無痕模式不能用 localStorage
  }
}

/** 依瀏覽器語言猜：中文一律用繁中，其他用英文。 */
export function detectLocale(languages: readonly string[] = navigator.languages ?? [navigator.language]): Locale {
  for (const lang of languages) {
    const lower = lang.toLowerCase();
    if (lower.startsWith('zh')) return 'zh-TW';
    if (lower.startsWith('en')) return 'en';
  }
  return 'zh-TW';
}

let current: Locale = readStoredLocale() ?? detectLocale();

export function getLocale(): Locale {
  return current;
}

export function setLocale(locale: Locale): void {
  if (locale === current) return;
  current = locale;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // 存不了就算了，這次瀏覽仍然有效
  }
  applyDocumentLang();
  listeners.forEach((fn) => fn());
}

export function onLocaleChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function t(key: MessageKey): string {
  return dictionaries[current][key] ?? dictionaries['zh-TW'][key] ?? key;
}

export function applyDocumentLang(): void {
  document.documentElement.lang = current === 'zh-TW' ? 'zh-Hant-TW' : 'en';
  document.title = t('app.title');
}
