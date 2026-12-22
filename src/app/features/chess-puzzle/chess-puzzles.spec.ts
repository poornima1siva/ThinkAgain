import { Chess } from 'chess.js';
import { CHESS_PUZZLES } from './chess-puzzles.data';

describe('Chess Puzzles Dataset Verification', () => {
  it('has unique IDs and covers all three difficulties', () => {
    const ids = new Set(CHESS_PUZZLES.map((p) => p.id));
    expect(ids.size).toBe(CHESS_PUZZLES.length);
    expect(CHESS_PUZZLES.some((p) => p.difficulty === 'easy')).toBe(true);
    expect(CHESS_PUZZLES.some((p) => p.difficulty === 'medium')).toBe(true);
    expect(CHESS_PUZZLES.some((p) => p.difficulty === 'hard')).toBe(true);
  });

  for (const puzzle of CHESS_PUZZLES) {
    it(`verifies FEN and complete legal solution line for "${puzzle.id}"`, () => {
      const chess = new Chess(puzzle.fen);
      expect(chess.turn()).toBe(puzzle.playerColor);
      expect(puzzle.solutionMoves.length).toBeGreaterThan(0);

      for (let i = 0; i < puzzle.solutionMoves.length; i++) {
        const uci = puzzle.solutionMoves[i];
        const from = uci.slice(0, 2);
        const to = uci.slice(2, 4);
        const promotion = uci.length > 4 ? uci[4] : undefined;

        const move = chess.move({ from, to, promotion });
        expect(move, `Move ${uci} at ply ${i} should be legal`).not.toBeNull();

        // For multi-move forced mate puzzles, verify opponent reply is forced (only 1 legal move)
        if (i % 2 === 0 && i + 1 < puzzle.solutionMoves.length && puzzle.expectCheckmate) {
          const legalReplies = chess.moves({ verbose: true });
          expect(
            legalReplies.length,
            `Opponent reply after ${uci} in ${puzzle.id} should be forced`
          ).toBe(1);
        }
      }

      if (puzzle.expectCheckmate) {
        expect(chess.isCheckmate()).toBe(true);
      }
    });
  }
});
