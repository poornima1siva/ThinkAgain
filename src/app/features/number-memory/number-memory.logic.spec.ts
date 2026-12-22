import {
  evaluateMemoryAnswer,
  generateNumberSequence,
  sanitizeDigitInput,
} from './number-memory.logic';

describe('Number Memory Logic', () => {
  it('generates sequences of the exact requested length without leading zeros', () => {
    for (const length of [5, 6, 7, 10]) {
      const seq = generateNumberSequence(length, `seed-${length}`);
      expect(seq).toHaveLength(length);
      expect(/^[1-9][0-9]*$/.test(seq)).toBe(true);
    }
  });

  it('produces identical sequences for identical seeds', () => {
    expect(generateNumberSequence(5, 'daily-test')).toBe(
      generateNumberSequence(5, 'daily-test')
    );
  });

  it('evaluates exact matches accurately', () => {
    const res = evaluateMemoryAnswer('48291', '48291');
    expect(res.isExact).toBe(true);
    expect(res.correctDigits).toBe(5);
    expect(res.digitAccuracy).toBe(100);
  });

  it('flags mismatched and extra digits without falsely granting exact match', () => {
    const res = evaluateMemoryAnswer('48291', '489912');
    expect(res.isExact).toBe(false);
    expect(res.correctDigits).toBe(4);
    expect(res.comparisons).toHaveLength(6);
    expect(res.comparisons[2].match).toBe(false);
    expect(res.comparisons[5].expected).toBe('');
    expect(res.comparisons[5].entered).toBe('2');
  });

  it('strips non-numeric characters from user input', () => {
    expect(sanitizeDigitInput('48-29 1a')).toBe('48291');
  });
});
