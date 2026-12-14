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
    // 大陸輪廓改編自 Microsoft Fluent Emoji（MIT），見 assets/CREDITS.md
    svg: `<defs><clipPath id="globe-clip"><circle cx="32" cy="26" r="16"/></clipPath>
        <radialGradient id="globe-sea" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#5cc3ea"/><stop offset=".6" stop-color="#1f7fb8"/><stop offset="1" stop-color="#16507e"/></radialGradient>
        <radialGradient id="globe-shade" cx=".35" cy=".3" r=".75"><stop offset=".55" stop-color="#0b2236" stop-opacity="0"/><stop offset="1" stop-color="#0b2236" stop-opacity=".45"/></radialGradient></defs>
      <path d="M21 58h22l-3-5.5H24z" fill="#b8862b" ${O}/>
      <rect x="30.5" y="45" width="3" height="8" fill="#b8862b" ${O}/>
      <path d="M24 12.1 23 8.7M39.5 40.1l1.9 3.6" stroke="#2a1d10" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="32" cy="26" r="16" fill="url(#globe-sea)"/>
      <g clip-path="url(#globe-clip)">
        <path transform="translate(13.714 7.714) scale(1.1429)" d="M6 14.1201V14.8301C6 15.7201 7.11 17.4101 8 17.4101H10.86C11.79 17.4101 12.54 18.1601 12.54 19.0901V20.8101C12.54 21.1701 12.84 21.4701 13.2 21.4701H13.55C13.76 21.4701 14.05 21.6101 14.05 22.1701V24.4201C14.05 25.0101 14.53 25.5001 15.13 25.5001H15.62C15.91 25.5001 16.18 25.3901 16.38 25.1801L18.08 23.4801L18.14 21.0601C18.15 20.7301 18.42 20.4701 18.75 20.4701H19.09L21 17.6201C21.1 17.4201 21.15 17.2001 21.15 16.9801V16.6201C21.15 16.4601 21.02 16.3201 20.86 16.3001C19.87 16.1401 18.13 15.3301 18.13 14.3201V13.8201C18.13 12.4197 19.2742 12.42 19.5641 12.4201L19.57 12.4201C19.85 12.4201 20.07 12.6501 20.07 12.9201V13.7701C20.07 14.1301 20.37 14.4301 20.73 14.4301H21.08L22.23 13.8501C22.74 13.5901 22.83 12.9001 22.39 12.5301L22.16 12.3401C21.85 12.0701 22.05 11.4101 22.58 11.4101H24.13C25.33 11.4101 26.13 13.3601 26.13 14.5601V15.1001C26.13 15.2701 26.27 15.4101 26.44 15.4101H26.78C27 15.4101 27.2 15.3001 27.32 15.1201L29.4134 11.9771C27.9726 7.16589 24.0138 3.4425 19.067 2.33691L18.06 3.37005H17.05L16.38 2.70005C16.17 2.49005 15.88 2.37005 15.58 2.37005H14.3C14.12 2.37005 13.95 2.41005 13.8 2.49005L12.3 3.24005C12.13 3.32005 12.03 3.49005 12.02 3.67005C11.9957 4.14951 12.0046 4.32325 12.0153 4.53329C12.0223 4.66933 12.03 4.82061 12.03 5.08005C12.03 5.39005 12.34 5.43005 12.58 5.42005C12.83 5.40005 13.03 5.18005 13.03 4.93005V4.79005C13.03 4.52005 13.14 4.27005 13.32 4.08005L13.6 3.80005C14.2043 3.67756 14.1751 4.30194 14.144 4.96528L14.144 4.96532C14.1371 5.11427 14.13 5.26519 14.13 5.41005C14.13 5.99005 13.74 6.39005 13.15 6.39005H11.57C11.2825 6.38394 10.98 6.25433 10.6832 6.12714C10.4947 6.04641 10.3086 5.96665 10.13 5.92005C9.71 5.82005 9.14 5.94005 9.14 6.73005V7.04005C9.14 7.23005 8.99 7.39005 8.79 7.39005C8.43 7.39005 8.13 7.68005 8.13 8.05005V9.25005C8.13 9.60005 8.42 9.89005 8.78 9.89005H9.36C9.72 9.89005 9.97 9.40005 9.97 9.04005L10.01 8.74005C10.01 8.55005 10.16 8.39005 10.36 8.39005H11.33C11.42 8.39005 11.88 8.40005 12.24 8.70005L12.68 9.04005C12.91 9.27005 13.21 9.39005 13.53 9.39005H13.67C13.9 9.39005 14.11 9.28005 14.23 9.09005L14.85 8.17005C14.97 7.99005 15.17 7.89005 15.38 7.89005H15.75C15.91 7.89005 16.04 8.02005 16.04 8.18005V8.90005C16.04 9.17005 16.26 9.39005 16.53 9.39005H16.9C17.53 9.39005 18.05 9.90005 18.05 10.5301C18.05 10.8601 17.69 11.0601 17.4 10.8901C16.87 10.5701 15.97 10.3201 15.52 10.4301C15.08 10.5301 14.12 11.4001 14.12 11.4001C14.12 11.4001 12.99 11.6601 13.02 11.0801V10.8001C13.03 10.5301 12.77 10.4101 12.54 10.4101H11.5C11.19 10.4101 10.89 10.5301 10.67 10.7501L10.35 11.0701C10.13 11.2901 9.84 11.4101 9.53 11.4101H8.47C8.12 11.4001 7.78 11.5401 7.54 11.7901L6.47 12.9201C6.17 13.2401 6 13.6701 6 14.1201ZM21.53 21.0001C21.24 21.0001 21 21.2401 21 21.5301V22.5901C21 22.8801 21.24 23.1201 21.53 23.1201C21.82 23.1201 22.06 22.8801 22.06 22.5901V21.5301C22.06 21.2301 21.82 21.0001 21.53 21.0001Z" fill="#4fc96f" stroke="#1f5a3a" stroke-width=".55" stroke-linejoin="round"/>
        <circle cx="32" cy="26" r="16" fill="url(#globe-shade)"/>
      </g>
      <circle cx="32" cy="26" r="16" fill="none" ${O}/>
      <path d="M21.5 18a12 12 0 0 1 7-5.2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>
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
