// 大廳夜空（Kai 2026-12-14：參考真實星空）。
// 真實星空的特徵：絕大多數是很暗的小星點、亮星很少；星色從藍白、白到淡黃、橘都有；
// 一條斜斜的淡淡銀河帶，星星在帶上特別密；越靠近地平線（校舍燈光）越看不清楚。
// 全部畫在一張 canvas 上（只在尺寸改變時重畫），只有少數亮星用 DOM 做閃爍，手機上幾乎不吃效能。

/** 固定種子的亂數，每次開都是同一片星空。 */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 依光譜型大略的星色與出現比例（亮度越高越偏白，視覺上比較自然）。
const COLORS: [number, string][] = [
  [0.22, '200,216,255'], // 藍白（B、A 型）
  [0.5, '238,242,255'], // 白（A、F 型）
  [0.8, '255,246,228'], // 淡黃（G 型）
  [0.95, '255,224,186'], // 橘（K 型）
  [1, '255,200,160'], // 紅橘（M 型）
];
function starColor(r: number): string {
  for (const [p, c] of COLORS) if (r < p) return c;
  return COLORS[1][1];
}

/** 銀河帶：從左下往右上斜過去，回傳某點離帶中心的距離（以帶寬為單位）。 */
function bandDistance(x: number, y: number, w: number, h: number): number {
  // 帶中心線：(0, 0.62h) → (w, 0.08h)
  const x0 = 0, y0 = h * 0.62, x1 = w, y1 = h * 0.08;
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const d = Math.abs((x - x0) * dy - (y - y0) * dx) / len;
  return d / Math.max(70, Math.min(w, h) * 0.16);
}

function draw(canvas: HTMLCanvasElement): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const g = canvas.getContext('2d');
  if (!g) return;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const rand = rng(20261214);

  // 地平線附近被燈光與大氣蓋掉：上方 100%，往下漸弱到 0。
  const fade = (y: number) => Math.max(0, Math.min(1, 1.15 - (y / h) * 1.25));

  // 1. 銀河的霧光：沿帶狀撒很多顆很淡的大光暈，疊出不均勻的雲氣。
  g.globalCompositeOperation = 'lighter';
  const cloudCount = Math.round((w * h) / 5200);
  for (let i = 0; i < cloudCount; i++) {
    const x = rand() * w, y = rand() * h;
    const d = bandDistance(x, y, w, h);
    if (d > 1.3 || rand() > Math.exp(-d * d * 1.6)) continue;
    const r = 18 + rand() * 46;
    const a = 0.028 * fade(y) * (0.5 + rand());
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const tint = rand() < 0.3 ? '255,226,200' : '190,200,255';
    grad.addColorStop(0, `rgba(${tint},${a})`);
    grad.addColorStop(1, `rgba(${tint},0)`);
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // 暗星雲（塵埃帶）：在銀河中間壓幾道暗影，看起來才不像一條平均的霧。
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 14; i++) {
    const t = rand();
    const x = t * w, y = h * 0.62 + (h * 0.08 - h * 0.62) * t + (rand() - 0.5) * 24;
    const r = 20 + rand() * 40;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(7,11,34,.22)');
    grad.addColorStop(1, 'rgba(7,11,34,0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // 2. 星點：數量跟面積成正比，亮度用冪次分布（暗星多、亮星少）。
  g.globalCompositeOperation = 'lighter';
  const n = Math.round((w * h) / 1100);
  for (let i = 0; i < n; i++) {
    let x = rand() * w, y = rand() * h;
    // 約四成的星集中在銀河帶上
    if (rand() < 0.4) {
      for (let k = 0; k < 6; k++) {
        const tx = rand() * w, ty = rand() * h;
        if (bandDistance(tx, ty, w, h) < rand() * 1.1) { x = tx; y = ty; break; }
      }
    }
    const f = fade(y);
    if (f <= 0) continue;
    const m = Math.pow(rand(), 4.2); // 0 = 很暗，1 = 很亮
    const a = (0.16 + m * 0.84) * f;
    const r = 0.35 + m * 1.05;
    const c = starColor(m > 0.5 ? 0.2 + rand() * 0.6 : rand());
    g.fillStyle = `rgba(${c},${a})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    // 較亮的星有一圈柔和的光暈（大氣散射），不畫卡通的尖角。
    if (m > 0.35) {
      const hr = r * (3 + m * 4);
      const grad = g.createRadialGradient(x, y, 0, x, y, hr);
      grad.addColorStop(0, `rgba(${c},${0.28 * a})`);
      grad.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = grad;
      g.fillRect(x - hr, y - hr, hr * 2, hr * 2);
    }
  }
  g.globalCompositeOperation = 'source-over';
}

/** 幾顆亮星的閃爍（大氣擾動），用 DOM 做才不必每格重畫 canvas。 */
function twinklers(layer: HTMLElement): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const rand = rng(1214);
  const count = Math.max(8, Math.round((w * h) / 26000));
  let html = '';
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h * 0.6;
    const size = 1.6 + rand() * 1.4;
    const c = starColor(0.15 + rand() * 0.75);
    const dur = 2.4 + rand() * 3.6;
    const delay = -rand() * dur;
    html += `<i style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${size.toFixed(1)}px;height:${size.toFixed(1)}px;--c:${c};animation-duration:${dur.toFixed(2)}s;animation-delay:${delay.toFixed(2)}s"></i>`;
  }
  layer.innerHTML = html;
}

export function mountStarfield(parent: HTMLElement): void {
  const canvas = document.createElement('canvas');
  canvas.className = 'starfield';
  const layer = document.createElement('div');
  layer.className = 'starfield__twinkle';
  parent.prepend(canvas, layer);
  let lastW = 0, lastH = 0;
  let timer = 0;
  const paint = () => {
    const w = window.innerWidth, h = window.innerHeight;
    // 手機捲動時網址列伸縮只會改一點點高度，不必重畫
    if (w === lastW && Math.abs(h - lastH) < 120) return;
    lastW = w; lastH = h;
    draw(canvas);
    twinklers(layer);
  };
  paint();
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = window.setTimeout(paint, 150);
  });
}
