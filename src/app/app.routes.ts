import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'ThinkAgain — Think independently. Challenge your mind.',
    loadComponent: () =>
      import('./features/home/home.component').then((m) => m.Home),
  },
  {
    path: 'games/sudoku',
    title: 'Sudoku — ThinkAgain',
    loadComponent: () =>
      import('./features/sudoku/sudoku.component').then((m) => m.Sudoku),
  },
  {
    path: 'games/number-memory',
    title: '5-Digit Number Memory — ThinkAgain',
    loadComponent: () =>
      import('./features/number-memory/number-memory.component').then(
        (m) => m.NumberMemory
      ),
  },
  {
    path: 'games/chess-puzzle',
    title: 'Chess Puzzle — ThinkAgain',
    loadComponent: () =>
      import('./features/chess-puzzle/chess-puzzle.component').then(
        (m) => m.ChessPuzzle
      ),
  },
  {
    path: 'games/spot-difference',
    title: 'Spot the Difference — ThinkAgain',
    loadComponent: () =>
      import('./features/spot-difference/spot-difference.component').then(
        (m) => m.SpotDifference
      ),
  },
  {
    path: 'games/code-breaker',
    title: 'Code Breaker — ThinkAgain',
    loadComponent: () =>
      import('./features/code-breaker/code-breaker.component').then(
        (m) => m.CodeBreaker
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
