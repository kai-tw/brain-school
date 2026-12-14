#!/usr/bin/env python3
"""翻翻樂配樂與音效的離線算圖工具。

曲子是原創的小步舞曲（G 大調、3/4 拍、32 小節），用 VSCO 2 Community Edition
（CC0，https://github.com/sgossner/VSCO-2-CE）的真實樂器錄音取樣演奏，
輸出可無縫循環的音檔到 public/audio/。

只有輸出的音檔會放進網站；取樣庫本身不放進 repo。

用法：
  git clone --filter=blob:none --no-checkout https://github.com/sgossner/VSCO-2-CE /tmp/vsco
  cd /tmp/vsco && git sparse-checkout set --no-cone '/Strings/Harp/' '/Percussion/Glock/' \
      '/Woodwinds/Flute/susvib/' '/Strings/Viola Section/*susvib*' '/VSCO 1 Percussion/varWood/wood_click*' '/Percussion/susCymb1-cresc-*' \
      && git checkout HEAD
  python3 tools/audio/render_music.py /tmp/vsco out_dir
需要 numpy 與 ffmpeg。
"""
import glob
import os
import re
import subprocess
import sys
import wave

import numpy as np

SR = 44100
RNG = np.random.default_rng(7)

# ------------------------------------------------------------------ 取樣讀取

NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def load_wav(path):
    w = wave.open(path)
    n, ch, sw, sr = w.getnframes(), w.getnchannels(), w.getsampwidth(), w.getframerate()
    raw = w.readframes(n)
    if sw == 2:
        a = np.frombuffer(raw, '<i2').astype(np.float32) / 32768
    elif sw == 3:
        b = np.frombuffer(raw, np.uint8).reshape(-1, 3).astype(np.int32)
        a = b[:, 0] | (b[:, 1] << 8) | (b[:, 2] << 16)
        a = np.where(a >= 1 << 23, a - (1 << 24), a).astype(np.float32) / (1 << 23)
    else:
        raise ValueError(path)
    a = a.reshape(-1, ch)
    if ch == 1:
        a = np.repeat(a, 2, axis=1)
    assert sr == SR, (path, sr)
    return a[:, :2]


def note_of(name, offset):
    m = re.search(r'_([A-G])(#?)(\d)', os.path.basename(name))
    return 12 * (int(m.group(3)) + 1) + NOTE[m.group(1)] + (1 if m.group(2) else 0) + offset


class Instrument:
    """多取樣樂器：挑最接近的取樣，用重新取樣移調。"""

    def __init__(self, pattern, offset=0, trim=True):
        self.samples = {}
        for f in sorted(glob.glob(pattern)):
            m = note_of(f, offset)
            if m in self.samples:
                continue
            a = load_wav(f)
            if trim:
                # 去掉開頭的空白，保留 3ms 前導
                env = np.abs(a).max(1)
                start = int(np.argmax(env > env.max() * 0.02))
                a = a[max(0, start - int(0.003 * SR)):]
            # 各取樣錄音音量不一，用起音後 0.4 秒的 RMS 拉齊，避免某些音特別大聲
            seg = a[: int(0.4 * SR)]
            a = a * (0.2 / max(1e-4, float(np.sqrt((seg ** 2).mean()))))
            self.samples[m] = a
        assert self.samples, pattern
        self.keys = np.array(sorted(self.samples))

    def note(self, midi, dur, release=0.25, gain=1.0):
        k = int(self.keys[np.argmin(np.abs(self.keys - midi))])
        src = self.samples[k]
        ratio = 2 ** ((midi - k) / 12)
        n_out = int((dur + release) * SR)
        pos = np.arange(n_out) * ratio
        pos = pos[pos < len(src) - 1]
        out = np.empty((len(pos), 2), np.float32)
        for c in range(2):
            out[:, c] = np.interp(pos, np.arange(len(src)), src[:, c])
        # 收尾：dur 之後在 release 秒內淡出
        d = int(dur * SR)
        if len(out) > d:
            r = len(out) - d
            out[d:] *= np.linspace(1, 0, r, dtype=np.float32)[:, None] ** 2
        return out * gain


# ------------------------------------------------------------------ 混音工具


