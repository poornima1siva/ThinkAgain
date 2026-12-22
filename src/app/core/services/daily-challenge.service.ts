import { computed, inject, Injectable } from '@angular/core';
import { GAMES_CATALOG } from '../data/games-catalog';
import { Difficulty, GameId, GameMeta } from '../models/game.model';
import { createSeededRng, getLocalDateKey } from '../utils/seeded-rng';
import { ProgressService } from './progress.service';

export interface DailyChallengeInfo {
  dateKey: string;
  displayDate: string;
  game: GameMeta;
  difficulty: Difficulty;
  seed: string;
  completed: boolean;
  prompt: string;
}

const DAILY_PROMPTS: Record<GameId, string> = {
  sudoku: 'Solve today’s uniquely seeded 9×9 Sudoku grid without rushing.',
  'number-memory': 'Complete a focused round of number recall without writing anything down.',
  'chess-puzzle': 'Spot the winning tactic in today’s featured chess position.',
  'spot-difference': 'Find every hidden difference in today’s illustrated scene.',
  'code-breaker': 'Crack today’s hidden 4-colour combination before running out of tries.',
};

@Injectable({ providedIn: 'root' })
export class DailyChallengeService {
  private readonly progress = inject(ProgressService);

  readonly today = computed<DailyChallengeInfo>(() => {
    const now = new Date();
    const dateKey = getLocalDateKey(now);
    const rng = createSeededRng(`thinkagain-daily-${dateKey}`);
    const gameIndex = Math.floor(rng() * GAMES_CATALOG.length);
    const game = GAMES_CATALOG[gameIndex];

    const diffPool: Difficulty[] = ['easy', 'medium', 'medium', 'hard'];
    const difficulty = diffPool[Math.floor(rng() * diffPool.length)];

    const displayDate = now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });

    return {
      dateKey,
      displayDate,
      game,
      difficulty,
      seed: `daily-${dateKey}-${game.id}`,
      completed: this.progress.isDailyCompleted(dateKey),
      prompt: DAILY_PROMPTS[game.id],
    };
  });
}
