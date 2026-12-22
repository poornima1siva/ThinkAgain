import { createSeededRng } from '../../core/utils/seeded-rng';
import { DigitComparison, MemoryEvaluation } from './number-memory.model';

export function generateNumberSequence(length: number, seed?: string | number): string {
  const safeLength = Math.max(1, Math.floor(length));
  const rng = seed !== undefined ? createSeededRng(seed) : Math.random;
  let result = String(Math.floor(rng() * 9) + 1); // Avoid ambiguous leading zero
  for (let i = 1; i < safeLength; i++) {
    result += String(Math.floor(rng() * 10));
  }
  return result;
}

export function sanitizeDigitInput(raw: string): string {
  return raw.replace(/\D+/g, '');
}

export function evaluateMemoryAnswer(expected: string, enteredRaw: string): MemoryEvaluation {
  const entered = sanitizeDigitInput(enteredRaw);
  const maxLen = Math.max(expected.length, entered.length);
  const comparisons: DigitComparison[] = [];
  let correctDigits = 0;

  for (let i = 0; i < maxLen; i++) {
    const expChar = expected[i] ?? '';
    const entChar = entered[i] ?? '';
    const match = expChar !== '' && expChar === entChar;
    if (match) correctDigits++;
    comparisons.push({
      index: i,
      expected: expChar,
      entered: entChar,
      match,
    });
  }

  const isExact = entered === expected;
  const digitAccuracy =
    expected.length > 0 ? Math.round((correctDigits / maxLen) * 100) : 0;

  return {
    isExact,
    comparisons,
    correctDigits,
    totalDigits: expected.length,
    digitAccuracy,
  };
}
