import {
  evaluateConnectionSelection,
  generateConnectionsPuzzle,
} from './word-connections.logic';

describe('Word Connections Logic', () => {
  it('generates 4 non-overlapping categories totaling 16 distinct words', () => {
    for (const level of [1, 15, 52, 105]) {
      const p = generateConnectionsPuzzle(level);
      expect(p.groups).toHaveLength(4);
      expect(p.shuffledWords).toHaveLength(16);
      expect(new Set(p.shuffledWords).size).toBe(16);
    }
  });

  it('produces identical puzzles for the same level', () => {
    expect(generateConnectionsPuzzle(12)).toEqual(generateConnectionsPuzzle(12));
  });

  it('detects exact match and one-away guesses accurately', () => {
    const p = generateConnectionsPuzzle(3);
    const g0 = p.groups[0];
    expect(evaluateConnectionSelection(g0.words, p.groups).matchedGroup?.category).toBe(
      g0.category
    );

    const oneOff = [g0.words[0], g0.words[1], g0.words[2], p.groups[1].words[0]];
    const evalOne = evaluateConnectionSelection(oneOff, p.groups);
    expect(evalOne.matchedGroup).toBeNull();
    expect(evalOne.oneAway).toBe(true);
  });
});
