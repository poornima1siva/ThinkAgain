import {
  evaluateArithmeticExpression,
  evaluateNumberleGuess,
  generateNumberleEquation,
  isValidEquation,
} from './numberle.logic';

describe('Numberle Logic', () => {
  it('evaluates arithmetic expressions safely with operator precedence', () => {
    expect(evaluateArithmeticExpression('2+3*4')).toBe(14);
    expect(evaluateArithmeticExpression('20/4+3')).toBe(8);
    expect(evaluateArithmeticExpression('10/3')).toBeNull();
    expect(isValidEquation('12+34=46')).toBe(true);
    expect(isValidEquation('12+34=45')).toBe(false);
  });

  it('generates valid, deterministic equations across all milestone levels', () => {
    for (const lvl of [1, 10, 15, 30, 60, 105]) {
      const eq = generateNumberleEquation(lvl);
      expect(isValidEquation(eq), `Level ${lvl} equation "${eq}" must be valid`).toBe(true);
      expect(eq).toBe(generateNumberleEquation(lvl));
    }
  });

  it('evaluates exact and misplaced tiles without double counting', () => {
    const res = evaluateNumberleGuess('12+3=15', '12+3=15');
    expect(res.every((t) => t.state === 'correct')).toBe(true);
    const res2 = evaluateNumberleGuess('12+3=15', '11+5=16');
    expect(res2[0].state).toBe('correct');
    expect(res2[5].state).toBe('correct');
    expect(res2[1].state).toBe('absent'); // Both '1's in target are already matched exactly
    expect(res2[3].state).toBe('present'); // '5' belongs at index 6
  });
});
