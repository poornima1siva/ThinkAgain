import { DifferenceSpot } from './spot-difference.model';

export function mapClientPointToViewBox(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  viewBoxWidth = 600,
  viewBoxHeight = 400
): { x: number; y: number } | null {
  if (rect.width <= 0 || rect.height <= 0) return null;
  const x = ((clientX - rect.left) / rect.width) * viewBoxWidth;
  const y = ((clientY - rect.top) / rect.height) * viewBoxHeight;
  if (x < 0 || x > viewBoxWidth || y < 0 || y > viewBoxHeight) {
    return null;
  }
  return { x, y };
}

export function findMatchingDifference(
  x: number,
  y: number,
  differences: readonly DifferenceSpot[],
  foundIds: ReadonlySet<string>
): DifferenceSpot | null {
  let closest: DifferenceSpot | null = null;
  let bestDist = Infinity;

  for (const diff of differences) {
    if (foundIds.has(diff.id)) continue;
    const dx = x - diff.x;
    const dy = y - diff.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= diff.radius && dist < bestDist) {
      bestDist = dist;
      closest = diff;
    }
  }

  return closest;
}
