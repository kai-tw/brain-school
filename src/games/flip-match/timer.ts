/** 可暫停的計時器；只在畫面可見時每 250ms 更新一次顯示。 */
export interface Timer {
  readonly running: boolean;
  start(): void;
  stop(): void;
  /** 切到背景時暫停，回來用 resume() 接著算。 */
  pause(): void;
  resume(): void;
  reset(): void;
  elapsed(): number;
}

export function createTimer(onTick: (ms: number) => void, now: () => number = () => performance.now()): Timer {
  let base = 0; // 之前累積的毫秒
  let since = 0; // 這一段開始的時間
  let running = false;
  let paused = false;
  let tick: number | undefined;

  const elapsed = () => base + (running ? now() - since : 0);
  const loop = () => {
    window.clearInterval(tick);
    tick = window.setInterval(() => onTick(elapsed()), 250);
  };
  const halt = () => {
    if (!running) return;
    base += now() - since;
    running = false;
    window.clearInterval(tick);
    onTick(base);
  };

  return {
    get running() {
      return running;
    },
    start() {
      if (running) return;
      since = now();
      running = true;
      paused = false;
      loop();
    },
    stop() {
      halt();
      paused = false;
    },
    pause() {
      if (!running) return;
      halt();
      paused = true;
    },
    resume() {
      if (!paused) return;
      paused = false;
      since = now();
      running = true;
      loop();
    },
    reset() {
      window.clearInterval(tick);
      base = 0;
      running = false;
      paused = false;
      onTick(0);
    },
    elapsed,
  };
}
