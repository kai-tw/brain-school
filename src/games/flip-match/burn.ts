/**
 * 配對成功的「魔法燒熔」效果（Kai 2026-12-14 要求）：
 * 在牌上蓋一張 canvas，用雜訊場決定每個像素何時燒掉，燒到的邊緣發出金色到紫色的光，
 * 同時往上飄火星。全部自製，不用套件。偏好減少動態時改成直接淡出。
 */

const imageCache = new Map<string, Promise<HTMLImageElement>>();
function loadImage(src: string): Promise<HTMLImageElement> {
  let p = imageCache.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
    imageCache.set(src, p);
  }
  return p;
}

/** 同尺寸的雜訊算一次就重複使用，避免每次配對都卡一下。 */
const noiseCache = new Map<string, Float32Array>();
function cachedNoise(w: number, h: number): Float32Array {
  const key = `${w}x${h}`;
  let n = noiseCache.get(key);
  if (!n) {
    n = noiseField(w, h);
    noiseCache.set(key, n);
  }
  return n;
}

/** 開局時先把牌面圖片解碼、雜訊算好，配對當下就不會卡頓。 */
export function prepareBurn(srcs: string[], width: number, height: number): void {
  for (const src of srcs) void loadImage(src).then((img) => img.decode?.()).catch(() => {});
  if (width > 0 && height > 0) cachedNoise(Math.round(width), Math.round(height));
}

/** 平滑的值雜訊（幾層疊加），回傳 0..1。 */
function noiseField(w: number, h: number): Float32Array {
  const out = new Float32Array(w * h);
  const octaves = [
    { cell: 11, amp: 0.6 },
    { cell: 5, amp: 0.28 },
    { cell: 2, amp: 0.12 },
  ];
  for (const { cell, amp } of octaves) {
    const gw = Math.ceil(w / cell) + 2;
    const gh = Math.ceil(h / cell) + 2;
    const grid = new Float32Array(gw * gh).map(() => Math.random());
    for (let y = 0; y < h; y++) {
      const gy = y / cell;
      const y0 = Math.floor(gy);
      const fy = gy - y0;
      const sy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < w; x++) {
        const gx = x / cell;
        const x0 = Math.floor(gx);
        const fx = gx - x0;
        const sx = fx * fx * (3 - 2 * fx);
        const a = grid[y0 * gw + x0];
        const b = grid[y0 * gw + x0 + 1];
        const c = grid[(y0 + 1) * gw + x0];
        const d = grid[(y0 + 1) * gw + x0 + 1];
        out[y * w + x] += amp * ((a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy);
      }
    }
  }
  return out;
}

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  r: number;
  hue: number;
}

const DURATION = 1300;
const EDGE = 0.12;

