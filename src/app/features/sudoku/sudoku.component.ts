import {
  Component,
  computed,
  HostListener,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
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
import { cloneGrid, generateSudokuPuzzle } from './sudoku-generator';
import { SudokuCell, SudokuGrid, SudokuPuzzle } from './sudoku.model';

@Component({
  selector: 'app-sudoku',
  standalone: true,
  imports: [GameShell, DifficultySelector, LevelBar, ResultBanner, Icon],
  templateUrl: './sudoku.component.html',
  styleUrl: './sudoku.component.scss',
})
export class Sudoku implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly progress = inject(ProgressService);
  private readonly dailyService = inject(DailyChallengeService);

  private timerHandle: ReturnType<typeof setInterval> | null = null;
  private activePuzzle: SudokuPuzzle | null = null;

  protected readonly difficulty = signal<Difficulty>('easy');
  protected readonly currentLevel = signal(1);
  protected readonly isDaily = signal(false);
  protected readonly board = signal<SudokuCell[][]>([]);
  protected readonly selected = signal<{ row: number; col: number } | null>(null);
  protected readonly mistakes = signal(0);
  protected readonly elapsedSeconds = signal(0);
  protected readonly completed = signal(false);
  protected readonly clueCount = signal(0);

  protected readonly digits = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

  protected readonly timerLabel = computed(() => formatDuration(this.elapsedSeconds()));

  protected readonly selectedValue = computed(() => {
    const sel = this.selected();
    if (!sel) return 0;
    return this.board()[sel.row]?.[sel.col]?.value ?? 0;
  });

  protected readonly remainingCounts = computed(() => {
    const counts = Array<number>(10).fill(9);
    for (const row of this.board()) {
      for (const cell of row) {
        if (cell.value >= 1 && cell.value <= 9 && !cell.isMistake) {
          counts[cell.value]--;
        }
      }
    }
    return counts;
  });

  protected readonly emptyCellsCount = computed(() => {
    let empty = 0;
    for (const row of this.board()) {
      for (const cell of row) {
        if (cell.value === 0 || cell.isMistake) empty++;
      }
    }
    return empty;
  });

  protected readonly resultStats = computed<ResultStat[]>(() => [
    { label: 'Level', value: String(this.currentLevel()) },
    { label: 'Time', value: this.timerLabel() },
    { label: 'Mistakes', value: String(this.mistakes()) },
    { label: 'Difficulty', value: this.capitalize(this.difficulty()) },
  ]);

  ngOnInit(): void {
    const resumeLevel = this.progress.getResumeLevel('sudoku');
    this.currentLevel.set(resumeLevel);
    const params = this.route.snapshot.queryParamMap;
    const requestedDiff = params.get('difficulty') as Difficulty | null;
    const dailyFlag = params.get('daily') === '1';

    if (dailyFlag) {
      const today = this.dailyService.today();
      if (today.game.id === 'sudoku') {
        this.isDaily.set(true);
        this.difficulty.set(today.difficulty);
        this.loadPuzzle(today.difficulty, today.seed);
        return;
      }
    }

    const diff =
      requestedDiff === 'easy' || requestedDiff === 'medium' || requestedDiff === 'hard'
        ? requestedDiff
        : getLevelDifficulty(resumeLevel);
    this.difficulty.set(diff);
    this.loadPuzzle(diff, getLevelSeed('sudoku', resumeLevel));
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  @HostListener('window:keydown', ['$event'])
  handleKeydown(event: KeyboardEvent): void {
    if (this.completed()) return;
    const sel = this.selected();
    if (!sel) return;

    if (event.key >= '1' && event.key <= '9') {
      event.preventDefault();
      this.enterNumber(Number(event.key));
      return;
    }

    if (event.key === 'Backspace' || event.key === 'Delete' || event.key === '0') {
      event.preventDefault();
      this.clearSelectedCell();
      return;
    }

    let { row, col } = sel;
    if (event.key === 'ArrowUp') row = (row + 8) % 9;
    else if (event.key === 'ArrowDown') row = (row + 1) % 9;
    else if (event.key === 'ArrowLeft') col = (col + 8) % 9;
    else if (event.key === 'ArrowRight') col = (col + 1) % 9;
    else return;

    event.preventDefault();
    this.selected.set({ row, col });
  }

  protected onLevelChange(level: number): void {
    this.isDaily.set(false);
    this.currentLevel.set(level);
    const diff = getLevelDifficulty(level);
    this.difficulty.set(diff);
    this.loadPuzzle(diff, getLevelSeed('sudoku', level));
  }

  protected goToNextLevel(): void {
    const next = this.currentLevel() + 1;
    this.onLevelChange(next);
  }

  protected changeDifficulty(diff: Difficulty): void {
    this.isDaily.set(false);
    this.difficulty.set(diff);
    this.loadPuzzle(diff);
  }

  protected startNewPuzzle(): void {
    this.isDaily.set(false);
    this.loadPuzzle(this.difficulty());
  }

  protected resetCurrentPuzzle(): void {
    if (!this.activePuzzle) return;
    this.applyPuzzleToBoard(this.activePuzzle.puzzle);
    this.mistakes.set(0);
    this.elapsedSeconds.set(0);
    this.completed.set(false);
    this.selected.set(null);
    this.startTimer();
  }

  protected selectCell(row: number, col: number): void {
    if (this.completed()) return;
    this.selected.set({ row, col });
  }

  protected isPeerCell(row: number, col: number): boolean {
    const sel = this.selected();
    if (!sel) return false;
    if (sel.row === row && sel.col === col) return false;
    const sameRow = sel.row === row;
    const sameCol = sel.col === col;
    const sameBox =
      Math.floor(sel.row / 3) === Math.floor(row / 3) &&
      Math.floor(sel.col / 3) === Math.floor(col / 3);
    return sameRow || sameCol || sameBox;
  }

  protected isSameValue(cell: SudokuCell): boolean {
    const selVal = this.selectedValue();
    return selVal !== 0 && cell.value === selVal;
  }

  protected enterNumber(num: number): void {
    if (this.completed() || !this.activePuzzle) return;
    const sel = this.selected();
    if (!sel) return;

    const currentGrid = this.board();
    const target = currentGrid[sel.row][sel.col];
    if (target.fixed) return;

    const expected = this.activePuzzle.solution[sel.row][sel.col];
    const isCorrect = num === expected;

    const nextGrid = currentGrid.map((rowArr, r) =>
      r !== sel.row
        ? rowArr
        : rowArr.map((cell, c) =>
            c !== sel.col ? cell : { ...cell, value: num, isMistake: !isCorrect }
          )
    );

    this.board.set(nextGrid);

    if (!isCorrect) {
      this.mistakes.update((m) => m + 1);
      return;
    }

    this.checkCompletion(nextGrid);
  }

  protected clearSelectedCell(): void {
    if (this.completed()) return;
    const sel = this.selected();
    if (!sel) return;
    const target = this.board()[sel.row][sel.col];
    if (target.fixed || target.value === 0) return;

    this.board.update((grid) =>
      grid.map((rowArr, r) =>
        r !== sel.row
          ? rowArr
          : rowArr.map((cell, c) =>
              c !== sel.col ? cell : { ...cell, value: 0, isMistake: false }
            )
      )
    );
  }

  private loadPuzzle(difficulty: Difficulty, seed?: string): void {
    const generated = generateSudokuPuzzle(difficulty, seed);
    this.activePuzzle = generated;
    this.clueCount.set(generated.clueCount);
    this.applyPuzzleToBoard(generated.puzzle);
    this.mistakes.set(0);
    this.elapsedSeconds.set(0);
    this.completed.set(false);
    this.selected.set(null);
    this.startTimer();
  }

  private applyPuzzleToBoard(grid: SudokuGrid): void {
    const cloned = cloneGrid(grid);
    this.board.set(
      cloned.map((row, r) =>
        row.map((val, c) => ({
          row: r,
          col: c,
          value: val,
          fixed: val !== 0,
          isMistake: false,
        }))
      )
    );
  }

  private checkCompletion(grid: SudokuCell[][]): void {
    const isSolved = grid.every((row) => row.every((cell) => cell.value > 0 && !cell.isMistake));
    if (!isSolved) return;

    this.completed.set(true);
    this.stopTimer();
    const totalCellsToFill = 81 - this.clueCount();
    const accuracy =
      totalCellsToFill > 0
        ? Math.max(
            0,
            Math.round((totalCellsToFill / (totalCellsToFill + this.mistakes())) * 100)
          )
        : 100;

    this.progress.recordAttempt({
      gameId: 'sudoku',
      difficulty: this.difficulty(),
      level: this.isDaily() ? undefined : this.currentLevel(),
      won: true,
      timeSeconds: this.elapsedSeconds(),
      score: Math.max(100, 1000 - this.mistakes() * 50 - this.elapsedSeconds()),
      accuracyPercent: accuracy,
      isDaily: this.isDaily(),
    });
  }

  private startTimer(): void {
    this.stopTimer();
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

  private capitalize(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }
}
