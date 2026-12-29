import { getLevelSeed } from '../../core/utils/level-progression';
import { createSeededRng } from '../../core/utils/seeded-rng';

export type CalcState = 'empty' | 'tbd' | 'correct' | 'present' | 'absent';

export interface CalcTile {
  char: string;
  state: CalcState;
}

/**
 * Safely evaluates a simple arithmetic expression containing digits and + - * /
 * using operator precedence — zero eval() or Function() usage.
 */
export function evaluateArithmeticExpression(expr: string): number | null {
  if (!/^\d+([+\-*/]\d+)*$/.test(expr)) return null;

  const numbers: number[] = [];
  const ops: string[] = [];
  let i = 0;

  while (i < expr.length) {
    let numStr = '';
    while (i < expr.length && expr[i] >= '0' && expr[i] <= '9') {
      numStr += expr[i++];
    }
    if (numStr.length > 1 && numStr.startsWith('0')) return null; // Reject leading zeros
    numbers.push(Number(numStr));
    if (i < expr.length) {
      ops.push(expr[i++]);
    }
  }

  // Pass 1: handle * and /
  const addNums: number[] = [numbers[0]];
  const addOps: string[] = [];
  for (let idx = 0; idx < ops.length; idx++) {
    const op = ops[idx];
    const rhs = numbers[idx + 1];
    if (op === '*') {
      addNums[addNums.length - 1] *= rhs;
    } else if (op === '/') {
      if (rhs === 0 || addNums[addNums.length - 1] % rhs !== 0) return null;
      addNums[addNums.length - 1] /= rhs;
    } else {
      addOps.push(op);
      addNums.push(rhs);
    }
  }

  // Pass 2: handle + and -
  let total = addNums[0];
  for (let idx = 0; idx < addOps.length; idx++) {
    total = addOps[idx] === '+' ? total + addNums[idx + 1] : total - addNums[idx + 1];
  }
  return Number.isFinite(total) ? total : null;
}

export function isValidEquation(equation: string): boolean {
  const parts = equation.split('=');
  if (parts.length !== 2) return false;
  const [lhs, rhs] = parts;
  if (!lhs || !/^\d+$/.test(rhs)) return false;
  if (rhs.length > 1 && rhs.startsWith('0')) return false;
  const computed = evaluateArithmeticExpression(lhs);
  return computed !== null && computed === Number(rhs);
}

export function generateNumberleEquation(level: number): string {
  const rng = createSeededRng(getLevelSeed('numberle', level));
  const targetLen = level <= 10 ? 6 : level <= 50 ? 7 : 8;

  for (let attempt = 0; attempt < 500; attempt++) {
    const useMul = level > 10 && rng() > 0.45;
    const useDiv = level > 25 && rng() > 0.72;

    if (useDiv) {
      const b = 2 + Math.floor(rng() * 8);
      const q = 2 + Math.floor(rng() * 14);
      const a = b * q;
      const eq = `${a}/${b}=${q}`;
      if (eq.length === targetLen && isValidEquation(eq)) return eq;
      continue;
    }

    if (useMul) {
      const a = 2 + Math.floor(rng() * 12);
      const b = 2 + Math.floor(rng() * 12);
      const eq = `${a}*${b}=${a * b}`;
      if (eq.length === targetLen && isValidEquation(eq)) return eq;
      continue;
    }

    const op = rng() > 0.4 ? '+' : '-';
    if (op === '+') {
      const a = 2 + Math.floor(rng() * 48);
      const b = 2 + Math.floor(rng() * 48);
      const eq = `${a}+${b}=${a + b}`;
      if (eq.length === targetLen && isValidEquation(eq)) return eq;
    } else {
      const a = 12 + Math.floor(rng() * 85);
      const b = 2 + Math.floor(rng() * (a - 3));
      const eq = `${a}-${b}=${a - b}`;
      if (eq.length === targetLen && isValidEquation(eq)) return eq;
    }
  }

  // Deterministic guaranteed-valid fallback per length
  if (targetLen === 6) return '8+9=17';
  if (targetLen === 7) return '12+4=16';
  return '12+34=46';
}

export function evaluateNumberleGuess(target: string, guess: string): CalcTile[] {
  const result: CalcTile[] = Array.from({ length: target.length }, (_, i) => ({
    char: guess[i] ?? '',
    state: 'absent' as CalcState,
  }));

  const counts = new Map<string, number>();
  for (let i = 0; i < target.length; i++) {
    if (guess[i] === target[i]) {
      result[i].state = 'correct';
    } else {
      counts.set(target[i], (counts.get(target[i]) ?? 0) + 1);
    }
  }

  for (let i = 0; i < target.length; i++) {
    if (result[i].state === 'correct') continue;
    const ch = guess[i];
    const avail = counts.get(ch) ?? 0;
    if (avail > 0) {
      result[i].state = 'present';
      counts.set(ch, avail - 1);
    }
  }

  return result;
}
