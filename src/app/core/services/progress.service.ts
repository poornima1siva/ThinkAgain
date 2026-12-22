import { computed, inject, Injectable, signal } from '@angular/core';
import { Difficulty, GameAttemptResult, GameId } from '../models/game.model';
import {
  ActivityEntry,
  DifficultyStats,
  GameProgress,
  ProgressSnapshot,
} from '../models/progress.model';
import { getLocalDateKey } from '../utils/seeded-rng';
import { StorageService } from './storage.service';

const STORAGE_KEY = 'thinkagain.progress.v1';
const CURRENT_VERSION = 1;
const MAX_RECENT_ACTIVITY = 12;

const ALL_GAME_IDS: readonly GameId[] = [
  'sudoku',
  'number-memory',
  'chess-puzzle',
  'spot-difference',
  'code-breaker',
];

function createEmptyDifficultyStats(): DifficultyStats {
  return { played: 0, won: 0, bestTimeSeconds: null };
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
  };
}

function createInitialSnapshot(): ProgressSnapshot {
  return {
    version: CURRENT_VERSION,
    games: {
      sudoku: createEmptyGameProgress(),
      'number-memory': createEmptyGameProgress(),
      'chess-puzzle': createEmptyGameProgress(),
      'spot-difference': createEmptyGameProgress(),
      'code-breaker': createEmptyGameProgress(),
    },
    daily: {
      completedDates: [],
      currentStreak: 0,
      bestStreak: 0,
    },
    recentActivity: [],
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

  readonly overallAccuracy = computed(() => {
    const played = this.totalPlayed();
    if (played === 0) {
      return 0;
    }
    return Math.round((this.totalWon() / played) * 100);
  });

  readonly gamesExplored = computed(
    () => ALL_GAME_IDS.filter((id) => this.state().games[id].played > 0).length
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

  private loadSnapshot(): ProgressSnapshot {
    const saved = this.storage.getItem<Partial<ProgressSnapshot>>(STORAGE_KEY);
    if (!saved || saved.version !== CURRENT_VERSION || !saved.games) {
      return createInitialSnapshot();
    }

    const fallback = createInitialSnapshot();
    for (const id of ALL_GAME_IDS) {
      const g = saved.games[id];
      if (g) {
        fallback.games[id] = {
          ...createEmptyGameProgress(),
          ...g,
          byDifficulty: {
            easy: { ...createEmptyDifficultyStats(), ...(g.byDifficulty?.easy ?? {}) },
            medium: { ...createEmptyDifficultyStats(), ...(g.byDifficulty?.medium ?? {}) },
            hard: { ...createEmptyDifficultyStats(), ...(g.byDifficulty?.hard ?? {}) },
          },
        };
      }
    }

    if (saved.daily) {
      fallback.daily = {
        completedDates: Array.isArray(saved.daily.completedDates)
          ? saved.daily.completedDates
          : [],
        currentStreak: typeof saved.daily.currentStreak === 'number' ? saved.daily.currentStreak : 0,
        bestStreak: typeof saved.daily.bestStreak === 'number' ? saved.daily.bestStreak : 0,
      };
    }

    if (Array.isArray(saved.recentActivity)) {
      fallback.recentActivity = saved.recentActivity.slice(0, MAX_RECENT_ACTIVITY);
    }

    return fallback;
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
