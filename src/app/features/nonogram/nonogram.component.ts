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
  computeLineClues,
  generateNonogramPuzzle,
  isNonogramSolved,
  NonoCellState,
  NonogramPuzzle,
} from './nonogram.logic';

@Component({
  selector: 'app-nonogram',
  standalone: true,
  imports: [GameShell, LevelBar, ResultBanner],
  template: `
    <app-game-shell
      title="Nonogram"
      subtitle="Use row and column run-length clues to fill the hidden pattern."
      icon="nonogram"
      accentBg="var(--tint-nonogram-bg)"
      accentFg="var(--tint-nonogram-fg)"
      [timerLabel]="timerLabel()"
      restartLabel="Clear Board"
      (restart)="resetBoard()"
    >
      <ng-container toolbar>
        <app-level-bar
          gameId="nonogram"
          [currentLevel]="currentLevel()"
          (levelChange)="startLevel($event)"
        />
        <div class="mode-toggle" role="group" aria-label="Cell tool">
          <button
            type="button"
            class="mode-btn"
            [class.active]="tool() === 'fill'"
            (click)="tool.set('fill')"
          >
            ■ Fill
          </button>
          <button
            type="button"
            class="mode-btn"
            [class.active]="tool() === 'mark'"
            (click)="tool.set('mark')"
          >
            ✕ Mark X
          </button>
        </div>
      </ng-container>

      <div class="nono-wrap">
        <div
          class="nono-board"
          [style.grid-template-columns]="'auto repeat(' + puzzle().size + ', 1fr)'"
          role="grid"
          aria-label="Nonogram grid"
        >
          <!-- Corner spacer -->
          <div class="corner mono-num">{{ puzzle().size }}×{{ puzzle().size }}</div>

          <!-- Column Clues -->
          @for (clue of puzzle().colClues; track $index; let c = $index) {
            <div class="col-clue mono-num" [class.done]="isColDone(c)">
              @for (n of clue; track $index) {
                <span>{{ n }}</span>
              }
            </div>
          }

          <!-- Rows with Row Clues -->
          @for (row of board(); track $index; let r = $index) {
            <div class="row-clue mono-num" [class.done]="isRowDone(r)">
              @for (n of puzzle().rowClues[r]; track $index) {
                <span>{{ n }}</span>
              }
            </div>
            @for (cell of row; track $index; let c = $index) {
              <button
                type="button"
                class="cell"
                [class.filled]="cell === 'filled'"
                [class.marked]="cell === 'marked'"
                [attr.aria-label]="'Row ' + (r + 1) + ' Col ' + (c + 1) + ' ' + cell"
                (click)="toggleCell(r, c, tool())"
                (contextmenu)="onRightClick($event, r, c)"
              >
                @if (cell === 'marked') {
                  ✕
                }
              </button>
            }
          }
        </div>

        <p class="hint">Left-click with the selected tool (or right-click to toggle ✕ marks). Match every row and column clue!</p>

        @if (completed()) {
          <app-result-banner
            tone="success"
            [title]="'Level ' + currentLevel() + ' solved!'"
            [message]="'Every row and column clue matched! Level ' + (currentLevel() + 1) + ' is unlocked.'"
            [stats]="resultStats()"
            [primaryLabel]="'Next Level (Lv. ' + (currentLevel() + 1) + ')'"
            (primaryAction)="startLevel(currentLevel() + 1)"
          />
        }
      </div>
    </app-game-shell>
  `,
  styles: `
    .mode-toggle { display: inline-flex; gap: 3px; padding: 3px; border-radius: var(--radius-sm); background: var(--bg-surface); border: 1px solid var(--border-light); }
    .mode-btn { border: none; background: transparent; color: var(--ink-muted); font-family: var(--font-display); font-size: .8rem; font-weight: 700; padding: .34rem .75rem; border-radius: 7px; &.active { background: var(--tint-nonogram-solid); color: #fff; } }
    .nono-wrap { max-width: 560px; margin-inline: auto; display: flex; flex-direction: column; align-items: center; gap: var(--space-4); }
    .nono-board { display: grid; gap: 3px; width: 100%; padding: 12px; background: var(--bg-surface); border: 1px solid var(--border-default); border-radius: var(--radius-md); box-shadow: var(--shadow-lg); }
    .corner { display: grid; place-items: center; font-size: .72rem; font-weight: 700; color: var(--ink-muted); padding: 4px; }
    .col-clue { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 2px; padding-bottom: 4px; font-size: .76rem; font-weight: 700; color: var(--ink-secondary); &.done { color: var(--status-success); opacity: .7; } }
    .row-clue { display: flex; align-items: center; justify-content: flex-end; gap: 5px; padding-right: 6px; font-size: .76rem; font-weight: 700; color: var(--ink-secondary); white-space: nowrap; &.done { color: var(--status-success); opacity: .7; } }
    .cell { aspect-ratio: 1; border-radius: 5px; border: 1px solid var(--border-default); background: var(--bg-canvas); color: var(--ink-muted); font-size: .85rem; font-weight: 700; padding: 0; transition: background-color 100ms ease; &:hover { background: var(--bg-elevated); } &.filled { background: #3b82f6; border-color: #60a5fa; } &.marked { background: var(--bg-elevated); color: var(--ink-muted); } }
    .hint { font-size: .82rem; color: var(--ink-muted); text-align: center; }
    app-result-banner { width: 100%; }
  `,
})
export class Nonogram implements OnInit, OnDestroy {
  private readonly progress = inject(ProgressService);
  private timerHandle: ReturnType<typeof setInterval> | null = null;

