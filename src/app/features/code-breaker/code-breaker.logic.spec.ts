import { evaluateGuess, generateSecretCode } from './code-breaker.logic';

describe('Code Breaker Logic', () => {
  it('generates 4 unique colours when duplicates are disabled (Easy)', () => {
    for (let i = 0; i < 15; i++) {
      const code = generateSecretCode(4, false, `easy-${i}`);
      expect(code).toHaveLength(4);
      expect(new Set(code).size).toBe(4);
    }
  });

  it('produces reproducible secret codes with the same seed', () => {
    expect(generateSecretCode(4, true, 'daily-cb')).toEqual(
      generateSecretCode(4, true, 'daily-cb')
    );
  });

  it('evaluates exact matches and zero matches cleanly', () => {
    expect(evaluateGuess(['coral', 'amber', 'forest', 'cobalt'], ['coral', 'amber', 'forest', 'cobalt'])).toEqual({
      exact: 4,
      misplaced: 0,
    });
    expect(evaluateGuess(['coral', 'coral', 'amber', 'amber'], ['plum', 'teal', 'forest', 'cobalt'])).toEqual({
      exact: 0,
      misplaced: 0,
    });
  });

  it('evaluates permutations without false exact counts', () => {
    expect(evaluateGuess(['coral', 'amber', 'forest', 'cobalt'], ['cobalt', 'forest', 'amber', 'coral'])).toEqual({
      exact: 0,
      misplaced: 4,
    });
  });

  it('never double-counts duplicate colours', () => {
    // Secret has two corals (pos 0, 1). Guess has three corals (pos 0, 2, 3).
    // Expected: 1 exact (pos 0) + 1 misplaced (pos 1 matched by one extra coral) = { exact: 1, misplaced: 1 }
    expect(evaluateGuess(['coral', 'coral', 'cobalt', 'forest'], ['coral', 'amber', 'coral', 'coral'])).toEqual({
      exact: 1,
      misplaced: 1,
    });

    // Secret has one coral. Guess is all coral -> exactly 1 exact, 0 misplaced.
    expect(evaluateGuess(['coral', 'amber', 'forest', 'cobalt'], ['coral', 'coral', 'coral', 'coral'])).toEqual({
      exact: 1,
      misplaced: 0,
    });
  });
});
