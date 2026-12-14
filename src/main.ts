import './style.css';
import { applyDocumentLang, getLocale, LOCALES, onLocaleChange, setLocale, t, type Locale } from './i18n';
import { findGame, GAMES } from './games/registry';
import type { GameInstance } from './games/types';

const app = document.querySelector<HTMLDivElement>('#app')!;

// ── 頁首：標題 + 語言切換 ──────────────────────────────
const header = document.createElement('header');
header.className = 'top';
header.innerHTML = `
  <a class="top__brand" href="#/">
    <img class="top__crest" src="./favicon.svg" alt="" width="32" height="32" />
    <span class="top__title"></span>
  </a>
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
app.append(header, main);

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
    <p class="lobby__tagline"></p>
    <h1 class="lobby__heading"></h1>
    <ul class="lobby__grid"></ul>
  `;
  section.querySelector('.lobby__tagline')!.textContent = t('app.tagline');
  section.querySelector('.lobby__heading')!.textContent = t('lobby.heading');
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
    icon.innerHTML = game.iconSvg;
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
      <a class="btn-back" href="#/"></a>
      <h1 class="game-screen__title"></h1>
    </div>
    <div class="game-screen__stage"></div>
  `;
  const back = section.querySelector<HTMLElement>('.btn-back')!;
  const title = section.querySelector<HTMLElement>('.game-screen__title')!;
  const paintText = () => {
    back.textContent = `‹ ${t('common.back')}`;
    title.textContent = t(game.nameKey);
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
  instance.start();
}

function render(): void {
  activeGame?.destroy();
  activeGame = null;
  const route = parseRoute();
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

// 切到背景時暫停遊戲（例如手機切 App）。
document.addEventListener('visibilitychange', () => {
  if (!activeGame) return;
  if (document.hidden) activeGame.pause();
  else activeGame.resume();
});

window.addEventListener('hashchange', render);
applyDocumentLang();
paintChrome();
render();
