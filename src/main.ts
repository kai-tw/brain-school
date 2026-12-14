import './fonts';
import './style.css';
import { applyDocumentLang, getLocale, LOCALES, onLocaleChange, setLocale, t, type Locale } from './i18n';
import { findGame, GAMES } from './games/registry';
import type { GameInstance } from './games/types';
import { installAudioUnlock, onSoundChange, playClick, resumeAudio, setSoundEnabled, soundEnabled, suspendAudio } from './audio/audio';
import { CAMPUS_SVG, CORNER_SVG, CREST_SVG, FLOURISH_SVG, LOCK_SVG, STARS_SVG, titleSvg } from './ui/scene';

const CORNERS = ['tl', 'tr', 'bl', 'br'].map((c) => `<span class="panel__corner panel__corner--${c}">${CORNER_SVG}</span>`).join('');

const SOUND_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="btn-sound__body" d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor"/><g class="btn-sound__waves" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15.2 9.2a4 4 0 0 1 0 5.6"/><path d="M17.8 6.8a7.4 7.4 0 0 1 0 10.4"/></g><g class="btn-sound__x" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></g></svg>`;

const app = document.querySelector<HTMLDivElement>('#app')!;

// ── 場景背景（星空、月亮、校舍）────────────────────────
const scene = document.createElement('div');
scene.className = 'scene';
scene.setAttribute('aria-hidden', 'true');
scene.innerHTML = `${STARS_SVG}<div class="scene__moon"></div>${CAMPUS_SVG}`;

// ── 頁首：語言切換 ──────────────────────────────────
const header = document.createElement('header');
header.className = 'top';
header.innerHTML = `
  <a class="top__home" href="#/"><span class="top__title"></span></a>
  <label class="top__lang">
    <span class="visually-hidden"></span>
    <select></select>
  </label>
`;
const titleEl = header.querySelector<HTMLElement>('.top__title')!;
const langLabel = header.querySelector<HTMLElement>('.top__lang .visually-hidden')!;
const langSelect = header.querySelector<HTMLSelectElement>('.top__lang select')!;
for (const { id, label } of LOCALES) {
  langSelect.add(new Option(label, id));
}
langSelect.addEventListener('change', () => setLocale(langSelect.value as Locale));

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
  langLabel.textContent = t('lang.label');
  langSelect.value = getLocale();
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
    const el = (e.target as Element | null)?.closest('button, a[href], select');
    if (!el || el.closest('.fm-card') || el.classList.contains('btn-sound')) return;
    playClick();
  },
  true,
);

window.addEventListener('hashchange', render);
applyDocumentLang();
paintChrome();
render();
