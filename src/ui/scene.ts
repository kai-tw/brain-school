// 大廳的夜之書院場景（自製 SVG 素材，見 assets/CREDITS.md）。

const star = (cx: number, cy: number, r: number, delay: number, fill = '#fff') =>
  `<circle class="tw" cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" style="animation-delay:${delay}s"/>`;

export const STARS_SVG = `
<svg class="scene__stars" viewBox="0 0 390 420" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
  ${star(30, 90, 1.6, 0)}${star(80, 40, 1.2, 0.8)}${star(140, 120, 1.8, 1.6, '#fff4c9')}
  ${star(210, 30, 1.3, 0.4)}${star(250, 150, 1.5, 2)}${star(360, 200, 1.4, 1.2, '#fff4c9')}
  ${star(20, 260, 1.2, 2.4)}${star(110, 300, 1.5, 0.2)}${star(300, 320, 1.3, 1.9)}${star(370, 60, 1.7, 1)}
  <path class="tw" d="M60 70l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" fill="#e2bf6a" style="animation-delay:.6s"/>
</svg>`;

const lamp = (x: number, delay: number) => `
  <rect x="${x - 1.5}" y="196" width="3" height="52" fill="#0b1024"/>
  <rect x="${x - 6}" y="186" width="12" height="12" rx="2" fill="#0b1024"/>
  <circle class="glow" cx="${x}" cy="192" r="4.5" fill="#ffd978" style="animation-delay:${delay}s"/>
  <circle cx="${x}" cy="192" r="14" fill="url(#lamp-halo)"/>`;

const arch = (x: number, y: number, w: number, h: number, delay: number | null) =>
  delay === null
    ? `<path d="M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z" opacity=".3"/>`
    : `<path class="glow" style="animation-delay:${delay}s" d="M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z"/>`;

const fence = () => {
  let bars = '';
  for (let x = 4; x < 390; x += 9) {
    if (x > 168 && x < 222) continue;
    bars += `<path d="M${x} 262V236l2-5 2 5v26" fill="#080d1e"/>`;
  }
  return bars;
};

export const CAMPUS_SVG = `
<svg class="scene__campus" viewBox="0 0 390 270" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <defs>
    <radialGradient id="lamp-halo"><stop offset="0" stop-color="#ffd978" stop-opacity=".45"/><stop offset="1" stop-color="#ffd978" stop-opacity="0"/></radialGradient>
    <linearGradient id="stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2850"/><stop offset="1" stop-color="#111a36"/></linearGradient>
  </defs>
  <!-- 兩側塔樓與尖頂 -->
  <rect x="30" y="92" width="44" height="158" fill="url(#stone)"/><polygon points="26,94 52,20 78,94" fill="#16214a"/>
  <rect x="316" y="92" width="44" height="158" fill="url(#stone)"/><polygon points="312,94 338,20 364,94" fill="#16214a"/>
  <path d="M52 20v-12M338 20v-12" stroke="#e2bf6a" stroke-width="1.5"/>
  <circle cx="52" cy="6" r="2.5" fill="#e2bf6a"/><circle cx="338" cy="6" r="2.5" fill="#e2bf6a"/>
  <!-- 側翼 -->
  <rect x="74" y="140" width="242" height="110" fill="#141f40"/>
  <rect x="74" y="134" width="242" height="8" fill="#1d2b55"/>
  <!-- 中央圓頂與山牆 -->
  <rect x="150" y="104" width="90" height="146" fill="url(#stone)"/>
  <path d="M158 104a37 37 0 0 1 74 0z" fill="#1d2b55"/>
  <rect x="190" y="52" width="10" height="16" fill="#1d2b55"/><path d="M195 52v-14" stroke="#e2bf6a" stroke-width="1.5"/><circle cx="195" cy="36" r="3" fill="#e2bf6a"/>
  <path d="M158 104a37 37 0 0 1 74 0" fill="none" stroke="#e2bf6a" stroke-width="1" opacity=".5"/>
  <polygon points="144,142 195,112 246,142" fill="#1d2b55" stroke="#e2bf6a" stroke-width="1" stroke-opacity=".5"/>
  <circle class="glow" cx="195" cy="130" r="7" fill="#f2c66d"/>
  <g fill="#22315e">${[156, 174, 208, 226].map((x) => `<rect x="${x}" y="146" width="8" height="104"/>`).join('')}</g>
  <!-- 窗戶 -->
  <g fill="#f2c66d">
    ${arch(42, 110, 20, 30, 0.3)}${arch(42, 160, 20, 30, null)}${arch(42, 206, 20, 30, 1.8)}
    ${arch(328, 110, 20, 30, 1.1)}${arch(328, 160, 20, 30, 2.2)}${arch(328, 206, 20, 30, null)}
    ${arch(88, 160, 16, 28, 0.6)}${arch(114, 160, 16, 28, null)}${arch(88, 206, 16, 28, 2.6)}${arch(114, 206, 16, 28, 1.4)}
    ${arch(260, 160, 16, 28, 1.9)}${arch(286, 160, 16, 28, 0.9)}${arch(260, 206, 16, 28, null)}${arch(286, 206, 16, 28, 2.9)}
    ${arch(184, 196, 22, 54, 0.7)}
  </g>
  <!-- 鐵柵門與街燈 -->
  <rect x="-200" y="248" width="790" height="22" fill="#0a1024"/>
  ${fence()}
  <rect x="-200" y="244" width="790" height="3" fill="#080d1e"/>
  <path d="M170 262v-30q25-18 50 0v30" fill="none" stroke="#c9a24b" stroke-width="2" opacity=".8"/>
  <path d="M195 232v30M182 238v24M208 238v24" stroke="#c9a24b" stroke-width="1.5" opacity=".8"/>
  ${lamp(140, 0.4)}${lamp(250, 1.6)}
</svg>`;

