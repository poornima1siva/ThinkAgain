import { Difficulty, GameId, MilestoneTier } from '../models/game.model';

export interface MilestoneInfo {
  tier: MilestoneTier;
  label: string;
  rangeLabel: string;
  difficulty: Difficulty;
  colorVar: string;
  bgVar: string;
}

export const MILESTONES: Record<MilestoneTier, MilestoneInfo> = {
  beginner: {
    tier: 'beginner',
    label: 'Beginner',
    rangeLabel: '1–10',
    difficulty: 'easy',
    colorVar: 'var(--status-success)',
    bgVar: 'var(--status-success-bg)',
  },
  intermediate: {
    tier: 'intermediate',
    label: 'Intermediate',
    rangeLabel: '11–25',
    difficulty: 'medium',
    colorVar: 'var(--tint-sudoku-fg)',
    bgVar: 'var(--tint-sudoku-bg)',
  },
  advanced: {
    tier: 'advanced',
    label: 'Advanced',
    rangeLabel: '26–50',
    difficulty: 'medium',
    colorVar: 'var(--tint-memory-fg)',
    bgVar: 'var(--tint-memory-bg)',
  },
  expert: {
    tier: 'expert',
    label: 'Expert',
    rangeLabel: '51–100',
    difficulty: 'hard',
    colorVar: 'var(--tint-code-fg)',
    bgVar: 'var(--tint-code-bg)',
  },
  master: {
    tier: 'master',
    label: 'Master',
    rangeLabel: '101+',
    difficulty: 'hard',
    colorVar: 'var(--tint-spot-fg)',
    bgVar: 'var(--tint-spot-bg)',
  },
};

export function sanitizeLevel(value: unknown, fallback = 1): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  const intVal = Math.floor(value);
  return intVal >= 1 ? intVal : fallback;
}

export function getMilestoneTier(level: number): MilestoneTier {
  const safe = sanitizeLevel(level);
  if (safe <= 10) return 'beginner';
  if (safe <= 25) return 'intermediate';
  if (safe <= 50) return 'advanced';
  if (safe <= 100) return 'expert';
  return 'master';
}

export function getMilestoneInfo(level: number): MilestoneInfo {
  return MILESTONES[getMilestoneTier(level)];
}

export function getLevelDifficulty(level: number): Difficulty {
  return getMilestoneInfo(level).difficulty;
}

export function getLevelSeed(gameId: GameId, level: number): string {
  return `thinkagain-${gameId}-lvl-${sanitizeLevel(level)}`;
}

/**
 * Smoothly interpolates a numeric value across unlimited levels (1 → ∞).
 * Approaches `cap` asymptotically after `masterLevel`.
 */
export function scaleByLevel(
  level: number,
  beginner: number,
  expert: number,
  masterLevel = 120
): number {
  const safe = sanitizeLevel(level);
  const t = Math.min(1, (safe - 1) / Math.max(1, masterLevel - 1));
  return beginner + (expert - beginner) * t;
}
