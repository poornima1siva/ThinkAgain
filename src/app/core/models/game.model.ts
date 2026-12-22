export type GameId =
  | 'sudoku'
  | 'number-memory'
  | 'chess-puzzle'
  | 'spot-difference'
  | 'code-breaker';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface GameMeta {
  id: GameId;
  title: string;
  shortTitle: string;
  route: string;
  description: string;
  skillTag: string;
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
  score?: number;
  accuracyPercent?: number;
  isDaily?: boolean;
  detail?: string;
}
