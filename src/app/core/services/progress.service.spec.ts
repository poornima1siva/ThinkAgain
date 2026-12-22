import { TestBed } from '@angular/core/testing';
import { getLocalDateKey } from '../utils/seeded-rng';
import { ProgressService } from './progress.service';

describe('ProgressService', () => {
  beforeEach(() => {
    window.localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('starts with empty progress and records wins/attempts cleanly', () => {
    const service = TestBed.inject(ProgressService);
    expect(service.totalPlayed()).toBe(0);
    expect(service.totalWon()).toBe(0);
    expect(service.dailyStreak()).toBe(0);

    service.recordAttempt({
      gameId: 'sudoku',
      difficulty: 'easy',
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
  });

  it('persists progress snapshot in LocalStorage across resets of service', () => {
    const service = TestBed.inject(ProgressService);
    service.recordAttempt({
      gameId: 'code-breaker',
      difficulty: 'hard',
      won: true,
      timeSeconds: 45,
      score: 5,
    });

    const raw = window.localStorage.getItem('thinkagain.progress.v1');
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw!);
    expect(parsed.version).toBe(1);
    expect(parsed.games['code-breaker'].won).toBe(1);
    expect(parsed.games['code-breaker'].byDifficulty.hard.bestTimeSeconds).toBe(45);
  });
});
