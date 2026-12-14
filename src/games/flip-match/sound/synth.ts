// 翻翻樂裡用程式即時合成的聲音：翻牌、魔法火焰、火漆印。
// 這個檔只做純數學運算，輸出 Float32Array 單聲道取樣，
// 可以在 Web Worker 裡跑，也可以在 Node 裡跑來產生試聽檔。

export const SAMPLE_RATE = 32000;

type Buf = Float32Array;

const TAU = Math.PI * 2;

/** 可重現的亂數，讓每次產生的聲音一樣。 */
function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 4294967296) * 2 - 1;
  };
}

/** RBJ 雙二階濾波器（就地處理）。 */
function biquad(
  x: Buf,
  type: 'lp' | 'hp' | 'bp',
  freq: number | ((i: number) => number),
  q = 0.707,
): Buf {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  let b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
  const set = (f: number): void => {
    const w = (TAU * Math.min(f, SAMPLE_RATE * 0.45)) / SAMPLE_RATE;
    const cw = Math.cos(w);
    const al = Math.sin(w) / (2 * q);
    const a0 = 1 + al;
    if (type === 'lp') {
      b0 = (1 - cw) / 2 / a0; b1 = (1 - cw) / a0; b2 = b0;
    } else if (type === 'hp') {
      b0 = (1 + cw) / 2 / a0; b1 = -(1 + cw) / a0; b2 = b0;
    } else {
      b0 = al / a0; b1 = 0; b2 = -al / a0;
    }
    a1 = (-2 * cw) / a0;
    a2 = (1 - al) / a0;
  };
  const dynamic = typeof freq === 'function';
  if (!dynamic) set(freq);
  for (let i = 0; i < x.length; i++) {
    if (dynamic && (i & 31) === 0) set(freq(i));
    const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y;
    x[i] = y;
  }
  return x;
}

/** 加到 out 的第 at 個取樣起（可以超出尾端時繞回開頭，用於無縫循環）。 */
function mix(out: Buf, src: Buf, at: number, gain = 1, wrap = false): void {
  const n = out.length;
  for (let i = 0; i < src.length; i++) {
    let j = at + i;
    if (j >= n) {
      if (!wrap) break;
      j %= n;
    }
    out[j] += src[i] * gain;
  }
}

const secs = (s: number): number => Math.round(s * SAMPLE_RATE);

// ---------------------------------------------------------------- 音色

function noise(dur: number, seed: number): Buf {
  const r = rng(seed);
  const out = new Float32Array(secs(dur));
  for (let i = 0; i < out.length; i++) out[i] = r();
  return out;
}

function envelope(x: Buf, attack: number, decay: number, curve = 1): Buf {
  const a = Math.max(1, secs(attack));
  for (let i = 0; i < x.length; i++) {
    const e = i < a ? i / a : Math.exp(-((i - a) / SAMPLE_RATE) / decay);
    x[i] *= curve === 1 ? e : Math.pow(e, curve);
  }
  return x;
}

/** 簡單的 Schroeder 殘響（4 組梳狀 + 2 組全通），回傳濕訊號。 */
function reverb(x: Buf, size = 1, damp = 0.35, wrap = false): Buf {
  const combs = [1557, 1617, 1491, 1422].map((d) => Math.round((d * size * SAMPLE_RATE) / 44100));
  const out = new Float32Array(x.length);
  const passes = wrap ? 2 : 1; // 循環音樂跑兩輪，讓殘響尾巴接回開頭
  for (const d of combs) {
    const buf = new Float32Array(d);
    let p = 0;
    let store = 0;
    const fb = 0.8;
    for (let pass = 0; pass < passes; pass++) {
      for (let i = 0; i < x.length; i++) {
        const y = buf[p];
        store = y * (1 - damp) + store * damp;
        buf[p] = x[i] + store * fb;
        p = p + 1 >= d ? 0 : p + 1;
        if (pass === passes - 1) out[i] += y * 0.25;
      }
    }
  }
  for (const d of [556, 441].map((v) => Math.round((v * SAMPLE_RATE) / 44100))) {
    const buf = new Float32Array(d);
    let p = 0;
    for (let pass = 0; pass < passes; pass++) {
      for (let i = 0; i < out.length; i++) {
        const b = buf[p];
        const y = -out[i] + b;
        buf[p] = out[i] + b * 0.5;
        p = p + 1 >= d ? 0 : p + 1;
        out[i] = y;
      }
    }
  }
  return out;
}