  protected readonly currentLevel = signal(1);
  protected readonly puzzle = signal<NonogramPuzzle>(generateNonogramPuzzle(1));
  protected readonly board = signal<NonoCellState[][]>([]);
  protected readonly tool = signal<'fill' | 'mark'>('fill');
  protected readonly completed = signal(false);
  protected readonly elapsedSeconds = signal(0);

  protected readonly timerLabel = computed(() => formatDuration(this.elapsedSeconds()));

  protected readonly resultStats = computed<ResultStat[]>(() => [
    { label: 'Level', value: String(this.currentLevel()) },
    { label: 'Grid', value: `${this.puzzle().size}×${this.puzzle().size}` },
    { label: 'Time', value: this.timerLabel() },
  ]);

  ngOnInit(): void {
    this.startLevel(this.progress.getResumeLevel('nonogram'));
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  protected startLevel(level: number): void {
    this.stopTimer();
    const p = generateNonogramPuzzle(level);
    this.currentLevel.set(level);
    this.progress.setCurrentLevel('nonogram', level);
    this.puzzle.set(p);
    this.resetBoard();
  }

  protected resetBoard(): void {
    this.stopTimer();
    const size = this.puzzle().size;
    this.board.set(Array.from({ length: size }, () => Array<NonoCellState>(size).fill('empty')));
    this.completed.set(false);
    this.elapsedSeconds.set(0);
    this.timerHandle = setInterval(() => this.elapsedSeconds.update((s) => s + 1), 1000);
  }

  protected isRowDone(r: number): boolean {
    const row = this.board()[r];
    if (!row) return false;
    const clue = computeLineClues(row.map((c) => c === 'filled'));
    const target = this.puzzle().rowClues[r];
    return clue.length === target.length && clue.every((n, i) => n === target[i]);
  }

  protected isColDone(c: number): boolean {
    const b = this.board();
    if (b.length === 0) return false;
    const clue = computeLineClues(b.map((row) => row[c] === 'filled'));
    const target = this.puzzle().colClues[c];
    return clue.length === target.length && clue.every((n, i) => n === target[i]);
  }

  protected onRightClick(event: MouseEvent, r: number, c: number): void {
    event.preventDefault();
    this.toggleCell(r, c, 'mark');
  }

  protected toggleCell(r: number, c: number, mode: 'fill' | 'mark'): void {
    if (this.completed()) return;
    const next = this.board().map((row, ri) =>
      ri !== r
        ? row
        : row.map((val, ci) => {
            if (ci !== c) return val;
            if (mode === 'fill') return val === 'filled' ? 'empty' : 'filled';
            return val === 'marked' ? 'empty' : 'marked';
          })
    );
    this.board.set(next);

    if (isNonogramSolved(next, this.puzzle())) {
      this.completed.set(true);
      this.stopTimer();
      this.progress.recordAttempt({
        gameId: 'nonogram',
        difficulty: getLevelDifficulty(this.currentLevel()),
        level: this.currentLevel(),
        won: true,
        timeSeconds: this.elapsedSeconds(),
        score: Math.max(100, this.puzzle().size * 120 - this.elapsedSeconds()),
        accuracyPercent: 100,
      });
    }
  }

  private stopTimer(): void {
    if (this.timerHandle !== null) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
  }
}
