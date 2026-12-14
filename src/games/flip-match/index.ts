import type { GameModule } from '../types';
import { t, getLocale } from '../../i18n';
import iconSvg from './icon.svg?raw';
import cardBackUrl from './card-back.svg?url';
import { FACES, faceCardSvg, type CardFace } from './faces';
import { createTimer } from './timer';
import { loadBest, saveBest } from './record';
import { formatClock, formatDuration } from './format';
import { launchConfetti } from './confetti';
import type { Board } from './board';
import { FlipSound } from './sound';
import { CREST_SVG } from '../../ui/scene';

/** 簡易翻牌（PixiJS 還沒載入或裝置不支援 WebGL 時用）的時間。 */
const FLIP_MS = 620;

/** 初始版面：4 欄 × 6 列，共 24 張（12 對）。規格見 docs/specs/flip-match.md。 */
const COLS = 4;
const ROWS = 6;
/** 翻錯時兩張牌停留多久再蓋回（毫秒）。 */
/** 配錯後兩張牌翻完、停多久再蓋回（Kai 轉達玩家回饋 2026-12-14：原本 1 秒太久）。
 *  等待中點別張牌會立刻蓋回並翻開新的那張，手快的人不用等。 */
const MISMATCH_DELAY = 600;

/** 每種牌面轉成 data URL 一次就好；用 <img> 顯示，SVG 裡的 id 才不會在頁面上互相衝突。 */
const faceUrls = new Map<string, string>();
function faceUrl(face: CardFace): string {
  let url = faceUrls.get(face.id);
  if (!url) {
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(faceCardSvg(face))}`;
    faceUrls.set(face.id, url);
  }
  return url;
}

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 備用翻牌：PixiJS 無法使用時，用網頁元素左右壓扁翻面；偏好減少動態時直接切換。 */
function fallbackFlip(el: HTMLElement, onSwap: () => void): Promise<void> {
  if (reduceMotion()) {
    onSwap();
    return Promise.resolve();
  }
  const flat = el.querySelector<HTMLElement>('.fm-card__flat')!;
  const half = { duration: FLIP_MS / 2, easing: 'ease-in-out' };
  return flat
    .animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], half)
    .finished.then(() => {
      onSwap();
      return flat.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], half).finished;
    })
    .then(() => undefined);
}

/** 火漆印（自製）：邊緣不規則的酒紅色蠟，文字另外疊在上面以便切換語言。 */
const SEAL_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="fm-wax" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#c8505c"/><stop offset=".55" stop-color="#8c2232"/><stop offset="1" stop-color="#5a1420"/></radialGradient></defs><polygon points="96.0,50.0 100.1,56.6 94.1,61.8 94.0,68.2 90.5,73.4 89.8,80.6 81.8,81.8 79.3,88.1 73.6,91.0 69.0,95.8 61.5,93.0 56.4,98.4 50.0,97.5 43.6,98.4 38.5,93.0 31.0,95.8 26.3,91.0 20.7,88.2 18.2,81.8 10.2,80.5 9.5,73.4 6.0,68.2 6.0,61.8 -0.0,56.6 3.9,50.0 2.9,43.8 5.3,38.0 3.4,30.7 10.8,27.3 12.1,20.9 16.8,16.8 19.6,10.4 27.6,11.3 31.5,5.3 37.7,4.2 43.6,1.1 50.0,5.5 56.4,1.3 62.3,4.1 68.6,5.2 72.3,11.3 80.3,10.5 83.3,16.7 88.0,20.9 89.1,27.4 96.5,30.7 94.9,38.0 97.1,43.8" fill="url(#fm-wax)"/><circle cx="50" cy="50" r="33" fill="none" stroke="#5e1420" stroke-width="2.5" opacity=".7"/><circle cx="49.2" cy="49.2" r="33" fill="none" stroke="#e0848c" stroke-width="1" opacity=".5"/><ellipse cx="36" cy="26" rx="12" ry="5" fill="#fff" opacity=".18" transform="rotate(-25 36 26)"/></svg>`;

function shuffle<T>(items: T[]): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface Card {
  face: CardFace;
  el: HTMLButtonElement;
  open: boolean;
  matched: boolean;
}

export const flipMatch: GameModule = {
  id: 'flip-match',
  nameKey: 'game.flip-match.name',
  descKey: 'game.flip-match.desc',
  iconSvg: iconSvg.replace('%FACE%', faceUrl(FACES.find((f) => f.id === 'quill') ?? FACES[0])),
  accent: '#1f2f4f',
  mount(container, ctx) {
    const root = document.createElement('div');
    root.className = 'flip-match is-loading'; // 牌桌（PixiJS）載入前先不畫網頁版的牌，免得先看到排好的牌又變回一疊
    root.style.setProperty('--card-back', `url("${cardBackUrl}")`);
    root.innerHTML = `
      <div class="flip-match__hud">
        <div class="hud-chip"><span class="hud-chip__label" data-t="time"></span><span class="hud-chip__value" data-v="time">0:00</span></div>
        <div class="hud-chip"><span class="hud-chip__label" data-t="best"></span><span class="hud-chip__value" data-v="best"></span></div>
      </div>
      <div class="flip-match__cards" style="--cols:${COLS};--rows:${ROWS}"></div>
      <p class="flip-match__toast" role="status" aria-live="polite"></p>
    `;
    container.append(root);
    const grid = root.querySelector<HTMLElement>('.flip-match__cards')!;
    const timeEl = root.querySelector<HTMLElement>('[data-v="time"]')!;
    const bestEl = root.querySelector<HTMLElement>('[data-v="best"]')!;
    const toast = root.querySelector<HTMLElement>('.flip-match__toast')!;

    const timer = createTimer((ms) => {
      timeEl.textContent = formatClock(ms);
    });

    let cards: Card[] = [];
    let opened: Card[] = [];
    let busy = false;
    let finished = false;
    let pending: number | undefined;
    let toastTimer: number | undefined;
    let dialog: HTMLElement | null = null;
    /** PixiJS 牌桌；載入完成前或不支援時為 null，改用網頁元素顯示。 */
    let board: Board | null = null;
    let alive = true;
    let lastTime = 0;
    let lastIsBest = false;
    let certTimers: number[] = [];
    let countRaf = 0;
    const sound = new FlipSound();

    const paintBest = () => {
      const best = loadBest();
      bestEl.textContent = best == null ? '—' : formatClock(best);
    };

    const cardLabel = (card: Card, index: number) =>
      card.open || card.matched ? t('flip.card.face').replace('{name}', getLocale() === 'en' ? card.face.en : card.face.zh) : t('flip.card.back').replace('{n}', String(index + 1));

    const paintText = () => {
      root.querySelector<HTMLElement>('[data-t="time"]')!.textContent = t('flip.time');
      root.querySelector<HTMLElement>('[data-t="best"]')!.textContent = t('flip.best');
      cards.forEach((c, i) => c.el.setAttribute('aria-label', cardLabel(c, i)));
      if (dialog) paintDialog();
    };

    const showToast = (text: string) => {
      toast.textContent = text;
      toast.classList.add('is-on');
      clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toast.classList.remove('is-on'), 2400);
    };

    function deal() {
      clearTimeout(pending);
      closeMismatch = null;
      sound.stopMusic(0.4);
      timer.reset();
      opened = [];
      busy = false;
      finished = false;
      const deck = shuffle(FACES.flatMap((f) => [f, f]));
      grid.replaceChildren();
      cards = deck.map((face, i) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'fm-card';
        el.style.setProperty('--face', `url("${faceUrl(face)}")`);
        el.innerHTML = '<span class="fm-card__inner"><span class="fm-card__flat"></span></span>';
        const card: Card = { face, el, open: false, matched: false };
        el.setAttribute('aria-label', cardLabel(card, i));
        el.addEventListener('click', () => flip(card, i));
        grid.append(el);
        return card;
      });
      paintBest();
      if (board) void dealBoard(board);
    }

    /** 牌桌準備好後播發牌動畫；發牌中不能翻牌。 */
    async function dealBoard(b: Board) {
      busy = true;
      const myCards = cards;
      await b.deal(cards.map((c) => c.el), cards.map((c) => faceUrl(c.face)));
      if (!alive || myCards !== cards) return;
      root.classList.add('is-gl');
      root.classList.remove('is-loading');
      await b.dealIn((i) => sound.deal(i));
      if (myCards === cards) busy = false;
    }

    function setOpen(card: Card, index: number, open: boolean): Promise<void> {
      card.open = open;
      sound.flip(open);
      card.el.setAttribute('aria-label', cardLabel(card, index));
      const swap = () => card.el.classList.toggle('is-open', open);
      if (board) {
        swap();
        return board.flip(index, open);
      }
      return fallbackFlip(card.el, swap);
    }

    /** 配錯後等待蓋回時，可以提早蓋回的函式。 */
    let closeMismatch: (() => void) | null = null;

    function flip(card: Card, index: number) {
      if (closeMismatch && !card.open && !card.matched) closeMismatch();
      if (busy || finished || card.open || card.matched) return;
      if (!timer.running && !timer.elapsed()) {
        timer.start();
        sound.startMusic();
      }
      opened.push(card);
      if (opened.length < 2) {
        void setOpen(card, index, true);
        return;
      }

      const [a, b] = opened;
      opened = [];
      const flipped = setOpen(card, index, true);
      if (a.face.id === b.face.id) {
        a.matched = b.matched = true;
        const allDone = cards.every((c) => c.matched);
        if (allDone) stopClock();
        flipped
          .then(() => new Promise((r) => window.setTimeout(r, 250)))
          .then(() => {
            sound.match();
            return Promise.all(
              [a, b].map((c) => {
                c.el.classList.add('is-gone');
                if (board) return board.burn(cards.indexOf(c));
                return c.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).finished.then(() => undefined);
              }),
            );
          })
          .then(() => {
            if (allDone) celebrate();
          });
      } else {
        busy = true;
        flipped.then(() => {
          // 配錯只播提示音、停一下再蓋回去；不抖動（Kai 轉達玩家回饋 2026-12-14）
          sound.miss();
          const myCards = cards;
          closeMismatch = () => {
            clearTimeout(pending);
            closeMismatch = null;
            if (myCards !== cards) return;
            for (const c of [a, b]) {
              void setOpen(c, cards.indexOf(c), false);
            }
            busy = false;
          };
          pending = window.setTimeout(closeMismatch, MISMATCH_DELAY);
        });
      }
    }

    /** 最後一對配上的瞬間就停錶，燒熔動畫的時間不算進成績。 */
    function stopClock() {
      finished = true;
      timer.stop();
      lastTime = Math.round(timer.elapsed()); // 跟存檔用同一個數字，畫面上的用時和最佳紀錄才會一致
      timeEl.textContent = formatClock(lastTime);
      lastIsBest = saveBest(lastTime);
      sound.stopMusic(1.5);
      paintBest();
      ctx.reportResult({ score: lastTime, details: { timeMs: lastTime } });
    }

    function celebrate() {
      if (!finished || !root.isConnected) return;
      sound.win();
      launchConfetti(root);
      openDialog();
    }

    /** 用時的數字放大、單位縮小：「27.9 秒」→ 27.9<small>秒</small>。 */
    const timeHtml = (ms: number) =>
      formatDuration(ms, getLocale()).replace(/([^\d.\s]+)/g, '<small>$1</small>');

    function paintDialog() {
      if (!dialog) return;
      const best = loadBest();
      const set = (key: string, text: string) => {
        dialog!.querySelector<HTMLElement>(`[data-d="${key}"]`)!.textContent = text;
      };
      set('kicker', t('flip.cert.kicker'));
      set('title', t('flip.cert.title'));
      set('before', t('flip.cert.before'));
      set('after', t('flip.cert.after'));
      set('best', t('flip.cert.best').replace('{time}', best == null ? '—' : formatDuration(best, getLocale())));
      set('sign', t('flip.cert.sign'));
      set('seal', t('flip.cert.seal'));
      set('share', t('flip.share'));
      set('again', t('flip.again'));
      set('lobby', t('common.back'));
      if (!countRaf) dialog.querySelector<HTMLElement>('[data-d="time"]')!.innerHTML = timeHtml(lastTime);
      dialog.setAttribute('aria-label', `${t('flip.cert.title')} ${formatDuration(lastTime, getLocale())}`);
    }

    /** 過關畫面：結業證書（Kai 2026-12-14 選定）。卷軸展開 → 用時跳動到最終數字 → 破紀錄就蓋火漆印 → 出現按鈕。 */
    function openDialog() {
      dialog = document.createElement('div');
      dialog.className = 'fm-cert';
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      dialog.innerHTML = `
        <div class="fm-cert__scroll">
          <div class="fm-cert__rod"></div>
          <div class="fm-cert__paper">
            <div class="fm-cert__body">
              <div class="fm-cert__crest">${CREST_SVG}</div>
              <p class="fm-cert__kicker" data-d="kicker"></p>
              <h2 class="fm-cert__title" data-d="title"></h2>
              <p class="fm-cert__line" data-d="before"></p>
              <p class="fm-cert__time" data-d="time"></p>
              <p class="fm-cert__line" data-d="after"></p>
              <div class="fm-cert__foot">
                <div><p class="fm-cert__best" data-d="best"></p><p class="fm-cert__sign" data-d="sign"></p></div>
                <div class="fm-cert__seal${lastIsBest ? '' : ' is-hidden'}" aria-hidden="${lastIsBest ? 'false' : 'true'}">
                  ${SEAL_SVG}<span data-d="seal"></span>
                </div>
              </div>
            </div>
          </div>
          <div class="fm-cert__rod fm-cert__rod--b"></div>
        </div>
        <div class="fm-cert__actions">
          <button type="button" class="fm-btn fm-btn--primary" data-d="share"></button>
          <div class="fm-cert__row">
            <button type="button" class="fm-btn" data-d="again"></button>
            <button type="button" class="fm-btn fm-btn--plain" data-d="lobby"></button>
          </div>
        </div>`;
      root.append(dialog);
      paintDialog();
      dialog.querySelector('[data-d="share"]')!.addEventListener('click', share);
      dialog.querySelector('[data-d="again"]')!.addEventListener('click', () => {
        closeDialog();
        deal();
      });
      dialog.querySelector('[data-d="lobby"]')!.addEventListener('click', () => ctx.exit());
      dialog.querySelector<HTMLElement>('[data-d="share"]')!.focus({ preventScroll: true });

      if (reduceMotion()) {
        dialog.classList.add('is-done', 'is-stamped');
        return;
      }
      // 卷軸展開（CSS 動畫 0.7 秒），接著用時從 0 跳到最終數字。
      const timeEl = dialog.querySelector<HTMLElement>('[data-d="time"]')!;
      const later = (ms: number, fn: () => void) => certTimers.push(window.setTimeout(fn, ms));
      later(650, () => {
        const t0 = performance.now();
        const step = () => {
          const k = Math.min(1, (performance.now() - t0) / 800);
          const eased = 1 - Math.pow(1 - k, 3);
          timeEl.innerHTML = timeHtml(Math.round((lastTime * eased) / 100) * 100);
          if (k < 1) countRaf = requestAnimationFrame(step);
          else {
            countRaf = 0;
            timeEl.innerHTML = timeHtml(lastTime);
          }
        };
        countRaf = requestAnimationFrame(step);
      });
      if (lastIsBest) {
        later(1550, () => {
          dialog?.classList.add('is-stamped');
          sound.stamp();
        });
      }
      later(lastIsBest ? 1900 : 1500, () => dialog?.classList.add('is-done'));
    }

    function closeDialog() {
      certTimers.forEach((id) => clearTimeout(id));
      certTimers = [];
      cancelAnimationFrame(countRaf);
      countRaf = 0;
      dialog?.remove();
      dialog = null;
    }

    async function share() {
      const url = location.href.split('#')[0];
      const text = t('flip.shareText').replace('{time}', formatDuration(lastTime, getLocale()));
      if (navigator.share) {
        try {
          await navigator.share({ text, url });
          return;
        } catch (err) {
          // 使用者自己取消分享就不用改走複製。
          if ((err as DOMException)?.name === 'AbortError') return;
        }
      }
      try {
        await navigator.clipboard.writeText(`${text} ${url}`);
        showToast(t('flip.copied'));
      } catch {
        showToast(t('flip.copyFailed'));
      }
    }

    deal();
    paintText();
    // 萬一牌桌載入太久（網路很慢），先讓玩家看到網頁版的牌。
    window.setTimeout(() => root.classList.remove('is-loading'), 6000);

    // PixiJS 另外打包、進遊戲才載入，大廳不受影響。載入前先用網頁元素顯示牌背。
    void import('./board')
      .then(async ({ Board }) => {
        if (!alive) return;
        const b = new Board(root, cardBackUrl);
        board = b;
        await dealBoard(b);
        if (!alive) b.destroy();
      })
      .catch((err) => {
        board = null;
        busy = false;
        root.classList.remove('is-loading');
        console.warn('[flip-match] PixiJS 無法啟用，改用簡易畫面：', err);
      });

    return {
      start() {},
      pause() {
        timer.pause();
      },
      resume() {
        if (!finished) timer.resume();
      },
      destroy() {
        alive = false;
        closeDialog();
        sound.destroy();
        board?.destroy();
        clearTimeout(pending);
        clearTimeout(toastTimer);
        timer.stop();
        root.remove();
      },
      refreshText: paintText,
    };
  },
};
