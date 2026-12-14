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
  const cx = 60, cy = 62, r = 47;
  const a0 = (96 * Math.PI) / 180, a1 = (214 * Math.PI) / 180;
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
    const len = 14 - i * 0.55;
    for (const side of [-1, 1]) {
      // 外側葉片較大，內側（靠盾牌）較小
      const L = side === -1 ? len : len * 0.8;
      const w = L * 0.32;
      const ang = dir + side * 38;
      leaves += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})">
        <path d="M0 0Q${L / 2} ${-w} ${L} 0Q${L / 2} ${w} 0 0z" fill="url(#leaf-gold)" stroke="#8a6420" stroke-width=".5"/>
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
      <path d="M0 0Q6 -3.5 12 0Q6 3.5 0 0z" fill="url(#leaf-gold)" stroke="#8a6420" stroke-width=".5"/></g>
    <circle cx="${at(0.35)[0] + 5}" cy="${at(0.35)[1] - 1}" r="1.8" fill="#fff4c9"/>
    <circle cx="${at(0.62)[0] + 4}" cy="${at(0.62)[1] + 1}" r="1.6" fill="#fff4c9"/>`;
}

/** 徽章：立體金屬盾牌、桂冠、鑲寶石的皇冠與學士帽。 */
export const CREST_SVG = `
<svg class="crest" viewBox="-6 -8 132 126" aria-hidden="true">
  <defs>
    <linearGradient id="leaf-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff1bf"/><stop offset=".45" stop-color="#e2bf6a"/><stop offset="1" stop-color="#a8741f"/>
    </linearGradient>
    <linearGradient id="crest-rim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff4c9"/><stop offset=".3" stop-color="#e9c870"/><stop offset=".55" stop-color="#a8741f"/>
      <stop offset=".75" stop-color="#f1d48a"/><stop offset="1" stop-color="#7d5a1c"/>
    </linearGradient>
    <linearGradient id="crest-rim-in" x1="1" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#fff1bf"/><stop offset=".5" stop-color="#c9962e"/><stop offset="1" stop-color="#6e4e16"/>
    </linearGradient>
    <radialGradient id="crest-field" cx=".38" cy=".28" r=".85">
      <stop offset="0" stop-color="#3f5c9c"/><stop offset=".55" stop-color="#1f2f4f"/><stop offset="1" stop-color="#0e1630"/>
    </radialGradient>
    <linearGradient id="crest-gloss" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="crown-gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff4c9"/><stop offset=".35" stop-color="#e9c870"/><stop offset=".7" stop-color="#b8862b"/><stop offset="1" stop-color="#7d5a1c"/>
    </linearGradient>
    <linearGradient id="board-top" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff1bf"/><stop offset=".5" stop-color="#e2bf6a"/><stop offset="1" stop-color="#b8862b"/>
    </linearGradient>
    <linearGradient id="cap-skull" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fffaf0"/><stop offset=".6" stop-color="#efe3c4"/><stop offset="1" stop-color="#c9b48a"/>
    </linearGradient>
    <radialGradient id="pearl" cx=".35" cy=".35" r=".7">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#efe7d6"/><stop offset="1" stop-color="#b9ab8e"/>
    </radialGradient>
    <radialGradient id="ruby" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff9aa6"/><stop offset=".5" stop-color="#b3263a"/><stop offset="1" stop-color="#5a0f1b"/></radialGradient>
    <radialGradient id="sapphire" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#9fc2ff"/><stop offset=".5" stop-color="#2b55b0"/><stop offset="1" stop-color="#0f2257"/></radialGradient>
    <clipPath id="crest-field-clip"><path d="M60 35 83 43.5v17.5c0 13.5-10 23-23 26.5-13-3.5-23-13-23-26.5V43.5z"/></clipPath>
    <filter id="crest-shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="3" stdDeviation="2.2" flood-color="#000" flood-opacity=".55"/>
    </filter>
  </defs>
  <g filter="url(#crest-shadow)">
    <g>${laurelBranch()}</g>
    <g transform="translate(120 0) scale(-1 1)">${laurelBranch()}</g>
    <path d="M52 111q8-6 16 0" fill="none" stroke="#e2bf6a" stroke-width="2" stroke-linecap="round"/>

    <!-- 盾牌：外框金屬斜面 + 內框反向斜面 + 深藍底 -->
    <path d="M60 29 89 39.5v21.5c0 16.5-12.5 27.5-29 32-16.5-4.5-29-15.5-29-32V39.5z" fill="url(#crest-rim)"/>
    <path d="M60 33 85 42v19c0 14.5-10.8 24.2-25 28.2-14.2-4-25-13.7-25-28.2V42z" fill="url(#crest-rim-in)"/>
    <path d="M60 35 83 43.5v17.5c0 13.5-10 23-23 26.5-13-3.5-23-13-23-26.5V43.5z" fill="url(#crest-field)"/>
    <g clip-path="url(#crest-field-clip)">
      <ellipse cx="50" cy="40" rx="30" ry="13" fill="url(#crest-gloss)"/>
      <path d="M37 72c6 10 14 15 23 17 9-2 17-7 23-17v20H37z" fill="#000" opacity=".25"/>
    </g>
    <path d="M60 35 83 43.5v17.5c0 13.5-10 23-23 26.5-13-3.5-23-13-23-26.5V43.5z" fill="none" stroke="#fff1bf" stroke-opacity=".35" stroke-width=".7"/>

    <!-- 學士帽：帽頂有厚度、帽身有明暗、流蘇有穗 -->
    <path d="M48 60.5v7c0 3.6 5.5 6.2 12 6.2s12-2.6 12-6.2v-7l-12 5.4z" fill="url(#cap-skull)"/>
    <path d="M48 67.5c0 3.6 5.5 6.2 12 6.2s12-2.6 12-6.2" fill="none" stroke="#a8915f" stroke-width=".6"/>
    <path d="M41 54.5 60 62.5v2.6L41 57.1z" fill="#8a6420"/>
    <path d="M60 62.5 79 54.5v2.6L60 65.1z" fill="#6e4e16"/>
    <path d="M41 54.5 60 46.5l19 8-19 8z" fill="url(#board-top)"/>
    <path d="M41 54.5 60 46.5l19 8" fill="none" stroke="#fff4c9" stroke-width=".6" stroke-opacity=".8"/>
    <path d="M60 54.4c5-1.2 11-.8 15.6 1.4" fill="none" stroke="#c9962e" stroke-width="1.1" stroke-linecap="round"/>
    <path d="M75.6 55.8c.6 2.4.6 5 .3 7.8" fill="none" stroke="#c9962e" stroke-width="1.1" stroke-linecap="round"/>
    <ellipse cx="60" cy="54.4" rx="1.9" ry="1.2" fill="#a8741f" stroke="#fff1bf" stroke-width=".4"/>
    <ellipse cx="75.9" cy="64.4" rx="1.6" ry="1.3" fill="#d4a646"/>
    <path d="M74.5 65.4 73 74q2.9 1.6 5.8 0l-1.5-8.6z" fill="url(#crown-gold)"/>
    <path d="M74.6 66.5 73.9 73.6M75.5 66.5 75.3 74.2M76.4 66.5 76.6 74.2M77.2 66.5 78 73.6" stroke="#7d5a1c" stroke-width=".45"/>

    <!-- 皇冠：五尖金冠、絲絨內襯、寶石與珍珠、頂端十字寶球 -->
    <path d="M45 26c3-9 9-13 15-13s12 4 15 13z" fill="#7a2430"/>
    <path d="M43 27 41 13l7.2 6.2L51 9l5 8.8L60 4l4 13.8L69 9l2.8 10.2L79 13l-2 14z" fill="url(#crown-gold)" stroke="#7d5a1c" stroke-width=".6" stroke-linejoin="round"/>
    <path d="M60 4l4 13.8L69 9l2.8 10.2L79 13l-2 14H60z" fill="#5a3a10" opacity=".18"/>
    <path d="M42.6 15.5 43.8 26M51 11.5l-1.6 9" stroke="#fff4c9" stroke-width=".7" stroke-opacity=".7" stroke-linecap="round"/>
    <rect x="42" y="25" width="36" height="7" rx="2" fill="url(#crown-gold)" stroke="#7d5a1c" stroke-width=".6"/>
    <path d="M43.5 26.4h33" stroke="#fff4c9" stroke-width=".7" stroke-opacity=".8"/>
    <ellipse cx="49" cy="28.6" rx="2.4" ry="1.9" fill="url(#ruby)"/>
    <path d="M60 25.8l2.6 2.8-2.6 2.8-2.6-2.8z" fill="url(#sapphire)"/>
    <ellipse cx="71" cy="28.6" rx="2.4" ry="1.9" fill="url(#ruby)"/>
    <circle cx="41" cy="12.4" r="2.1" fill="url(#pearl)"/><circle cx="51" cy="8.4" r="2.1" fill="url(#pearl)"/>
    <circle cx="69" cy="8.4" r="2.1" fill="url(#pearl)"/><circle cx="79" cy="12.4" r="2.1" fill="url(#pearl)"/>
    <circle cx="60" cy="1.4" r="2.8" fill="url(#crown-gold)" stroke="#7d5a1c" stroke-width=".5"/>
    <path d="M60 -6.5v5.5M57.6 -4h4.8" stroke="url(#crown-gold)" stroke-width="1.6" stroke-linecap="round"/>
  </g>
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