function normalize(x: Buf, peak: number): Buf {
  let m = 0;
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]));
  if (m > 0) {
    const k = peak / m;
    for (let i = 0; i < x.length; i++) x[i] *= k;
  }
  return x;
}

function withRoom(dry: Buf, wet: number, size = 0.8, tail = 0.6): Buf {
  const out = new Float32Array(dry.length + secs(tail));
  out.set(dry);
  const r = reverb(out, size);
  for (let i = 0; i < out.length; i++) out[i] += r[i] * wet;
  const rel = secs(Math.min(tail, 0.3));
  for (let i = 0; i < rel; i++) out[out.length - 1 - i] *= i / rel;
  return out;
}

// ---------------------------------------------------------------- 音效

/** 翻牌動畫的時間參數（跟 board.ts 的著色器一致）。 */
const FLIP_SEC = 0.62;
const FLIP_LAG = 0.38;

/** 牌在 t 秒時，整張牌的平均轉速（0~1），用來帶動空氣聲。 */
function twistRate(t: number): number {
  const u = t / FLIP_SEC;
  let sum = 0;
  const rows = 8;
  for (let r = 0; r < rows; r++) {
    const y = (r + 0.5) / rows;
    const p = (u - y * FLIP_LAG) / (1 - FLIP_LAG);
    if (p <= 0 || p >= 1) continue;
    // ease 的導數（三次 ease-in-out），最大值 3
    sum += (p < 0.5 ? 12 * p * p : 3 * Math.pow(-2 * p + 2, 2)) / 3;
  }
  return sum / rows;
}

/**
 * 翻牌聲，對齊 0.62 秒的扭轉翻牌動畫：
 * 1. 拿起（0~0.06 秒）：牌邊離開桌面的輕微摩擦和一聲很小的「嗒」
 * 2. 空中扭轉（約 0.1~0.55 秒）：隨轉速起伏的風聲，加一點紙張彎曲的沙沙聲
 * 3. 落桌（約 0.6 秒）：先擠出一小股空氣，再「啪」一聲平放在桌上，帶一下很小的回彈
 * open=false 是蓋回去，稍微輕一點、低一點。
 */
export function flipSound(open = true): Buf {
  const seed = open ? 11 : 12;
  const tone = open ? 1 : 0.88;
  const out = new Float32Array(secs(0.78));

  // 1. 拿起
  const lift = noise(0.07, seed);
  for (let i = 0; i < lift.length; i++) {
    const t = i / SAMPLE_RATE;
    lift[i] *= Math.sin(Math.PI * Math.min(1, t / 0.07)) ** 2;
  }
  biquad(lift, 'bp', 1800 * tone, 0.9);
  mix(out, lift, 0, 0.18);
  const tick = envelope(noise(0.01, seed + 1), 0.0003, 0.0015);
  biquad(tick, 'bp', 2600 * tone, 1.2);
  mix(out, tick, secs(0.045), 0.25);

  // 2. 空中扭轉：風聲的音量和音高跟著轉速走
  const airLen = secs(0.62);
  const air = noise(0.62, seed + 2);
  const rate = new Float32Array(airLen);
  for (let i = 0; i < airLen; i++) rate[i] = twistRate(i / SAMPLE_RATE);
  biquad(air, 'bp', (i) => (450 + 1100 * rate[i]) * tone, 0.7);
  biquad(air, 'lp', 3200);
  for (let i = 0; i < airLen; i++) air[i] *= Math.pow(rate[i], 1.3);
  mix(out, air, 0, 1.5);
  // 紙張彎曲：稀疏的細小沙沙聲，只在轉得快的時候出現
  const r = rng(seed + 3);
  const rustle = new Float32Array(airLen);
  for (let i = 0; i < airLen; i++) {
    if ((r() + 1) / 2 < 0.06 * rate[i]) rustle[i] = r() * rate[i];
  }
  biquad(rustle, 'bp', 3500 * tone, 0.8);
  mix(out, rustle, 0, 0.35);

  // 3. 落桌
  const land = secs(0.6);
  const puff = noise(0.05, seed + 4);
  for (let i = 0; i < puff.length; i++) {
    const t = i / puff.length;
    puff[i] *= t * t;
  }
  biquad(puff, 'lp', 900);
  mix(out, puff, land - puff.length, 0.35);
  const slap = envelope(noise(0.04, seed + 5), 0.0005, 0.007);
  biquad(slap, 'bp', 1500 * tone, 0.6);
  mix(out, slap, land, 1.2);
  const body = new Float32Array(secs(0.06));
  for (let i = 0; i < body.length; i++) {
    const t = i / SAMPLE_RATE;
    body[i] = Math.sin(TAU * 210 * tone * t * (1 - 0.25 * Math.min(1, t / 0.03))) * Math.exp(-t / 0.014);
  }
  mix(out, body, land, 0.5);
  const bounce = envelope(noise(0.015, seed + 6), 0.0004, 0.003);
  biquad(bounce, 'bp', 1900 * tone, 0.8);
  mix(out, bounce, land + secs(0.028), 0.3);

  return normalize(out, open ? 0.8 : 0.65);
}

