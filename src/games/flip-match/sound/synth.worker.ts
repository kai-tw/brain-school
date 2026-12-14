// 在背景執行緒合成翻牌、火焰、火漆印的聲音，不佔用畫面動畫的時間。
import { SAMPLE_RATE, fireSound, flipSound, stampSound } from './synth';

self.onmessage = () => {
  const sounds = {
    flipOpen0: flipSound(true, 0),
    flipOpen1: flipSound(true, 1),
    flipOpen2: flipSound(true, 2),
    flipClose0: flipSound(false, 0),
    flipClose1: flipSound(false, 1),
    flipClose2: flipSound(false, 2),
    fire: fireSound(),
    stamp: stampSound(),
  };
  (self as unknown as Worker).postMessage({ sampleRate: SAMPLE_RATE, sounds }, Object.values(sounds).map((s) => s.buffer));
};
