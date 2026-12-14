/**
 * 全站共用的聲音服務：一個 AudioContext、聲音總開關、按鈕點擊聲。
 * 各玩法透過這裡播放自己的音效與配樂，玩法之間不互相依賴。
 *
 * - 瀏覽器規定要使用者點過畫面才能出聲，installAudioUnlock() 會在第一次點擊時解鎖。
 * - 支援的瀏覽器（iOS Safari 16.4+）設成 ambient：跟著手機靜音鍵，也不會打斷使用者自己在聽的音樂。
 * - 開關存在 localStorage，預設開啟。
 */
import clickUrl from './click.mp3?url';

const KEY = 'brain-school.sound';

export type Bus = 'music' | 'sfx';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const buses: Partial<Record<Bus, GainNode>> = {};
const cache = new Map<string, Promise<AudioBuffer>>();
const listeners = new Set<(on: boolean) => void>();

function readEnabled(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

let enabled = readEnabled();

/** 取得共用的 AudioContext；瀏覽器不支援 Web Audio 時回傳 null，所有聲音就安靜略過。 */
export function audioContext(): AudioContext | null {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'ambient';
  } catch {
    // 不支援就算了。
  }
  ctx = new AC({ latencyHint: 'interactive' });
  master = ctx.createGain();
  master.gain.value = enabled ? 1 : 0;
  master.connect(ctx.destination);
  // 配樂音量 0.28（Kai 2026-12-14：配樂蓋過音效 → 調小）
  for (const [bus, level] of [['music', 0.28], ['sfx', 1]] as const) {
    const g = ctx.createGain();
    g.gain.value = level;
    g.connect(master);
    buses[bus] = g;
  }
  return ctx;
}

export function bus(name: Bus): AudioNode | null {
  audioContext();
  return buses[name] ?? null;
}

export function soundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(on: boolean): void {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // 存不進去就只影響這次。
  }
  if (ctx && master) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.03);
  listeners.forEach((fn) => fn(on));
}

export function onSoundChange(fn: (on: boolean) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** 下載並解碼音檔，同一個網址只做一次。 */
export function loadSound(url: string): Promise<AudioBuffer> {
  let p = cache.get(url);
  if (!p) {
    const c = audioContext();
    if (!c) return Promise.reject(new Error('no Web Audio'));
    p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status} ${url}`);
        return r.arrayBuffer();
      })
      .then((data) => c.decodeAudioData(data));
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}

/** 把合成好的單聲道取樣包成 AudioBuffer。 */
export function bufferFrom(samples: Float32Array, sampleRate: number): AudioBuffer | null {
  const c = audioContext();
  if (!c) return null;
  const b = c.createBuffer(1, samples.length, sampleRate);
  b.copyToChannel(samples as Float32Array<ArrayBuffer>, 0);
  return b;
}

export interface PlayOptions {
  bus?: Bus;
  gain?: number;
  /** 幾秒後開始（相對現在）。 */
  delay?: number;
  loop?: { start: number; end: number };
}

/** 播一個 AudioBuffer；聲音關閉或還沒解鎖時照樣排程（總音量為 0），之後打開不會錯位。 */
export function play(buffer: AudioBuffer, opts: PlayOptions = {}): { source: AudioBufferSourceNode; gain: GainNode } | null {
  const c = audioContext();
  const out = bus(opts.bus ?? 'sfx');
  if (!c || !out || c.state === 'closed') return null;
  const source = c.createBufferSource();
  source.buffer = buffer;
  const gain = c.createGain();
  gain.gain.value = opts.gain ?? 1;
  source.connect(gain).connect(out);
  if (opts.loop) {
    source.loop = true;
    source.loopStart = opts.loop.start;
    source.loopEnd = opts.loop.end;
  }
  source.start(c.currentTime + (opts.delay ?? 0));
  source.onended = () => gain.disconnect();
  return { source, gain };
}

let clickBuffer: AudioBuffer | null = null;

/** 按鈕點擊聲。 */
export function playClick(): void {
  if (!enabled) return;
  if (clickBuffer) {
    play(clickBuffer, { gain: 0.7 });
    return;
  }
  loadSound(clickUrl)
    .then((b) => {
      clickBuffer = b;
      play(b, { gain: 0.7 });
    })
    .catch(() => undefined);
}

/** 第一次點擊畫面時解鎖聲音（iOS 需要在使用者手勢裡 resume 並播一段靜音）。 */
export function installAudioUnlock(): void {
  const unlock = () => {
    const c = audioContext();
    if (!c) return;
    const b = c.createBuffer(1, 1, 22050);
    const s = c.createBufferSource();
    s.buffer = b;
    s.connect(c.destination);
    s.start();
    const done = () => {
      if (c.state !== 'running') return;
      ['pointerdown', 'touchend', 'keydown'].forEach((e) => document.removeEventListener(e, unlock, true));
      // 先把點擊聲載好
      loadSound(clickUrl)
        .then((buf) => (clickBuffer = buf))
        .catch(() => undefined);
    };
    if (c.state === 'running') done();
    else void c.resume().then(done, () => undefined);
  };
  ['pointerdown', 'touchend', 'keydown'].forEach((e) => document.addEventListener(e, unlock, true));
}

/** 切到背景時整個靜音、回來再恢復。 */
export function suspendAudio(): void {
  if (ctx && ctx.state === 'running') void ctx.suspend();
}

export function resumeAudio(): void {
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}
