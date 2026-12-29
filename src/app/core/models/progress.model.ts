import { Difficulty, GameId } from './game.model';

export interface DifficultyStats {
  played: number;
  won: number;
  bestTimeSeconds: number | null;
}

export interface LevelStats {
  completed: boolean;
  attempts: number;
  bestScore: number | null;
  bestTimeSeconds: number | null;
}

export interface GameLevelProgress {
  currentLevel: number;
  highestUnlocked: number;
  completedLevels: number[];
  levelRecords: Record<number, LevelStats>;
}

export interface GameProgress {
  played: number;
  won: number;
  bestTimeSeconds: number | null;
  bestScore: number | null;
  currentStreak: number;
  bestStreak: number;
  totalAccuracySum: number;
  accuracyCount: number;
  byDifficulty: Record<Difficulty, DifficultyStats>;
  levels: GameLevelProgress;
}

export interface ActivityEntry {
  id: string;
  gameId: GameId;
  difficulty: Difficulty;
  level?: number;
  won: boolean;
  timeSeconds: number;
  score?: number;
  accuracyPercent?: number;
  isDaily: boolean;
  timestamp: number;
}

export interface DailyProgress {
  completedDates: string[];
  currentStreak: number;
  bestStreak: number;
}

export interface ProgressSnapshot {
  version: number;
  games: Record<GameId, GameProgress>;
  daily: DailyProgress;
  recentActivity: ActivityEntry[];
}