/** 桂冠的一側：沿著弧形枝條交錯長出杏仁形葉片，每片有葉脈。 */
function laurelBranch(): string {
  // 沿著以盾牌為圓心的圓弧生長，尖端停在皇冠下方，整體比較圓潤。
  const cx = 60, cy = 64, r = 42;
  const a0 = (100 * Math.PI) / 180, a1 = (222 * Math.PI) / 180;
  const at = (t: number) => {
    const a = a0 + (a1 - a0) * t;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const tangent = (t: number) => {
    const a = a0 + (a1 - a0) * t;
    return [-Math.sin(a), Math.cos(a)];
  };
  const p0 = at(0), p1 = at(1);
  let leaves = '';
  const steps = 9;
  for (let i = 0; i < steps; i++) {
    const t = 0.1 + (i / (steps - 1)) * 0.8;
    const [x, y] = at(t);
    const [dx, dy] = tangent(t);
    const dir = (Math.atan2(dy, dx) * 180) / Math.PI;
    const len = 13.5 - i * 0.6;
    for (const side of [-1, 1]) {
      // 外側葉片較大，內側（靠盾牌）較小
      const L = side === -1 ? len : len * 0.8;
      const w = L * 0.42;
      const ang = dir + side * 38;
      leaves += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})">
        <path d="M0 0C${L * 0.25} ${-w} ${L * 0.75} ${-w} ${L} 0C${L * 0.75} ${w} ${L * 0.25} ${w} 0 0z" fill="url(#leaf-gold)" stroke="#8a6420" stroke-width=".5"/>
        <path d="M1 0H${(L * 0.85).toFixed(1)}" stroke="#8a6420" stroke-width=".55"/></g>`;
    }
  }
  const [tx, ty] = at(1);
  const [tdx, tdy] = tangent(1);
  const tipAng = (Math.atan2(tdy, tdx) * 180) / Math.PI;
  return `
    <path d="M${p0[0].toFixed(1)} ${p0[1].toFixed(1)}A${r} ${r} 0 0 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}" fill="none" stroke="#a8741f" stroke-width="1.8" stroke-linecap="round"/>
    ${leaves}
    <g transform="translate(${tx} ${ty}) rotate(${tipAng.toFixed(1)})">
      <path d="M0 0C3 -4 8 -4 11 0C8 4 3 4 0 0z" fill="url(#leaf-gold)" stroke="#8a6420" stroke-width=".5"/></g>
    <circle cx="${at(0.35)[0] + 5}" cy="${at(0.35)[1] - 1}" r="1.8" fill="#fff4c9"/>
    <circle cx="${at(0.62)[0] + 4}" cy="${at(0.62)[1] + 1}" r="1.6" fill="#fff4c9"/>`;
}

/** 徽章：盾牌、桂冠與小皇冠。 */
export const CREST_SVG = `
<svg class="crest" viewBox="0 0 120 112" aria-hidden="true">
  <defs>
    <linearGradient id="leaf-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff1bf"/><stop offset=".45" stop-color="#e2bf6a"/><stop offset="1" stop-color="#a8741f"/>
    </linearGradient>
  </defs>
  <g>${laurelBranch()}</g>
  <g transform="translate(120 0) scale(-1 1)">${laurelBranch()}</g>
  <path d="M53 107q7-6 14 0" fill="none" stroke="#e2bf6a" stroke-width="2" stroke-linecap="round"/>
  <path d="M45 18l6 6 9-10 9 10 6-6-3 12H48z" fill="url(#leaf-gold)" stroke="#8a6420" stroke-width=".6"/>
  <circle cx="60" cy="13" r="2" fill="#fff4c9"/><circle cx="45" cy="17" r="1.5" fill="#fff4c9"/><circle cx="75" cy="17" r="1.5" fill="#fff4c9"/>
  <path d="M60 32 86 41v20c0 15-11 25-26 29-15-4-26-14-26-29V41z" fill="#1f2f4f" stroke="#e2bf6a" stroke-width="3"/>
  <path d="M60 36 82 44v17c0 13-9 21-22 25-13-4-22-12-22-25V44z" fill="none" stroke="#e2bf6a" stroke-width="1" opacity=".6"/>
  <path d="M42 56 60 47l18 9-18 9z" fill="#e2bf6a"/>
  <path d="M49 60v8c0 3 5 6 11 6s11-3 11-6v-8l-11 5z" fill="#f4ecd8"/>
  <path d="M78 56v10" stroke="#e2bf6a" stroke-width="2"/><circle cx="78" cy="68" r="2.5" fill="#e2bf6a"/>
</svg>`;

/** 標題下的花飾分隔線：中央同心圓章，兩側對稱的卷草、葉片與漸細金線。 */
const FLOURISH_HALF = `
  <path d="M112 19.1L22 19.7v.6l90 .6z" fill="url(#fl-gold)"/>
  <path d="M100 24H52M100 16H64" stroke="url(#fl-gold)" stroke-width=".6"/>
  <path d="M140 20c-8 0-12-8-20-8s-10 8-4 10c5 2 7-4 3-5" fill="none" stroke="url(#fl-gold)" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M140 20c-8 0-12 8-20 8s-10-8-4-10c5-2 7 4 3 5" fill="none" stroke="url(#fl-gold)" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M132 14q-6-7-13-6 4 6 13 6zM132 26q-6 7-13 6 4-6 13-6z" fill="url(#fl-gold)"/>
  <path d="M110 20c-4-6-10-8-16-6 4 4 10 6 16 6zM110 20c-4 6-10 8-16 6 4-4 10-6 16-6z" fill="url(#fl-gold)" opacity=".85"/>
  <path d="M22 20c-7 0-11-6-7-9 4-3 8 1 5 4" fill="none" stroke="url(#fl-gold)" stroke-width="1.3" stroke-linecap="round"/>
  <path d="M22 20c-7 0-11 6-7 9 4 3 8-1 5-4" fill="none" stroke="url(#fl-gold)" stroke-width="1.3" stroke-linecap="round"/>
  <path d="M7 20l3-3 3 3-3 3z" fill="url(#fl-gold)"/>
  <circle cx="3" cy="20" r="1.4" fill="#e2bf6a"/>
  <circle cx="84" cy="20" r="1.8" fill="#fff1bf"/><circle cx="62" cy="20" r="1.4" fill="#fff1bf"/><circle cx="42" cy="20" r="1.1" fill="#fff1bf"/>`;

export const FLOURISH_SVG = `
<svg class="flourish" viewBox="0 0 300 40" aria-hidden="true">
  <defs><linearGradient id="fl-gold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff1bf"/><stop offset=".5" stop-color="#e2bf6a"/><stop offset="1" stop-color="#a8741f"/>
  </linearGradient></defs>
  <g>${FLOURISH_HALF}</g>
  <g transform="translate(300 0) scale(-1 1)">${FLOURISH_HALF}</g>
  <circle cx="150" cy="20" r="8.5" fill="#1f2f4f" stroke="url(#fl-gold)" stroke-width="1.6"/>
  <circle cx="150" cy="20" r="5.5" fill="none" stroke="#e2bf6a" stroke-width=".8"/>
  <circle cx="150" cy="20" r="2.4" fill="#fff1bf"/>
  <path d="M150 3l3 5-3 3-3-3zM150 37l3-5-3-3-3 3z" fill="url(#fl-gold)"/>
</svg>`;

/** 面板四角的飾角：同心圓角章，加上英式卷草與雙線框。 */
export const CORNER_SVG = `
<svg viewBox="0 0 64 64" aria-hidden="true">
  <g fill="none" stroke="#b8892f" stroke-linecap="round">
    <path d="M24 6h36M6 24v36" stroke-width="1.6"/>
    <path d="M24 11h24M11 24v24" stroke-width="1"/>
    <circle cx="12" cy="12" r="10" stroke-width="1.4"/>
    <circle cx="12" cy="12" r="6.5" stroke-width="1"/>
    <circle cx="12" cy="12" r="3.5" stroke-width="1"/>
    <path d="M23 15c9-1 15 3 15 9 0 4-3 6-6 5s-3-5 0-6" stroke-width="1.3"/>
    <path d="M15 23c-1 9 3 15 9 15 4 0 6-3 5-6s-5-3-6 0" stroke-width="1.3"/>
    <path d="M38 24c4-4 9-4 12-1M24 38c-4 4-4 9-1 12" stroke-width="1"/>
  </g>
  <g fill="#b8892f">
    <circle cx="12" cy="12" r="1.6"/>
    <path d="M48 11c3-4 7-4 9 0-2 4-6 4-9 0z"/><path d="M11 48c-4 3-4 7 0 9 4-2 4-6 0-9z"/>
    <circle cx="61" cy="6" r="1.8"/><circle cx="6" cy="61" r="1.8"/>
    <path d="M28 28l3 3-3 3-3-3z"/>
  </g>
</svg>`;

export const LOCK_SVG = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
  <rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>
</svg>`;

function escapeXml(s: string): string {
  return s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** 金色描邊的遊戲標題。中文字距寬、英文字小一點，才放得進同一個框。 */
export function titleSvg(text: string, isCjk: boolean): string {
  const size = isCjk ? 52 : 34;
  const spacing = isCjk ? 8 : 2;
  return `
<svg class="game-title" viewBox="0 0 300 72" aria-hidden="true">
  <defs><linearGradient id="title-gold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff4c9"/><stop offset=".55" stop-color="#e2bf6a"/><stop offset="1" stop-color="#a8741f"/>
  </linearGradient></defs>
  <text x="150" y="${isCjk ? 54 : 50}" text-anchor="middle" font-family="${isCjk ? "'Noto Serif TC', 'Songti TC', serif" : "Cinzel, 'Noto Serif TC', serif"}"
    font-weight="900" font-size="${size}" letter-spacing="${spacing}"
    fill="url(#title-gold)" stroke="#0b1226" stroke-width="8" stroke-linejoin="round" paint-order="stroke">${escapeXml(text)}</text>
</svg>`;
}
