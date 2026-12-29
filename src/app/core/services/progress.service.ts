import { computed, inject, Injectable, signal } from '@angular/core';
import { Difficulty, GameAttemptResult, GameId } from '../models/game.model';
import {
  ActivityEntry,
  DifficultyStats,
  GameLevelProgress,
  GameProgress,
  LevelStats,
  ProgressSnapshot,
} from '../models/progress.model';
import { sanitizeLevel } from '../utils/level-progression';
import { getLocalDateKey } from '../utils/seeded-rng';
import { StorageService } from './storage.service';

const STORAGE_KEY = 'thinkagain.progress.v1';
const CURRENT_VERSION = 2;
const MAX_RECENT_ACTIVITY = 16;

export const ALL_GAME_IDS: readonly GameId[] = [
  'sudoku',
  'number-memory',
  'chess-puzzle',
  'spot-difference',
  'code-breaker',
  'wordle',
  'word-connections',
  'word-search',
  'numberle',
  'waffle',
  'nonogram',
  'rush-hour',
];

function createEmptyDifficultyStats(): DifficultyStats {
  return { played: 0, won: 0, bestTimeSeconds: null };
}

function createEmptyLevelProgress(): GameLevelProgress {
  return {
    currentLevel: 1,
    highestUnlocked: 1,
    completedLevels: [],
    levelRecords: {},
  };
}

function createEmptyGameProgress(): GameProgress {
  return {
    played: 0,
    won: 0,
    bestTimeSeconds: null,
    bestScore: null,
    currentStreak: 0,
    bestStreak: 0,
    totalAccuracySum: 0,
    accuracyCount: 0,
    byDifficulty: {
      easy: createEmptyDifficultyStats(),
      medium: createEmptyDifficultyStats(),
      hard: createEmptyDifficultyStats(),
    },
    levels: createEmptyLevelProgress(),
  };
}

function createInitialSnapshot(): ProgressSnapshot {
  const games = {} as Record<GameId, GameProgress>;
  for (const id of ALL_GAME_IDS) {
    games[id] = createEmptyGameProgress();
  }
  return {
    version: CURRENT_VERSION,
    games,
    daily: {
      completedDates: [],
      currentStreak: 0,
      bestStreak: 0,
    },
    recentActivity: [],
  };
}

function sanitizeFiniteNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function sanitizeNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

function sanitizeDifficultyStats(raw: Partial<DifficultyStats> | undefined): DifficultyStats {
  return {
    played: sanitizeFiniteNumber(raw?.played, 0),
    won: sanitizeFiniteNumber(raw?.won, 0),
    bestTimeSeconds: sanitizeNullableNumber(raw?.bestTimeSeconds),
  };
}

function sanitizeLevelProgress(raw: Partial<GameLevelProgress> | undefined): GameLevelProgress {
  if (!raw || typeof raw !== 'object') {
    return createEmptyLevelProgress();
  }

  const completedSet = new Set<number>();
  if (Array.isArray(raw.completedLevels)) {
    for (const item of raw.completedLevels) {
      if (typeof item === 'number' && Number.isInteger(item) && item >= 1) {
        completedSet.add(item);
      }
    }
  }

  const levelRecords: Record<number, LevelStats> = {};
  if (raw.levelRecords && typeof raw.levelRecords === 'object') {
    for (const [key, val] of Object.entries(raw.levelRecords)) {
      const lvl = Number(key);
      if (!Number.isInteger(lvl) || lvl < 1 || !val || typeof val !== 'object') continue;
      const stats = val as Partial<LevelStats>;
      const completed = Boolean(stats.completed);
      if (completed) completedSet.add(lvl);
      levelRecords[lvl] = {
        completed,
        attempts: sanitizeFiniteNumber(stats.attempts, 0),
        bestScore: sanitizeNullableNumber(stats.bestScore),
        bestTimeSeconds: sanitizeNullableNumber(stats.bestTimeSeconds),
      };
    }
  }

  const completedLevels = Array.from(completedSet).sort((a, b) => a - b);
  const maxCompleted = completedLevels.length > 0 ? completedLevels[completedLevels.length - 1] : 0;
  const highestUnlocked = Math.max(1, sanitizeLevel(raw.highestUnlocked, 1), maxCompleted + 1);
  const requestedCurrent = sanitizeLevel(raw.currentLevel, highestUnlocked);
  const currentLevel = Math.min(highestUnlocked, Math.max(1, requestedCurrent));

  return {
    currentLevel,
    highestUnlocked,
    completedLevels,
    levelRecords,
  };
}

