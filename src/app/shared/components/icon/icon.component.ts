import { Component, input } from '@angular/core';

export type IconName =
  | 'sudoku'
  | 'number-memory'
  | 'chess-puzzle'
  | 'spot-difference'
  | 'code-breaker'
  | 'wordle'
  | 'word-connections'
  | 'word-search'
  | 'numberle'
  | 'waffle'
  | 'nonogram'
  | 'rush-hour'
  | 'arrow-left'
  | 'arrow-right'
  | 'chevron-left'
  | 'chevron-right'
  | 'restart'
  | 'clock'
  | 'check'
  | 'x'
  | 'flame'
  | 'trophy'
  | 'target'
  | 'calendar'
  | 'eye'
  | 'eye-off'
  | 'lightbulb'
  | 'backspace'
  | 'trash'
  | 'spark'
  | 'lock'
  | 'shuffle'
  | 'undo'
  | 'grid';

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      [attr.stroke-width]="strokeWidth()"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      class="ta-icon"
    >
      @switch (name()) {
        @case ('sudoku') {
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
        }
        @case ('number-memory') {
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <path d="M7.5 10.5l1.5-1.5v6M13 10.5c0-.8.7-1.5 1.5-1.5s1.5.7 1.5 1.5c0 1.4-3 2.3-3 4.5h3" />
        }
        @case ('chess-puzzle') {
          <path d="M19 21H5v-2l2-2h10l2 2v2z" />
          <path d="M8 17c0-3 1.5-5 1.5-7L7 8l1-3 3 1 2-3 2 3 2-1v3c0 2.5-1.5 4.5-1 9" />
          <circle cx="11.5" cy="8.5" r="0.7" fill="currentColor" stroke="none" />
        }
        @case ('spot-difference') {
          <circle cx="9.5" cy="12" r="5.5" />
          <circle cx="14.5" cy="12" r="5.5" stroke-dasharray="2.5 2.5" />
        }
        @case ('code-breaker') {
          <circle cx="8" cy="8" r="2.6" />
          <circle cx="16" cy="8" r="2.6" fill="currentColor" fill-opacity="0.22" />
          <circle cx="8" cy="16" r="2.6" fill="currentColor" fill-opacity="0.22" />
          <circle cx="16" cy="16" r="2.6" />
        }
        @case ('wordle') {
          <rect x="3" y="4" width="5" height="6" rx="1" fill="currentColor" fill-opacity="0.28" />
          <rect x="9.5" y="4" width="5" height="6" rx="1" />
          <rect x="16" y="4" width="5" height="6" rx="1" />
          <rect x="3" y="13" width="5" height="6" rx="1" />
          <rect x="9.5" y="13" width="5" height="6" rx="1" fill="currentColor" fill-opacity="0.28" />
          <rect x="16" y="13" width="5" height="6" rx="1" fill="currentColor" fill-opacity="0.28" />
        }
        @case ('word-connections') {
          <rect x="3" y="4" width="8" height="4" rx="1.2" fill="currentColor" fill-opacity="0.25" />
          <rect x="13" y="4" width="8" height="4" rx="1.2" fill="currentColor" fill-opacity="0.25" />
          <rect x="3" y="10" width="8" height="4" rx="1.2" />
          <rect x="13" y="10" width="8" height="4" rx="1.2" />
          <rect x="3" y="16" width="8" height="4" rx="1.2" />
          <rect x="13" y="16" width="8" height="4" rx="1.2" />
        }
        @case ('word-search') {
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4.5 4.5" />
          <path d="M8.5 11h5M11 8.5v5" />
        }
        @case ('numberle') {
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <path d="M7 9.5h4M9 7.5v4M14 9.5h3M7 15h10" />
        }
        @case ('waffle') {
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
          <rect x="9" y="9" width="6" height="6" fill="currentColor" fill-opacity="0.22" stroke="none" />
        }
        @case ('nonogram') {
          <rect x="3" y="3" width="18" height="18" rx="2.5" />
          <rect x="4" y="4" width="6" height="6" fill="currentColor" stroke="none" />
          <rect x="14" y="4" width="6" height="6" fill="currentColor" stroke="none" />
          <rect x="9" y="10" width="5" height="5" fill="currentColor" stroke="none" />
          <rect x="4" y="15" width="16" height="5" fill="currentColor" stroke="none" fill-opacity="0.65" />
        }
        @case ('rush-hour') {
          <rect x="3" y="8" width="11" height="8" rx="2" fill="currentColor" fill-opacity="0.25" />
          <path d="M16 12h5M18.5 9.5L21 12l-2.5 2.5" />
          <path d="M5 18h14" />
        }
        @case ('arrow-left') {
          <path d="M19 12H5M11 6l-6 6 6 6" />
        }
        @case ('arrow-right') {
          <path d="M5 12h14M13 6l6 6-6 6" />
        }
        @case ('chevron-left') {
          <path d="M15 18l-6-6 6-6" />
        }
        @case ('chevron-right') {
          <path d="M9 18l6-6-6-6" />
        }
        @case ('restart') {
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        }
        @case ('clock') {
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.2 2" />
        }
        @case ('check') {
          <path d="M20 6L9 17l-5-5" />
        }
        @case ('x') {
          <path d="M18 6L6 18M6 6l12 12" />
        }
        @case ('flame') {
          <path d="M12 3c.5 3.2-2.2 5-2.2 8 0 1.7 1.2 3 2.7 3s2.5-1 2.5-2.6c0-.8-.2-1.6-.6-2.3 2 1.4 3.6 3.7 3.6 6.4a6 6 0 0 1-12 0c0-4.2 3-7.6 6-12.5z" />
        }
        @case ('trophy') {
          <path d="M6 9H4a2 2 0 0 1-2-2V5h4M18 9h2a2 2 0 0 0 2-2V5h-4" />
          <path d="M6 4h12v5a6 6 0 0 1-12 0V4z" />
          <path d="M12 15v4M8 21h8M9 19h6" />
        }
        @case ('target') {
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
        }
        @case ('calendar') {
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        }
        @case ('eye') {
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
          <circle cx="12" cy="12" r="3" />
        }
        @case ('eye-off') {
          <path d="M10.7 5.1A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.2 3.2M6.2 6.2A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
          <path d="M3 3l18 18" />
        }
        @case ('lightbulb') {
          <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.3 1 2.1v.2h6v-.2c0-.8.3-1.6 1-2.1A7 7 0 0 0 12 2z" />
        }
        @case ('backspace') {
          <path d="M21 5H9l-7 7 7 7h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z" />
          <path d="M17 9l-6 6M11 9l6 6" />
        }
        @case ('trash') {
          <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
        }
        @case ('spark') {
          <path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2z" />
        }
        @case ('lock') {
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        }
        @case ('shuffle') {
          <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
        }
        @case ('undo') {
          <path d="M3 7v6h6" />
          <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
        }
        @case ('grid') {
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 0;
    }
    .ta-icon {
      display: block;
      flex-shrink: 0;
    }
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input<number>(18);
  readonly strokeWidth = input<number>(1.85);
}
