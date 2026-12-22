import {
  countSolutions,
  generateSudokuPuzzle,
  isValidCompleteGrid,
} from './sudoku-generator';

describe('Sudoku Generator', () => {
  it('generates a valid complete 9x9 solution for every difficulty', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      const result = generateSudokuPuzzle(difficulty, `test-${difficulty}`);
      expect(isValidCompleteGrid(result.solution)).toBe(true);
      expect(result.difficulty).toBe(difficulty);
    }
  });

  it('produces puzzles with a strictly unique solution', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      const result = generateSudokuPuzzle(difficulty, `unique-${difficulty}`);
      expect(countSolutions(result.puzzle, 2)).toBe(1);
    }
  });

  it('creates reproducible puzzles when given the same seed', () => {
    const first = generateSudokuPuzzle('medium', 'daily-2026-12-22-sudoku');
    const second = generateSudokuPuzzle('medium', 'daily-2026-12-22-sudoku');
    expect(first.puzzle).toEqual(second.puzzle);
    expect(first.solution).toEqual(second.solution);
  });

  it('reduces clues monotonically across Easy, Medium, and Hard', () => {
    const easy = generateSudokuPuzzle('easy', 'clues-e');
    const medium = generateSudokuPuzzle('medium', 'clues-m');
    const hard = generateSudokuPuzzle('hard', 'clues-h');

    expect(easy.clueCount).toBeGreaterThan(medium.clueCount);
    expect(medium.clueCount).toBeGreaterThanOrEqual(hard.clueCount);
    expect(hard.clueCount).toBeLessThanOrEqual(30);
  });
});
