import { Difficulty } from '../../core/models/game.model';
import { createSeededRng } from '../../core/utils/seeded-rng';
import { SudokuGrid, SudokuPuzzle } from './sudoku.model';

const TARGET_CLUES: Record<Difficulty, number> = {
  easy: 40,
  medium: 32,
  hard: 26,
};

export function cloneGrid(grid: SudokuGrid): SudokuGrid {
  return grid.map((row) => [...row]);
}

function createEmptyGrid(): SudokuGrid {
  return Array.from({ length: 9 }, () => Array<number>(9).fill(0));
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function isValidPlacement(
  grid: SudokuGrid,
  row: number,
  col: number,
  num: number
): boolean {
  for (let i = 0; i < 9; i++) {
    if (i !== col && grid[row][i] === num) return false;
    if (i !== row && grid[i][col] === num) return false;
  }

  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if ((r !== row || c !== col) && grid[r][c] === num) {
        return false;
      }
    }
  }
  return true;
}

export function isValidCompleteGrid(grid: SudokuGrid): boolean {
  if (grid.length !== 9) return false;
  for (let r = 0; r < 9; r++) {
    if (grid[r].length !== 9) return false;
    for (let c = 0; c < 9; c++) {
      const value = grid[r][c];
      if (value < 1 || value > 9) return false;
      if (!isValidPlacement(grid, r, c, value)) return false;
    }
  }
  return true;
}

function fillBoard(grid: SudokuGrid, rng: () => number): boolean {
  const empty = findBestEmptyCell(grid);
  if (!empty) return true;

  const [row, col] = empty;
  const candidates = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);

  for (const num of candidates) {
    if (isValidPlacement(grid, row, col, num)) {
      grid[row][col] = num;
      if (fillBoard(grid, rng)) return true;
      grid[row][col] = 0;
    }
  }
  return false;
}

function findBestEmptyCell(grid: SudokuGrid): [number, number] | null {
  let bestCell: [number, number] | null = null;
  let fewestOptions = 10;

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] !== 0) continue;
      let count = 0;
      for (let num = 1; num <= 9; num++) {
        if (isValidPlacement(grid, r, c, num)) count++;
      }
      if (count === 0) return [r, c];
      if (count < fewestOptions) {
        fewestOptions = count;
        bestCell = [r, c];
        if (count === 1) return bestCell;
      }
    }
  }
  return bestCell;
}

/**
 * Counts valid solutions up to `limit` (default 2) using MRV backtracking
 * to verify uniqueness efficiently.
 */
export function countSolutions(grid: SudokuGrid, limit = 2): number {
  const board = cloneGrid(grid);
  let count = 0;

  const solve = (): boolean => {
    const empty = findBestEmptyCell(board);
    if (!empty) {
      count++;
      return count >= limit;
    }

    const [row, col] = empty;
    for (let num = 1; num <= 9; num++) {
      if (isValidPlacement(board, row, col, num)) {
        board[row][col] = num;
        if (solve()) {
          board[row][col] = 0;
          return true;
        }
        board[row][col] = 0;
      }
    }
    return false;
  };

  solve();
  return count;
}

export function generateSudokuPuzzle(
  difficulty: Difficulty,
  seed?: string | number
): SudokuPuzzle {
  const rng = seed !== undefined ? createSeededRng(seed) : Math.random;
  const solution = createEmptyGrid();
  fillBoard(solution, rng);

  const puzzle = cloneGrid(solution);
  const targetClues = TARGET_CLUES[difficulty];
  const positions = shuffle(
    Array.from({ length: 81 }, (_, idx) => [Math.floor(idx / 9), idx % 9] as const),
    rng
  );

  let remainingClues = 81;
  for (const [row, col] of positions) {
    if (remainingClues <= targetClues) break;

    const backup = puzzle[row][col];
    puzzle[row][col] = 0;

    if (countSolutions(puzzle, 2) !== 1) {
      puzzle[row][col] = backup;
    } else {
      remainingClues--;
    }
  }

  return {
    puzzle,
    solution,
    difficulty,
    clueCount: remainingClues,
  };
}
