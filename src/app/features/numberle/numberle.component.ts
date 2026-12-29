import { Component, computed, HostListener, inject, OnDestroy, OnInit, signal } from '@angular/core';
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
  CalcState,
  CalcTile,
  evaluateNumberleGuess,
  generateNumberleEquation,
  isValidEquation,
} from './numberle.logic';

const MAX_GUESSES = 6;

@Component({
  selector: 'app-numberle',
  standalone: true,
  imports: [GameShell, LevelBar, ResultBanner],
  template: `
    <app-game-shell
      title="Numberle"
      subtitle="Crack the hidden arithmetic equation using exact and misplaced clues."
      icon="numberle"
      accentBg="var(--tint-numberle-bg)"
      accentFg="var(--tint-numberle-fg)"
      [timerLabel]="timerLabel()"
      restartLabel="Retry"
      (restart)="startLevel(currentLevel())"
    >
      <ng-container toolbar>
        <app-level-bar
          gameId="numberle"
          [currentLevel]="currentLevel()"
          (levelChange)="startLevel($event)"
        />
        <span class="pill">
          Tries: <strong class="mono-num">{{ guesses().length }} / {{ maxGuesses }}</strong>
        </span>
      </ng-container>

      <div class="nl-wrap">
        <div class="grid">
          @for (row of boardRows(); track $index) {
            <div
              class="row"
              [style.grid-template-columns]="'repeat(' + targetEquation().length + ', minmax(36px, 50px))'"
            >
              @for (tile of row; track $index) {
                <span
                  class="tile mono-num"
                  [class.correct]="tile.state === 'correct'"
                  [class.present]="tile.state === 'present'"
                  [class.absent]="tile.state === 'absent'"
                  [class.tbd]="tile.state === 'tbd'"
                >
                  {{ tile.char }}
                </span>
              }
            </div>
          }
        </div>

        @if (message()) {
          <div class="toast" role="status">{{ message() }}</div>
        }

        <div class="keypad">
          <div class="kp-row">
            @for (k of ['1','2','3','4','5','6','7','8','9','0']; track k) {
              <button type="button" class="key mono-num" [class.correct]="keyState(k)==='correct'" [class.present]="keyState(k)==='present'" [class.absent]="keyState(k)==='absent'" (click)="onKey(k)">{{ k }}</button>
            }
          </div>
          <div class="kp-row">
            <button type="button" class="key wide" (click)="onKey('ENTER')">ENTER</button>
            @for (k of ['+','-','*','/','=']; track k) {
              <button type="button" class="key op mono-num" [class.correct]="keyState(k)==='correct'" [class.present]="keyState(k)==='present'" [class.absent]="keyState(k)==='absent'" (click)="onKey(k)">{{ k }}</button>
            }
            <button type="button" class="key wide" (click)="onKey('DEL')">⌫</button>
          </div>
        </div>

        @if (status() !== 'playing') {
          <app-result-banner
            [tone]="status() === 'won' ? 'success' : 'error'"
            [title]="status() === 'won' ? 'Level ' + currentLevel() + ' solved!' : 'Out of tries'"
            [message]="status() === 'won'
              ? 'You solved ' + targetEquation() + ' and unlocked Level ' + (currentLevel() + 1) + '.'
              : 'The equation was ' + targetEquation() + '. Retry to solve this level.'"
            [stats]="resultStats()"
            [primaryLabel]="status() === 'won' ? 'Next Level (Lv. ' + (currentLevel() + 1) + ')' : 'Retry Level'"
            (primaryAction)="status() === 'won' ? startLevel(currentLevel() + 1) : startLevel(currentLevel())"
          />
        }
      </div>
    </app-game-shell>
  `,
  styles: `
    .pill { font-size: .82rem; color: var(--ink-secondary); background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-sm); padding: .36rem .74rem; strong { color: var(--ink-primary); } }
    .nl-wrap { max-width: 560px; margin-inline: auto; display: flex; flex-direction: column; align-items: center; gap: var(--space-4); }
    .grid { display: flex; flex-direction: column; gap: 6px; }
    .row { display: grid; gap: 6px; justify-content: center; }
    .tile { height: 50px; border-radius: 9px; border: 2px solid var(--border-default); background: var(--bg-surface); display: grid; place-items: center; font-size: 1.25rem; font-weight: 700; color: var(--ink-primary); &.tbd { border-color: var(--tint-numberle-fg); } &.correct { background: #16a34a; border-color: #22c55e; color: #fff; } &.present { background: #d97706; border-color: #f59e0b; color: #fff; } &.absent { background: #262d3d; border-color: #353e52; color: #cbd5e1; } }
    .toast { font-size: .84rem; font-weight: 600; color: var(--tint-numberle-fg); background: var(--tint-numberle-bg); border: 1px solid rgba(250,204,21,.35); padding: .3rem .8rem; border-radius: var(--radius-pill); }
    .keypad { width: 100%; display: flex; flex-direction: column; gap: 6px; }
    .kp-row { display: flex; justify-content: center; gap: 5px; flex-wrap: nowrap; }
    .key { flex: 1; min-width: 28px; max-width: 48px; height: 44px; border-radius: 8px; border: 1px solid var(--border-default); background: var(--bg-elevated); color: var(--ink-primary); font-weight: 700; font-size: .92rem; &.wide { max-width: 72px; font-size: .74rem; } &.op { color: var(--tint-numberle-fg); } &:hover { background: var(--bg-hover); } &.correct { background: #16a34a; border-color: #22c55e; color: #fff; } &.present { background: #d97706; border-color: #f59e0b; color: #fff; } &.absent { background: #1a1f2b; color: var(--ink-muted); } }
    app-result-banner { width: 100%; }
  `,
})
export class Numberle implements OnInit, OnDestroy {
  private readonly progress = inject(ProgressService);
  private timerHandle: ReturnType<typeof setInterval> | null = null;

