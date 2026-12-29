import {
  computeLineClues,
  generateNonogramPuzzle,
  isNonogramSolved,
  NonoCellState,
} from './nonogram.logic';

describe('Nonogram Logic', () => {
  it('computes run-length clues accurately including empty lines', () => {
    expect(computeLineClues([false, false, false])).toEqual([0]);
    expect(computeLineClues([true, true, false, true, true, true])).toEqual([2, 3]);
    expect(computeLineClues([true, false, true, false, true])).toEqual([1, 1, 1]);
  });

  it('generates deterministic puzzles with matching row and column clues', () => {
    for (const lvl of [1, 15, 35, 105]) {
      const p = generateNonogramPuzzle(lvl);
      expect(p).toEqual(generateNonogramPuzzle(lvl));
      expect(p.rowClues).toHaveLength(p.size);
      expect(p.colClues).toHaveLength(p.size);
      const solvedBoard: NonoCellState[][] = p.solution.map((row) =>
        row.map((v) => (v ? 'filled' : 'empty'))
      );
      expect(isNonogramSolved(solvedBoard, p)).toBe(true);
    }
  });
});
