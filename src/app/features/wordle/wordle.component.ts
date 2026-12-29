import {
  Component,
  computed,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { ProgressService } from '../../core/services/progress.service';
import { getLevelDifficulty } from '../../core/utils/level-progression';
import { formatDuration } from '../../core/utils/seeded-rng';
import { GameShell } from '../../shared/components/game-shell/game-shell.component';
import { LevelBar } from '../../shared/components/level-bar/level-bar.component';
import {
  ResultBanner,
  ResultStat,
} from '../../shared/components/result-banner/result-banner.component';
import {
  EvaluatedTile,
  evaluateWordleGuess,
  getWordleMaxGuesses,
  LetterState,
  pickWordleTarget,
} from './wordle.logic';

type WordleStatus = 'playing' | 'won' | 'lost';

const KEYBOARD_ROWS: readonly (readonly string[])[] = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL'],
];

@Component({
  selector: 'app-wordle',
  standalone: true,
  imports: [GameShell, LevelBar, ResultBanner],
  template: `
    <app-game-shell
      title="Wordle"
      subtitle="Deduce the secret 5-letter word from letter-by-letter feedback."
      icon="wordle"
      accentBg="var(--tint-wordle-bg)"
      accentFg="var(--tint-wordle-fg)"
      [timerLabel]="timerLabel()"
      restartLabel="Retry"
      (restart)="startLevel(currentLevel())"
    >
      <ng-container toolbar>
        <app-level-bar
          gameId="wordle"
          [currentLevel]="currentLevel()"
          (levelChange)="onLevelChange($event)"
        />
        <span class="pill">
          Tries: <strong class="mono-num">{{ guesses().length }} / {{ maxGuesses() }}</strong>
        </span>
      </ng-container>

      <div class="wordle-wrap">
        <div class="grid" role="grid" aria-label="Wordle board">
          @for (row of boardRows(); track $index) {
            <div class="row" role="row">
              @for (tile of row; track $index) {
                <span
                  class="tile mono-num"
                  [class.correct]="tile.state === 'correct'"
                  [class.present]="tile.state === 'present'"
                  [class.absent]="tile.state === 'absent'"
                  [class.tbd]="tile.state === 'tbd'"
                >
                  {{ tile.letter }}
                </span>
              }
            </div>
          }
        </div>

        @if (message()) {
          <div class="toast" role="status">{{ message() }}</div>
        }

        <div class="keyboard" aria-label="On-screen keyboard">
          @for (row of keyboardRows; track $index) {
            <div class="kb-row">
              @for (key of row; track key) {
                <button
                  type="button"
                  class="key"
                  [class.wide]="key.length > 1"
                  [class.correct]="keyState(key) === 'correct'"
                  [class.present]="keyState(key) === 'present'"
                  [class.absent]="keyState(key) === 'absent'"
                  (click)="onKey(key)"
                >
                  {{ key === 'DEL' ? '⌫' : key }}
                </button>
              }
            </div>
          }
        </div>

        @if (status() !== 'playing') {
          <app-result-banner
            [tone]="status() === 'won' ? 'success' : 'error'"
            [title]="status() === 'won' ? 'Level ' + currentLevel() + ' solved!' : 'Out of guesses'"
            [message]="status() === 'won'
              ? 'You found ' + targetWord() + ' in ' + guesses().length + ' tries and unlocked Level ' + (currentLevel() + 1) + '.'
              : 'The word was ' + targetWord() + '. Retry this level to crack it.'"
            [stats]="resultStats()"
            [primaryLabel]="status() === 'won' ? 'Next Level (Lv. ' + (currentLevel() + 1) + ')' : 'Retry Level'"
            (primaryAction)="status() === 'won' ? onLevelChange(currentLevel() + 1) : startLevel(currentLevel())"
          />
        }
      </div>
    </app-game-shell>
  `,
  styles: `
    .pill { font-size: .82rem; color: var(--ink-secondary); background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-sm); padding: .36rem .74rem; strong { color: var(--ink-primary); } }
    .wordle-wrap { max-width: 520px; margin-inline: auto; display: flex; flex-direction: column; align-items: center; gap: var(--space-4); }
    .grid { display: flex; flex-direction: column; gap: 6px; }
    .row { display: grid; grid-template-columns: repeat(5, 56px); gap: 6px; @media (max-width: 420px) { grid-template-columns: repeat(5, 50px); } }
    .tile { height: 56px; @media (max-width: 420px) { height: 50px; } border-radius: 10px; border: 2px solid var(--border-default); background: var(--bg-surface); display: grid; place-items: center; font-size: 1.55rem; font-weight: 700; color: var(--ink-primary); transition: transform 120ms ease, background-color 180ms ease, border-color 180ms ease; }
    .tile.tbd { border-color: var(--tint-wordle-fg); transform: scale(1.03); }
    .tile.correct { background: #16a34a; border-color: #22c55e; color: #fff; }
    .tile.present { background: #d97706; border-color: #f59e0b; color: #fff; }
    .tile.absent { background: #262d3d; border-color: #353e52; color: #cbd5e1; }
    .toast { font-size: .84rem; font-weight: 600; color: var(--tint-wordle-fg); background: var(--tint-wordle-bg); border: 1px solid rgba(74,222,128,.3); padding: .32rem .8rem; border-radius: var(--radius-pill); }
    .keyboard { width: 100%; display: flex; flex-direction: column; gap: 6px; }
    .kb-row { display: flex; justify-content: center; gap: 5px; }
    .key { min-width: 32px; flex: 1; max-width: 44px; height: 46px; border-radius: 8px; border: 1px solid var(--border-default); background: var(--bg-elevated); color: var(--ink-primary); font-family: var(--font-display); font-size: .82rem; font-weight: 700; &.wide { max-width: 68px; font-size: .74rem; } &:hover { background: var(--bg-hover); } &.correct { background: #16a34a; border-color: #22c55e; color: #fff; } &.present { background: #d97706; border-color: #f59e0b; color: #fff; } &.absent { background: #1a1f2b; color: var(--ink-muted); border-color: var(--border-light); } }
    app-result-banner { width: 100%; }
  `,
})
export class Wordle implements OnInit, OnDestroy {
  private readonly progress = inject(ProgressService);
  private timerHandle: ReturnType<typeof setInterval> | null = null;