@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly storage = inject(StorageService);
  private readonly state = signal<ProgressSnapshot>(this.loadSnapshot());

  readonly snapshot = this.state.asReadonly();

  readonly totalPlayed = computed(() =>
    ALL_GAME_IDS.reduce((sum, id) => sum + this.state().games[id].played, 0)
  );

  readonly totalWon = computed(() =>
    ALL_GAME_IDS.reduce((sum, id) => sum + this.state().games[id].won, 0)
  );

  readonly totalLevelsCompleted = computed(() =>
    ALL_GAME_IDS.reduce((sum, id) => sum + this.state().games[id].levels.completedLevels.length, 0)
  );

  readonly overallAccuracy = computed(() => {
    const played = this.totalPlayed();
    if (played === 0) {
      return 0;
    }
    return Math.round((this.totalWon() / played) * 100);
  });

  readonly gamesExplored = computed(
    () =>
      ALL_GAME_IDS.filter(
        (id) =>
          this.state().games[id].played > 0 ||
          this.state().games[id].levels.completedLevels.length > 0
      ).length
  );

  readonly dailyStreak = computed(() => {
    const dates = this.state().daily.completedDates;
    if (dates.length === 0) {
      return 0;
    }
    return this.computeActiveDailyStreak(dates);
  });

  readonly recentActivity = computed(() => this.state().recentActivity);

  getGameProgress(id: GameId): GameProgress {
    return this.state().games[id];
  }

  getLevelProgress(id: GameId): GameLevelProgress {
    return this.state().games[id].levels;
  }

  getResumeLevel(id: GameId): number {
    const levels = this.state().games[id].levels;
    return Math.max(1, levels.highestUnlocked);
  }

  setCurrentLevel(id: GameId, level: number): void {
    const current = this.state();
    const game = current.games[id];
    const safeTarget = Math.min(game.levels.highestUnlocked, Math.max(1, sanitizeLevel(level)));
    if (safeTarget === game.levels.currentLevel) return;

    const nextSnapshot: ProgressSnapshot = {
      ...current,
      games: {
        ...current.games,
        [id]: {
          ...game,
          levels: {
            ...game.levels,
            currentLevel: safeTarget,
          },
        },
      },
    };
    this.state.set(nextSnapshot);
    this.storage.setItem(STORAGE_KEY, nextSnapshot);
  }

  getGameAverageAccuracy(id: GameId): number | null {
    const game = this.state().games[id];
    if (game.accuracyCount > 0) {
      return Math.round(game.totalAccuracySum / game.accuracyCount);
    }
    if (game.played > 0) {
      return Math.round((game.won / game.played) * 100);
    }
    return null;
  }

  isDailyCompleted(dateKey: string = getLocalDateKey()): boolean {
    return this.state().daily.completedDates.includes(dateKey);
  }

  recordAttempt(result: GameAttemptResult): void {
    const current = this.state();
    const game = current.games[result.gameId];
    const diffStats = game.byDifficulty[result.difficulty];

    const updatedDiffStats: DifficultyStats = {
      played: diffStats.played + 1,
      won: diffStats.won + (result.won ? 1 : 0),
      bestTimeSeconds:
        result.won &&
        (diffStats.bestTimeSeconds === null || result.timeSeconds < diffStats.bestTimeSeconds)
          ? result.timeSeconds
          : diffStats.bestTimeSeconds,
    };

    const updatedLevels = this.updateLevelProgress(game.levels, result);
    const nextStreak = result.won ? game.currentStreak + 1 : 0;

    const updatedGame: GameProgress = {
      played: game.played + 1,
      won: game.won + (result.won ? 1 : 0),
      bestTimeSeconds:
        result.won &&
        (game.bestTimeSeconds === null || result.timeSeconds < game.bestTimeSeconds)
          ? result.timeSeconds
          : game.bestTimeSeconds,
      bestScore:
        result.score !== undefined && (game.bestScore === null || result.score > game.bestScore)
          ? result.score
          : game.bestScore,
      currentStreak: nextStreak,
      bestStreak: Math.max(game.bestStreak, nextStreak),
      totalAccuracySum:
        result.accuracyPercent !== undefined
          ? game.totalAccuracySum + result.accuracyPercent
          : game.totalAccuracySum,
      accuracyCount:
        result.accuracyPercent !== undefined ? game.accuracyCount + 1 : game.accuracyCount,
      byDifficulty: {
        ...game.byDifficulty,
        [result.difficulty]: updatedDiffStats,
      },
      levels: updatedLevels,
    };

    let updatedDaily = current.daily;
    if (result.isDaily && result.won) {
      const todayKey = getLocalDateKey();
      const completedSet = new Set(current.daily.completedDates);
      completedSet.add(todayKey);
      const completedDates = Array.from(completedSet).sort();
      const currentStreak = this.computeActiveDailyStreak(completedDates);
      updatedDaily = {
        completedDates,
        currentStreak,
        bestStreak: Math.max(current.daily.bestStreak, currentStreak),
      };
    }

    const entry: ActivityEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      gameId: result.gameId,
      difficulty: result.difficulty,
      level: result.level !== undefined ? sanitizeLevel(result.level) : undefined,
      won: result.won,
      timeSeconds: result.timeSeconds,
      score: result.score,
      accuracyPercent: result.accuracyPercent,
      isDaily: Boolean(result.isDaily),
      timestamp: Date.now(),
    };

    const nextSnapshot: ProgressSnapshot = {
      ...current,
      games: {
        ...current.games,
        [result.gameId]: updatedGame,
      },
      daily: updatedDaily,
      recentActivity: [entry, ...current.recentActivity].slice(0, MAX_RECENT_ACTIVITY),
    };

    this.state.set(nextSnapshot);
    this.storage.setItem(STORAGE_KEY, nextSnapshot);
  }

  resetAll(): void {
    const empty = createInitialSnapshot();
    this.state.set(empty);
    this.storage.setItem(STORAGE_KEY, empty);
  }

  private updateLevelProgress(
    existing: GameLevelProgress,
    result: GameAttemptResult
  ): GameLevelProgress {
    if (result.level === undefined) {
      return existing;
    }

    const lvl = sanitizeLevel(result.level);
    const prevRecord: LevelStats = existing.levelRecords[lvl] ?? {
      completed: false,
      attempts: 0,
      bestScore: null,
      bestTimeSeconds: null,
    };

    const nextRecord: LevelStats = {
      completed: prevRecord.completed || result.won,
      attempts: prevRecord.attempts + 1,
      bestScore:
        result.score !== undefined &&
        (prevRecord.bestScore === null || result.score > prevRecord.bestScore)
          ? result.score
          : prevRecord.bestScore,
      bestTimeSeconds:
        result.won &&
        (prevRecord.bestTimeSeconds === null || result.timeSeconds < prevRecord.bestTimeSeconds)
          ? result.timeSeconds
          : prevRecord.bestTimeSeconds,
    };

    const completedSet = new Set(existing.completedLevels);
    if (result.won) {
      completedSet.add(lvl);
    }
    const completedLevels = Array.from(completedSet).sort((a, b) => a - b);

    // Monotonic unlock: replaying an older level never lowers highestUnlocked or resets to 1
    const highestUnlocked = result.won
      ? Math.max(existing.highestUnlocked, lvl + 1)
      : existing.highestUnlocked;

    const currentLevel = result.won
      ? Math.max(existing.currentLevel, lvl + 1)
      : Math.min(highestUnlocked, Math.max(existing.currentLevel, lvl));

    return {
      currentLevel,
      highestUnlocked,
      completedLevels,
      levelRecords: {
        ...existing.levelRecords,
        [lvl]: nextRecord,
      },
    };
  }

  private loadSnapshot(): ProgressSnapshot {
    const saved = this.storage.getItem<Partial<ProgressSnapshot>>(STORAGE_KEY);
    if (
      !saved ||
      typeof saved !== 'object' ||
      (saved.version !== 1 && saved.version !== CURRENT_VERSION) ||
      !saved.games ||
      typeof saved.games !== 'object'
    ) {
      return createInitialSnapshot();
    }

    const fallback = createInitialSnapshot();
    for (const id of ALL_GAME_IDS) {
      const g = saved.games[id];
      if (!g || typeof g !== 'object') continue;

      const levels =
        saved.version === 1
          ? this.migrateV1Levels(g)
          : sanitizeLevelProgress(g.levels);

      fallback.games[id] = {
        played: sanitizeFiniteNumber(g.played, 0),
        won: sanitizeFiniteNumber(g.won, 0),
        bestTimeSeconds: sanitizeNullableNumber(g.bestTimeSeconds),
        bestScore: sanitizeNullableNumber(g.bestScore),
        currentStreak: sanitizeFiniteNumber(g.currentStreak, 0),
        bestStreak: sanitizeFiniteNumber(g.bestStreak, 0),
        totalAccuracySum: sanitizeFiniteNumber(g.totalAccuracySum, 0),
        accuracyCount: sanitizeFiniteNumber(g.accuracyCount, 0),
        byDifficulty: {
          easy: sanitizeDifficultyStats(g.byDifficulty?.easy),
          medium: sanitizeDifficultyStats(g.byDifficulty?.medium),
          hard: sanitizeDifficultyStats(g.byDifficulty?.hard),
        },
        levels,
      };
    }

    if (saved.daily && typeof saved.daily === 'object') {
      fallback.daily = {
        completedDates: Array.isArray(saved.daily.completedDates)
          ? saved.daily.completedDates.filter((d): d is string => typeof d === 'string')
          : [],
        currentStreak: sanitizeFiniteNumber(saved.daily.currentStreak, 0),
        bestStreak: sanitizeFiniteNumber(saved.daily.bestStreak, 0),
      };
    }

    if (Array.isArray(saved.recentActivity)) {
      fallback.recentActivity = saved.recentActivity
        .filter((e): e is ActivityEntry => Boolean(e && typeof e === 'object' && e.gameId))
        .slice(0, MAX_RECENT_ACTIVITY);
    }

    if (saved.version === 1) {
      // Persist non-destructive upgrade immediately so existing v1 progress is preserved safely
      this.storage.setItem(STORAGE_KEY, fallback);
    }

    return fallback;
  }

  private migrateV1Levels(raw: Partial<GameProgress>): GameLevelProgress {
    const won = sanitizeFiniteNumber(raw.won, 0);
    if (won <= 0) {
      return createEmptyLevelProgress();
    }
    const unlocked = won + 1;
    return {
      currentLevel: unlocked,
      highestUnlocked: unlocked,
      completedLevels: Array.from({ length: won }, (_, i) => i + 1),
      levelRecords: {},
    };
  }

  private computeActiveDailyStreak(completedDates: string[]): number {
    const set = new Set(completedDates);
    const today = new Date();
    const todayKey = getLocalDateKey(today);

    const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (!set.has(todayKey)) {
      cursor.setDate(cursor.getDate() - 1);
      if (!set.has(getLocalDateKey(cursor))) {
        return 0;
      }
    }

    let streak = 0;
    while (set.has(getLocalDateKey(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }
}
