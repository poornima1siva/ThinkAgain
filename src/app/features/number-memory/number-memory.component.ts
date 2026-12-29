import {
  Component,
  computed,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  signal,
  ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Difficulty } from '../../core/models/game.model';
import { DailyChallengeService } from '../../core/services/daily-challenge.service';
import { ProgressService } from '../../core/services/progress.service';
import { DifficultySelector } from '../../shared/components/difficulty-selector/difficulty-selector.component';
import { GameShell } from '../../shared/components/game-shell/game-shell.component';
import { Icon } from '../../shared/components/icon/icon.component';
import { LevelBar } from '../../shared/components/level-bar/level-bar.component';
import {
  ResultBanner,
  ResultStat,
} from '../../shared/components/result-banner/result-banner.component';
import { getLevelDifficulty, getLevelSeed } from '../../core/utils/level-progression';
import {
  evaluateMemoryAnswer,
  generateNumberSequence,
  sanitizeDigitInput,
} from './number-memory.logic';
import { MEMORY_CONFIG, MemoryEvaluation, MemoryPhase } from './number-memory.model';

@Component({
  selector: 'app-number-memory',
  standalone: true,
  imports: [FormsModule, GameShell, DifficultySelector, LevelBar, ResultBanner, Icon],
  templateUrl: './number-memory.component.html',
  styleUrl: './number-memory.component.scss',
})
export class NumberMemory implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly progress = inject(ProgressService);
  private readonly dailyService = inject(DailyChallengeService);

  @ViewChild('answerInput') private answerInput?: ElementRef<HTMLInputElement>;

  private countdownInterval: ReturnType<typeof setInterval> | null = null;
  private recallStartMs = 0;
  private dailySeed: string | undefined;

  protected readonly difficulty = signal<Difficulty>('easy');
  protected readonly currentLevel = signal(1);
  protected readonly isDaily = signal(false);
  protected readonly phase = signal<MemoryPhase>('ready');
  protected readonly round = signal(1);
  protected readonly streak = signal(0);
  protected readonly attempts = signal(0);
  protected readonly exactHits = signal(0);

  protected readonly currentTarget = signal('');
  protected readonly userAnswer = signal('');
  protected readonly remainingMs = signal(5000);
  protected readonly lastRecallMs = signal(0);
  protected readonly evaluation = signal<MemoryEvaluation | null>(null);

  protected readonly config = computed(() => MEMORY_CONFIG[this.difficulty()]);
  protected readonly digitLength = computed(() => {
    const lvl = this.currentLevel();
    // Smooth progression across milestones: 5 digits (1-10) up to 11+ (Master 101+)
    const levelBase = Math.min(12, 5 + Math.floor((lvl - 1) / 10));
    return Math.max(this.config().baseDigits, levelBase) + (this.round() - 1);
  });
  protected readonly memorizeSeconds = computed(() => {
    const lvl = this.currentLevel();
    return lvl > 50 ? 4.5 : this.config().memorizeSeconds;
  });
  protected readonly remainingSecondsDisplay = computed(() =>
    Math.ceil(this.remainingMs() / 1000)
  );
  protected readonly countdownPercent = computed(() => {
    const total = this.memorizeSeconds() * 1000;
    return Math.max(0, Math.min(100, (this.remainingMs() / total) * 100));
  });

  protected readonly sessionAccuracy = computed(() => {
    const total = this.attempts();
    if (total === 0) return 0;
    return Math.round((this.exactHits() / total) * 100);
  });

  protected readonly formattedRecallTime = computed(
    () => `${(this.lastRecallMs() / 1000).toFixed(2)}s`
  );

  protected readonly resultStats = computed<ResultStat[]>(() => {
    const evalRes = this.evaluation();
    if (!evalRes) return [];
    return [
      { label: 'Level', value: String(this.currentLevel()) },
      { label: 'Recall Time', value: this.formattedRecallTime() },
      { label: 'Digits Right', value: `${evalRes.correctDigits}/${evalRes.totalDigits}` },
      { label: 'Session Accuracy', value: `${this.sessionAccuracy()}%` },
    ];
  });

  ngOnInit(): void {
    const resumeLevel = this.progress.getResumeLevel('number-memory');
    this.currentLevel.set(resumeLevel);
    const params = this.route.snapshot.queryParamMap;
    const requestedDiff = params.get('difficulty') as Difficulty | null;
    if (params.get('daily') === '1') {
      const today = this.dailyService.today();
      if (today.game.id === 'number-memory') {
        this.isDaily.set(true);
        this.difficulty.set(today.difficulty);
        this.dailySeed = today.seed;
        return;
      }
    }
    if (requestedDiff === 'easy' || requestedDiff === 'medium' || requestedDiff === 'hard') {
      this.difficulty.set(requestedDiff);
    } else {
      this.difficulty.set(getLevelDifficulty(resumeLevel));
    }
  }

  ngOnDestroy(): void {
    this.clearCountdown();
  }

  protected onLevelChange(level: number): void {
    this.isDaily.set(false);
    this.dailySeed = undefined;
    this.currentLevel.set(level);
    this.difficulty.set(getLevelDifficulty(level));
    this.resetRun();
  }

  protected changeDifficulty(diff: Difficulty): void {
    this.isDaily.set(false);
    this.dailySeed = undefined;
    this.difficulty.set(diff);
    this.resetRun();
  }

  protected resetRun(): void {
    this.clearCountdown();
    this.round.set(1);
    this.streak.set(0);
    this.attempts.set(0);
    this.exactHits.set(0);
    this.currentTarget.set('');
    this.userAnswer.set('');
    this.evaluation.set(null);
    this.phase.set('ready');
  }

  protected startRound(): void {
    this.clearCountdown();
    const seed =
      this.isDaily() && this.dailySeed && this.round() === 1
        ? `${this.dailySeed}-r${this.round()}`
        : `${getLevelSeed('number-memory', this.currentLevel())}-r${this.round()}`;
    const nextNumber = generateNumberSequence(this.digitLength(), seed);
    const totalMs = this.memorizeSeconds() * 1000;

    this.currentTarget.set(nextNumber);
    this.userAnswer.set('');
    this.evaluation.set(null);
    this.remainingMs.set(totalMs);
    this.phase.set('memorize');

    const startedAt = Date.now();
    this.countdownInterval = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const left = Math.max(0, totalMs - elapsed);
      this.remainingMs.set(left);
      if (left <= 0) {
        this.enterRecallPhase();
      }
    }, 40);
  }

  protected onAnswerChange(value: string): void {
    this.userAnswer.set(sanitizeDigitInput(value));
  }

  protected submitAnswer(): void {
    if (this.phase() !== 'recall') return;
    const answer = this.userAnswer().trim();
    if (!answer) return;

    const elapsedMs = Math.max(100, Date.now() - this.recallStartMs);
    this.lastRecallMs.set(elapsedMs);

    const target = this.currentTarget();
    const result = evaluateMemoryAnswer(target, answer);
    this.evaluation.set(result);

    const playedLevel = this.currentLevel();
    this.attempts.update((a) => a + 1);
    if (result.isExact) {
      this.exactHits.update((h) => h + 1);
      this.streak.update((s) => s + 1);
    } else {
      this.streak.set(0);
    }

    this.phase.set('result');

    this.progress.recordAttempt({
      gameId: 'number-memory',
      difficulty: this.difficulty(),
      level: this.isDaily() ? undefined : playedLevel,
      won: result.isExact,
      timeSeconds: Number((elapsedMs / 1000).toFixed(2)),
      score: result.isExact ? this.digitLength() * 100 : result.correctDigits * 25,
      accuracyPercent: result.digitAccuracy,
      isDaily: this.isDaily() && result.isExact,
    });
  }

  protected nextRound(): void {
    if (this.evaluation()?.isExact) {
      this.currentLevel.update((l) => l + 1);
      this.difficulty.set(getLevelDifficulty(this.currentLevel()));
      this.round.set(1);
    }
    this.startRound();
  }

  private enterRecallPhase(): void {
    this.clearCountdown();
    this.phase.set('recall');
    this.recallStartMs = Date.now();
    setTimeout(() => {
      this.answerInput?.nativeElement.focus();
    }, 0);
  }

  private clearCountdown(): void {
    if (this.countdownInterval !== null) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }
  }
}
