import { Difficulty } from '../../core/models/game.model';

export type SudokuGrid = number[][];

export interface SudokuPuzzle {
  puzzle: SudokuGrid;
  solution: SudokuGrid;
  difficulty: Difficulty;
  clueCount: number;
}

export interface SudokuCell {
  row: number;
  col: number;
  value: number;
  fixed: boolean;
  isMistake: boolean;
}
