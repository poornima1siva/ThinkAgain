import { Component, computed, input, output } from '@angular/core';
import { BoardSquare, ChessSide, PendingPromotion } from '../chess-puzzle.model';

@Component({
  selector: 'app-chess-board',
  standalone: true,
  template: `
    <div class="board-shell">
      <div
        class="board"
        [class.disabled]="interactive() === false"
        role="grid"
        aria-label="Chess board"
      >
        @for (sq of orderedSquares(); track sq.square; let idx = $index) {
          <button
            type="button"
            class="sq"
            [class.light]="sq.isLight"
            [class.dark]="!sq.isLight"
            [class.selected]="selectedSquare() === sq.square"
            [class.last-move]="lastMoveFrom() === sq.square || lastMoveTo() === sq.square"
            [class.in-check]="checkSquare() === sq.square"
            [class.wrong]="wrongSquare() === sq.square"
            [attr.aria-label]="squareAriaLabel(sq)"
            (click)="squareClick.emit(sq.square)"
          >
            @if (idx % 8 === 0) {
              <span class="coord rank">{{ sq.square[1] }}</span>
            }
            @if (idx >= 56) {
              <span class="coord file">{{ sq.square[0] }}</span>
            }

            @if (legalTargets().includes(sq.square)) {
              <span
                class="legal-marker"
                [class.capture]="sq.pieceCode !== null"
                aria-hidden="true"
              ></span>
            }

            @if (sq.pieceCode) {
              <img
                [src]="'chess-pieces/' + sq.pieceCode + '.svg'"
                [alt]="pieceAlt(sq.pieceCode)"
                class="piece"
                draggable="false"
              />
            }
          </button>
        }
      </div>

      @if (pendingPromotion()) {
        <div class="promo-overlay" role="dialog" aria-label="Choose promotion piece">
          <div class="promo-card animate-pop-in">
            <span class="promo-title">Promote pawn</span>
            <div class="promo-choices">
              @for (p of promotionChoices; track p) {
                <button
                  type="button"
                  class="promo-btn"
                  [attr.aria-label]="'Promote to ' + pieceName(p)"
                  (click)="promotionSelect.emit(p)"
                >
                  <img
                    [src]="'chess-pieces/' + orientation() + p.toUpperCase() + '.svg'"
                    [alt]="pieceName(p)"
                  />
                </button>
              }
            </div>
            <button type="button" class="btn btn-ghost promo-cancel" (click)="promotionCancel.emit()">
              Cancel
            </button>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .board-shell {
      position: relative;
      width: 100%;
      max-width: 520px;
      margin-inline: auto;
    }

    .board {
      display: grid;
      grid-template-columns: repeat(8, 1fr);
      aspect-ratio: 1;
      width: 100%;
      border-radius: 10px;
      overflow: hidden;
      border: 2px solid #2d322f;
      box-shadow: var(--shadow-md);
      user-select: none;

      &.disabled .sq {
        cursor: default;
      }
    }

    .sq {
      position: relative;
      display: grid;
      place-items: center;
      border: none;
      padding: 0;
      aspect-ratio: 1;
      transition: background-color 110ms ease;

      &.light {
        background: #f0ebe0;
        color: #5c6e60;
      }

      &.dark {
        background: #6d8f7e;
        color: #f0ebe0;
      }

      &.last-move.light {
        background: #e5dc9b;
      }

      &.last-move.dark {
        background: #b8b658;
      }

      &.selected.light,
      &.selected.dark {
        background: #f6e08a;
        box-shadow: inset 0 0 0 2.5px #1f4e46;
      }

      &.in-check {
        background: radial-gradient(circle, #e25353 0%, #c13232 68%, transparent 100%), #b63232;
      }

      &.wrong {
        animation: shakeX 300ms var(--ease-out);
        box-shadow: inset 0 0 0 3px var(--status-error);
      }

      &:focus-visible {
        outline: none;
        box-shadow: inset 0 0 0 2.5px var(--accent-primary);
        z-index: 3;
      }
    }

    .piece {
      width: 84%;
      height: 84%;
      pointer-events: none;
      filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.16));
      z-index: 2;
    }

    .legal-marker {
      position: absolute;
      width: 28%;
      height: 28%;
      border-radius: 50%;
      background: rgba(24, 24, 22, 0.24);
      z-index: 1;
      pointer-events: none;

      &.capture {
        width: 86%;
        height: 86%;
        background: transparent;
        border: 4px solid rgba(24, 24, 22, 0.28);
      }
    }

    .coord {
      position: absolute;
      font-family: var(--font-mono);
      font-size: clamp(0.55rem, 1.3vw, 0.7rem);
      font-weight: 700;
      line-height: 1;
      pointer-events: none;
      opacity: 0.78;

      &.rank {
        top: 3px;
        left: 4px;
      }

      &.file {
        bottom: 3px;
        right: 4px;
      }
    }

    .promo-overlay {
      position: absolute;
      inset: 0;
      background: rgba(24, 24, 22, 0.45);
      display: grid;
      place-items: center;
      border-radius: 10px;
      z-index: 10;
    }

    .promo-card {
      background: var(--bg-surface);
      padding: var(--space-4) var(--space-5);
      border-radius: var(--radius-md);
      box-shadow: var(--shadow-lg);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
    }

    .promo-title {
      font-weight: 700;
      font-size: 0.92rem;
    }

    .promo-choices {
      display: flex;
      gap: var(--space-2);
    }

    .promo-btn {
      width: 56px;
      height: 56px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-default);
      background: var(--bg-canvas);
      padding: 6px;

      &:hover {
        background: var(--accent-primary-soft);
        border-color: var(--accent-primary);
      }

      img {
        width: 100%;
        height: 100%;
      }
    }

    .promo-cancel {
      min-height: 32px;
      font-size: 0.82rem;
    }
  `,
})
export class ChessBoard {
  readonly squares = input.required<BoardSquare[]>();
  readonly orientation = input<ChessSide>('w');
  readonly selectedSquare = input<string | null>(null);
  readonly legalTargets = input<string[]>([]);
  readonly lastMoveFrom = input<string | null>(null);
  readonly lastMoveTo = input<string | null>(null);
  readonly checkSquare = input<string | null>(null);
  readonly wrongSquare = input<string | null>(null);
  readonly interactive = input<boolean>(true);
  readonly pendingPromotion = input<PendingPromotion | null>(null);

  readonly squareClick = output<string>();
  readonly promotionSelect = output<'q' | 'r' | 'b' | 'n'>();
  readonly promotionCancel = output<void>();

  protected readonly promotionChoices = ['q', 'r', 'b', 'n'] as const;

  protected readonly orderedSquares = computed(() => {
    const list = this.squares();
    return this.orientation() === 'w' ? list : [...list].reverse();
  });

  protected pieceName(code: string): string {
    const names: Record<string, string> = {
      k: 'King',
      q: 'Queen',
      r: 'Rook',
      b: 'Bishop',
      n: 'Knight',
      p: 'Pawn',
    };
    return names[code.toLowerCase()] ?? 'Piece';
  }

  protected pieceAlt(pieceCode: string): string {
    const color = pieceCode[0] === 'w' ? 'White' : 'Black';
    return `${color} ${this.pieceName(pieceCode[1])}`;
  }

  protected squareAriaLabel(sq: BoardSquare): string {
    if (!sq.pieceCode) return sq.square;
    return `${sq.square}, ${this.pieceAlt(sq.pieceCode)}`;
  }
}
