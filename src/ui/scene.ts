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

const win = (x: number, y: number, delay: number | null, w = 16, h = 24) =>
  delay === null
    ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" opacity=".35"/>`
    : `<rect class="glow" x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" style="animation-delay:${delay}s"/>`;

export const CAMPUS_SVG = `
<svg class="scene__campus" viewBox="0 0 390 270" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <circle cx="18" cy="215" r="34" fill="#0e1630"/><circle cx="372" cy="210" r="38" fill="#0e1630"/>
  <polygon points="10,140 80,104 150,140" fill="#16213f"/><rect x="20" y="140" width="120" height="110" fill="#121b36"/>
  <polygon points="240,140 310,104 380,140" fill="#16213f"/><rect x="250" y="140" width="120" height="110" fill="#121b36"/>
  <polygon points="128,96 195,58 262,96" fill="#1a2648"/><rect x="140" y="96" width="110" height="154" fill="#141f3d"/>
  <rect x="175" y="30" width="40" height="40" fill="#141f3d"/><polygon points="170,32 195,0 220,32" fill="#1a2648"/>
  <circle class="glow" cx="195" cy="50" r="11" fill="#f2c66d"/>
  <path d="M195 50v-7M195 50h5" stroke="#3a2a10" stroke-width="2" stroke-linecap="round"/>
  <g fill="#f2c66d">
    ${win(36, 160, 0)}${win(66, 160, 1)}${win(96, 160, null)}${win(66, 200, 2)}
    ${win(278, 160, 0.5)}${win(308, 160, null)}${win(338, 160, 1.5)}${win(308, 200, 2.5)}
    ${win(156, 116, 0, 16, 26)}${win(218, 116, 1.3, 16, 26)}${win(180, 196, 0.7, 30, 54)}
  </g>
  <rect x="-200" y="248" width="790" height="22" fill="#0a1024"/>
</svg>`;

export const CREST_SVG = `
<svg class="crest" viewBox="0 0 64 64" aria-hidden="true">
  <path d="M32 3 58 12v20c0 15-11 25-26 29C17 57 6 47 6 32V12z" fill="#1f2f4f" stroke="#e2bf6a" stroke-width="3"/>
  <path d="M14 27 32 18l18 9-18 9z" fill="#e2bf6a"/>
  <path d="M21 31v8c0 3 5 6 11 6s11-3 11-6v-8l-11 5z" fill="#f4ecd8"/>
  <path d="M50 27v10" stroke="#e2bf6a" stroke-width="2"/><circle cx="50" cy="39" r="2.5" fill="#e2bf6a"/>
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
  const size = isCjk ? 52 : 40;
  const spacing = isCjk ? 8 : 2;
  return `
<svg class="game-title" viewBox="0 0 300 72" aria-hidden="true">
  <defs><linearGradient id="title-gold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff4c9"/><stop offset=".55" stop-color="#e2bf6a"/><stop offset="1" stop-color="#a8741f"/>
  </linearGradient></defs>
  <text x="150" y="${isCjk ? 54 : 50}" text-anchor="middle" font-family="'Noto Serif TC', 'Songti TC', Georgia, serif"
    font-weight="900" font-size="${size}" letter-spacing="${spacing}"
    fill="url(#title-gold)" stroke="#0b1226" stroke-width="8" stroke-linejoin="round" paint-order="stroke">${escapeXml(text)}</text>
</svg>`;
}
