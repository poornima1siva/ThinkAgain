import {
  ALL_WORDLE_WORDS,
  evaluateWordleGuess,
  getWordleMaxGuesses,
  pickWordleTarget,
} from './wordle.logic';

describe('Wordle Logic', () => {
  it('contains only uppercase 5-letter alphabetic words', () => {
    for (const w of ALL_WORDLE_WORDS) {
      expect(/^[A-Z]{5}$/.test(w)).toBe(true);
    }
  });

  it('picks deterministic target words per level and tightens guesses on Master (101+)', () => {
    expect(pickWordleTarget(7)).toBe(pickWordleTarget(7));
    expect(getWordleMaxGuesses(1)).toBe(6);
    expect(getWordleMaxGuesses(100)).toBe(6);
    expect(getWordleMaxGuesses(101)).toBe(5);
  });

  it('evaluates exact matches cleanly', () => {
    const res = evaluateWordleGuess('BRAIN', 'BRAIN');
    expect(res.every((t) => t.state === 'correct')).toBe(true);
  });

  it('handles duplicate letters strictly without double-counting', () => {
    // Target has one E (pos 4), guess has two E (pos 1, 3) -> wait: APPLE vs EEEEE
    const res = evaluateWordleGuess('APPLE', 'EEEEE');
    expect(res.map((t) => t.state)).toEqual(['absent', 'absent', 'absent', 'absent', 'correct']);

    // Target has two P (pos 1,2); guess has three P (pos 0,1,3)
    const res2 = evaluateWordleGuess('APPLE', 'PPXPY');
    expect(res2.map((t) => t.state)).toEqual(['present', 'correct', 'absent', 'absent', 'absent']);
  });
});
