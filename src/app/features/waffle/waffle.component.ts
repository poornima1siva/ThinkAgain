import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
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
  evaluateWaffleGrid,
  generateWafflePuzzle,
  isWaffleSolved,
  WaffleCell,
} from './waffle.logic';

@Component({
  selector: 'app-waffle',
  standalone: true,
  imports: [GameShell, LevelBar, ResultBanner],
  template: `
    <app-game-shell
      title="Waffle"
      subtitle="Swap any two letter tiles to turn all 6 intersecting words green."
      icon="waffle"
      accentBg="var(--tint-waffle-bg)"
      accentFg="var(--tint-waffle-fg)"
      [timerLabel]="timerLabel()"
      restartLabel="Retry"
      (restart)="startLevel(currentLevel())"
    >
      <ng-container toolbar>
        <app-level-bar
          gameId="waffle"
          [currentLevel]="currentLevel()"
          (levelChange)="startLevel($event)"
        />
        <span class="pill" [class.warn]="swapsLeft() <= 3">
          Swaps left: <strong class="mono-num">{{ swapsLeft() }}</strong>
        </span>
      </ng-container>

      <div class="waffle-wrap">
        <div class="waffle-grid" role="grid" aria-label="Waffle 5 by 5 word grid">
          @for (row of grid(); track $index; let r = $index) {
            @for (cell of row; track $index; let c = $index) {
              @if (cell.isHole) {
                <span class="hole" aria-hidden="true"></span>
              } @else {
                <button
                  type="button"
                  class="tile mono-num"
                  [class.correct]="cell.state === 'correct'"
                  [class.present]="cell.state === 'present'"
                  [class.absent]="cell.state === 'absent'"
                  [class.selected]="selected()?.r === r && selected()?.c === c"
                  [disabled]="status() !== 'playing' || cell.state === 'correct'"
                  (click)="onTileClick(r, c)"
                >
                  {{ cell.letter }}
                </button>
              }
            }
          }
        </div>

        <p class="hint">
          Green tiles are locked in place. Amber tiles belong in that row or column. Tap two unlocked tiles to swap them.
        </p>

        @if (status() !== 'playing') {
          <app-result-banner
            [tone]="status() === 'won' ? 'success' : 'error'"
            [title]="status() === 'won' ? 'Level ' + currentLevel() + ' solved!' : 'Out of swaps'"
            [message]="status() === 'won'
              ? 'All 6 words aligned with ' + swapsLeft() + ' swaps remaining! Next level unlocked.'
              : 'No swaps left — retry this level to find the optimal swaps.'"
            [stats]="resultStats()"
            [primaryLabel]="status() === 'won' ? 'Next Level (Lv. ' + (currentLevel() + 1) + ')' : 'Retry Level'"
            (primaryAction)="status() === 'won' ? startLevel(currentLevel() + 1) : startLevel(currentLevel())"
          />
        }
      </div>
    </app-game-shell>
  `,
  styles: `
    .pill { font-size: .82rem; color: var(--ink-secondary); background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-sm); padding: .36rem .74rem; strong { color: var(--ink-primary); } &.warn { background: var(--status-warning-bg); border-color: var(--status-warning-border); color: var(--status-warning); strong { color: var(--status-warning); } } }
    .waffle-wrap { max-width: 440px; margin-inline: auto; display: flex; flex-direction: column; align-items: center; gap: var(--space-4); }
    .waffle-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; width: 100%; max-width: 380px; padding: 14px; background: var(--bg-surface); border: 1px solid var(--border-default); border-radius: var(--radius-lg); box-shadow: var(--shadow-lg); }
    .hole { aspect-ratio: 1; }
    .tile { aspect-ratio: 1; border-radius: 10px; border: 2px solid transparent; font-size: clamp(1.2rem, 4.5vw, 1.65rem); font-weight: 700; color: #fff; background: #334155; transition: transform 120ms ease, box-shadow 120ms ease; &.correct { background: #16a34a; border-color: #22c55e; } &.present { background: #d97706; border-color: #f59e0b; } &.absent { background: #2d3548; border-color: #475569; color: #cbd5e1; } &.selected { transform: scale(1.07); box-shadow: 0 0 0 3px #f8fafc; z-index: 2; } &:disabled.correct { cursor: default; opacity: 1; } }
    .hint { font-size: .84rem; color: var(--ink-muted); text-align: center; }
    app-result-banner { width: 100%; }
  `,
})
export class Waffle implements OnInit, OnDestroy {
  private readonly progress = inject(ProgressService);
  private timerHandle: ReturnType<typeof setInterval> | null = null;

