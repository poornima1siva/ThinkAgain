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
  generateWordSearchPuzzle,
  getLineCells,
  GridCoord,
  WordSearchPuzzle,
} from './word-search.logic';

@Component({
  selector: 'app-word-search',
  standalone: true,
  imports: [GameShell, LevelBar, ResultBanner],
  template: `
    <app-game-shell
      title="Word Search Challenge"
      subtitle="Tap the first and last letter of each hidden word in a straight line."
      icon="word-search"
      accentBg="var(--tint-wordsearch-bg)"
      accentFg="var(--tint-wordsearch-fg)"
      [timerLabel]="timerLabel()"
      restartLabel="Retry"
      (restart)="startLevel(currentLevel())"
    >
      <ng-container toolbar>
        <app-level-bar
          gameId="word-search"
          [currentLevel]="currentLevel()"
          (levelChange)="startLevel($event)"
        />
        <span class="pill">
          Found: <strong class="mono-num">{{ foundWords().length }} / {{ puzzle().placedWords.length }}</strong>
        </span>
      </ng-container>

      <div class="ws-layout">
        <div
          class="ws-grid"
          [style.grid-template-columns]="'repeat(' + puzzle().size + ', 1fr)'"
          role="grid"
          aria-label="Word search grid"
        >
          @for (row of puzzle().grid; track $index; let r = $index) {
            @for (ch of row; track $index; let c = $index) {
              <button
                type="button"
                class="ws-cell mono-num"
                [class.found]="isFoundCell(r, c)"
                [class.start]="startCell()?.row === r && startCell()?.col === c"
                (click)="onCellClick(r, c)"
              >
                {{ ch }}
              </button>
            }
          }
        </div>

        <aside class="word-panel">
          <div class="panel-head">
            <h3>{{ puzzle().theme }}</h3>
            <span class="size-chip mono-num">{{ puzzle().size }}×{{ puzzle().size }}</span>
          </div>
          <div class="word-list">
            @for (pw of puzzle().placedWords; track pw.word) {
              <span class="word-chip" [class.done]="foundSet().has(pw.word)">
                {{ pw.word }}
              </span>
            }
          </div>
          <p class="hint">
            @if (startCell(); as s) {
              Start selected at <strong class="mono-num">R{{ s.row + 1 }}C{{ s.col + 1 }}</strong> — tap the end letter.
            } @else {
              Tap a word’s start letter, then tap its end letter (horizontal, vertical, or diagonal).
            }
          </p>
        </aside>
      </div>

      @if (completed()) {
        <app-result-banner
          tone="success"
          [title]="'Level ' + currentLevel() + ' cleared!'"
          [message]="'Every hidden word found! Level ' + (currentLevel() + 1) + ' is unlocked.'"
          [stats]="resultStats()"
          [primaryLabel]="'Next Level (Lv. ' + (currentLevel() + 1) + ')'"
          (primaryAction)="startLevel(currentLevel() + 1)"
        />
      }
    </app-game-shell>
  `,
  styles: `
    .pill { font-size: .82rem; color: var(--ink-secondary); background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-sm); padding: .36rem .74rem; strong { color: var(--ink-primary); } }
    .ws-layout { display: grid; gap: var(--space-5); align-items: start; @media (min-width: 860px) { grid-template-columns: minmax(0, 500px) 260px; justify-content: center; gap: var(--space-6); } }
    .ws-grid { display: grid; gap: 4px; width: 100%; max-width: 500px; margin-inline: auto; padding: 10px; background: var(--bg-surface); border: 1px solid var(--border-default); border-radius: var(--radius-md); box-shadow: var(--shadow-md); }
    .ws-cell { aspect-ratio: 1; border-radius: 6px; border: 1px solid var(--border-light); background: var(--bg-canvas); color: var(--ink-primary); font-size: clamp(.78rem, 2.5vw, 1.05rem); font-weight: 700; padding: 0; transition: background-color 110ms ease, transform 110ms ease; &:hover { background: var(--bg-elevated); } &.found { background: var(--tint-wordsearch-bg); border-color: var(--tint-wordsearch-fg); color: var(--tint-wordsearch-fg); } &.start { background: var(--tint-wordsearch-solid); border-color: #99f6e4; color: #042f2e; transform: scale(1.06); } }
    .word-panel { background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: var(--space-5); display: flex; flex-direction: column; gap: var(--space-4); }
    .panel-head { display: flex; align-items: center; justify-content: space-between; }
    .size-chip { font-size: .74rem; font-weight: 700; padding: .2rem .55rem; border-radius: var(--radius-pill); background: var(--tint-wordsearch-bg); color: var(--tint-wordsearch-fg); }
    .word-list { display: flex; flex-wrap: wrap; gap: 6px; }
    .word-chip { font-family: var(--font-mono); font-size: .8rem; font-weight: 700; padding: .3rem .65rem; border-radius: 7px; border: 1px solid var(--border-default); background: var(--bg-elevated); color: var(--ink-primary); &.done { text-decoration: line-through; background: var(--status-success-bg); border-color: var(--status-success-border); color: var(--status-success); } }
    .hint { font-size: .82rem; color: var(--ink-muted); padding-top: var(--space-3); border-top: 1px solid var(--border-light); }
  `,
})
export class WordSearch implements OnInit, OnDestroy {
  private readonly progress = inject(ProgressService);
  private timerHandle: ReturnType<typeof setInterval> | null = null;

