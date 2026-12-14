import './fonts';
import './style.css';
import { applyDocumentLang, getLocale, LOCALES, onLocaleChange, setLocale, t, type Locale, type MessageKey } from './i18n';
import { findGame, GAMES } from './games/registry';
import type { GameInstance } from './games/types';
import { installAudioUnlock, onSoundChange, playClick, resumeAudio, setSoundEnabled, soundEnabled, suspendAudio } from './audio/audio';
import { CAMPUS_SVG, CORNER_SVG, CREST_SVG, FLOURISH_SVG, LOCK_SVG, titleSvg } from './ui/scene';
import { mountStarfield } from './ui/starfield';

const CORNERS = ['tl', 'tr', 'bl', 'br'].map((c) => `<span class="panel__corner panel__corner--${c}">${CORNER_SVG}</span>`).join('');

const SOUND_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="btn-sound__body" d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor"/><g class="btn-sound__waves" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15.2 9.2a4 4 0 0 1 0 5.6"/><path d="M17.8 6.8a7.4 7.4 0 0 1 0 10.4"/></g><g class="btn-sound__x" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></g></svg>`;

const GLOBE_ICON = `<svg class="lang-btn__icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 3.9 5.7 3.9 9s-1.3 6.3-3.9 9c-2.6-2.7-3.9-5.7-3.9-9S9.4 5.7 12 3z"/></svg>`;
const CHECK_ICON = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fffaf0" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const app = document.querySelector<HTMLDivElement>('#app')!;

// ── 場景背景（星空、月亮、校舍）────────────────────────
const scene = document.createElement('div');
scene.className = 'scene';
scene.setAttribute('aria-hidden', 'true');
scene.innerHTML = `<div class="scene__moon"></div>${CAMPUS_SVG}`;
mountStarfield(scene);

// ── 頁首：語言切換 ──────────────────────────────────
const header = document.createElement('header');
header.className = 'top';
header.innerHTML = `
  <a class="top__home" href="#/"><span class="top__title"></span></a>
  <button type="button" class="lang-btn" aria-haspopup="dialog">${GLOBE_ICON}<span class="lang-btn__label"></span></button>
