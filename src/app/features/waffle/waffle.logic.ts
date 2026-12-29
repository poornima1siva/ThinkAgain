import { getLevelSeed } from '../../core/utils/level-progression';
import { createSeededRng } from '../../core/utils/seeded-rng';

export type WaffleTileState = 'hole' | 'correct' | 'present' | 'absent';

export interface WaffleCell {
  row: number;
  col: number;
  letter: string;
  target: string;
  isHole: boolean;
  state: WaffleTileState;
}

export interface VerifiedWaffleDef {
  row0: string;
  row2: string;
  row4: string;
  col0: string;
  col2: string;
  col4: string;
}

export interface WafflePuzzle {
  level: number;
  maxSwaps: number;
  grid: WaffleCell[][];
}

export const VERIFIED_WAFFLE_BANK: readonly VerifiedWaffleDef[] = [
  { row0: 'DREAM', row2: 'AWARD', row4: 'TOTAL', col0: 'DRAFT', col2: 'EXACT', col4: 'MODEL' },
  { row0: 'GRAPE', row2: 'TRACE', row4: 'SWEET', col0: 'GATES', col2: 'AWAKE', col4: 'EVENT' },
  { row0: 'CLEAR', row2: 'ARRAY', row4: 'RURAL', col0: 'CHAIR', col2: 'ERROR', col4: 'ROYAL' },
  { row0: 'VOICE', row2: 'TRACE', row4: 'SWEET', col0: 'VOTES', col2: 'IMAGE', col4: 'EVENT' },
  { row0: 'SMILE', row2: 'TRACE', row4: 'SWEET', col0: 'SATES', col2: 'IMAGE', col4: 'EVENT' },
  { row0: 'GRAPE', row2: 'THOSE', row4: 'SWEET', col0: 'GATES', col2: 'ABOVE', col4: 'EVENT' },
  { row0: 'SPACE', row2: 'TRIBE', row4: 'SWEET', col0: 'SATES', col2: 'AGILE', col4: 'EVENT' },
  { row0: 'GRAPE', row2: 'TRIBE', row4: 'SWEET', col0: 'GATES', col2: 'AGILE', col4: 'EVENT' },
];

export function isHoleCoord(r: number, c: number): boolean {
  return r % 2 === 1 && c % 2 === 1;
}

export function buildWaffleTargetGrid(def: VerifiedWaffleDef): string[][] {
  const g: string[][] = Array.from({ length: 5 }, () => Array<string>(5).fill(''));
  for (let i = 0; i < 5; i++) {
    g[0][i] = def.row0[i];
    g[2][i] = def.row2[i];
    g[4][i] = def.row4[i];
    g[i][0] = def.col0[i];
    g[i][2] = def.col2[i];
    g[i][4] = def.col4[i];
  }
  return g;
}

export function evaluateWaffleGrid(grid: WaffleCell[][]): WaffleCell[][] {
  const next = grid.map((row) =>
    row.map((cell) => ({
      ...cell,
      state: cell.isHole
        ? ('hole' as WaffleTileState)
        : cell.letter === cell.target
          ? ('correct' as WaffleTileState)
          : ('absent' as WaffleTileState),
    }))
  );

  const markLine = (coords: [number, number][]) => {
    const remainingTargetCounts = new Map<string, number>();
    for (const [r, c] of coords) {
      if (next[r][c].letter !== next[r][c].target) {
        const t = next[r][c].target;
        remainingTargetCounts.set(t, (remainingTargetCounts.get(t) ?? 0) + 1);
      }
    }
    for (const [r, c] of coords) {
      if (next[r][c].letter === next[r][c].target) continue;
      const ch = next[r][c].letter;
      const avail = remainingTargetCounts.get(ch) ?? 0;
      if (avail > 0) {
        next[r][c].state = 'present';
        remainingTargetCounts.set(ch, avail - 1);
      }
    }
  };

  for (const idx of [0, 2, 4]) {
    markLine([0, 1, 2, 3, 4].map((c) => [idx, c]));
    markLine([0, 1, 2, 3, 4].map((r) => [r, idx]));
  }

  return next;
}

export function isWaffleSolved(grid: WaffleCell[][]): boolean {
  return grid.every((row) => row.every((cell) => cell.isHole || cell.letter === cell.target));
}

export function generateWafflePuzzle(level: number): WafflePuzzle {
  const rng = createSeededRng(getLevelSeed('waffle', level));
  const def = VERIFIED_WAFFLE_BANK[(level - 1) % VERIFIED_WAFFLE_BANK.length];
  const targetGrid = buildWaffleTargetGrid(def);

  const grid: WaffleCell[][] = Array.from({ length: 5 }, (_, r) =>
    Array.from({ length: 5 }, (_, c) => {
      const hole = isHoleCoord(r, c);
      return {
        row: r,
        col: c,
        letter: hole ? '' : targetGrid[r][c],
        target: hole ? '' : targetGrid[r][c],
        isHole: hole,
        state: hole ? 'hole' : 'correct',
      };
    })
  );

  // Scramble with K guaranteed-reversible swaps (keep intersections mostly locked on Beginner)
  const swappable: [number, number][] = [];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (isHoleCoord(r, c)) continue;
      // Keep corners fixed on early levels for smoother onboarding
      if (level <= 10 && r % 2 === 0 && c % 2 === 0) continue;
      swappable.push([r, c]);
    }
  }

  const swapCount = Math.min(10, 5 + Math.floor((level - 1) / 8));
  for (let i = 0; i < swapCount; i++) {
    const aIdx = Math.floor(rng() * swappable.length);
    let bIdx = Math.floor(rng() * swappable.length);
    if (bIdx === aIdx) bIdx = (aIdx + 1) % swappable.length;
    const [r1, c1] = swappable[aIdx];
    const [r2, c2] = swappable[bIdx];
    const tmp = grid[r1][c1].letter;
    grid[r1][c1].letter = grid[r2][c2].letter;
    grid[r2][c2].letter = tmp;
  }

  // Ensure puzzle isn't already solved after random swaps
  if (isWaffleSolved(grid) && swappable.length >= 2) {
    const [r1, c1] = swappable[0];
    const [r2, c2] = swappable[1];
    const tmp = grid[r1][c1].letter;
    grid[r1][c1].letter = grid[r2][c2].letter;
    grid[r2][c2].letter = tmp;
  }

  const maxSwaps = Math.max(swapCount + 4, level > 50 ? 13 : 15);
  return {
    level,
    maxSwaps,
    grid: evaluateWaffleGrid(grid),
  };
}
