import { Component, input } from '@angular/core';

export type IconName =
  | 'sudoku'
  | 'number-memory'
  | 'chess-puzzle'
  | 'spot-difference'
  | 'code-breaker'
  | 'arrow-left'
  | 'arrow-right'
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
  | 'spark';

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
        @case ('arrow-left') {
          <path d="M19 12H5M11 6l-6 6 6 6" />
        }
        @case ('arrow-right') {
          <path d="M5 12h14M13 6l6 6-6 6" />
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