  protected readonly currentLevel = signal(1);
  protected readonly grid = signal<WaffleCell[][]>([]);
  protected readonly swapsLeft = signal(15);
  protected readonly maxSwaps = signal(15);
  protected readonly selected = signal<{ r: number; c: number } | null>(null);
  protected readonly status = signal<'playing' | 'won' | 'lost'>('playing');
  protected readonly elapsedSeconds = signal(0);

  protected readonly timerLabel = computed(() => formatDuration(this.elapsedSeconds()));

  protected readonly resultStats = computed<ResultStat[]>(() => [
    { label: 'Level', value: String(this.currentLevel()) },
    { label: 'Swaps Used', value: `${this.maxSwaps() - this.swapsLeft()}/${this.maxSwaps()}` },
    { label: 'Time', value: this.timerLabel() },
  ]);

  ngOnInit(): void {
    this.startLevel(this.progress.getResumeLevel('waffle'));
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  protected startLevel(level: number): void {
    this.stopTimer();
    const p = generateWafflePuzzle(level);
    this.currentLevel.set(level);
    this.progress.setCurrentLevel('waffle', level);
    this.grid.set(p.grid);
    this.swapsLeft.set(p.maxSwaps);
    this.maxSwaps.set(p.maxSwaps);
    this.selected.set(null);
    this.status.set('playing');
    this.elapsedSeconds.set(0);
    this.timerHandle = setInterval(() => this.elapsedSeconds.update((s) => s + 1), 1000);
  }

  protected onTileClick(r: number, c: number): void {
    if (this.status() !== 'playing') return;
    const cell = this.grid()[r][c];
    if (cell.isHole || cell.state === 'correct') return;

    const sel = this.selected();
    if (!sel) {
      this.selected.set({ r, c });
      return;
    }

    if (sel.r === r && sel.c === c) {
      this.selected.set(null);
      return;
    }

    // Perform swap
    const nextGrid = this.grid().map((row) => row.map((item) => ({ ...item })));
    const tmp = nextGrid[sel.r][sel.c].letter;
    nextGrid[sel.r][sel.c].letter = nextGrid[r][c].letter;
    nextGrid[r][c].letter = tmp;

    this.grid.set(evaluateWaffleGrid(nextGrid));
    this.selected.set(null);
    const left = this.swapsLeft() - 1;
    this.swapsLeft.set(left);

    if (isWaffleSolved(this.grid())) {
      this.finish('won');
    } else if (left <= 0) {
      this.finish('lost');
    }
  }

  private finish(outcome: 'won' | 'lost'): void {
    this.status.set(outcome);
    this.stopTimer();
    this.progress.recordAttempt({
      gameId: 'waffle',
      difficulty: getLevelDifficulty(this.currentLevel()),
      level: this.currentLevel(),
      won: outcome === 'won',
      timeSeconds: this.elapsedSeconds(),
      score: outcome === 'won' ? 200 + this.swapsLeft() * 50 : 0,
      accuracyPercent: outcome === 'won' ? Math.round((this.swapsLeft() / this.maxSwaps()) * 100) : 0,
    });
  }

  private stopTimer(): void {
    if (this.timerHandle !== null) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
  }
}
