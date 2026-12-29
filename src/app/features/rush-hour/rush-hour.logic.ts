import { getLevelSeed } from '../../core/utils/level-progression';
import { createSeededRng } from '../../core/utils/seeded-rng';

export type Orientation = 'h' | 'v';

export interface Vehicle {
  id: string;
  row: number;
  col: number;
  length: 2 | 3;
  orientation: Orientation;
  color: string;
  isTarget?: boolean;
}

export interface RushHourPuzzle {
  level: number;
  vehicles: Vehicle[];
  optimalMoves: number;
}

export const GRID_SIZE = 6;
export const EXIT_ROW = 2;

const VEHICLE_COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#0ea5e9',
  '#f97316', '#14b8a6', '#eab308', '#ec4899', '#64748b',
];

export function cloneVehicles(vehicles: readonly Vehicle[]): Vehicle[] {
  return vehicles.map((v) => ({ ...v }));
}

export function buildOccupancy(vehicles: readonly Vehicle[]): (string | null)[][] {
  const grid: (string | null)[][] = Array.from({ length: GRID_SIZE }, () =>
    Array<string | null>(GRID_SIZE).fill(null)
  );
  for (const v of vehicles) {
    for (let i = 0; i < v.length; i++) {
      const r = v.orientation === 'v' ? v.row + i : v.row;
      const c = v.orientation === 'h' ? v.col + i : v.col;
      if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
        grid[r][c] = v.id;
      }
    }
  }
  return grid;
}

export function canMoveVehicle(
  vehicles: readonly Vehicle[],
  vehicleId: string,
  delta: -1 | 1
): boolean {
  const v = vehicles.find((item) => item.id === vehicleId);
  if (!v) return false;
  const occ = buildOccupancy(vehicles);

  if (v.orientation === 'h') {
    const checkCol = delta === -1 ? v.col - 1 : v.col + v.length;
    if (checkCol < 0 || checkCol >= GRID_SIZE) return false;
    return occ[v.row][checkCol] === null;
  } else {
    const checkRow = delta === -1 ? v.row - 1 : v.row + v.length;
    if (checkRow < 0 || checkRow >= GRID_SIZE) return false;
    return occ[checkRow][v.col] === null;
  }
}

export function moveVehicle(
  vehicles: readonly Vehicle[],
  vehicleId: string,
  delta: -1 | 1
): Vehicle[] | null {
  if (!canMoveVehicle(vehicles, vehicleId, delta)) return null;
  return vehicles.map((v) => {
    if (v.id !== vehicleId) return { ...v };
    return v.orientation === 'h' ? { ...v, col: v.col + delta } : { ...v, row: v.row + delta };
  });
}

export function isRushHourSolved(vehicles: readonly Vehicle[]): boolean {
  const target = vehicles.find((v) => v.isTarget);
  return Boolean(target && target.row === EXIT_ROW && target.col + target.length === GRID_SIZE);
}

function stateKey(vehicles: readonly Vehicle[]): string {
  return vehicles.map((v) => `${v.row}${v.col}`).join(',');
}

/**
 * Exact BFS solver returning optimal minimum single-step moves,
 * or null if unsolvable within maxStates.
 */
export function solveRushHour(initial: readonly Vehicle[], maxStates = 6000): number | null {
  if (isRushHourSolved(initial)) return 0;

  const visited = new Set<string>([stateKey(initial)]);
  const queue: { state: Vehicle[]; depth: number }[] = [{ state: cloneVehicles(initial), depth: 0 }];
  let head = 0;

  while (head < queue.length && visited.size < maxStates) {
    const current = queue[head++];
    for (const v of current.state) {
      for (const delta of [-1, 1] as const) {
        const next = moveVehicle(current.state, v.id, delta);
        if (!next) continue;
        if (isRushHourSolved(next)) return current.depth + 1;
        const key = stateKey(next);
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({ state: next, depth: current.depth + 1 });
        }
      }
    }
  }
  return null;
}

