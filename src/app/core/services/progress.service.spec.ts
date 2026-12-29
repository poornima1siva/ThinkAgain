import { TestBed } from '@angular/core/testing';
import { getLocalDateKey } from '../utils/seeded-rng';
import { getMilestoneTier } from '../utils/level-progression';
import { ALL_GAME_IDS, ProgressService } from './progress.service';

describe('ProgressService & Unlimited Level Progression', () => {
  beforeEach(() => {
    window.localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('starts with empty progress across all 12 games and records wins/attempts cleanly', () => {
    const service = TestBed.inject(ProgressService);
    expect(ALL_GAME_IDS).toHaveLength(12);
    expect(service.totalPlayed()).toBe(0);
    expect(service.totalWon()).toBe(0);
    expect(service.dailyStreak()).toBe(0);

    service.recordAttempt({
      gameId: 'sudoku',
      difficulty: 'easy',
      level: 1,
      won: true,
      timeSeconds: 120,
      accuracyPercent: 95,
      isDaily: true,
    });

    expect(service.totalPlayed()).toBe(1);
    expect(service.totalWon()).toBe(1);
    expect(service.gamesExplored()).toBe(1);
    expect(service.isDailyCompleted(getLocalDateKey())).toBe(true);
    expect(service.dailyStreak()).toBe(1);
    expect(service.getGameProgress('sudoku').bestTimeSeconds).toBe(120);
    expect(service.getLevelProgress('sudoku').highestUnlocked).toBe(2);
    expect(service.getLevelProgress('sudoku').completedLevels).toEqual([1]);
  });

  it('persists progress snapshot in LocalStorage and preserves v1 data non-destructively', () => {
    const v1 = {
      version: 1,
      games: {
        sudoku: {
          played: 5,
          won: 3,
          bestTimeSeconds: 95,
          bestScore: 100,
          currentStreak: 2,
          bestStreak: 2,
          totalAccuracySum: 270,
          accuracyCount: 3,
          byDifficulty: {
            easy: { played: 5, won: 3, bestTimeSeconds: 95 },
            medium: { played: 0, won: 0, bestTimeSeconds: null },
            hard: { played: 0, won: 0, bestTimeSeconds: null },
          },
        },
      },
      daily: { completedDates: [], currentStreak: 0, bestStreak: 0 },
      recentActivity: [],
    };
    window.localStorage.setItem('thinkagain.progress.v1', JSON.stringify(v1));

    const service = TestBed.inject(ProgressService);
    const sudoku = service.getGameProgress('sudoku');
    expect(sudoku.played).toBe(5);
    expect(sudoku.won).toBe(3);
    expect(sudoku.bestTimeSeconds).toBe(95);
    expect(sudoku.levels.highestUnlocked).toBe(4);
    expect(sudoku.levels.completedLevels).toEqual([1, 2, 3]);
    // Unplayed new game initializes independently at Level 1
    expect(service.getLevelProgress('wordle').highestUnlocked).toBe(1);
  });

  it('supports progression beyond 100 levels and maps milestones accurately', () => {
    const service = TestBed.inject(ProgressService);
    for (let lvl = 1; lvl <= 105; lvl++) {
      service.recordAttempt({
        gameId: 'wordle',
        difficulty: 'medium',
        level: lvl,
        won: true,
        timeSeconds: 30,
        score: 500,
      });
    }

    const levels = service.getLevelProgress('wordle');
    expect(levels.highestUnlocked).toBe(106);
    expect(levels.currentLevel).toBe(106);
    expect(levels.completedLevels).toHaveLength(105);
    expect(getMilestoneTier(1)).toBe('beginner');
    expect(getMilestoneTier(10)).toBe('beginner');
    expect(getMilestoneTier(11)).toBe('intermediate');
    expect(getMilestoneTier(25)).toBe('intermediate');
    expect(getMilestoneTier(26)).toBe('advanced');
    expect(getMilestoneTier(50)).toBe('advanced');
    expect(getMilestoneTier(51)).toBe('expert');
    expect(getMilestoneTier(100)).toBe('expert');
    expect(getMilestoneTier(101)).toBe('master');
    expect(getMilestoneTier(106)).toBe('master');
  });

  it('never reduces highestUnlocked when replaying or failing an older level', () => {
    const service = TestBed.inject(ProgressService);
    for (let lvl = 1; lvl <= 5; lvl++) {
      service.recordAttempt({
        gameId: 'rush-hour',
        difficulty: 'easy',
        level: lvl,
        won: true,
        timeSeconds: 40,
      });
    }
    expect(service.getLevelProgress('rush-hour').highestUnlocked).toBe(6);

    // Replay level 2 and lose, then replay level 2 and win
    service.recordAttempt({
      gameId: 'rush-hour',
      difficulty: 'easy',
      level: 2,
      won: false,
      timeSeconds: 60,
    });
    expect(service.getLevelProgress('rush-hour').highestUnlocked).toBe(6);
    expect(service.getLevelProgress('rush-hour').currentLevel).toBe(6);

    service.recordAttempt({
      gameId: 'rush-hour',
      difficulty: 'easy',
      level: 2,
      won: true,
      timeSeconds: 20,
    });
    expect(service.getLevelProgress('rush-hour').highestUnlocked).toBe(6);
    expect(service.getLevelProgress('rush-hour').currentLevel).toBe(6);
    expect(service.getLevelProgress('rush-hour').levelRecords[2].bestTimeSeconds).toBe(20);
    expect(service.getLevelProgress('rush-hour').levelRecords[2].attempts).toBe(3);
  });

  it('safely recovers from corrupted LocalStorage data without throwing', () => {
    window.localStorage.setItem('thinkagain.progress.v1', '{not-valid-json');
    const service = TestBed.inject(ProgressService);
    expect(service.totalPlayed()).toBe(0);
    expect(service.getLevelProgress('sudoku').highestUnlocked).toBe(1);
  });

  it('keeps level progression completely independent per game', () => {
    const service = TestBed.inject(ProgressService);
    service.recordAttempt({
      gameId: 'nonogram',
      difficulty: 'easy',
      level: 1,
      won: true,
      timeSeconds: 50,
    });
    expect(service.getLevelProgress('nonogram').highestUnlocked).toBe(2);
    expect(service.getLevelProgress('waffle').highestUnlocked).toBe(1);
    expect(service.getLevelProgress('numberle').highestUnlocked).toBe(1);
  });
});
