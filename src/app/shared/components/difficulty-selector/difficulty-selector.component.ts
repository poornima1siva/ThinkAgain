import { Component, input, output } from '@angular/core';
import { Difficulty } from '../../../core/models/game.model';

@Component({
  selector: 'app-difficulty-selector',
  standalone: true,
  template: `
    <div class="segmented" role="radiogroup" [attr.aria-label]="ariaLabel()">
      @for (option of options; track option.value) {
        <button
          type="button"
          class="segment-btn"
          [class.active]="value() === option.value"
          [attr.aria-checked]="value() === option.value"
          [disabled]="disabled()"
          role="radio"
          (click)="select(option.value)"
        >
          {{ option.label }}
        </button>
      }
    </div>
  `,
  styles: `
    .segmented {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 3px;
      border-radius: var(--radius-sm);
      background: var(--bg-surface);
      border: 1px solid var(--border-light);
    }

    .segment-btn {
      border: none;
      background: transparent;
      color: var(--ink-muted);
      font-family: var(--font-display);
      font-size: 0.8rem;
      font-weight: 700;
      padding: 0.36rem 0.82rem;
      border-radius: 7px;
      transition: background-color var(--transition-fast), color var(--transition-fast),
        box-shadow var(--transition-fast);

      &:hover:not(:disabled):not(.active) {
        color: var(--ink-primary);
        background: var(--bg-subtle);
      }

      &.active {
        background: var(--accent-primary);
        color: var(--ink-inverse);
        box-shadow: 0 2px 10px -2px rgba(45, 212, 191, 0.45);
      }

      &:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
    }
  `,
})
export class DifficultySelector {
  readonly value = input.required<Difficulty>();
  readonly disabled = input<boolean>(false);
  readonly ariaLabel = input<string>('Difficulty');
  readonly valueChange = output<Difficulty>();

  protected readonly options: readonly { value: Difficulty; label: string }[] = [
    { value: 'easy', label: 'Easy' },
    { value: 'medium', label: 'Medium' },
    { value: 'hard', label: 'Hard' },
  ];

  protected select(difficulty: Difficulty): void {
    if (difficulty !== this.value() && !this.disabled()) {
      this.valueChange.emit(difficulty);
    }
  }
}