const CURATED_STARTERS: readonly Vehicle[][] = [
  // 1 blocker -> easy onboarding
  [
    { id: 'X', row: 2, col: 1, length: 2, orientation: 'h', color: '#ef4444', isTarget: true },
    { id: 'A', row: 1, col: 4, length: 3, orientation: 'v', color: '#3b82f6' },
    { id: 'B', row: 4, col: 2, length: 2, orientation: 'h', color: '#10b981' },
  ],
  // 2 blockers
  [
    { id: 'X', row: 2, col: 0, length: 2, orientation: 'h', color: '#ef4444', isTarget: true },
    { id: 'A', row: 1, col: 2, length: 2, orientation: 'v', color: '#3b82f6' },
    { id: 'B', row: 0, col: 4, length: 3, orientation: 'v', color: '#f59e0b' },
    { id: 'C', row: 3, col: 2, length: 2, orientation: 'h', color: '#10b981' },
    { id: 'D', row: 4, col: 4, length: 2, orientation: 'h', color: '#8b5cf6' },
  ],
  // Classic multi-step puzzle
  [
    { id: 'X', row: 2, col: 1, length: 2, orientation: 'h', color: '#ef4444', isTarget: true },
    { id: 'A', row: 0, col: 0, length: 2, orientation: 'h', color: '#10b981' },
    { id: 'B', row: 1, col: 0, length: 3, orientation: 'v', color: '#8b5cf6' },
    { id: 'C', row: 1, col: 3, length: 3, orientation: 'v', color: '#3b82f6' },
    { id: 'D', row: 0, col: 5, length: 3, orientation: 'v', color: '#f59e0b' },
    { id: 'E', row: 4, col: 4, length: 2, orientation: 'h', color: '#0ea5e9' },
    { id: 'F', row: 5, col: 2, length: 3, orientation: 'h', color: '#14b8a6' },
  ],
];

export function generateRushHourPuzzle(level: number): RushHourPuzzle {
  const rng = createSeededRng(getLevelSeed('rush-hour', level));
  const minMoves = level <= 10 ? 3 : level <= 25 ? 6 : level <= 50 ? 9 : 11;
  const targetBlockers = Math.min(8, 3 + Math.floor((level - 1) / 12));

  // First 3 levels use curated starters for instant smooth learning curve
  if (level <= CURATED_STARTERS.length) {
    const vehicles = cloneVehicles(CURATED_STARTERS[level - 1]);
    return { level, vehicles, optimalMoves: solveRushHour(vehicles) ?? 4 };
  }

  for (let attempt = 0; attempt < 30; attempt++) {
    const vehicles: Vehicle[] = [
      {
        id: 'X',
        row: EXIT_ROW,
        col: Math.floor(rng() * 2),
        length: 2,
        orientation: 'h',
        color: '#ef4444',
        isTarget: true,
      },
    ];

    // Guarantee at least one vertical blocker in front of the red car
    const firstBlockCol = vehicles[0].col + 2 + Math.floor(rng() * (4 - vehicles[0].col - 2));
    if (firstBlockCol < GRID_SIZE) {
      const len = rng() > 0.5 ? 2 : 3;
      const startRow = len === 3 ? 0 : Math.floor(rng() * 2) + 1;
      vehicles.push({
        id: 'B0',
        row: startRow,
        col: firstBlockCol,
        length: len,
        orientation: 'v',
        color: VEHICLE_COLORS[0],
      });
    }

    for (let i = 1; i < targetBlockers + 2; i++) {
      const occ = buildOccupancy(vehicles);
      const orient: Orientation = rng() > 0.48 ? 'v' : 'h';
      const len: 2 | 3 = rng() > 0.72 ? 3 : 2;
      const maxR = orient === 'v' ? GRID_SIZE - len : GRID_SIZE - 1;
      const maxC = orient === 'h' ? GRID_SIZE - len : GRID_SIZE - 1;
      const r = Math.floor(rng() * (maxR + 1));
      const c = Math.floor(rng() * (maxC + 1));
      if (orient === 'h' && r === EXIT_ROW) continue; // Keep exit lane clear of horizontal cars

      let fits = true;
      for (let k = 0; k < len; k++) {
        const rr = orient === 'v' ? r + k : r;
        const cc = orient === 'h' ? c + k : c;
        if (occ[rr][cc] !== null) {
          fits = false;
          break;
        }
      }
      if (!fits) continue;

      vehicles.push({
        id: `B${i}`,
        row: r,
        col: c,
        length: len,
        orientation: orient,
        color: VEHICLE_COLORS[i % VEHICLE_COLORS.length],
      });
      if (vehicles.length >= targetBlockers + 1) break;
    }

    const optimal = solveRushHour(vehicles, 3500);
    if (optimal !== null && optimal >= minMoves) {
      return { level, vehicles, optimalMoves: optimal };
    }
  }

  // Deterministic guaranteed-solvable fallback
  const fallback = cloneVehicles(CURATED_STARTERS[level % CURATED_STARTERS.length]);
  return { level, vehicles: fallback, optimalMoves: solveRushHour(fallback) ?? 5 };
}
