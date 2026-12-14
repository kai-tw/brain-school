// 在背景執行緒合成翻牌、火焰、火漆印的聲音，不佔用畫面動畫的時間。
import { SAMPLE_RATE, fireSound, flipSound, stampSound } from './synth';

self.onmessage = () => {
  const sounds = {
    flipOpen: flipSound(true),
    flipClose: flipSound(false),
    fire: fireSound(),
    stamp: stampSound(),
  };
  (self as unknown as Worker).postMessage({ sampleRate: SAMPLE_RATE, sounds }, Object.values(sounds).map((s) => s.buffer));
};
