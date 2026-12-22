import { GameId, GameMeta } from '../models/game.model';

export const GAMES_CATALOG: readonly GameMeta[] = [
  {
    id: 'sudoku',
    title: 'Sudoku',
    shortTitle: 'Sudoku',
    route: '/games/sudoku',
    description: 'Fill the 9×9 grid so every row, column, and 3×3 box contains 1 through 9 with zero repeats.',
    skillTag: 'Logic',
    difficultyLabel: 'Easy · Medium · Hard',
    estimatedTime: '5–15 min',
    accentBg: 'var(--tint-sudoku-bg)',
    accentFg: 'var(--tint-sudoku-fg)',
  },
  {
    id: 'number-memory',
    title: '5-Digit Number Memory',
    shortTitle: 'Number Memory',
    route: '/games/number-memory',
    description: 'Study a random digit sequence for 5 seconds, then recall it exactly from memory as rounds grow longer.',
    skillTag: 'Memory',
    difficultyLabel: 'Easy · Medium · Hard',
    estimatedTime: '1–3 min',
    accentBg: 'var(--tint-memory-bg)',
    accentFg: 'var(--tint-memory-fg)',
  },
  {
    id: 'chess-puzzle',
    title: 'Chess Puzzle',
    shortTitle: 'Chess Puzzle',
    route: '/games/chess-puzzle',
    description: 'Read curated positions powered by a real chess engine and find the strongest tactical move.',
    skillTag: 'Strategy',
    difficultyLabel: 'Easy · Medium · Hard',
    estimatedTime: '2–5 min',
    accentBg: 'var(--tint-chess-bg)',
    accentFg: 'var(--tint-chess-fg)',
  },
  {
    id: 'spot-difference',
    title: 'Spot the Difference',
    shortTitle: 'Spot Difference',
    route: '/games/spot-difference',
    description: 'Compare two original illustrated scenes side by side and catch every subtle visual change.',
    skillTag: 'Focus',
    difficultyLabel: 'Easy · Medium · Hard',
    estimatedTime: '2–4 min',
    accentBg: 'var(--tint-spot-bg)',
    accentFg: 'var(--tint-spot-fg)',
  },
  {
    id: 'code-breaker',
    title: 'Code Breaker',
    shortTitle: 'Code Breaker',
    route: '/games/code-breaker',
    description: 'Deduce the hidden 4-colour sequence within limited attempts using exact and partial match clues.',
    skillTag: 'Deduction',
    difficultyLabel: 'Easy · Medium · Hard',
    estimatedTime: '2–6 min',
    accentBg: 'var(--tint-code-bg)',
    accentFg: 'var(--tint-code-fg)',
  },
] as const;

export function getGameMeta(id: GameId): GameMeta {
  return GAMES_CATALOG.find((game) => game.id === id) ?? GAMES_CATALOG[0];
}
