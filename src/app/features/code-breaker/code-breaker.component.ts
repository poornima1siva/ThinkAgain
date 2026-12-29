import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Difficulty } from '../../core/models/game.model';
import { DailyChallengeService } from '../../core/services/daily-challenge.service';
import { ProgressService } from '../../core/services/progress.service';
import { formatDuration } from '../../core/utils/seeded-rng';
import { DifficultySelector } from '../../shared/components/difficulty-selector/difficulty-selector.component';
import { GameShell } from '../../shared/components/game-shell/game-shell.component';
import { Icon } from '../../shared/components/icon/icon.component';
import { LevelBar } from '../../shared/components/level-bar/level-bar.component';
import {
  ResultBanner,
  ResultStat,
} from '../../shared/components/result-banner/result-banner.component';
import { getLevelDifficulty, getLevelSeed } from '../../core/utils/level-progression';
import { evaluateGuess, generateSecretCode } from './code-breaker.logic';
import {
  CODE_BREAKER_CONFIG,
  CODE_COLORS,
  CodeColor,
  CodeColorId,
  GuessRecord,
} from './code-breaker.model';

type BreakerStatus = 'playing' | 'won' | 'lost';

@Component({
  selector: 'app-code-breaker',
  standalone: true,
  imports: [GameShell, DifficultySelector, LevelBar, ResultBanner, Icon],
  templateUrl: './code-breaker.component.html',
  styleUrl: './code-breaker.component.scss',
})
export class CodeBreaker implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly progress = inject(ProgressService);
  private readonly dailyService = inject(DailyChallengeService);

  private timerHandle: ReturnType<typeof setInterval> | null = null;
  private secretCode: CodeColorId[] = [];

  protected readonly colors = CODE_COLORS;
  protected readonly difficulty = signal<Difficulty>('easy');
  protected readonly currentLevel = signal(1);
  protected readonly isDaily = signal(false);
  protected readonly status = signal<BreakerStatus>('playing');
  protected readonly history = signal<GuessRecord[]>([]);
  protected readonly currentGuess = signal<(CodeColorId | null)[]>([null, null, null, null]);
  protected readonly activeSlot = signal<number>(0);
  protected readonly elapsedSeconds = signal(0);
  protected readonly revealedSecret = signal<CodeColorId[]>([]);

  protected readonly config = computed(() => CODE_BREAKER_CONFIG[this.difficulty()]);
  protected readonly timerLabel = computed(() => formatDuration(this.elapsedSeconds()));
  protected readonly attemptsUsed = computed(() => this.history().length);
  protected readonly attemptsRemaining = computed(
    () => this.config().maxAttempts - this.history().length
  );

  protected readonly canSubmit = computed(
    () =>
      this.status() === 'playing' &&
      this.currentGuess().every((slot) => slot !== null)
  );

  protected readonly emptyRows = computed(() => {
    const remaining = Math.max(0, this.config().maxAttempts - this.history().length - (this.status() === 'playing' ? 1 : 0));
    const visible = Math.min(remaining, 2);
    return Array.from({ length: visible }, (_, i) => this.history().length + 2 + i);
  });

  protected readonly slotIndices = [0, 1, 2, 3] as const;

  protected readonly resultStats = computed<ResultStat[]>(() => [
    { label: 'Level', value: String(this.currentLevel()) },
    { label: 'Attempts', value: `${this.attemptsUsed()} / ${this.config().maxAttempts}` },
    { label: 'Time', value: this.timerLabel() },
    { label: 'Mode', value: this.config().allowDuplicates ? 'Duplicates' : 'Unique' },
  ]);

  ngOnInit(): void {
    const resumeLevel = this.progress.getResumeLevel('code-breaker');
    this.currentLevel.set(resumeLevel);
    const params = this.route.snapshot.queryParamMap;
    const requestedDiff = params.get('difficulty') as Difficulty | null;

    if (params.get('daily') === '1') {
      const today = this.dailyService.today();
      if (today.game.id === 'code-breaker') {
        this.isDaily.set(true);
        this.difficulty.set(today.difficulty);
        this.startNewGame(today.difficulty, today.seed);
        return;
      }
    }

    const diff =
      requestedDiff === 'easy' || requestedDiff === 'medium' || requestedDiff === 'hard'
        ? requestedDiff
        : getLevelDifficulty(resumeLevel);
    this.difficulty.set(diff);
    this.startNewGame(diff, getLevelSeed('code-breaker', resumeLevel));
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  protected onLevelChange(level: number): void {
    this.isDaily.set(false);
    this.currentLevel.set(level);
    const diff = getLevelDifficulty(level);
    this.difficulty.set(diff);
    this.startNewGame(diff, getLevelSeed('code-breaker', level));
  }

  protected goToNextLevel(): void {
    this.onLevelChange(this.currentLevel() + 1);
  }

  protected changeDifficulty(diff: Difficulty): void {
    this.isDaily.set(false);
    this.difficulty.set(diff);
    this.startNewGame(diff);
  }

  protected restartGame(): void {
    this.isDaily.set(false);
    this.startNewGame(this.difficulty(), getLevelSeed('code-breaker', this.currentLevel()));
  }

  protected colorById(id: CodeColorId): CodeColor {
    return CODE_COLORS.find((c) => c.id === id) ?? CODE_COLORS[0];
  }

  protected isColorDisabled(id: CodeColorId): boolean {
    if (this.status() !== 'playing') return true;
    if (this.config().allowDuplicates) return false;
    const active = this.activeSlot();
    return this.currentGuess().some((c, idx) => idx !== active && c === id);
  }

  protected selectSlot(index: number): void {
    if (this.status() !== 'playing') return;
    this.activeSlot.set(index);
  }

  protected pickColor(id: CodeColorId): void {
    if (this.status() !== 'playing' || this.isColorDisabled(id)) return;

    const guess = [...this.currentGuess()];
    const slot = this.activeSlot();
    guess[slot] = id;
    this.currentGuess.set(guess);

    // Advance to the next empty slot cleanly
    const nextEmpty = guess.findIndex((val, idx) => val === null && idx > slot);
    if (nextEmpty !== -1) {
      this.activeSlot.set(nextEmpty);
    } else {
      const firstEmpty = guess.indexOf(null);
      if (firstEmpty !== -1) {
        this.activeSlot.set(firstEmpty);
      } else {
        this.activeSlot.set(Math.min(3, slot + 1));
      }
    }
  }

  protected backspace(): void {
    if (this.status() !== 'playing') return;
    const guess = [...this.currentGuess()];
    const slot = this.activeSlot();
    if (guess[slot] !== null) {
      guess[slot] = null;
      this.currentGuess.set(guess);
      return;
    }
    const prev = Math.max(0, slot - 1);
    guess[prev] = null;
    this.currentGuess.set(guess);
    this.activeSlot.set(prev);
  }

  protected clearGuess(): void {
    if (this.status() !== 'playing') return;
    this.currentGuess.set([null, null, null, null]);
    this.activeSlot.set(0);
  }

  protected submitGuess(): void {
    if (!this.canSubmit()) return;
    const colors = this.currentGuess() as CodeColorId[];
    const clue = evaluateGuess(this.secretCode, colors);
    const nextRecord: GuessRecord = {
      attemptNumber: this.history().length + 1,
      colors: [...colors],
      clue,
    };

    const updatedHistory = [...this.history(), nextRecord];
    this.history.set(updatedHistory);
    this.currentGuess.set([null, null, null, null]);
    this.activeSlot.set(0);

    if (clue.exact === this.config().codeLength) {
      this.finishGame('won');
    } else if (updatedHistory.length >= this.config().maxAttempts) {
      this.finishGame('lost');
    }
  }

  protected pegStates(clue: { exact: number; misplaced: number }): ('exact' | 'misplaced' | 'empty')[] {
    const out: ('exact' | 'misplaced' | 'empty')[] = [];
    for (let i = 0; i < clue.exact; i++) out.push('exact');
    for (let i = 0; i < clue.misplaced; i++) out.push('misplaced');
    while (out.length < 4) out.push('empty');
    return out;
  }

  private finishGame(outcome: 'won' | 'lost'): void {
    this.status.set(outcome);
    this.revealedSecret.set([...this.secretCode]);
    this.stopTimer();

    const accuracy =
      outcome === 'won'
        ? Math.max(
            20,
            Math.round(((this.config().maxAttempts - this.attemptsUsed() + 1) / this.config().maxAttempts) * 100)
          )
        : 0;

    this.progress.recordAttempt({
      gameId: 'code-breaker',
      difficulty: this.difficulty(),
      level: this.isDaily() ? undefined : this.currentLevel(),
      won: outcome === 'won',
      timeSeconds: this.elapsedSeconds(),
      score: outcome === 'won' ? (this.config().maxAttempts - this.attemptsUsed() + 1) * 100 : 0,
      accuracyPercent: accuracy,
      isDaily: this.isDaily(),
    });
  }

  private startNewGame(diff: Difficulty, seed?: string): void {
    this.stopTimer();
    const cfg = CODE_BREAKER_CONFIG[diff];
    this.secretCode = generateSecretCode(cfg.codeLength, cfg.allowDuplicates, seed);
    this.status.set('playing');
    this.history.set([]);
    this.currentGuess.set([null, null, null, null]);
    this.activeSlot.set(0);
    this.revealedSecret.set([]);
    this.elapsedSeconds.set(0);

    this.timerHandle = setInterval(() => {
      this.elapsedSeconds.update((s) => s + 1);
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timerHandle !== null) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
  }
}
