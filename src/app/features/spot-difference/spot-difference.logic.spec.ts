import {
  findMatchingDifference,
  mapClientPointToViewBox,
} from './spot-difference.logic';
import { SPOT_SCENES } from './spot-scenes.data';

describe('Spot the Difference Logic & Scenes', () => {
  it('defines valid non-empty scenes with all hit-boxes inside the 600x400 viewBox', () => {
    for (const scene of SPOT_SCENES) {
      expect(scene.differences.length).toBeGreaterThanOrEqual(5);
      for (const diff of scene.differences) {
        expect(diff.x).toBeGreaterThan(0);
        expect(diff.x).toBeLessThan(scene.viewBoxWidth);
        expect(diff.y).toBeGreaterThan(0);
        expect(diff.y).toBeLessThan(scene.viewBoxHeight);
        expect(diff.radius).toBeGreaterThanOrEqual(24);
      }
    }
  });

  it('maps responsive DOM click coordinates accurately into SVG viewBox space', () => {
    const mapped = mapClientPointToViewBox(250, 200, {
      left: 100,
      top: 100,
      width: 300,
      height: 200,
    });
    expect(mapped).toEqual({ x: 300, y: 200 });
  });

  it('detects hits within radius and ignores already found differences', () => {
    const scene = SPOT_SCENES[0];
    const target = scene.differences[0];
    const hit = findMatchingDifference(target.x + 10, target.y - 8, scene.differences, new Set());
    expect(hit?.id).toBe(target.id);

    const repeated = findMatchingDifference(
      target.x,
      target.y,
      scene.differences,
      new Set([target.id])
    );
    expect(repeated).toBeNull();
  });

  it('returns null when clicking outside every difference region', () => {
    const scene = SPOT_SCENES[0];
    expect(findMatchingDifference(15, 385, scene.differences, new Set())).toBeNull();
  });
});
