import {
  generateRushHourPuzzle,
  isRushHourSolved,
  moveVehicle,
  solveRushHour,
} from './rush-hour.logic';

describe('Rush Hour Logic & BFS Solver', () => {
  it('generates guaranteed-solvable puzzles with valid optimal move counts', () => {
    for (const lvl of [1, 2, 3, 12, 30, 105]) {
      const p = generateRushHourPuzzle(lvl);
      expect(isRushHourSolved(p.vehicles)).toBe(false);
      expect(p.optimalMoves).toBeGreaterThanOrEqual(1);
      expect(solveRushHour(p.vehicles, 4000)).toBeGreaterThanOrEqual(1);
    }
  });

  it('prevents invalid overlapping or out-of-bounds moves', () => {
    const p = generateRushHourPuzzle(1);
    // Vehicle X is at (2,1) len 2 h; vehicle A is at (1,4) len 3 v.
    expect(moveVehicle(p.vehicles, 'X', 1)).not.toBeNull(); // moves to col 2 (occupies 2,3)
    const afterOne = moveVehicle(p.vehicles, 'X', 1)!;
    // Now blocked by vehicle A at col 4
    expect(moveVehicle(afterOne, 'X', 1)).toBeNull();
  });

  it('detects solved state when target car reaches the right exit edge', () => {
    const p = generateRushHourPuzzle(1);
    let s = moveVehicle(p.vehicles, 'A', 1)!; // row 2..4
    s = moveVehicle(s, 'A', 1)!; // row 3..5 — still blocks row 2? No, check!
    // Move A up instead: row 1 -> 0 (occupies 0,1,2) still blocks row 2.
    // Move A down to row 3 (occupies 3,4,5) -> row 2 is FREE!
    expect(s.find((v) => v.id === 'A')?.row).toBe(3);
    s = moveVehicle(s, 'X', 1)!;
    s = moveVehicle(s, 'X', 1)!;
    s = moveVehicle(s, 'X', 1)!;
    expect(isRushHourSolved(s)).toBe(true);
  });
});
