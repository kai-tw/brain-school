import type { MessageKey } from '../i18n';

/** 玩法結束時回報給入口頁面的結果。 */
export interface GameResult {
  score: number;
  /** 玩法自訂的附加資料，例如用時、翻牌次數。 */
  details?: Record<string, number>;
}

export interface GameContext {
  /** 玩家按「回大廳」或玩法自己要結束時呼叫。 */
  exit(): void;
  /** 一局結束時回報分數。 */
  reportResult(result: GameResult): void;
}

/** 掛上去之後的玩法實例。 */
export interface GameInstance {
  start(): void;
  pause(): void;
  resume(): void;
  /** 離開畫面時清掉計時器、事件等。 */
  destroy(): void;
  /** 語言切換時重畫文字。 */
  refreshText?(): void;
}

/** 每個玩法對外只露出這個介面，玩法之間不互相 import。 */
export interface GameModule {
  id: string;
  nameKey: MessageKey;
  descKey: MessageKey;
  /** 大廳 icon 的 SVG 原始碼（自製素材）。 */
  iconSvg: string;
  /** 主題色，用在大廳 icon 底色。 */
  accent: string;
  mount(container: HTMLElement, ctx: GameContext): GameInstance;
}
