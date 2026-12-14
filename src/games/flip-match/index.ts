import type { GameModule } from '../types';
import { t, getLocale } from '../../i18n';
import iconSvg from './icon.svg?raw';
import cardBackUrl from './card-back.svg?url';
import { FACES, faceCardSvg, type CardFace } from './faces';
import { createTimer } from './timer';
import { loadBest, saveBest } from './record';
import { formatClock, formatDuration } from './format';
import { launchConfetti } from './confetti';
import { burnAway, prepareBurn } from './burn';

/** 初始版面：4 欄 × 6 列，共 24 張（12 對）。規格見 docs/specs/flip-match.md。 */
const COLS = 4;
const ROWS = 6;
/** 翻錯時兩張牌停留多久再蓋回（毫秒）。 */
const MISMATCH_DELAY = 1000;
/** 翻牌時把牌切成幾條橫條，由上往下錯開翻轉，做出紙牌扭轉的效果。 */
const STRIPS = 10;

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

/**
 * 扭轉翻牌（參考 Kai 提供的影片截圖）：翻牌當下才把牌切成 STRIPS 條橫條，
 * 每條各自 rotateY、由上往下錯開，翻完就拿掉橫條，只留一層平面圖。
 * 這樣 3D 圖層只在動畫那不到一秒存在，平常 24 張牌都是單純的平面元素，手機比較省。
 */
function playFlip(inner: HTMLElement, toOpen: boolean): Promise<void> {
  if (reduceMotion()) return Promise.resolve();
  const strips = document.createElement('span');
  strips.className = 'fm-strips';
  const anims: Animation[] = [];
  const from = toOpen ? 0 : 180;
  for (let i = 0; i < STRIPS; i++) {
    const strip = document.createElement('span');
    strip.className = 'fm-strip';
    strip.style.cssText = `top:${(i * 100) / STRIPS}%;--y:${((i / (STRIPS - 1)) * 100).toFixed(3)}%`;
    strip.innerHTML = '<span class="fm-strip__back"></span><span class="fm-strip__front"></span>';
    strips.append(strip);
    anims.push(
      strip.animate([{ transform: `rotateY(${from}deg)` }, { transform: `rotateY(${180 - from}deg)` }], {
        duration: 520,
        delay: i * 24,
        easing: 'cubic-bezier(.45,.05,.3,1.2)',
        fill: 'both',
      }),
    );
  }
  inner.append(strips);
  anims.push(
    strips.animate(
      [
        { transform: 'none' },
        { transform: 'translateZ(40px) rotateZ(-4deg) scale(1.08)', offset: 0.45 },
        { transform: 'none' },
      ],
      { duration: 520 + STRIPS * 24, easing: 'cubic-bezier(.3,.7,.4,1)' },
    ),
  );
  return Promise.all(anims.map((x) => x.finished)).then(
    () => strips.remove(),
    () => strips.remove(),
  );
}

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
  iconSvg,
  accent: '#1f2f4f',
  mount(container, ctx) {
    const root = document.createElement('div');
    root.className = 'flip-match';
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
    let lastTime = 0;
    let lastIsBest = false;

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
      // 等版面排好再預先準備燒熔用的資料（閒置時做，不影響開局）。
      requestAnimationFrame(() => {
        const r = cards[0]?.el.getBoundingClientRect();
        prepareBurn(FACES.map(faceUrl), r?.width ?? 0, r?.height ?? 0);
      });
    }

    function setOpen(card: Card, index: number, open: boolean): Promise<void> {
      card.open = open;
      card.el.setAttribute('aria-label', cardLabel(card, index));
      const inner = card.el.firstElementChild as HTMLElement;
      card.el.classList.add('is-turning');
      card.el.classList.toggle('is-open', open);
      return playFlip(inner, open).then(() => card.el.classList.remove('is-turning'));
    }

    function flip(card: Card, index: number) {
      if (busy || finished || card.open || card.matched) return;
      if (!timer.running && !timer.elapsed()) timer.start();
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
          .then(() => Promise.all([a, b].map((c) => burnAway(c.el, faceUrl(c.face)))))
          .then(() => {
            if (allDone) celebrate();
          });
      } else {
        busy = true;
        flipped.then(() => {
          for (const c of [a, b]) c.el.classList.add('is-wrong');
          pending = window.setTimeout(() => {
            for (const c of [a, b]) {
              c.el.classList.remove('is-wrong');
              void setOpen(c, cards.indexOf(c), false);
            }
            busy = false;
          }, MISMATCH_DELAY);
        });
      }
    }

    /** 最後一對配上的瞬間就停錶，燒熔動畫的時間不算進成績。 */
    function stopClock() {
      finished = true;
      timer.stop();
      lastTime = timer.elapsed();
      timeEl.textContent = formatClock(lastTime);
      lastIsBest = saveBest(lastTime);
      paintBest();
      ctx.reportResult({ score: lastTime, details: { timeMs: lastTime } });
    }

    function celebrate() {
      if (!finished || !root.isConnected) return;
      launchConfetti(root);
      openDialog();
    }

    function paintDialog() {
      if (!dialog) return;
      const best = loadBest();
      dialog.querySelector<HTMLElement>('[data-d="title"]')!.textContent = t('flip.win.title');
      dialog.querySelector<HTMLElement>('[data-d="timeLabel"]')!.textContent = t('flip.time');
      dialog.querySelector<HTMLElement>('[data-d="time"]')!.textContent = formatDuration(lastTime, getLocale());
      dialog.querySelector<HTMLElement>('[data-d="badge"]')!.textContent = lastIsBest ? t('flip.win.newBest') : `${t('flip.best')} ${best == null ? '—' : formatDuration(best, getLocale())}`;
      dialog.querySelector<HTMLElement>('[data-d="share"]')!.textContent = t('flip.share');
      dialog.querySelector<HTMLElement>('[data-d="again"]')!.textContent = t('flip.again');
      dialog.querySelector<HTMLElement>('[data-d="lobby"]')!.textContent = t('common.back');
    }

    function openDialog() {
      dialog = document.createElement('div');
      dialog.className = 'fm-dialog';
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      dialog.innerHTML = `
        <div class="fm-dialog__panel">
          <h2 class="fm-dialog__title" data-d="title"></h2>
          <p class="fm-dialog__label" data-d="timeLabel"></p>
          <p class="fm-dialog__time" data-d="time"></p>
          <p class="fm-dialog__badge${lastIsBest ? ' is-new' : ''}" data-d="badge"></p>
          <div class="fm-dialog__actions">
            <button type="button" class="fm-btn fm-btn--primary" data-d="share"></button>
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
      dialog.querySelector<HTMLElement>('[data-d="share"]')!.focus();
    }

    function closeDialog() {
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

    return {
      start() {},
      pause() {
        timer.pause();
      },
      resume() {
        if (!finished) timer.resume();
      },
      destroy() {
        clearTimeout(pending);
        clearTimeout(toastTimer);
        timer.stop();
        root.remove();
      },
      refreshText: paintText,
    };
  },
};