def mix(buf, x, at, pan=0.0, wrap=True):
    """把 x 加進 buf；pan -1 左、1 右。超出尾端就繞回開頭（無縫循環）。"""
    lg = np.cos((pan + 1) * np.pi / 4) * np.sqrt(2)
    rg = np.sin((pan + 1) * np.pi / 4) * np.sqrt(2)
    x = x * np.array([lg, rg], np.float32)
    n = len(buf)
    at %= n
    end = at + len(x)
    if end <= n:
        buf[at:end] += x
    else:
        first = n - at
        buf[at:] += x[:first]
        rest = x[first:]
        if wrap:
            while len(rest):
                k = min(len(rest), n)
                buf[:k] += rest[:k]
                rest = rest[k:]


def reverb_ir(seconds=2.2, predelay=0.012):
    """合成的殘響脈衝：雙聲道去相關、高頻衰減較快的指數雜訊（像小型音樂廳）。"""
    n = int(seconds * SR)
    t = np.arange(n) / SR
    ir = np.zeros((n, 2), np.float32)
    for c in range(2):
        noise = RNG.standard_normal(n).astype(np.float32)
        # 低通逐漸變暗：把雜訊分成高低兩段，各自不同衰減
        lo = np.convolve(noise, np.ones(8) / 8, mode='same')
        hi = noise - lo
        ir[:, c] = lo * np.exp(-t / 0.55) + hi * np.exp(-t / 0.22) * 0.6
    pd = int(predelay * SR)
    ir = np.concatenate([np.zeros((pd, 2), np.float32), ir])
    return ir / np.sqrt((ir ** 2).sum(0, keepdims=True))


def convolve_circular(x, ir):
    """循環摺積：殘響尾巴自動接回開頭，循環時不會斷。"""
    n = len(x)
    size = 1 << int(np.ceil(np.log2(n + len(ir))))
    out = np.zeros_like(x)
    for c in range(2):
        y = np.fft.irfft(np.fft.rfft(x[:, c], size) * np.fft.rfft(ir[:, c], size), size)[: n + len(ir)]
        y[:len(ir)] += y[n:n + len(ir)] if n + len(ir) <= len(y) else 0
        out[:, c] = y[:n]
    return out


def convolve_tail(x, ir):
    n = len(x) + len(ir)
    size = 1 << int(np.ceil(np.log2(n)))
    out = np.zeros((n, 2), np.float32)
    for c in range(2):
        out[:, c] = np.fft.irfft(np.fft.rfft(x[:, c], size) * np.fft.rfft(ir[:, c], size), size)[:n]
    return out


def normalize(x, peak_db=-1.5):
    peak = np.abs(x).max()
    return x * (10 ** (peak_db / 20) / peak)


# ------------------------------------------------------------------ 曲子

BPM = 100
BEAT = 60 / BPM

CHORDS = {
    'G': (43, [55, 59, 62]),
    'D': (38, [54, 57, 62]),
    'D7': (38, [54, 57, 60]),
    'Em': (40, [55, 59, 64]),
    'C': (36, [55, 60, 64]),
    'Am': (45, [57, 60, 64]),
    'Bm': (47, [54, 59, 62]),
}

PROGRESSION = [
    'G', 'D', 'Em', 'C', 'G', 'Am', 'D7', 'G',
    'G', 'C', 'D', 'G', 'Em', 'Am', 'D7', 'G',
    'Em', 'Bm', 'C', 'G', 'Am', 'D', 'G', 'D',
    'Em', 'C', 'G', 'Em', 'Am', 'D7', 'G', 'D7',
]

# 旋律：每小節 (MIDI, 拍數)，0 = 休止
MELODY = [
    [(74, 2), (71, 1)], [(72, 1), (71, 1), (69, 1)], [(71, 2), (67, 1)], [(76, 2), (74, .5), (72, .5)],
    [(71, 1), (74, 1), (79, 1)], [(76, 1.5), (74, .5), (72, 1)], [(71, 1), (69, 1), (66, 1)], [(67, 3)],
    [(74, 1), (79, 1), (74, 1)], [(76, 2), (72, 1)], [(78, 1), (76, 1), (74, 1)], [(71, 2), (74, 1)],
    [(79, 1.5), (78, .5), (76, 1)], [(72, 1), (76, 1), (69, 1)], [(74, 1), (72, 1), (69, 1)], [(67, 2), (0, 1)],
    [(71, 1), (76, 1), (79, 1)], [(78, 2), (74, 1)], [(76, 1), (79, 1), (76, 1)], [(74, 2), (71, 1)],
    [(72, 1), (76, 1), (81, 1)], [(78, 2), (74, 1)], [(79, 1), (74, 1), (71, 1)], [(69, 3)],
    [(67, 1), (71, 1), (76, 1)], [(76, 1.5), (74, .5), (72, 1)], [(71, 1), (74, 1), (79, 1)], [(79, 1), (78, 1), (76, 1)],
    [(76, 1), (72, 1), (69, 1)], [(78, 1), (76, 1), (74, 1)], [(74, 1), (71, 1), (67, 1)], [(69, 1), (72, 1), (66, 1)],
]