`;
const titleEl = header.querySelector<HTMLElement>('.top__title')!;
const langBtn = header.querySelector<HTMLButtonElement>('.lang-btn')!;
const langBtnLabel = langBtn.querySelector<HTMLElement>('.lang-btn__label')!;
langBtn.addEventListener('click', () => openLangDialog());

// ── 語言選擇視窗（Kai 2026-12-14：清單 + 方塊，選中的方塊打勾）──────
let langDialog: HTMLElement | null = null;
function openLangDialog(): void {
  if (langDialog) return;
  const current = getLocale();
  const wrap = document.createElement('div');
  wrap.className = 'lang-dialog';
  wrap.innerHTML = `
    <div class="lang-dialog__backdrop"></div>
    <div class="lang-dialog__panel" role="dialog" aria-modal="true" aria-labelledby="lang-dialog-title">
      <h2 class="lang-dialog__title" id="lang-dialog-title">${t('lang.title')}</h2>
      <ul class="lang-dialog__list" role="radiogroup" aria-labelledby="lang-dialog-title">
        ${LOCALES.map(
          ({ id, label }) => `<li><button type="button" class="lang-option${id === current ? ' is-selected' : ''}" role="radio" aria-checked="${id === current}" data-locale="${id}">
            <span class="lang-option__text"><span class="lang-option__label" lang="${id === 'en' ? 'en' : 'zh-Hant-TW'}">${label}</span>${t(`lang.name.${id}` as MessageKey) === label ? '' : `<span class="lang-option__hint">${t(`lang.name.${id}` as MessageKey)}</span>`}</span>
            <span class="lang-option__check" aria-hidden="true">${CHECK_ICON}</span>
          </button></li>`,
        ).join('')}
      </ul>
      <button type="button" class="fm-btn fm-btn--plain lang-dialog__close">${t('lang.close')}</button>
    </div>`;
  const close = () => {
    if (!langDialog) return;
    langDialog = null;
    document.removeEventListener('keydown', onKey);
    wrap.classList.add('is-closing');
    const done = () => wrap.remove();
    wrap.addEventListener('animationend', done, { once: true });
    setTimeout(done, 300);
    langBtn.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      // 焦點留在視窗裡
      const items = [...wrap.querySelectorAll<HTMLElement>('button')];
      const i = items.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : (i + 1) % items.length;
      items[next].focus();
      e.preventDefault();
    }
  };
  wrap.querySelector('.lang-dialog__backdrop')!.addEventListener('click', close);
  wrap.querySelector('.lang-dialog__close')!.addEventListener('click', close);
  wrap.querySelectorAll<HTMLButtonElement>('.lang-option').forEach((b) =>
    b.addEventListener('click', () => {
      wrap.querySelectorAll('.lang-option').forEach((o) => {
        o.classList.toggle('is-selected', o === b);
        o.setAttribute('aria-checked', String(o === b));
      });
      // 讓玩家看到打勾移過去，再關掉換語言
      setTimeout(() => {
        close();
        setLocale(b.dataset.locale as Locale);
      }, 220);
    }),
  );
  document.addEventListener('keydown', onKey);
  document.body.append(wrap);
  langDialog = wrap;
  wrap.querySelector<HTMLElement>('.lang-option.is-selected')?.focus();
}

const main = document.createElement('main');
main.className = 'screen';
app.append(scene, header, main);

// ── 畫面切換（hash 路由，GitHub Pages 不用額外設定）──────────
let activeGame: GameInstance | null = null;

function parseRoute(): { name: 'lobby' } | { name: 'play'; gameId: string } {
  const m = location.hash.match(/^#\/play\/([\w-]+)$/);
  return m ? { name: 'play', gameId: m[1] } : { name: 'lobby' };
}

function renderLobby(): void {
  const section = document.createElement('section');
  section.className = 'lobby';
  section.innerHTML = `
    <div class="lobby__logo">
      ${CREST_SVG}
      <h1 class="lobby__title"></h1>
      ${FLOURISH_SVG}
      <p class="motto" aria-hidden="true">EST · MMXXVI</p>
      <p class="ribbon lobby__tagline"></p>
    </div>
    <div class="panel">
      ${CORNERS}
      <h2 class="panel__plaque"></h2>
      <ul class="lobby__grid"></ul>
    </div>
  `;
  const h1 = section.querySelector<HTMLElement>('.lobby__title')!;
  h1.setAttribute('aria-label', t('app.title'));
  h1.innerHTML = titleSvg(t('app.title'), getLocale() === 'zh-TW');
  section.querySelector('.lobby__tagline')!.textContent = t('app.tagline');
  section.querySelector('.panel__plaque')!.textContent = t('lobby.heading');
  const grid = section.querySelector('.lobby__grid')!;
  for (const game of GAMES) {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.className = 'game-tile';
    link.href = `#/play/${game.id}`;
    link.dataset.gameId = game.id;
    const icon = document.createElement('span');
    icon.className = 'game-tile__icon';
    icon.style.setProperty('--accent', game.accent);
    icon.innerHTML = `${game.iconSvg}<span class="game-tile__shine"></span>`;
    const name = document.createElement('span');
    name.className = 'game-tile__name';
    name.textContent = t(game.nameKey);
    const desc = document.createElement('span');
    desc.className = 'game-tile__desc';
    desc.textContent = t(game.descKey);
    link.append(icon, name, desc);
    li.append(link);
    grid.append(li);
  }
  // 玩法少於兩個時補一格「即將開放」，讓雙欄版面不空一邊。
  if (GAMES.length % 2 === 1) {
    const li = document.createElement('li');
    li.className = 'game-tile game-tile--locked';
    li.innerHTML = `<span class="game-tile__icon">${LOCK_SVG}</span>
      <span class="game-tile__name"></span><span class="game-tile__desc"></span>`;
    li.querySelector('.game-tile__name')!.textContent = t('lobby.comingSoon');
    li.querySelector('.game-tile__desc')!.textContent = t('lobby.comingSoonDesc');
    grid.append(li);
  }
  main.replaceChildren(section);
}

