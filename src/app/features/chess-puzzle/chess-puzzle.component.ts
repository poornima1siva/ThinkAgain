import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Chess, Move, Square } from 'chess.js';
import { Difficulty } from '../../core/models/game.model';
import { DailyChallengeService } from '../../core/services/daily-challenge.service';
import { ProgressService } from '../../core/services/progress.service';
import { createSeededRng, formatDuration } from '../../core/utils/seeded-rng';
import { DifficultySelector } from '../../shared/components/difficulty-selector/difficulty-selector.component';
import { GameShell } from '../../shared/components/game-shell/game-shell.component';
import { Icon } from '../../shared/components/icon/icon.component';
import { LevelBar } from '../../shared/components/level-bar/level-bar.component';
import {
  ResultBanner,
  ResultStat,
} from '../../shared/components/result-banner/result-banner.component';
import { getLevelDifficulty } from '../../core/utils/level-progression';
import { ChessBoard } from './chess-board/chess-board.component';
import { BoardSquare, ChessPuzzleDef, PendingPromotion } from './chess-puzzle.model';
import { CHESS_PUZZLES } from './chess-puzzles.data';

type PuzzleStatus = 'playing' | 'solved' | 'revealed';

@Component({
  selector: 'app-chess-puzzle',
  standalone: true,
  imports: [GameShell, DifficultySelector, LevelBar, ChessBoard, ResultBanner, Icon],
  templateUrl: './chess-puzzle.component.html',
  styleUrl: './chess-puzzle.component.scss',
})
export class ChessPuzzle implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly progress = inject(ProgressService);
  private readonly dailyService = inject(DailyChallengeService);

  private chess = new Chess();
  private timerHandle: ReturnType<typeof setInterval> | null = null;
  private replyTimeout: ReturnType<typeof setTimeout> | null = null;
  private wrongTimeout: ReturnType<typeof setTimeout> | null = null;

  protected readonly difficulty = signal<Difficulty>('easy');
  protected readonly currentLevel = signal(1);
  protected readonly isDaily = signal(false);
  protected readonly puzzleIndex = signal(0);
  protected readonly activePuzzle = signal<ChessPuzzleDef>(CHESS_PUZZLES[0]);
  protected readonly plyIndex = signal(0);
  protected readonly status = signal<PuzzleStatus>('playing');
  protected readonly waitingForReply = signal(false);

  protected readonly boardSquares = signal<BoardSquare[]>([]);
  protected readonly selectedSquare = signal<string | null>(null);
  protected readonly legalTargets = signal<string[]>([]);
  protected readonly lastMoveFrom = signal<string | null>(null);
  protected readonly lastMoveTo = signal<string | null>(null);
  protected readonly checkSquare = signal<string | null>(null);
  protected readonly wrongSquare = signal<string | null>(null);
  protected readonly pendingPromotion = signal<PendingPromotion | null>(null);

  protected readonly showHint = signal(false);
  protected readonly wrongAttempts = signal(0);
  protected readonly feedbackText = signal<string>('');
  protected readonly elapsedSeconds = signal(0);
  protected readonly solvedPuzzleIds = signal<ReadonlySet<string>>(new Set());

  protected readonly filteredPuzzles = computed(() =>
    CHESS_PUZZLES.filter((p) => p.difficulty === this.difficulty())
  );

  protected readonly timerLabel = computed(() => formatDuration(this.elapsedSeconds()));

  protected readonly turnLabel = computed(() =>
    this.activePuzzle().playerColor === 'w' ? 'White to move' : 'Black to move'
  );

  protected readonly resultStats = computed<ResultStat[]>(() => [
    { label: 'Level', value: String(this.currentLevel()) },
    { label: 'Time', value: this.timerLabel() },
    { label: 'Wrong Tries', value: String(this.wrongAttempts()) },
    { label: 'Theme', value: this.activePuzzle().theme },
  ]);

  protected readonly interactive = computed(
    () => this.status() === 'playing' && !this.waitingForReply()
  );

  ngOnInit(): void {
    const resumeLevel = this.progress.getResumeLevel('chess-puzzle');
    this.currentLevel.set(resumeLevel);
    const params = this.route.snapshot.queryParamMap;
    const requestedDiff = params.get('difficulty') as Difficulty | null;

    if (params.get('daily') === '1') {
      const today = this.dailyService.today();
      if (today.game.id === 'chess-puzzle') {
        this.isDaily.set(true);
        this.difficulty.set(today.difficulty);
        const list = CHESS_PUZZLES.filter((p) => p.difficulty === today.difficulty);
        const rng = createSeededRng(today.seed);
        const pick = Math.floor(rng() * list.length);
        this.loadPuzzle(list[pick], pick);
        return;
      }
    }

    if (requestedDiff === 'easy' || requestedDiff === 'medium' || requestedDiff === 'hard') {
      this.difficulty.set(requestedDiff);
      this.loadPuzzle(this.filteredPuzzles()[0], 0);
      return;
    }

    this.loadLevelPuzzle(resumeLevel);
  }

  ngOnDestroy(): void {
    this.clearTimers();
  }

  protected onLevelChange(level: number): void {
    this.isDaily.set(false);
    this.currentLevel.set(level);
    this.loadLevelPuzzle(level);
  }

  protected changeDifficulty(diff: Difficulty): void {
    this.isDaily.set(false);
    this.difficulty.set(diff);
    this.loadPuzzle(this.filteredPuzzles()[0], 0);
  }

  protected selectPuzzleByIndex(idx: number): void {
    this.isDaily.set(false);
    const list = this.filteredPuzzles();
    const safeIdx = ((idx % list.length) + list.length) % list.length;
    this.loadPuzzle(list[safeIdx], safeIdx);
  }

  protected nextPuzzle(): void {
    const nextLevel = this.currentLevel() + 1;
    this.currentLevel.set(nextLevel);
    this.progress.setCurrentLevel('chess-puzzle', nextLevel);
    this.loadLevelPuzzle(nextLevel);
  }

  private loadLevelPuzzle(level: number): void {
    const diff = getLevelDifficulty(level);
    this.difficulty.set(diff);
    const pool = CHESS_PUZZLES.filter((p) => p.difficulty === diff);
    const source = pool.length > 0 ? pool : CHESS_PUZZLES;
    const idx = (level - 1) % source.length;
    this.loadPuzzle(source[idx], idx);
  }

  protected restartPuzzle(): void {
    this.loadPuzzle(this.activePuzzle(), this.puzzleIndex());
  }

  protected toggleHint(): void {
    this.showHint.update((v) => !v);
  }

  protected revealSolution(): void {
    if (this.status() !== 'playing') return;
    this.clearReplyTimer();
    this.chess = new Chess(this.activePuzzle().fen);

    let last: Move | null = null;
    for (const uci of this.activePuzzle().solutionMoves) {
      last = this.chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci.length > 4 ? uci[4] : undefined,
      });
    }

    this.lastMoveFrom.set(last?.from ?? null);
    this.lastMoveTo.set(last?.to ?? null);
    this.selectedSquare.set(null);
    this.legalTargets.set([]);
    this.pendingPromotion.set(null);
    this.status.set('revealed');
    this.syncBoard();
    this.stopTimer();

    this.progress.recordAttempt({
      gameId: 'chess-puzzle',
      difficulty: this.difficulty(),
      won: false,
      timeSeconds: this.elapsedSeconds(),
      isDaily: this.isDaily(),
    });
  }

  protected onSquareClick(square: string): void {
    if (!this.interactive() || this.pendingPromotion()) return;

    const currentSel = this.selectedSquare();
    const targets = this.legalTargets();

    // Attempt move if clicking a legal destination square
    if (currentSel && targets.includes(square)) {
      const movesFromSel = this.chess.moves({
        square: currentSel as Square,
        verbose: true,
      });
      const matching = movesFromSel.filter((m) => m.to === square);
      if (matching.some((m) => m.promotion)) {
        this.pendingPromotion.set({ from: currentSel, to: square });
        return;
      }
      this.attemptMove(currentSel, square);
      return;
    }

    // Select a piece belonging to the side to move
    const piece = this.chess.get(square as Square);
    if (piece && piece.color === this.chess.turn()) {
      if (currentSel === square) {
        this.clearSelection();
      } else {
        this.selectedSquare.set(square);
        const legal = this.chess.moves({ square: square as Square, verbose: true });
        this.legalTargets.set(legal.map((m) => m.to));
      }
      return;
    }

    this.clearSelection();
  }

  protected confirmPromotion(promotion: 'q' | 'r' | 'b' | 'n'): void {
    const pending = this.pendingPromotion();
    if (!pending) return;
    this.pendingPromotion.set(null);
    this.attemptMove(pending.from, pending.to, promotion);
  }

  protected cancelPromotion(): void {
    this.pendingPromotion.set(null);
    this.clearSelection();
  }

  private attemptMove(from: string, to: string, promotion?: string): void {
    const puzzle = this.activePuzzle();
    const expectedUci = puzzle.solutionMoves[this.plyIndex()];
    const candidateUci = `${from}${to}${promotion ?? ''}`;

    // Always validate move legality with chess.js first
    let executed: Move | null = null;
    try {
      executed = this.chess.move({ from, to, promotion });
    } catch {
      executed = null;
    }

    if (!executed) {
      this.clearSelection();
      return;
    }

    // Accept the expected line move OR any immediate checkmate if puzzle expects mate in 1
    const matchesSolution =
      candidateUci === expectedUci ||
      (Boolean(puzzle.expectCheckmate) &&
        this.plyIndex() === puzzle.solutionMoves.length - 1 &&
        this.chess.isCheckmate());

    if (!matchesSolution) {
      // Undo incorrect move immediately so the board stays clean and legal
      this.chess.undo();
      this.wrongAttempts.update((w) => w + 1);
      this.wrongSquare.set(to);
      this.feedbackText.set('Not the strongest move — try looking for a forcing check, capture, or fork.');
      this.clearSelection();
      if (this.wrongTimeout) clearTimeout(this.wrongTimeout);
      this.wrongTimeout = setTimeout(() => this.wrongSquare.set(null), 500);
      return;
    }

    this.lastMoveFrom.set(executed.from);
    this.lastMoveTo.set(executed.to);
    this.clearSelection();
    this.syncBoard();

    const nextPly = this.plyIndex() + 1;
    this.plyIndex.set(nextPly);

    // Puzzle complete?
    if (nextPly >= puzzle.solutionMoves.length) {
      this.completePuzzle();
      return;
    }

    // Auto-play the opponent's forced reply via chess.js after a short natural pause
    this.waitingForReply.set(true);
    this.feedbackText.set('Great move! Watch the response and find the follow-up…');
    const replyUci = puzzle.solutionMoves[nextPly];
    this.replyTimeout = setTimeout(() => {
      const replyMove = this.chess.move({
        from: replyUci.slice(0, 2),
        to: replyUci.slice(2, 4),
        promotion: replyUci.length > 4 ? replyUci[4] : undefined,
      });
      if (replyMove) {
        this.lastMoveFrom.set(replyMove.from);
        this.lastMoveTo.set(replyMove.to);
      }
      this.plyIndex.set(nextPly + 1);
      this.waitingForReply.set(false);
      this.feedbackText.set('Your turn — deliver the finishing blow!');
      this.syncBoard();
    }, 520);
  }

  private completePuzzle(): void {
    this.status.set('solved');
    this.solvedPuzzleIds.update((prev) => {
      const next = new Set(prev);
      next.add(this.activePuzzle().id);
      return next;
    });
    this.stopTimer();
    this.feedbackText.set('');
    const accuracy = Math.max(0, Math.round(100 / (1 + this.wrongAttempts())));

    this.progress.recordAttempt({
      gameId: 'chess-puzzle',
      difficulty: this.difficulty(),
      level: this.isDaily() ? undefined : this.currentLevel(),
      won: true,
      timeSeconds: this.elapsedSeconds(),
      score: Math.max(100, 500 - this.wrongAttempts() * 75),
      accuracyPercent: accuracy,
      isDaily: this.isDaily(),
    });
  }

  private loadPuzzle(puzzle: ChessPuzzleDef, idx: number): void {
    this.clearTimers();
    this.activePuzzle.set(puzzle);
    this.puzzleIndex.set(idx);
    this.chess = new Chess(puzzle.fen);
    this.plyIndex.set(0);
    this.status.set('playing');
    this.waitingForReply.set(false);
    this.selectedSquare.set(null);
    this.legalTargets.set([]);
    this.lastMoveFrom.set(null);
    this.lastMoveTo.set(null);
    this.wrongSquare.set(null);
    this.pendingPromotion.set(null);
    this.showHint.set(false);
    this.wrongAttempts.set(0);
    this.feedbackText.set('');
    this.elapsedSeconds.set(0);
    this.syncBoard();

    this.timerHandle = setInterval(() => {
      this.elapsedSeconds.update((s) => s + 1);
    }, 1000);
  }

  private syncBoard(): void {
    const board = this.chess.board();
    const squares: BoardSquare[] = [];
    let kingInCheck: string | null = null;
    const isCheck = this.chess.isCheck();
    const sideToMove = this.chess.turn();

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        const fileChar = String.fromCharCode(97 + c);
        const rankChar = String(8 - r);
        const sq = `${fileChar}${rankChar}`;
        const pieceCode = piece ? `${piece.color}${piece.type.toUpperCase()}` : null;

        if (isCheck && piece && piece.type === 'k' && piece.color === sideToMove) {
          kingInCheck = sq;
        }

        squares.push({
          square: sq,
          rank: 8 - r,
          file: c,
          isLight: (r + c) % 2 === 0,
          pieceCode,
        });
      }
    }

    this.checkSquare.set(kingInCheck);
    this.boardSquares.set(squares);
  }

  private clearSelection(): void {
    this.selectedSquare.set(null);
    this.legalTargets.set([]);
  }

  private clearReplyTimer(): void {
    if (this.replyTimeout !== null) {
      clearTimeout(this.replyTimeout);
      this.replyTimeout = null;
    }
  }

  private stopTimer(): void {
    if (this.timerHandle !== null) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
  }

  private clearTimers(): void {
    this.stopTimer();
    this.clearReplyTimer();
    if (this.wrongTimeout !== null) {
      clearTimeout(this.wrongTimeout);
      this.wrongTimeout = null;
    }
  }
}
