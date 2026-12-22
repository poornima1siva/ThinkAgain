import { Difficulty } from '../../core/models/game.model';

export type MemoryPhase = 'ready' | 'memorize' | 'recall' | 'result';

export interface DifficultyConfig {
  baseDigits: number;
  memorizeSeconds: number;
  label: string;
}

export const MEMORY_CONFIG: Record<Difficulty, DifficultyConfig> = {
  easy: {
    baseDigits: 5,
    memorizeSeconds: 5,
    label: '5 digits start · 5s view',
  },
  medium: {
    baseDigits: 6,
    memorizeSeconds: 5,
    label: '6 digits start · 5s view',
  },
  hard: {
    baseDigits: 7,
    memorizeSeconds: 5,
    label: '7 digits start · 5s view',
  },
};

export interface DigitComparison {
  index: number;
  expected: string;
  entered: string;
  match: boolean;
}

export interface MemoryEvaluation {
  isExact: boolean;
  comparisons: DigitComparison[];
  correctDigits: number;
  totalDigits: number;
  digitAccuracy: number;
}
