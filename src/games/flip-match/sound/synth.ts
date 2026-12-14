// 翻翻樂的音效與配樂全部用程式即時合成（沒有外部音檔）。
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

const midiHz = (m: number): number => 440 * Math.pow(2, (m - 69) / 12);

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

/** 撥弦（Karplus-Strong），聽起來像豎琴／魯特琴。 */
export function pluck(midi: number, dur: number, opts: { bright?: number; decay?: number; seed?: number } = {}): Buf {
  const f = midiHz(midi);
  const n = secs(dur);
  const out = new Float32Array(n);
  const period = SAMPLE_RATE / f;
  const n0 = Math.min(n, Math.ceil(period) + 1);
  const r = rng(opts.seed ?? midi * 7919);
  // 激發訊號：低通過的雜訊，bright 越小越柔
  const bright = opts.bright ?? 0.5;
  let lp = 0;
  let mean = 0;
  for (let i = 0; i < n0; i++) {
    lp += (r() - lp) * bright;
    out[i] = lp;
    mean += lp;
  }
  mean /= n0;
  for (let i = 0; i < n0; i++) out[i] -= mean;
  // 衰減：高音衰減快一點、低音長一點
  const decay = opts.decay ?? 0.996;
  const loss = Math.pow(decay, 440 / f);
  // y[n] = loss * 平均(y[n-d], y[n-d-1])，d 用線性內插取分數延遲讓音準正確
  const d = period - 0.5;
  for (let i = n0; i < n; i++) {
    const s = i - d;
    const k = Math.floor(s);
    const fr = s - k;
    const a = out[k] * (1 - fr) + out[k + 1] * fr;
    const b = out[k - 1] * (1 - fr) + out[k] * fr;
    out[i] = loss * 0.5 * (a + b);
  }
  // 起音與尾音淡出，避免喀聲
  const a = Math.min(n, 40);
  for (let i = 0; i < a; i++) out[i] *= i / a;
  const rel = Math.min(n, secs(0.08));
  for (let i = 0; i < rel; i++) out[n - 1 - i] *= i / rel;
  return out;
}

/** 鐘聲／音樂盒：非諧波泛音的正弦疊加。 */
export function bell(midi: number, dur: number, gain = 1): Buf {
  const f = midiHz(midi);
  const n = secs(dur);
  const out = new Float32Array(n);
  const partials: [number, number, number][] = [
    // [頻率倍數, 音量, 衰減時間(秒)]
    [1, 1, dur * 0.55],
    [2, 0.35, dur * 0.3],
    [2.76, 0.22, dur * 0.18],
    [5.4, 0.1, dur * 0.08],
    [8.93, 0.05, dur * 0.05],
  ];
  for (const [m, a, t] of partials) {
    const pf = f * m;
    if (pf > SAMPLE_RATE * 0.45) continue;
    // 用旋轉遞迴算正弦、用乘法算指數衰減，比逐點呼叫 sin/exp 快很多
    const w = (TAU * pf) / SAMPLE_RATE;
    const c = Math.cos(w), sn = Math.sin(w);
    const k = Math.exp(-1 / (t * SAMPLE_RATE));
    let x = 0, y = a;
    const m2 = Math.min(n, Math.ceil(t * SAMPLE_RATE * 9)); // 衰減到幾乎聽不到就停
    for (let i = 0; i < m2; i++) {
      out[i] += x;
      const nx = x * c + y * sn;
      y = (y * c - x * sn) * k;
      x = nx * k;
    }
  }
  const at = secs(0.004);
  for (let i = 0; i < n; i++) {
    out[i] *= gain * (i < at ? i / at : 1);
  }
  const rel = Math.min(n, secs(0.05));
  for (let i = 0; i < rel; i++) out[n - 1 - i] *= i / rel;
  return out;
}

/** 柔和的木琴聲（正弦 + 4 倍泛音，快速衰減）。 */
function wood(midi: number, dur: number): Buf {
  const f = midiHz(midi);
  const n = secs(dur);
  const out = new Float32Array(n);
  const w = (TAU * f) / SAMPLE_RATE;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    out[i] = Math.sin(w * i) * Math.exp(-t / 0.18) + Math.sin(w * 4 * i) * 0.25 * Math.exp(-t / 0.03);
  }
  const at = secs(0.003);
  for (let i = 0; i < at; i++) out[i] *= i / at;
  return out;
}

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

