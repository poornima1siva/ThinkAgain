import {
  evaluateWaffleGrid,
  generateWafflePuzzle,
  isWaffleSolved,
  VERIFIED_WAFFLE_BANK,
} from './waffle.logic';

describe('Waffle Logic', () => {
  it('verifies all 9 intersections in every Waffle word grid template', () => {
    for (const def of VERIFIED_WAFFLE_BANK) {
      expect(def.row0[0]).toBe(def.col0[0]);
      expect(def.row0[2]).toBe(def.col2[0]);
      expect(def.row0[4]).toBe(def.col4[0]);
      expect(def.row2[0]).toBe(def.col0[2]);
      expect(def.row2[2]).toBe(def.col2[2]);
      expect(def.row2[4]).toBe(def.col4[2]);
      expect(def.row4[0]).toBe(def.col0[4]);
      expect(def.row4[2]).toBe(def.col2[4]);
      expect(def.row4[4]).toBe(def.col4[4]);
    }
  });

  it('generates scrambled yet solvable deterministic puzzles across levels', () => {
    for (const lvl of [1, 15, 45, 105]) {
      const p = generateWafflePuzzle(lvl);
      expect(isWaffleSolved(p.grid)).toBe(false);
      // Same multiset of letters as targets
      const currentLetters = p.grid.flat().filter((c) => !c.isHole).map((c) => c.letter).sort().join('');
      const targetLetters = p.grid.flat().filter((c) => !c.isHole).map((c) => c.target).sort().join('');
      expect(currentLetters).toBe(targetLetters);
      expect(p).toEqual(generateWafflePuzzle(lvl));
    }
  });

  it('marks solved grid all correct', () => {
    const p = generateWafflePuzzle(2);
    const solved = evaluateWaffleGrid(
      p.grid.map((row) => row.map((c) => ({ ...c, letter: c.target })))
    );
    expect(isWaffleSolved(solved)).toBe(true);
    expect(solved.flat().filter((c) => !c.isHole).every((c) => c.state === 'correct')).toBe(true);
  });
});
