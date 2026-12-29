import {
  generateWordSearchPuzzle,
  getLineCells,
} from './word-search.logic';

describe('Word Search Logic', () => {
  it('places every word accurately inside the generated grid across levels', () => {
    for (const level of [1, 15, 35, 105]) {
      const p = generateWordSearchPuzzle(level);
      expect(p.placedWords.length).toBeGreaterThanOrEqual(4);
      for (const pw of p.placedWords) {
        const spelled = pw.cells.map((c) => p.grid[c.row][c.col]).join('');
        expect(spelled).toBe(pw.word);
      }
    }
  });

  it('produces reproducible grids per level', () => {
    expect(generateWordSearchPuzzle(10)).toEqual(generateWordSearchPuzzle(10));
  });

  it('computes straight horizontal, vertical, and diagonal line cells only', () => {
    expect(getLineCells({ row: 1, col: 1 }, { row: 1, col: 4 })).toEqual([
      { row: 1, col: 1 },
      { row: 1, col: 2 },
      { row: 1, col: 3 },
      { row: 1, col: 4 },
    ]);
    expect(getLineCells({ row: 0, col: 0 }, { row: 2, col: 2 })).toHaveLength(3);
    expect(getLineCells({ row: 0, col: 0 }, { row: 1, col: 2 })).toBeNull();
  });
});
