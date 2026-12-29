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
    title: 'Number Memory — ThinkAgain',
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
    path: 'games/wordle',
    title: 'Wordle — ThinkAgain',
    loadComponent: () => import('./features/wordle/wordle.component').then((m) => m.Wordle),
  },
  {
    path: 'games/word-connections',
    title: 'Word Connections — ThinkAgain',
    loadComponent: () =>
      import('./features/word-connections/word-connections.component').then(
        (m) => m.WordConnections
      ),
  },
  {
    path: 'games/word-search',
    title: 'Word Search Challenge — ThinkAgain',
    loadComponent: () =>
      import('./features/word-search/word-search.component').then((m) => m.WordSearch),
  },
  {
    path: 'games/numberle',
    title: 'Numberle — ThinkAgain',
    loadComponent: () => import('./features/numberle/numberle.component').then((m) => m.Numberle),
  },
  {
    path: 'games/waffle',
    title: 'Waffle — ThinkAgain',
    loadComponent: () => import('./features/waffle/waffle.component').then((m) => m.Waffle),
  },
  {
    path: 'games/nonogram',
    title: 'Nonogram — ThinkAgain',
    loadComponent: () => import('./features/nonogram/nonogram.component').then((m) => m.Nonogram),
  },
  {
    path: 'games/rush-hour',
    title: 'Rush Hour — ThinkAgain',
    loadComponent: () =>
      import('./features/rush-hour/rush-hour.component').then((m) => m.RushHour),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
