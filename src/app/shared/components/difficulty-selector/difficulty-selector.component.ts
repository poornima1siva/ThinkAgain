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
      gap: 2px;
      padding: 3px;
      border-radius: var(--radius-sm);
      background: var(--bg-subtle);
      border: 1px solid var(--border-light);
    }

    .segment-btn {
      border: none;
      background: transparent;
      color: var(--ink-secondary);
      font-size: 0.82rem;
      font-weight: 600;
      padding: 0.38rem 0.8rem;
      border-radius: 7px;
      transition: background-color var(--transition-fast), color var(--transition-fast),
        box-shadow var(--transition-fast);

      &:hover:not(:disabled):not(.active) {
        color: var(--ink-primary);
      }

      &.active {
        background: var(--bg-surface);
        color: var(--ink-primary);
        box-shadow: var(--shadow-xs);
      }

      &:disabled {
        opacity: 0.5;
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