def human(s=0.008):
    return RNG.uniform(-s, s)


def render_music(lib):
    harp = Instrument(f'{lib}/Strings/Harp/*.wav')
    flute = Instrument(f'{lib}/Woodwinds/Flute/susvib/*.wav', offset=12)
    viola = Instrument(f'{lib}/Strings/Viola Section/susvib/*_v1_*.wav', offset=12)
    glock = Instrument(f'{lib}/Percussion/Glock/*.wav', offset=12)

    bar = 3 * BEAT
    n = int(round(len(PROGRESSION) * bar * SR))
    dry = np.zeros((n, 2), np.float32)
    at = lambda t: int(round(t * SR))  # noqa: E731

    for b, name in enumerate(PROGRESSION):
        t0 = b * bar
        root, tones = CHORDS[name]
        section_b = b >= 16
        # 豎琴：第一拍低音，第二、三拍分散和弦
        mix(dry, harp.note(root, bar * 0.95, 0.6, 0.9), at(t0 + human(0.004)), -0.25)
        for beat in (1, 2):
            for k, m in enumerate(tones):
                v = 0.32 + RNG.uniform(-0.04, 0.04)
                mix(dry, harp.note(m, BEAT * 1.2, 0.5, v), at(t0 + beat * BEAT + k * 0.018 + human(0.004)), -0.3 + 0.1 * k)
        # 中提琴群：柔和的長音鋪底（B 段加厚一點）
        pad = 0.12 if section_b else 0.08
        for m in (root + 12, tones[1]):
            mix(dry, viola.note(m, bar * 1.02, 0.35, pad), at(t0), 0.35)
        # 長笛旋律
        pos = 0.0
        for m, length in MELODY[b]:
            if m:
                dur = length * BEAT * 0.94
                g = 0.72 + (0.05 if length >= 2 else 0)
                mix(dry, flute.note(m, dur, 0.18, g), at(t0 + pos * BEAT + human(0.006)), 0.12)
                # B 段前半用鐵琴輕輕點綴強拍
                if section_b and b < 24 and pos == 0:
                    mix(dry, glock.note(m + 12, 0.5, 1.2, 0.10), at(t0), 0.2)
            pos += length

    wet = convolve_circular(dry, reverb_ir(2.4))
    out = dry * 0.85 + wet * 0.32
    return normalize(out, -3.0)


# ------------------------------------------------------------------ 音效


