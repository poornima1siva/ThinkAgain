import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon, IconName } from '../icon/icon.component';

@Component({
  selector: 'app-game-shell',
  standalone: true,
  imports: [RouterLink, Icon],
  template: `
    <div class="container shell">
      <div class="shell-top">
        <a routerLink="/" class="back-link">
          <app-icon name="arrow-left" [size]="16" />
          <span>All Games</span>
        </a>

        @if (isDaily()) {
          <span class="daily-chip">
            <app-icon name="calendar" [size]="13" />
            <span>Daily Challenge</span>
          </span>
        }
      </div>

      <div class="shell-header">
        <div class="title-block">
          <span
            class="game-icon"
            [style.background]="accentBg()"
            [style.color]="accentFg()"
          >
            <app-icon [name]="icon()" [size]="22" />
          </span>
          <div>
            <h1>{{ title() }}</h1>
            <p class="subtitle">{{ subtitle() }}</p>
          </div>
        </div>

        <div class="shell-actions">
          @if (timerLabel()) {
            <div class="timer-badge" aria-label="Elapsed time">
              <app-icon name="clock" [size]="15" />
              <span class="mono-num">{{ timerLabel() }}</span>
            </div>
          }

          <button
            type="button"
            class="btn btn-secondary"
            (click)="restart.emit()"
            [disabled]="restartDisabled()"
          >
            <app-icon name="restart" [size]="15" />
            <span>{{ restartLabel() }}</span>
          </button>
        </div>
      </div>

      <div class="shell-toolbar">
        <ng-content select="[toolbar]" />
      </div>

      <div class="shell-body animate-fade-up">
        <ng-content />
      </div>
    </div>
  `,
  styles: `
    .shell {
      padding-top: var(--space-6);
      padding-bottom: var(--space-16);
    }

    .shell-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      margin-bottom: var(--space-5);
    }

    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--ink-secondary);
      padding: 0.35rem 0.65rem 0.35rem 0.35rem;
      border-radius: var(--radius-xs);
      transition: background-color var(--transition-fast), color var(--transition-fast);

      &:hover {
        background: var(--bg-subtle);
        color: var(--ink-primary);
      }
    }

    .daily-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.28rem 0.72rem;
      border-radius: var(--radius-pill);
      background: var(--accent-warm-soft);
      color: var(--accent-warm);
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.01em;
    }

    .shell-header {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      padding-bottom: var(--space-5);
      border-bottom: 1px solid var(--border-light);

      @media (min-width: 768px) {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }
    }

    .title-block {
      display: flex;
      align-items: center;
      gap: var(--space-4);

      h1 {
        font-size: clamp(1.5rem, 2.6vw, 1.95rem);
        letter-spacing: -0.025em;
      }
    }

    .game-icon {
      width: 48px;
      height: 48px;
      border-radius: var(--radius-md);
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }

    .subtitle {
      font-size: 0.92rem;
      color: var(--ink-secondary);
      margin-top: 2px;
    }

    .shell-actions {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .timer-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      height: 40px;
      padding: 0 0.95rem;
      border-radius: var(--radius-sm);
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      color: var(--ink-primary);
      font-weight: 600;
      font-size: 0.92rem;
      box-shadow: var(--shadow-xs);
    }

    .shell-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: var(--space-3);
      margin-top: var(--space-5);

      &:empty {
        display: none;
      }
    }

    .shell-body {
      margin-top: var(--space-6);
    }
  `,
})
export class GameShell {
  readonly title = input.required<string>();
  readonly subtitle = input.required<string>();
  readonly icon = input.required<IconName>();
  readonly accentBg = input<string>('var(--accent-primary-soft)');
  readonly accentFg = input<string>('var(--accent-primary)');
  readonly timerLabel = input<string>('');
  readonly restartLabel = input<string>('Restart');
  readonly restartDisabled = input<boolean>(false);
  readonly isDaily = input<boolean>(false);
  readonly restart = output<void>();
}
