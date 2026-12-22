import { Routes } from '@angular/router';
import { ChessPuzzle } from './features/chess-puzzle/chess-puzzle.component';
import { CodeBreaker } from './features/code-breaker/code-breaker.component';
import { Home } from './features/home/home.component';
import { NumberMemory } from './features/number-memory/number-memory.component';
import { SpotDifference } from './features/spot-difference/spot-difference.component';
import { Sudoku } from './features/sudoku/sudoku.component';

export const routes: Routes = [
  {
    path: '',
    title: 'ThinkAgain — Think independently. Challenge your mind.',
    component: Home,
  },
  {
    path: 'games/sudoku',
    title: 'Sudoku — ThinkAgain',
    component: Sudoku,
  },
  {
    path: 'games/number-memory',
    title: '5-Digit Number Memory — ThinkAgain',
    component: NumberMemory,
  },
  {
    path: 'games/chess-puzzle',
    title: 'Chess Puzzle — ThinkAgain',
    component: ChessPuzzle,
  },
  {
    path: 'games/spot-difference',
    title: 'Spot the Difference — ThinkAgain',
    component: SpotDifference,
  },
  {
    path: 'games/code-breaker',
    title: 'Code Breaker — ThinkAgain',
    component: CodeBreaker,
  },
  {
    path: '**',
    redirectTo: '',
  },
];
