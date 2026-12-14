// 翻翻樂牌面：學院文具珍藏 12 種（自製 SVG，見 assets/CREDITS.md）。
// 每樣用不同主色與不同外形，讓長輩不看細節也能分辨。圖案畫在 64×64 的格子裡。

export interface CardFace {
  id: string;
  /** 繁中名稱 */
  zh: string;
  en: string;
  svg: string;
}

const O = 'stroke="#2a1d10" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';

export const FACES: CardFace[] = [
  {
    id: 'quill', zh: '羽毛筆', en: 'Quill',
    svg: `<path d="M50 4C36 8 24 24 22 44l6 4c14-8 26-24 22-44z" fill="#a8323f" ${O}/>
      <path d="M48 8 25 46M44 14l-9 4M41 20l-9 3M37 27l-9 2M33 34l-7 2M47 16l-4 9M44 23l-3 9M40 31l-3 8" stroke="#e8a3a9" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      <path d="M25.5 46 19 54.5" stroke="#2a1d10" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M20.6 52.2 11 63l12.3-8.6z" fill="#d4a646" ${O}/><path d="M17.5 56.5 13 61.5" stroke="#2a1d10" stroke-width=".9"/>`,
  },
  {
    id: 'globe', zh: '地球儀', en: 'Globe',
    svg: `<defs><clipPath id="globe-clip"><circle cx="32" cy="26" r="16"/></clipPath></defs>
      <path d="M21 58h22l-3-5.5H24z" fill="#b8862b" ${O}/>
      <rect x="30.5" y="45" width="3" height="8" fill="#b8862b" ${O}/>
      <path d="M24 12.1 23 8.7M39.5 40.1l1.9 3.6" stroke="#2a1d10" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="32" cy="26" r="16" fill="#3b93b5"/>
      <g clip-path="url(#globe-clip)">
        <path d="M18 14c4-2 9-1 10 2s-2 5 1 7 4 6 0 8-4 6-7 7c-3-2-5-6-6-10s-2-9 2-14z" fill="#8cc46f" stroke="#2a1d10" stroke-width=".9" stroke-linejoin="round"/>
        <path d="M36 13c4 0 8 2 10 5-2 2-5 1-6 3s2 4 5 4c1 4-1 8-4 10-2-2-3-5-6-6s-3-5-2-8 1-6 3-8z" fill="#8cc46f" stroke="#2a1d10" stroke-width=".9" stroke-linejoin="round"/>
        <path d="M30 40c2-2 6-2 8 0-2 2-6 2-8 0z" fill="#8cc46f" stroke="#2a1d10" stroke-width=".9"/>
        <g fill="none" stroke="#e6f6fa" stroke-width=".7" opacity=".75">
          <path d="M16 26h32M18 18h28M18 34h28"/><ellipse cx="32" cy="26" rx="7" ry="16"/><path d="M32 10v32"/>
        </g>
        <circle cx="38" cy="32" r="16" fill="#0b2a3a" opacity=".18"/>
      </g>
      <circle cx="32" cy="26" r="16" fill="none" ${O}/>
      <path d="M22.5 17.5a11 11 0 0 1 6.5-4.2" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".75"/>
      <path d="M23 8.7A20 20 0 0 0 41.4 43.7" fill="none" stroke="#2a1d10" stroke-width="5" stroke-linecap="round"/>
      <path d="M23 8.7A20 20 0 0 0 41.4 43.7" fill="none" stroke="#d4a646" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="23" cy="8.7" r="1.9" fill="#d4a646" ${O}/><circle cx="41.4" cy="43.7" r="1.9" fill="#d4a646" ${O}/>`,
  },
  {
    id: 'hourglass', zh: '沙漏', en: 'Hourglass',
    svg: `<rect x="14" y="6" width="36" height="6" rx="2" fill="#6b3f1f" ${O}/>
      <rect x="14" y="52" width="36" height="6" rx="2" fill="#6b3f1f" ${O}/>
      <path d="M19 12h26c0 12-9 15-9 20s9 8 9 20H19c0-12 9-15 9-20s-9-8-9-20z" fill="#d8eef6" ${O}/>
      <path d="M23 18h18c-2 5-7 8-9 11-2-3-7-6-9-11zM21 50c2-7 7-10 11-11 4 1 9 4 11 11z" fill="#e7a93a"/>
      <path d="M32 29v10" stroke="#e7a93a" stroke-width="1.4"/>
      <path d="M17 12v40M47 12v40" stroke="#6b3f1f" stroke-width="2.5"/>`,
  },
  {
    id: 'watch', zh: '懷錶', en: 'Pocket watch',
    svg: `<circle cx="32" cy="9" r="5" fill="none" stroke="#c9962e" stroke-width="3"/>
      <rect x="28" y="12" width="8" height="6" rx="2" fill="#e2bf6a" ${O}/>
      <circle cx="32" cy="38" r="22" fill="#e2bf6a" ${O}/>
      <circle cx="32" cy="38" r="17" fill="#fffaf0" stroke="#a8741f" stroke-width="1.2"/>
      <g stroke="#2a1d10" stroke-width="1.6" stroke-linecap="round"><path d="M32 23v3M32 50v3M17 38h3M44 38h3"/><path d="M32 38V28M32 38l7 4"/></g>
      <circle cx="32" cy="38" r="1.8" fill="#2a1d10"/>`,
  },
  {
    id: 'telescope', zh: '望遠鏡', en: 'Telescope',
    svg: `<path d="M8 30 50 12l4 9-42 18z" fill="#6a3f8f" ${O}/>
      <path d="M50 12l6-3 5 11-6 3z" fill="#c9962e" ${O}/>
      <path d="M8 30l-3 1 4 9 3-1z" fill="#c9962e" ${O}/>
      <path d="M26 24l3 7" stroke="#c9962e" stroke-width="3"/>
      <path d="M31 32 20 60M31 32l11 28M31 32v28" ${O} fill="none" stroke="#6b3f1f" stroke-width="2.6"/>`,
  },
  {
    id: 'teacup', zh: '茶杯', en: 'Teacup',
    svg: `<ellipse cx="30" cy="52" rx="24" ry="6" fill="#f3c6d0" ${O}/>
      <path d="M12 24h36c0 16-7 26-18 26S12 40 12 24z" fill="#d0607a" ${O}/>
      <path d="M48 28c8-2 11 4 8 9-2 4-6 5-10 4" fill="none" ${O} stroke-width="3" stroke="#d0607a"/>
      <path d="M48 28c8-2 11 4 8 9-2 4-6 5-10 4" fill="none" stroke="#2a1d10" stroke-width="1"/>
      <ellipse cx="30" cy="24" rx="18" ry="4" fill="#8a4b2a" ${O}/>
      <path d="M18 34c4 2 20 2 24 0" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>
      <path d="M24 16c-2-4 2-6 0-10M34 16c-2-4 2-6 0-10" stroke="#9aa" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
  },
  {
    id: 'book', zh: '書本', en: 'Book',
    svg: `<rect x="20" y="10" width="32" height="50" rx="2" fill="#fffaf0" ${O}/>
      <path d="M48 14v42M45 14v42" stroke="#d9c9a3" stroke-width=".8"/>
      <rect x="14" y="6" width="34" height="52" rx="3" fill="#7a4a24" ${O}/>
      <rect x="14" y="6" width="8" height="52" fill="#5a3418" ${O}/>
      <path d="M14 16h8M14 48h8" stroke="#e2bf6a" stroke-width="2.4"/>
      <rect x="27" y="18" width="16" height="12" rx="1.5" fill="none" stroke="#e2bf6a" stroke-width="1.6"/>
      <path d="M30 24h10" stroke="#e2bf6a" stroke-width="1.4"/>`,
  },
  {
    id: 'key', zh: '鑰匙', en: 'Key',
    svg: `<circle cx="20" cy="20" r="13" fill="#5f7183" ${O}/>
      <circle cx="20" cy="20" r="5.5" fill="#fffaf0" ${O}/>
      <path d="M28 29 52 53" stroke="#2a1d10" stroke-width="8" stroke-linecap="round"/>
      <path d="M28 29 52 53" stroke="#5f7183" stroke-width="5" stroke-linecap="round"/>
      <path d="M45 46l-6 6 4 4 6-6M51 52l-4 4 3 3 4-4" fill="#5f7183" ${O}/>`,
  },
  {
    id: 'candle', zh: '燭台', en: 'Candlestick',
    svg: `<path d="M32 4c6 8 8 13 0 20-8-7-6-12 0-20z" fill="#f08a24" ${O}/>
      <path d="M32 12c3 4 3 7 0 10-3-3-3-6 0-10z" fill="#ffe27a"/>
      <rect x="26" y="24" width="12" height="24" rx="2" fill="#fbf1d8" ${O}/>
      <path d="M32 24v-2" stroke="#2a1d10" stroke-width="1.4"/>
      <path d="M18 48h28l-4 5H22zM28 53h8v4h-8zM14 57h36v4H14z" fill="#c9962e" ${O}/>`,
  },
  {
    id: 'ink', zh: '墨水瓶', en: 'Ink bottle',
    svg: `<rect x="24" y="8" width="16" height="10" rx="2" fill="#2a1d10"/>
      <path d="M20 18h24l6 10v26a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V28z" fill="#2f47a8" ${O}/>
      <rect x="18" y="32" width="28" height="16" rx="2" fill="#fffaf0" ${O}/>
      <path d="M24 40c4-4 8 4 16 0" stroke="#2f47a8" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M18 24 16 30" stroke="#9fb3ff" stroke-width="2" stroke-linecap="round"/>`,
  },
  {
    id: 'magnifier', zh: '放大鏡', en: 'Magnifier',
    svg: `<circle cx="26" cy="26" r="18" fill="#c9962e" ${O}/>
      <circle cx="26" cy="26" r="13" fill="#d8eef6" ${O}/>
      <path d="M18 20a10 10 0 0 1 8-6" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M39 39 56 56" stroke="#2a1d10" stroke-width="10" stroke-linecap="round"/>
      <path d="M39 39 56 56" stroke="#2f6b3e" stroke-width="7" stroke-linecap="round"/>`,
  },
  {
    id: 'umbrella', zh: '雨傘', en: 'Umbrella',
    svg: `<path d="M6 30C6 15 18 6 32 6s26 9 26 24c-3-3-6-3-8.6 0-3-3-6-3-8.7 0-3-3-6-3-8.7 0-3-3-6-3-8.7 0-3-3-6-3-8.7 0-3-3-6-3-8.6 0z" fill="#2b2b33" ${O}/>
      <path d="M32 6c-7 6-9 15-8.7 24M32 6c7 6 9 15 8.7 24" stroke="#6a6a78" stroke-width="1.2" fill="none"/>
      <path d="M32 2v4" stroke="#c9962e" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M32 30v22c0 6-8 6-8 0" fill="none" stroke="#2a1d10" stroke-width="4.6" stroke-linecap="round"/>
      <path d="M32 30v22c0 6-8 6-8 0" fill="none" stroke="#8a5a2b" stroke-width="2.4" stroke-linecap="round"/>`,
  },
];

/** 完整牌面（含羊皮紙底與金框），比例 4:5，配合卡背。 */
export function faceCardSvg(face: CardFace): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 125" role="img" aria-label="${face.zh}">
  <rect width="100" height="125" rx="6" fill="#fdf6e3"/>
  <rect x="5" y="5" width="90" height="115" rx="5" fill="none" stroke="#c9962e" stroke-width="2"/>
  <rect x="9" y="9" width="82" height="107" rx="3" fill="none" stroke="#c9962e" stroke-width=".8" stroke-opacity=".7"/>
  <g transform="translate(8.4 21) scale(1.3)">${face.svg}</g>
</svg>`;
}