function renderGame(gameId: string): void {
  const game = findGame(gameId);
  if (!game) {
    location.replace('#/');
    return;
  }
  const section = document.createElement('section');
  section.className = 'game-screen';
  section.dataset.gameId = game.id;
  section.innerHTML = `
    <div class="game-screen__bar">
      <a class="btn-back" href="#/">
        <svg class="btn-back__icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <span class="btn-back__label"></span>
      </a>
      <h1 class="game-screen__title"></h1>
      <button type="button" class="btn-sound" aria-pressed="false">${SOUND_ICON}</button>
    </div>
    <div class="panel"><div class="game-screen__stage"></div>${CORNERS}</div>
  `;
  const back = section.querySelector<HTMLElement>('.btn-back__label')!;
  const title = section.querySelector<HTMLElement>('.game-screen__title')!;
  const soundBtn = section.querySelector<HTMLButtonElement>('.btn-sound')!;
  const paintSound = () => {
    const on = soundEnabled();
    soundBtn.classList.toggle('is-off', !on);
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.setAttribute('aria-label', t(on ? 'common.soundOn' : 'common.soundOff'));
    soundBtn.title = t(on ? 'common.soundOn' : 'common.soundOff');
  };
  soundBtn.addEventListener('click', () => setSoundEnabled(!soundEnabled()));
  const offSound = onSoundChange(paintSound);
  const paintText = () => {
    back.textContent = t('common.back');
    title.textContent = t(game.nameKey);
    paintSound();
  };
  paintText();
  main.replaceChildren(section);

  activeGame = game.mount(section.querySelector('.game-screen__stage')!, {
    exit: () => {
      location.hash = '#/';
    },
    reportResult: () => {
      // 共用排行榜的後端還沒定，先不記錄。
    },
  });
  const instance = activeGame;
  const origRefresh = instance.refreshText?.bind(instance);
  instance.refreshText = () => {
    paintText();
    origRefresh?.();
  };
  const origDestroy = instance.destroy.bind(instance);
  instance.destroy = () => {
    offSound();
    origDestroy();
  };
  instance.start();
}

function render(): void {
  activeGame?.destroy();
  activeGame = null;
  const route = parseRoute();
  document.body.dataset.screen = route.name;
  if (route.name === 'play') renderGame(route.gameId);
  else renderLobby();
  window.scrollTo(0, 0);
}

function paintChrome(): void {
  titleEl.textContent = t('app.title');
  const cur = LOCALES.find((l) => l.id === getLocale());
  langBtnLabel.textContent = cur?.label ?? '';
  langBtn.setAttribute('aria-label', `${t('lang.label')}：${cur?.label ?? ''}`);
}

onLocaleChange(() => {
  paintChrome();
  if (activeGame?.refreshText) activeGame.refreshText();
  else if (parseRoute().name === 'lobby') renderLobby();
});

// 切到背景時暫停遊戲（例如手機切 App），聲音也一起停。
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspendAudio();
  else resumeAudio();
  if (!activeGame) return;
  if (document.hidden) activeGame.pause();
  else activeGame.resume();
});

// 按鈕點擊聲（Kai 2026-12-14）：所有按鈕與連結按鈕；翻翻樂的牌有自己的翻牌聲，不重複。
installAudioUnlock();
document.addEventListener(
  'click',
  (e) => {
    const el = (e.target as Element | null)?.closest('button, a[href]');
    if (!el || el.closest('.fm-card') || el.classList.contains('btn-sound')) return;
    playClick();
  },
  true,
);

window.addEventListener('hashchange', render);
applyDocumentLang();
paintChrome();
render();

// ── 按鈕按壓（Kai 2026-12-14）────────────────────────────
// 不用 :active：Firefox 拖出按鈕再放開時 :active 會卡住、連結還會被拖成圖片。
// 改成自己記錄「按住中」：按下 → 下沉；指標移出 → 彈回；移回來 → 再下沉；放開或取消 → 彈回。
const PRESSABLE = 'a.game-tile, .btn-back, .btn-sound, .fm-btn, .lang-btn, .lang-option';
let pressed: HTMLElement | null = null;
let pressedPointer = -1;
function releasePress(): void {
  pressed?.classList.remove('is-pressed');
  pressed = null;
  pressedPointer = -1;
}
document.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  const el = (e.target as Element | null)?.closest<HTMLElement>(PRESSABLE);
  if (!el || (el as HTMLButtonElement).disabled) return;
  releasePress();
  pressed = el;
  pressedPointer = e.pointerId;
  el.classList.add('is-pressed');
});
document.addEventListener('pointermove', (e) => {
  if (!pressed || e.pointerId !== pressedPointer) return;
  // 觸控的 pointermove 預設不會觸發 pointerleave，統一用座標判斷有沒有還在按鈕上。
  const r = pressed.getBoundingClientRect();
  const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  pressed.classList.toggle('is-pressed', inside);
});
for (const type of ['pointerup', 'pointercancel', 'dragstart', 'blur'] as const) {
  window.addEventListener(type, (e) => {
    if (type === 'dragstart') e.preventDefault();
    releasePress();
  });
}
// 鍵盤（Enter / 空白鍵）也給一下按壓回饋。
document.addEventListener('keydown', (e) => {
  if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
  const el = (document.activeElement as Element | null)?.closest<HTMLElement>(PRESSABLE);
  if (!el) return;
  el.classList.add('is-pressed');
  setTimeout(() => el.classList.remove('is-pressed'), 120);
});
