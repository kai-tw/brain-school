import type { GameModule } from '../types';
import { t } from '../../i18n';
import iconSvg from './icon.svg?raw';

// 翻翻樂：玩法規格（docs/specs/flip-match.md）還是草稿，
// 這裡先放佔位畫面，只確認大廳 → 遊戲畫面的流程能走通。
export const flipMatch: GameModule = {
  id: 'flip-match',
  nameKey: 'game.flip-match.name',
  descKey: 'game.flip-match.desc',
  iconSvg,
  accent: '#1f2f4f',
  mount(container) {
    const root = document.createElement('div');
    root.className = 'flip-match';
    root.innerHTML = `
      <div class="flip-match__cards" aria-hidden="true">
        ${'<div class="flip-match__card"></div>'.repeat(4)}
      </div>
      <p class="flip-match__notice"></p>
    `;
    const notice = root.querySelector<HTMLElement>('.flip-match__notice')!;
    const render = () => {
      notice.textContent = t('common.comingSoon');
    };
    render();
    container.append(root);

    return {
      start() {},
      pause() {},
      resume() {},
      destroy() {
        root.remove();
      },
      refreshText: render,
    };
  },
};
