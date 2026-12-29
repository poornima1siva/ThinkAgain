import { getLevelSeed } from '../../core/utils/level-progression';
import { createSeededRng } from '../../core/utils/seeded-rng';

export type NonoCellState = 'empty' | 'filled' | 'marked';

export interface NonogramPuzzle {
  level: number;
  size: number;
  solution: boolean[][];
  rowClues: number[][];
  colClues: number[][];
}

export function computeLineClues(line: readonly boolean[]): number[] {
  const runs: number[] = [];
  let current = 0;
  for (const cell of line) {
    if (cell) {
      current++;
    } else if (current > 0) {
      runs.push(current);
      current = 0;
    }
  }
  if (current > 0) runs.push(current);
  return runs.length > 0 ? runs : [0];
}

export function getNonogramSize(level: number): number {
  if (level <= 10) return 5;
  if (level <= 25) return 6;
  if (level <= 50) return 7;
  return 8;
}

export function generateNonogramPuzzle(level: number): NonogramPuzzle {
  const rng = createSeededRng(getLevelSeed('nonogram', level));
  const size = getNonogramSize(level);
  const density = level <= 10 ? 0.58 : level <= 25 ? 0.54 : level <= 50 ? 0.5 : 0.48;

  const solution: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => rng() < density)
  );

  // Guarantee every row and column has at least one filled cell for satisfying solvability
  for (let r = 0; r < size; r++) {
    if (!solution[r].some(Boolean)) {
      solution[r][Math.floor(rng() * size)] = true;
    }
  }
  for (let c = 0; c < size; c++) {
    if (!solution.some((row) => row[c])) {
      solution[Math.floor(rng() * size)][c] = true;
    }
  }

  const rowClues = solution.map((row) => computeLineClues(row));
  const colClues = Array.from({ length: size }, (_, c) =>
    computeLineClues(solution.map((row) => row[c]))
  );

  return { level, size, solution, rowClues, colClues };
}

export function isNonogramSolved(board: NonoCellState[][], puzzle: NonogramPuzzle): boolean {
  const size = puzzle.size;
  for (let r = 0; r < size; r++) {
    const clue = computeLineClues(board[r].map((v) => v === 'filled'));
    if (clue.length !== puzzle.rowClues[r].length || clue.some((n, i) => n !== puzzle.rowClues[r][i])) {
      return false;
    }
  }
  for (let c = 0; c < size; c++) {
    const clue = computeLineClues(board.map((row) => row[c] === 'filled'));
    if (clue.length !== puzzle.colClues[c].length || clue.some((n, i) => n !== puzzle.colClues[c][i])) {
      return false;
    }
  }
  return true;
}
