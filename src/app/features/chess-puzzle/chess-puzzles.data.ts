import { ChessPuzzleDef } from './chess-puzzle.model';

export const CHESS_PUZZLES: readonly ChessPuzzleDef[] = [
  // EASY (Mate in 1)
  {
    id: 'easy-back-rank',
    title: 'Back-Rank Basics',
    theme: 'Back-Rank Mate',
    difficulty: 'easy',
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['e1e8'],
    expectCheckmate: true,
    hint: 'Black’s king has no escape squares behind its own pawns.',
    explanation:
      'Re8# is checkmate. Because the f7, g7, and h7 pawns trap the Black king on the 8th rank, the rook delivers an immediate back-rank mate.',
  },
  {
    id: 'easy-scholars-mate',
    title: 'Vulnerable f7 Square',
    theme: 'Mate in 1',
    difficulty: 'easy',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    playerColor: 'w',
    solutionMoves: ['h5f7'],
    expectCheckmate: true,
    hint: 'Look at the f7 pawn — only Black’s king defends it.',
    explanation:
      'Qxf7# wins immediately. Supported by the bishop on c4, the queen captures the weak f7 square and gives checkmate.',
  },
  {
    id: 'easy-smothered-mate-1',
    title: 'Corner Trap',
    theme: 'Smothered Mate',
    difficulty: 'easy',
    fen: '6rk/6pp/7N/8/8/8/6PP/6K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['h6f7'],
    expectCheckmate: true,
    hint: 'A knight can check the king over its own blocking pieces.',
    explanation:
      'Nf7# is a classic smothered mate. Black’s king is completely boxed in by its rook on g8 and pawns on g7 and h7.',
  },

  // MEDIUM (Forks & Mate in 2)
  {
    id: 'medium-royal-fork',
    title: 'The Royal Fork',
    theme: 'Knight Fork',
    difficulty: 'medium',
    fen: 'r3k3/pp3ppp/8/3N4/8/8/PPP2PPP/R3K2R w KQ - 0 1',
    playerColor: 'w',
    solutionMoves: ['d5c7'],
    hint: 'Look for a knight jump that gives check and attacks an undefended rook.',
    explanation:
      'Nc7+ forks the Black king on e8 and the rook on a8. Once the king moves out of check, White wins the rook cleanly.',
  },
  {
    id: 'medium-deflection-mate-2',
    title: 'Back-Rank Deflection',
    theme: 'Mate in 2',
    difficulty: 'medium',
    fen: '3r2k1/5ppp/8/8/8/4Q3/5PPP/4R1K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['e3e8', 'd8e8', 'e1e8'],
    expectCheckmate: true,
    hint: 'Sacrifice the queen on the back rank to deflect the defending rook.',
    explanation:
      '1. Qe8+ forces 1...Rxe8, clearing the d8 defender and allowing 2. Rxe8# back-rank checkmate.',
  },
  {
    id: 'medium-rook-battery-mate-2',
    title: 'Overloaded Defender',
    theme: 'Mate in 2',
    difficulty: 'medium',
    fen: '2rr2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['d2d8', 'c8d8', 'd1d8'],
    expectCheckmate: true,
    hint: 'Black’s rooks look solid, but both are tied down to defending the 8th rank.',
    explanation:
      '1. Qxd8+! checks the king and forces 1...Rxd8, after which 2. Rxd8# delivers back-rank checkmate.',
  },

  // HARD (Iconic Tactical Combinations)
  {
    id: 'hard-philidor-smothered',
    title: 'Philidor’s Legacy',
    theme: 'Smothered Mate in 2',
    difficulty: 'hard',
    fen: 'r4r1k/6pp/7N/8/8/1Q6/6PP/6K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['b3g8', 'f8g8', 'h6f7'],
    expectCheckmate: true,
    hint: 'Use a dramatic queen sacrifice along the a2–g8 diagonal to seal the corner.',
    explanation:
      '1. Qg8+! forces 1...Rxg8 (the king cannot take because the knight guards g8), setting up 2. Nf7# smothered checkmate!',
  },
  {
    id: 'hard-black-corridor-mate',
    title: 'Black’s Counterstrike',
    theme: 'Back-Rank Mate in 2',
    difficulty: 'hard',
    fen: '6k1/5ppp/8/8/4r3/4q3/5PPP/3R2K1 b - - 0 1',
    playerColor: 'b',
    solutionMoves: ['e3e1', 'd1e1', 'e4e1'],
    expectCheckmate: true,
    hint: 'Playing as Black, force the White rook off its defensive duty on d1.',
    explanation:
      '1...Qe1+! deflects the only defender with 2. Rxe1, and 2...Rxe1# finishes with checkmate on the first rank.',
  },
  {
    id: 'hard-family-fork',
    title: 'Triple Royal Fork',
    theme: 'Family Fork',
    difficulty: 'hard',
    fen: '2r3k1/5ppp/2q5/3N4/8/8/5PPP/4R1K1 w - - 0 1',
    playerColor: 'w',
    solutionMoves: ['d5e7'],
    hint: 'Find a knight check that simultaneously targets Black’s king, queen, and rook.',
    explanation:
      'Ne7+ is a devastating family fork, checking the king on g8 while attacking both the queen on c6 and the rook on c8. White wins the queen decisively.',
  },
];
