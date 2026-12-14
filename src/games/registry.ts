import type { GameModule } from './types';
import { flipMatch } from './flip-match';

/** 大廳顯示的玩法，依這個順序排列。 */
export const GAMES: GameModule[] = [flipMatch];

export function findGame(id: string): GameModule | undefined {
  return GAMES.find((g) => g.id === id);
}