def render_sfx(lib):
    harp = Instrument(f'{lib}/Strings/Harp/*.wav')
    glock = Instrument(f'{lib}/Percussion/Glock/*.wav', offset=12)
    wood = sorted(glob.glob(f'{lib}/VSCO 1 Percussion/varWood/wood_click*'))
    ir = reverb_ir(1.6)
    sfx = {}

    # 配對成功：豎琴輕輕往上撥四個音（Kai 2026-12-14：鐵琴太亮，改得跟配對失敗一樣柔和）
    x = np.zeros((int(1.8 * SR), 2), np.float32)
    for k, m in enumerate([67, 71, 74, 79]):
        mix(x, harp.note(m, 1.0, 0.5, 0.6 + 0.04 * k), int(k * 0.09 * SR), -0.2 + 0.13 * k, wrap=False)
    sfx['match'] = x

    # 燒熔：輕刷鈸漸強（Kai 2026-12-14 從四個版本選 A），取前段、淡入淡出、柔和低通
    a = load_wav(f'{lib}/Percussion/susCymb1-cresc-Short_v1.wav')[int(0.5 * SR):int(2.4 * SR)].copy()
    fi, fo = int(0.2 * SR), int(0.8 * SR)
    a[:fi] *= np.linspace(0, 1, fi, dtype=np.float32)[:, None] ** 2
    a[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)[:, None] ** 2
    k = np.exp(-2 * np.pi * 4000 / SR)
    for _ in range(2):
        z = np.zeros(2, np.float32)
        for i in range(len(a)):
            z = (1 - k) * a[i] + k * z
            a[i] = z
    sfx['burn'] = a

    # 過關：豎琴往上刷兩個八度 + 鐵琴和弦
    x = np.zeros((int(3.2 * SR), 2), np.float32)
    scale = [55, 57, 59, 60, 62, 64, 66, 67, 69, 71, 72, 74, 76, 78, 79]
    for k, m in enumerate(scale):
        mix(x, harp.note(m, 1.6, 0.6, 0.55), int(k * 0.045 * SR), -0.5 + k / len(scale), wrap=False)
    t0 = len(scale) * 0.045 + 0.05
    for m in (79, 83, 86, 91):
        mix(x, glock.note(m, 2.0, 0.6, 0.35), int(t0 * SR), 0.0, wrap=False)
    for m in (43, 55):
        mix(x, harp.note(m, 2.2, 0.6, 0.8), int(t0 * SR), -0.2, wrap=False)
    sfx['win'] = x

    # 配對失敗：豎琴兩下往下的柔和低音
    x = np.zeros((int(0.9 * SR), 2), np.float32)
    mix(x, harp.note(64, 0.5, 0.3, 0.7), 0, 0, wrap=False)
    mix(x, harp.note(60, 0.5, 0.3, 0.65), int(0.14 * SR), 0, wrap=False)
    sfx['miss'] = x

    # 按鈕：輕的木頭點擊（取最輕的一個）
    pick = [f for f in wood if 'pp_1' in f] or wood[:1]
    w = load_wav(pick[0])
    env = np.abs(w).max(1)
    s = int(np.argmax(env > env.max() * 0.05))
    w = w[max(0, s - 40): s + int(0.12 * SR)].copy()
    w[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR))[:, None]
    sfx['click'] = w

    out = {}
    for k, x in sfx.items():
        wet_amount = 0.0 if k in ('click', 'burn') else 0.3
        y = convolve_tail(x, ir)
        y[:len(x)] += x * (1 - wet_amount) - x * 0  # 乾聲
        y = y * wet_amount + np.pad(x, ((0, len(ir)), (0, 0))) * (1 - wet_amount) if wet_amount else x
        # 去掉尾巴的靜音
        env = np.abs(y).max(1)
        last = len(env) - int(np.argmax(env[::-1] > env.max() * 0.002))
        y = y[:last]
        fade = min(len(y), int(0.05 * SR))
        y[-fade:] *= np.linspace(1, 0, fade)[:, None]
        out[k] = normalize(y, -2.0)
    return out


# ------------------------------------------------------------------ 輸出


def write_wav(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())


def encode(wav_path, out_path, kbps):
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav_path, '-codec:a', 'libmp3lame',
                    '-b:a', f'{kbps}k', out_path], check=True)


def main():
    lib, out_dir = sys.argv[1], sys.argv[2]
    os.makedirs(out_dir, exist_ok=True)
    loop = render_music(lib)
    # 檔案 = 前導 0.5 秒（循環尾段）+ 一輪 + 後續 0.5 秒（循環開頭）。
    # 播放時 loopStart = PAD、loopEnd = PAD + 一輪長度；不管解碼器在開頭補了多少靜音，
    # 兩個循環點的內容都相同，所以循環不會斷。
    pad = int(0.5 * SR)
    music = np.concatenate([loop[-pad:], loop, loop[:pad]])
    write_wav(f'{out_dir}/music.wav', music)
    encode(f'{out_dir}/music.wav', f'{out_dir}/flip-match-music.mp3', 96)
    print('music loop seconds', len(loop) / SR, 'pad', pad / SR)
    for k, x in render_sfx(lib).items():
        write_wav(f'{out_dir}/{k}.wav', x)
        encode(f'{out_dir}/{k}.wav', f'{out_dir}/flip-match-{k}.mp3', 96)
        print(k, round(len(x) / SR, 2))


if __name__ == '__main__':
    main()
