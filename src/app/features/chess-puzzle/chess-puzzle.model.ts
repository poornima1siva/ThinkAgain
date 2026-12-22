import { Difficulty } from '../../core/models/game.model';

export type ChessSide = 'w' | 'b';

export interface ChessPuzzleDef {
  id: string;
  title: string;
  theme: string;
  difficulty: Difficulty;
  fen: string;
  playerColor: ChessSide;
  /**
   * Solution line in UCI format (e.g. 'e1e8', 'f7f8q').
   * Even indices (0, 2, ...) are player moves; odd indices (1, 3, ...) are opponent replies.
   */
  solutionMoves: string[];
  expectCheckmate?: boolean;
  hint: string;
  explanation: string;
}

export interface BoardSquare {
  square: string;
  rank: number;
  file: number;
  isLight: boolean;
  pieceCode: string | null; // e.g. 'wK', 'bP'
}

export interface PendingPromotion {
  from: string;
  to: string;
}