  protected readonly keyboardRows = KEYBOARD_ROWS;
  protected readonly currentLevel = signal(1);
  protected readonly targetWord = signal('');
  protected readonly maxGuesses = signal(6);
  protected readonly guesses = signal<EvaluatedTile[][]>([]);
  protected readonly currentInput = signal('');
  protected readonly status = signal<WordleStatus>('playing');
  protected readonly message = signal('');
  protected readonly elapsedSeconds = signal(0);

  protected readonly timerLabel = computed(() => formatDuration(this.elapsedSeconds()));

  protected readonly boardRows = computed<EvaluatedTile[][]>(() => {
    const rows: EvaluatedTile[][] = [...this.guesses()];
    if (this.status() === 'playing' && rows.length < this.maxGuesses()) {
      const input = this.currentInput();
      rows.push(
        Array.from({ length: 5 }, (_, i) => ({
          letter: input[i] ?? '',
          state: input[i] ? 'tbd' : 'empty',
        }))
      );
    }
    while (rows.length < this.maxGuesses()) {
      rows.push(Array.from({ length: 5 }, () => ({ letter: '', state: 'empty' })));
    }
    return rows;
  });

  protected readonly keyStates = computed(() => {
    const rank: Record<LetterState, number> = { empty: 0, tbd: 0, absent: 1, present: 2, correct: 3 };
    const map = new Map<string, LetterState>();
    for (const row of this.guesses()) {
      for (const tile of row) {
        const prev = map.get(tile.letter) ?? 'empty';
        if (rank[tile.state] > rank[prev]) {
          map.set(tile.letter, tile.state);
        }
      }
    }
    return map;
  });

  protected readonly resultStats = computed<ResultStat[]>(() => [
    { label: 'Level', value: String(this.currentLevel()) },
    { label: 'Guesses', value: `${this.guesses().length}/${this.maxGuesses()}` },
    { label: 'Time', value: this.timerLabel() },
  ]);

  ngOnInit(): void {
    this.startLevel(this.progress.getResumeLevel('wordle'));
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  @HostListener('window:keydown', ['$event'])
  handleKeydown(event: KeyboardEvent): void {
    if (this.status() !== 'playing') return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      this.onKey('ENTER');
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      this.onKey('DEL');
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      event.preventDefault();
      this.onKey(event.key.toUpperCase());
    }
  }

  protected onLevelChange(level: number): void {
    this.startLevel(level);
  }

  protected keyState(key: string): LetterState {
    return this.keyStates().get(key) ?? 'empty';
  }

  protected onKey(key: string): void {
    if (this.status() !== 'playing') return;
    this.message.set('');
    if (key === 'DEL') {
      this.currentInput.update((s) => s.slice(0, -1));
      return;
    }
    if (key === 'ENTER') {
      this.submitGuess();
      return;
    }
    if (/^[A-Z]$/.test(key) && this.currentInput().length < 5) {
      this.currentInput.update((s) => s + key);
    }
  }

  protected startLevel(level: number): void {
    this.stopTimer();
    this.currentLevel.set(level);
    this.progress.setCurrentLevel('wordle', level);
    this.targetWord.set(pickWordleTarget(level));
    this.maxGuesses.set(getWordleMaxGuesses(level));
    this.guesses.set([]);
    this.currentInput.set('');
    this.status.set('playing');
    this.message.set('');
    this.elapsedSeconds.set(0);
    this.timerHandle = setInterval(() => this.elapsedSeconds.update((s) => s + 1), 1000);
  }

  private submitGuess(): void {
    const guess = this.currentInput().toUpperCase();
    if (guess.length !== 5) {
      this.message.set('Enter 5 letters first.');
      return;
    }

    const evaluated = evaluateWordleGuess(this.targetWord(), guess);
    const nextGuesses = [...this.guesses(), evaluated];
    this.guesses.set(nextGuesses);
    this.currentInput.set('');

    if (guess === this.targetWord()) {
      this.finish('won');
    } else if (nextGuesses.length >= this.maxGuesses()) {
      this.finish('lost');
    }
  }

  private finish(outcome: 'won' | 'lost'): void {
    this.status.set(outcome);
    this.stopTimer();
    this.progress.recordAttempt({
      gameId: 'wordle',
      difficulty: getLevelDifficulty(this.currentLevel()),
      level: this.currentLevel(),
      won: outcome === 'won',
      timeSeconds: this.elapsedSeconds(),
      score: outcome === 'won' ? (this.maxGuesses() - this.guesses().length + 1) * 150 : 0,
      accuracyPercent:
        outcome === 'won'
          ? Math.round(((this.maxGuesses() - this.guesses().length + 1) / this.maxGuesses()) * 100)
          : 0,
    });
  }

  private stopTimer(): void {
    if (this.timerHandle !== null) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
  }
}