  protected readonly maxGuesses = MAX_GUESSES;
  protected readonly currentLevel = signal(1);
  protected readonly targetEquation = signal('8+9=17');
  protected readonly guesses = signal<CalcTile[][]>([]);
  protected readonly currentInput = signal('');
  protected readonly status = signal<'playing' | 'won' | 'lost'>('playing');
  protected readonly message = signal('');
  protected readonly elapsedSeconds = signal(0);

  protected readonly timerLabel = computed(() => formatDuration(this.elapsedSeconds()));

  protected readonly boardRows = computed<CalcTile[][]>(() => {
    const len = this.targetEquation().length;
    const rows: CalcTile[][] = [...this.guesses()];
    if (this.status() === 'playing' && rows.length < MAX_GUESSES) {
      const inp = this.currentInput();
      rows.push(Array.from({ length: len }, (_, i) => ({ char: inp[i] ?? '', state: inp[i] ? 'tbd' : 'empty' })));
    }
    while (rows.length < MAX_GUESSES) {
      rows.push(Array.from({ length: len }, () => ({ char: '', state: 'empty' })));
    }
    return rows;
  });

  protected readonly keyStates = computed(() => {
    const rank: Record<CalcState, number> = { empty: 0, tbd: 0, absent: 1, present: 2, correct: 3 };
    const map = new Map<string, CalcState>();
    for (const row of this.guesses()) {
      for (const tile of row) {
        const prev = map.get(tile.char) ?? 'empty';
        if (rank[tile.state] > rank[prev]) map.set(tile.char, tile.state);
      }
    }
    return map;
  });

  protected readonly resultStats = computed<ResultStat[]>(() => [
    { label: 'Level', value: String(this.currentLevel()) },
    { label: 'Tries', value: `${this.guesses().length}/${MAX_GUESSES}` },
    { label: 'Time', value: this.timerLabel() },
  ]);

  ngOnInit(): void {
    this.startLevel(this.progress.getResumeLevel('numberle'));
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  @HostListener('window:keydown', ['$event'])
  handleKeydown(event: KeyboardEvent): void {
    if (this.status() !== 'playing' || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      this.onKey('ENTER');
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      this.onKey('DEL');
    } else if (/^[0-9+\-*/=]$/.test(event.key)) {
      event.preventDefault();
      this.onKey(event.key);
    }
  }

  protected keyState(ch: string): CalcState {
    return this.keyStates().get(ch) ?? 'empty';
  }

  protected startLevel(level: number): void {
    this.stopTimer();
    this.currentLevel.set(level);
    this.progress.setCurrentLevel('numberle', level);
    this.targetEquation.set(generateNumberleEquation(level));
    this.guesses.set([]);
    this.currentInput.set('');
    this.status.set('playing');
    this.message.set('');
    this.elapsedSeconds.set(0);
    this.timerHandle = setInterval(() => this.elapsedSeconds.update((s) => s + 1), 1000);
  }

  protected onKey(key: string): void {
    if (this.status() !== 'playing') return;
    this.message.set('');
    if (key === 'DEL') {
      this.currentInput.update((s) => s.slice(0, -1));
      return;
    }
    if (key === 'ENTER') {
      const guess = this.currentInput();
      if (guess.length !== this.targetEquation().length) {
        this.message.set(`Enter ${this.targetEquation().length} characters.`);
        return;
      }
      if (!isValidEquation(guess)) {
        this.message.set('Must be a mathematically valid equation.');
        return;
      }
      const next = [...this.guesses(), evaluateNumberleGuess(this.targetEquation(), guess)];
      this.guesses.set(next);
      this.currentInput.set('');
      if (guess === this.targetEquation()) this.finish('won');
      else if (next.length >= MAX_GUESSES) this.finish('lost');
      return;
    }
    if (this.currentInput().length < this.targetEquation().length) {
      this.currentInput.update((s) => s + key);
    }
  }

  private finish(outcome: 'won' | 'lost'): void {
    this.status.set(outcome);
    this.stopTimer();
    this.progress.recordAttempt({
      gameId: 'numberle',
      difficulty: getLevelDifficulty(this.currentLevel()),
      level: this.currentLevel(),
      won: outcome === 'won',
      timeSeconds: this.elapsedSeconds(),
      score: outcome === 'won' ? (MAX_GUESSES - this.guesses().length + 1) * 150 : 0,
      accuracyPercent: outcome === 'won' ? Math.round(((MAX_GUESSES - this.guesses().length + 1) / MAX_GUESSES) * 100) : 0,
    });
  }

  private stopTimer(): void {
    if (this.timerHandle !== null) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
  }
}