/** 在 card 上播放燒熔，播完後 resolve。faceSrc 是牌面圖片。 */
export async function burnAway(card: HTMLElement, faceSrc: string): Promise<void> {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    await card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).finished;
    return;
  }
  const img = await loadImage(faceSrc).catch(() => null);
  const rect = card.getBoundingClientRect();
  // 逐像素運算用 1 倍解析度就好（動畫只有一秒，看不出差別），手機上運算量少 4 倍以上。
  const dpr = 1;
  const pad = 24; // 讓火星可以飄出牌外
  const cw = Math.round(rect.width * dpr);
  const ch = Math.round(rect.height * dpr);
  const W = cw + pad * 2 * dpr;
  const H = ch + pad * 2 * dpr;

  const canvas = document.createElement('canvas');
  canvas.className = 'fm-burn';
  canvas.width = W;
  canvas.height = H;
  canvas.style.cssText = `left:${-pad}px;top:${-pad}px;width:${rect.width + pad * 2}px;height:${rect.height + pad * 2}px`;
  card.append(canvas);
  card.classList.add('is-burning');
  const ctx = canvas.getContext('2d')!;

  // 先把牌面畫到離屏 canvas，取得像素。
  const src = document.createElement('canvas');
  src.width = cw;
  src.height = ch;
  const sctx = src.getContext('2d', { willReadFrequently: true })!;
  const r = 7 * dpr;
  sctx.beginPath();
  sctx.roundRect(0, 0, cw, ch, r);
  sctx.clip();
  sctx.fillStyle = '#fdf6e3';
  sctx.fillRect(0, 0, cw, ch);
  if (img) sctx.drawImage(img, 0, 0, cw, ch);
  const base = sctx.getImageData(0, 0, cw, ch);
  const frame = sctx.createImageData(cw, ch);

  // 雜訊加上「離起火點的距離」，火從一個角落附近燒過去，比較像真的。
  const raw = cachedNoise(cw, ch);
  const noise = new Float32Array(raw.length);
  const flipX = Math.random() < 0.5; // 同一份雜訊左右翻轉著用，兩張牌燒法才不會一模一樣
  const ox = Math.random() * cw;
  const oy = ch * (0.6 + Math.random() * 0.4);
  const maxD = Math.hypot(cw, ch);
  let lo = Infinity;
  let hi = -Infinity;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const i = y * cw + x;
      const v = raw[flipX ? y * cw + (cw - 1 - x) : i] * 0.4 + (Math.hypot(x - ox, y - oy) / maxD) * 0.6;
      noise[i] = v;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
  }
  for (let i = 0; i < noise.length; i++) noise[i] = (noise[i] - lo) / (hi - lo);

  const embers: Ember[] = [];
  const start = performance.now();

  await new Promise<void>((resolve) => {
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION);
      const th = t * (1 + EDGE * 2) - EDGE; // 門檻從 -EDGE 走到 1+EDGE
      const s = base.data;
      const d = frame.data;
      for (let i = 0, p = 0; i < noise.length; i++, p += 4) {
        const n = noise[i];
        if (n < th) {
          d[p + 3] = 0;
          continue;
        }
        const e = (n - th) / EDGE; // 0 = 正在燒，1 以上 = 還沒燒到
        if (e >= 1) {
          d[p] = s[p];
          d[p + 1] = s[p + 1];
          d[p + 2] = s[p + 2];
          d[p + 3] = s[p + 3];
        } else if (e < 0.35) {
          // 最內圈：白金色火芯
          const k = e / 0.35;
          d[p] = 255;
          d[p + 1] = 245 - 60 * k;
          d[p + 2] = 200 - 140 * k;
          d[p + 3] = 255;
        } else {
          // 外圈：橘金漸變成紫色魔法光，並把原圖燒焦變暗
          const k = (e - 0.35) / 0.65;
          const glowR = 255 - 95 * k;
          const glowG = 185 - 140 * k;
          const glowB = 60 + 150 * k;
          const mix = 1 - k * 0.85;
          d[p] = glowR * mix + s[p] * 0.25 * (1 - mix);
          d[p + 1] = glowG * mix + s[p + 1] * 0.2 * (1 - mix);
          d[p + 2] = glowB * mix + s[p + 2] * 0.3 * (1 - mix);
          d[p + 3] = 255;
          if (Math.random() < 0.0016) {
            embers.push({
              x: (i % cw) + pad * dpr,
              y: Math.floor(i / cw) + pad * dpr,
              vx: (Math.random() - 0.5) * 0.6 * dpr,
              vy: -(0.6 + Math.random() * 1.2) * dpr,
              life: 0,
              max: 28 + Math.random() * 26,
              r: (0.8 + Math.random() * 1.6) * dpr,
              hue: Math.random() < 0.5 ? 42 : 285,
            });
          }
        }
      }
      ctx.clearRect(0, 0, W, H);
      sctx.putImageData(frame, 0, 0);
      // 不用 shadowBlur：手機上每幀模糊很吃效能，光暈改由邊緣像素本身的顏色和火星呈現。
      ctx.drawImage(src, pad * dpr, pad * dpr);

      ctx.globalCompositeOperation = 'lighter';
      for (let k = embers.length - 1; k >= 0; k--) {
        const m = embers[k];
        m.life++;
        m.x += m.vx + Math.sin((m.life + k) * 0.3) * 0.3 * dpr;
        m.y += m.vy;
        const a = 1 - m.life / m.max;
        if (a <= 0) {
          embers.splice(k, 1);
          continue;
        }
        ctx.fillStyle = `hsla(${m.hue}, 100%, ${m.hue === 42 ? 70 : 72}%, ${a})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * (0.6 + a * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      if (t < 1 || embers.length) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
  canvas.remove();
  card.classList.add('is-gone');
}