/** 配對成功時的魔法火焰：呼嘯、火花劈啪與細碎閃光，長度配合燒熔動畫（鐵琴琶音用真實錄音另外播）。 */
export function fireSound(): Buf {
  const dur = 1.5;
  const out = new Float32Array(secs(dur));
  // 火焰：低通雜訊逐漸變亮、變大再消失
  const fire = noise(1.3, 33);
  biquad(fire, 'lp', (i) => 400 + 2200 * Math.sin(Math.PI * Math.min(1, i / fire.length)), 0.9);
  for (let i = 0; i < fire.length; i++) {
    const t = i / fire.length;
    fire[i] *= Math.pow(Math.sin(Math.PI * t), 1.5) * 0.9;
  }
  mix(out, fire, secs(0.2), 0.55);
  // 火花劈啪：隨機的短促高頻點
  const r = rng(44);
  for (let k = 0; k < 26; k++) {
    const at = 0.25 + Math.abs(r()) * 0.95;
    const c = envelope(noise(0.012, 50 + k), 0.0005, 0.002);
    biquad(c, 'hp', 3000 + Math.abs(r()) * 3000);
    mix(out, c, secs(at), 0.25 + Math.abs(r()) * 0.3);
  }
  // 細碎閃光（高頻顫音）
  const shimmer = noise(1.1, 55);
  biquad(shimmer, 'hp', 7000);
  for (let i = 0; i < shimmer.length; i++) {
    const t = i / SAMPLE_RATE;
    shimmer[i] *= Math.exp(-t / 0.4) * (0.5 + 0.5 * Math.sin(TAU * 13 * t));
  }
  mix(out, shimmer, secs(0.05), 0.12);
  return normalize(withRoom(out, 0.35, 0.9, 0.5), 0.85);
}


/** 火漆印蓋下去：低沉的「咚」加一點紙張摩擦。 */
export function stampSound(): Buf {
  const out = new Float32Array(secs(0.35));
  const thump = new Float32Array(secs(0.25));
  for (let i = 0; i < thump.length; i++) {
    const t = i / SAMPLE_RATE;
    thump[i] = Math.sin(TAU * 95 * t * (1 - 0.35 * Math.min(1, t / 0.08))) * Math.exp(-t / 0.06);
  }
  mix(out, thump, 0, 1);
  const hit = envelope(noise(0.05, 77), 0.0005, 0.012);
  biquad(hit, 'lp', 1400);
  mix(out, hit, 0, 0.8);
  const rub = envelope(noise(0.12, 78), 0.01, 0.04);
  biquad(rub, 'bp', 2500, 0.8);
  mix(out, rub, secs(0.015), 0.12);
  return normalize(out, 0.85);
}