  protected readonly currentLevel = signal(1);
  protected readonly puzzle = signal<WordSearchPuzzle>(generateWordSearchPuzzle(1));
  protected readonly foundWords = signal<string[]>([]);
  protected readonly foundCellKeys = signal<ReadonlySet<string>>(new Set());
  protected readonly startCell = signal<GridCoord | null>(null);
  protected readonly completed = signal(false);
  protected readonly elapsedSeconds = signal(0);

  protected readonly foundSet = computed(() => new Set(this.foundWords()));
  protected readonly timerLabel = computed(() => formatDuration(this.elapsedSeconds()));

  protected readonly resultStats = computed<ResultStat[]>(() => [
    { label: 'Level', value: String(this.currentLevel()) },
    { label: 'Words', value: `${this.foundWords().length}` },
    { label: 'Time', value: this.timerLabel() },
  ]);

  ngOnInit(): void {
    this.startLevel(this.progress.getResumeLevel('word-search'));
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  protected startLevel(level: number): void {
    this.stopTimer();
    this.currentLevel.set(level);
    this.progress.setCurrentLevel('word-search', level);
    this.puzzle.set(generateWordSearchPuzzle(level));
    this.foundWords.set([]);
    this.foundCellKeys.set(new Set());
    this.startCell.set(null);
    this.completed.set(false);
    this.elapsedSeconds.set(0);
    this.timerHandle = setInterval(() => this.elapsedSeconds.update((s) => s + 1), 1000);
  }

  protected isFoundCell(row: number, col: number): boolean {
    return this.foundCellKeys().has(`${row},${col}`);
  }

  protected onCellClick(row: number, col: number): void {
    if (this.completed()) return;
    const start = this.startCell();
    if (!start) {
      this.startCell.set({ row, col });
      return;
    }

    if (start.row === row && start.col === col) {
      this.startCell.set(null);
      return;
    }

    const line = getLineCells(start, { row, col });
    this.startCell.set(null);
    if (!line) return;

    const p = this.puzzle();
    const forward = line.map((c) => p.grid[c.row][c.col]).join('');
    const backward = [...forward].reverse().join('');

    const matched = p.placedWords.find(
      (pw) =>
        !this.foundSet().has(pw.word) &&
        (pw.word === forward || pw.word === backward)
    );

    if (!matched) return;

    const nextFound = [...this.foundWords(), matched.word];
    this.foundWords.set(nextFound);
    this.foundCellKeys.update((prev) => {
      const next = new Set(prev);
      for (const c of line) next.add(`${c.row},${c.col}`);
      return next;
    });

    if (nextFound.length >= p.placedWords.length) {
      this.completed.set(true);
      this.stopTimer();
      this.progress.recordAttempt({
        gameId: 'word-search',
        difficulty: getLevelDifficulty(this.currentLevel()),
        level: this.currentLevel(),
        won: true,
        timeSeconds: this.elapsedSeconds(),
        score: Math.max(100, p.placedWords.length * 100 - this.elapsedSeconds()),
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
