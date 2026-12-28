import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../icon/icon.component';

export interface ResultStat {
  label: string;
  value: string;
}

@Component({
  selector: 'app-result-banner',
  standalone: true,
  imports: [RouterLink, Icon],
  template: `
    <section
      class="result-card animate-pop-in"
      [class.success]="tone() === 'success'"
      [class.error]="tone() === 'error'"
      role="status"
      aria-live="polite"
    >
      <div class="result-head">
        <span class="result-icon">
          <app-icon [name]="tone() === 'success' ? 'trophy' : 'target'" [size]="20" />
        </span>
        <div>
          <h3>{{ title() }}</h3>
          <p>{{ message() }}</p>
        </div>
      </div>

      @if (stats().length > 0) {
        <div class="stats-row">
          @for (stat of stats(); track stat.label) {
            <div class="stat-item">
              <span class="stat-value mono-num">{{ stat.value }}</span>
              <span class="stat-label">{{ stat.label }}</span>
            </div>
          }
        </div>
      }

      <div class="actions">
        <button type="button" class="btn btn-primary" (click)="primaryAction.emit()">
          {{ primaryLabel() }}
        </button>
        @if (secondaryLabel()) {
          <button type="button" class="btn btn-secondary" (click)="secondaryAction.emit()">
            {{ secondaryLabel() }}
          </button>
        }
        <a routerLink="/" class="btn btn-ghost">Back to Home</a>
      </div>
    </section>
  `,
  styles: `
    .result-card {
      margin-top: var(--space-4);
      padding: var(--space-5) var(--space-6);
      border-radius: var(--radius-md);
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      box-shadow: var(--shadow-inset), var(--shadow-md);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);

      &.success {
        background: linear-gradient(145deg, rgba(16, 185, 129, 0.16), rgba(21, 24, 33, 0.96));
        border-color: var(--status-success-border);

        .result-icon {
          background: var(--status-success);
          color: #052216;
          box-shadow: 0 0 18px -4px rgba(52, 211, 153, 0.6);
        }
      }

      &.error {
        background: linear-gradient(145deg, rgba(244, 63, 94, 0.16), rgba(21, 24, 33, 0.96));
        border-color: var(--status-error-border);

        .result-icon {
          background: var(--status-error);
          color: #2b0610;
          box-shadow: 0 0 18px -4px rgba(251, 113, 133, 0.55);
        }
      }
    }

    .result-head {
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);

      h3 {
        font-size: 1.15rem;
        margin-bottom: 2px;
      }

      p {
        font-size: 0.92rem;
        color: var(--ink-secondary);
      }
    }

    .result-icon {
      width: 40px;
      height: 40px;
      border-radius: var(--radius-sm);
      display: grid;
      place-items: center;
      flex-shrink: 0;
      background: var(--accent-primary);
      color: var(--ink-inverse);
    }

    .stats-row {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-6);
      padding-top: var(--space-3);
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }

    .stat-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .stat-value {
      font-size: 1.25rem;
      font-weight: 700;
      color: var(--ink-primary);
    }

    .stat-label {
      font-size: 0.72rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--ink-muted);
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }
  `,
})
export class ResultBanner {
  readonly tone = input<'success' | 'error' | 'neutral'>('success');
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly stats = input<readonly ResultStat[]>([]);
  readonly primaryLabel = input<string>('Play Again');
  readonly secondaryLabel = input<string>('');
  readonly primaryAction = output<void>();
  readonly secondaryAction = output<void>();
}
