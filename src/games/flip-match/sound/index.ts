/**
 * 翻翻樂的聲音：配樂、翻牌、配對成功（豎琴 + 弓擦鈸）、配對失敗、過關、火漆印。
 * 規格見 docs/specs/flip-match.md「音效與配樂」。
 */
import { audioContext, bufferFrom, loadSound, play } from '../../../audio/audio';
import musicUrl from './audio/music.mp3?url';
import matchUrl from './audio/match.mp3?url';
import missUrl from './audio/miss.mp3?url';
import winUrl from './audio/win.mp3?url';
import burnUrl from './audio/burn.mp3?url';

/** music.mp3 前後各墊 0.5 秒，循環點設在墊片之後，解碼器在開頭補靜音也不會斷（見 tools/audio/render_music.py）。 */
const MUSIC_PAD = 0.5;
const MUSIC_LOOP = 57.6;

type Synth = `flipOpen${0 | 1 | 2}` | `flipClose${0 | 1 | 2}` | `deal${0 | 1 | 2}` | 'stamp';
type Sample = 'match' | 'miss' | 'win' | 'burn';

export class FlipSound {
  private synth = new Map<Synth, AudioBuffer>();
  private samples = new Map<Sample, AudioBuffer>();
  private music: AudioBuffer | null = null;
  private musicNode: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private wantMusic = false;
  private worker: Worker | null = null;

  constructor() {
    if (!audioContext()) return;
    // 合成音在背景執行緒做；音檔同時下載。
    try {
      this.worker = new Worker(new URL('./synth.worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e: MessageEvent<{ sampleRate: number; sounds: Record<Synth, Float32Array> }>) => {
        for (const [k, v] of Object.entries(e.data.sounds)) {
          const b = bufferFrom(v, e.data.sampleRate);
          if (b) this.synth.set(k as Synth, b);
        }
        this.worker?.terminate();
        this.worker = null;
      };
      this.worker.postMessage(null);
    } catch (err) {
      console.warn('[flip-match] 音效合成失敗', err);
    }
    const files: [Sample, string][] = [['match', matchUrl], ['miss', missUrl], ['win', winUrl], ['burn', burnUrl]];
    for (const [k, url] of files) {
      loadSound(url)
        .then((b) => this.samples.set(k, b))
        .catch(() => undefined);
    }
    loadSound(musicUrl)
      .then((b) => {
        this.music = b;
        if (this.wantMusic) this.startMusic();
      })
      .catch(() => undefined);
  }

  private lastFlip = -1;

  /** 翻牌聲：三個版本隨機輪流（不連續兩次同一個），音量壓低，翻多了也不吵。 */
  flip(open: boolean): void {
    let v = Math.floor(Math.random() * 3);
    if (v === this.lastFlip) v = (v + 1) % 3;
    this.lastFlip = v;
    const b = this.synth.get(`${open ? 'flipOpen' : 'flipClose'}${v as 0 | 1 | 2}`);
    if (b) play(b, { gain: open ? 0.5 : 0.4 });
  }

  /** 發牌：每張一聲很輕的「唰」，三個版本輪流、音量隨機一點點，不會像機關槍。 */
  deal(i: number): void {
    const b = this.synth.get(`deal${(i % 3) as 0 | 1 | 2}`);
    if (b) play(b, { gain: 0.22 + Math.random() * 0.08 });
  }

  match(): void {
    const g = this.samples.get('match');
    if (g) play(g, { gain: 0.7 });
    // 燒熔：弓擦鈸的真實錄音（Kai 2026-12-14 選 B）
    const f = this.samples.get('burn');
    if (f) play(f, { gain: 0.32, delay: 0.05 });
  }

  miss(): void {
    const b = this.samples.get('miss');
    if (b) play(b, { gain: 0.7 });
  }

  win(): void {
    const b = this.samples.get('win');
    if (b) play(b, { gain: 0.9 });
  }

  stamp(): void {
    const b = this.synth.get('stamp');
    if (b) play(b, { gain: 0.9 });
  }

  /** 開始播配樂（已在播就不動）；音檔還沒下載完時，下載完會自動開始。 */
  startMusic(): void {
    this.wantMusic = true;
    if (this.musicNode || !this.music) return;
    const c = audioContext();
    const node = play(this.music, { bus: 'music', gain: 0, loop: { start: MUSIC_PAD, end: MUSIC_PAD + MUSIC_LOOP } });
    if (!node || !c) return;
    node.gain.gain.setTargetAtTime(1, c.currentTime, 0.4);
    this.musicNode = node;
  }

  /** 淡出並停止配樂。 */
  stopMusic(fadeSec = 1.2): void {
    this.wantMusic = false;
    const node = this.musicNode;
    const c = audioContext();
    this.musicNode = null;
    if (!node || !c) return;
    node.gain.gain.cancelScheduledValues(c.currentTime);
    node.gain.gain.setValueAtTime(node.gain.gain.value, c.currentTime);
    node.gain.gain.linearRampToValueAtTime(0, c.currentTime + fadeSec);
    node.source.stop(c.currentTime + fadeSec + 0.05);
  }

  destroy(): void {
    this.stopMusic(0.3);
    this.worker?.terminate();
    this.worker = null;
  }
}
