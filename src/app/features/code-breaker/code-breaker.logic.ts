import { createSeededRng } from '../../core/utils/seeded-rng';
import { CODE_COLORS, CodeColorId, GuessClue } from './code-breaker.model';

export function generateSecretCode(
  length: number,
  allowDuplicates: boolean,
  seed?: string | number
): CodeColorId[] {
  const rng = seed !== undefined ? createSeededRng(seed) : Math.random;
  const pool = CODE_COLORS.map((c) => c.id);

  if (!allowDuplicates) {
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, length);
  }

  return Array.from({ length }, () => pool[Math.floor(rng() * pool.length)]);
}

/**
 * Strict two-pass clue evaluator preventing duplicate colour double-counting:
 * Pass 1: count exact matches (colour + position) and mark consumed slots.
 * Pass 2: count misplaced colour matches using remaining frequency map.
 */
export function evaluateGuess(
  secret: readonly CodeColorId[],
  guess: readonly CodeColorId[]
): GuessClue {
  let exact = 0;
  const secretRemainder = new Map<CodeColorId, number>();
  const guessRemainder: CodeColorId[] = [];

  for (let i = 0; i < secret.length; i++) {
    if (guess[i] === secret[i]) {
      exact++;
    } else {
      secretRemainder.set(secret[i], (secretRemainder.get(secret[i]) ?? 0) + 1);
      guessRemainder.push(guess[i]);
    }
  }

  let misplaced = 0;
  for (const color of guessRemainder) {
    const available = secretRemainder.get(color) ?? 0;
    if (available > 0) {
      misplaced++;
      secretRemainder.set(color, available - 1);
    }
  }

  return { exact, misplaced };
}
