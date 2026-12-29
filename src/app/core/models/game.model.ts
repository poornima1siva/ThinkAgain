export type GameId =
  | 'sudoku'
  | 'number-memory'
  | 'chess-puzzle'
  | 'spot-difference'
  | 'code-breaker'
  | 'wordle'
  | 'word-connections'
  | 'word-search'
  | 'numberle'
  | 'waffle'
  | 'nonogram'
  | 'rush-hour';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type MilestoneTier =
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'expert'
  | 'master';

export type GameCategory = 'all' | 'logic' | 'word' | 'memory' | 'number' | 'spatial';

export interface GameMeta {
  id: GameId;
  title: string;
  shortTitle: string;
  route: string;
  description: string;
  skillTag: string;
  category: Exclude<GameCategory, 'all'>;
  difficultyLabel: string;
  estimatedTime: string;
  accentBg: string;
  accentFg: string;
}

export interface GameAttemptResult {
  gameId: GameId;
  difficulty: Difficulty;
  won: boolean;
  timeSeconds: number;
  level?: number;
  score?: number;
  accuracyPercent?: number;
  isDaily?: boolean;
  detail?: string;
}
