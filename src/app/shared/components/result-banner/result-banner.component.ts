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
      margin-top: var(--space-5);
      padding: var(--space-5) var(--space-6);
      border-radius: var(--radius-md);
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);

      &.success {
        background: var(--status-success-bg);
        border-color: var(--status-success-border);

        .result-icon {
          background: var(--status-success);
          color: #fff;
        }
      }

      &.error {
        background: var(--status-error-bg);
        border-color: var(--status-error-border);

        .result-icon {
          background: var(--status-error);
          color: #fff;
        }
      }
    }

    .result-head {
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);

      h3 {
        font-size: 1.12rem;
        margin-bottom: 2px;
      }

      p {
        font-size: 0.92rem;
        color: var(--ink-secondary);
      }
    }

    .result-icon {
      width: 38px;
      height: 38px;
      border-radius: var(--radius-sm);
      display: grid;
      place-items: center;
      flex-shrink: 0;
      background: var(--accent-primary);
      color: #fff;
    }

    .stats-row {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-6);
      padding-top: var(--space-3);
      border-top: 1px solid rgba(24, 24, 22, 0.08);
    }

    .stat-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .stat-value {
      font-size: 1.2rem;
      font-weight: 700;
      color: var(--ink-primary);
    }

    .stat-label {
      font-size: 0.76rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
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