/** 配對成功：金色鐘聲往上琶音，加魔法火焰的呼嘯與火花聲，長度配合燒熔動畫。 */
export function matchSound(withBells = true): Buf {
  const dur = 1.5;
  const out = new Float32Array(secs(dur));
  // 鐘聲琶音（G 大調：G5 B5 D6 G6）；用真實鐵琴錄音時 withBells=false，只留火焰
  if (withBells) [79, 83, 86, 91].forEach((m, k) => mix(out, bell(m, 0.9, 0.5 - k * 0.06), secs(k * 0.07)));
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

/** 配對失敗：兩下柔和往下的木琴音，不刺耳。 */
export function missSound(): Buf {
  const out = new Float32Array(secs(0.5));
  mix(out, wood(64, 0.35), 0, 0.8); // E4
  mix(out, wood(60, 0.35), secs(0.13), 0.7); // C4
  return normalize(withRoom(out, 0.2, 0.6, 0.3), 0.6);
}

/** 過關：豎琴往上刷兩個八度，接一個鐘聲和弦。 */
export function winSound(): Buf {
  const out = new Float32Array(secs(3));
  const scale = [55, 57, 59, 60, 62, 64, 66, 67, 69, 71, 72, 74, 76, 78, 79];
  scale.forEach((m, k) => mix(out, pluck(m, 1.4, { bright: 0.6, seed: 100 + k }), secs(k * 0.045), 0.5));
  const t0 = scale.length * 0.045 + 0.05;
  [67, 71, 74, 79, 83].forEach((m) => mix(out, bell(m, 2.2, 0.35), secs(t0)));
  [43, 55].forEach((m) => mix(out, pluck(m, 2.2, { bright: 0.35, decay: 0.998 }), secs(t0), 0.8));
  return normalize(withRoom(out, 0.4, 1, 0.8), 0.85);
}

// ---------------------------------------------------------------- 配樂

/** 原創小步舞曲：G 大調、3/4 拍、32 小節，豎琴伴奏 + 音樂盒旋律，可無縫循環。 */
export const MUSIC_BPM = 104;

// 每小節和弦（根音 MIDI、和弦內音）
const CHORDS: Record<string, number[]> = {
  G: [43, 55, 59, 62],
  D: [38, 54, 57, 62],
  D7: [38, 54, 57, 60],
  Em: [40, 55, 59, 64],
  C: [36, 55, 60, 64],
  Am: [45, 57, 60, 64],
  Bm: [47, 54, 59, 62],
};

const PROGRESSION = [
  'G', 'D', 'Em', 'C', 'G', 'Am', 'D7', 'G',
  'G', 'C', 'D', 'G', 'Em', 'Am', 'D7', 'G',
  'Em', 'Bm', 'C', 'G', 'Am', 'D', 'G', 'D',
  'Em', 'C', 'G', 'Em', 'Am', 'D7', 'G', 'D7',
];

// 旋律：每小節 [MIDI, 拍數]，0 = 休止
const MELODY: [number, number][][] = [
  [[74, 2], [71, 1]],
  [[72, 1], [71, 1], [69, 1]],
  [[71, 2], [67, 1]],
  [[76, 2], [74, 0.5], [72, 0.5]],
  [[71, 1], [74, 1], [79, 1]],
  [[76, 1.5], [74, 0.5], [72, 1]],
  [[71, 1], [69, 1], [66, 1]],
  [[67, 3]],

  [[74, 1], [79, 1], [74, 1]],
  [[76, 2], [72, 1]],
  [[78, 1], [76, 1], [74, 1]],
  [[71, 2], [74, 1]],
  [[79, 1.5], [78, 0.5], [76, 1]],
  [[72, 1], [76, 1], [69, 1]],
  [[74, 1], [72, 1], [69, 1]],
  [[67, 2], [0, 1]],

  [[71, 1], [76, 1], [79, 1]],
  [[78, 2], [74, 1]],
  [[76, 1], [79, 1], [76, 1]],
  [[74, 2], [71, 1]],
  [[72, 1], [76, 1], [81, 1]],
  [[78, 2], [74, 1]],
  [[79, 1], [74, 1], [71, 1]],
  [[69, 3]],

  [[67, 1], [71, 1], [76, 1]],
  [[76, 1.5], [74, 0.5], [72, 1]],
  [[71, 1], [74, 1], [79, 1]],
  [[79, 1], [78, 1], [76, 1]],
  [[76, 1], [72, 1], [69, 1]],
  [[78, 1], [76, 1], [74, 1]],
  [[74, 1], [71, 1], [67, 1]],
  [[69, 1], [72, 1], [66, 1]],
];

export function music(): Buf {
  const beat = 60 / MUSIC_BPM;
  const bars = PROGRESSION.length;
  const n = secs(bars * 3 * beat);
  const harp = new Float32Array(n);
  const lead = new Float32Array(n);
  let seed = 1;
  for (let b = 0; b < bars; b++) {
    const t0 = b * 3 * beat;
    const [root, ...tones] = CHORDS[PROGRESSION[b]];
    // 第一拍低音，二三拍輕撥和弦
    mix(harp, pluck(root, 2.4, { bright: 0.35, decay: 0.998, seed: seed++ }), secs(t0), 0.9, true);
    for (const beatNo of [1, 2]) {
      tones.forEach((m, k) => {
        // 稍微錯開，像手指撥弦
        const at = t0 + beatNo * beat + k * 0.012;
        mix(harp, pluck(m, 1.3, { bright: 0.45, seed: seed++ }), secs(at), 0.32, true);
      });
    }
    let pos = 0;
    for (const [m, len] of MELODY[b]) {
      if (m) {
        const at = t0 + pos * beat;
        mix(lead, bell(m, Math.max(1.2, len * beat * 1.8), 0.55), secs(at), 1, true);
        mix(lead, pluck(m, Math.max(0.8, len * beat * 1.4), { bright: 0.55, seed: seed++ }), secs(at), 0.45, true);
      }
      pos += len;
    }
  }
  const dry = new Float32Array(n);
  for (let i = 0; i < n; i++) dry[i] = harp[i] * 0.8 + lead[i] * 0.7;
  const wet = reverb(dry, 1.05, 0.4, true);
  for (let i = 0; i < n; i++) dry[i] += wet[i] * 0.45;
  return normalize(dry, 0.7);
}
