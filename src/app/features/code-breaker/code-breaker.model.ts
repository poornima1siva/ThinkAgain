import { Difficulty } from '../../core/models/game.model';

export type CodeColorId = 'coral' | 'amber' | 'forest' | 'cobalt' | 'plum' | 'teal';

export interface CodeColor {
  id: CodeColorId;
  name: string;
  hex: string;
  ring: string;
  symbol: string; // Accessible colorblind-friendly mark
}

export const CODE_COLORS: readonly CodeColor[] = [
  { id: 'coral', name: 'Coral', hex: '#D6523C', ring: '#A93A27', symbol: '●' },
  { id: 'amber', name: 'Amber', hex: '#E4A82E', ring: '#B57F16', symbol: '▲' },
  { id: 'forest', name: 'Green', hex: '#2D8A5E', ring: '#1F6343', symbol: '■' },
  { id: 'cobalt', name: 'Blue', hex: '#3468B5', ring: '#244A85', symbol: '◆' },
  { id: 'plum', name: 'Plum', hex: '#7A4B94', ring: '#59346E', symbol: '★' },
  { id: 'teal', name: 'Teal', hex: '#228F94', ring: '#16676B', symbol: '✚' },
] as const;

export interface CodeBreakerConfig {
  codeLength: number;
  maxAttempts: number;
  allowDuplicates: boolean;
  ruleSummary: string;
}

export const CODE_BREAKER_CONFIG: Record<Difficulty, CodeBreakerConfig> = {
  easy: {
    codeLength: 4,
    maxAttempts: 10,
    allowDuplicates: false,
    ruleSummary: 'Unique colours · 10 attempts',
  },
  medium: {
    codeLength: 4,
    maxAttempts: 10,
    allowDuplicates: true,
    ruleSummary: 'Duplicates allowed · 10 attempts',
  },
  hard: {
    codeLength: 4,
    maxAttempts: 8,
    allowDuplicates: true,
    ruleSummary: 'Duplicates allowed · 8 attempts',
  },
};

export interface GuessClue {
  exact: number;
  misplaced: number;
}

export interface GuessRecord {
  attemptNumber: number;
  colors: CodeColorId[];
  clue: GuessClue;
}
