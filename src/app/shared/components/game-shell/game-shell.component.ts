import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon, IconName } from '../icon/icon.component';

@Component({
  selector: 'app-game-shell',
  standalone: true,
  imports: [RouterLink, Icon],
  template: `
    <div class="container shell">
      <div class="shell-header">
        <div class="header-left">
          <a routerLink="/" class="back-btn" aria-label="Back to all games" title="All Games">
            <app-icon name="arrow-left" [size]="18" />
          </a>

          <span
            class="game-icon"
            [style.background]="accentBg()"
            [style.color]="accentFg()"
          >
            <app-icon [name]="icon()" [size]="20" />
          </span>

          <div class="title-copy">
            <div class="title-line">
              <h1>{{ title() }}</h1>
              @if (isDaily()) {
                <span class="daily-chip">
                  <app-icon name="calendar" [size]="12" />
                  <span>Daily</span>
                </span>
              }
            </div>
            <p class="subtitle">{{ subtitle() }}</p>
          </div>
        </div>

        <div class="shell-actions">
          @if (timerLabel()) {
            <div class="timer-badge" aria-label="Elapsed time">
              <app-icon name="clock" [size]="14" />
              <span class="mono-num">{{ timerLabel() }}</span>
            </div>
          }

          <button
            type="button"
            class="btn btn-secondary action-btn"
            (click)="restart.emit()"
            [disabled]="restartDisabled()"
          >
            <app-icon name="restart" [size]="14" />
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
      padding-top: var(--space-4);
      padding-bottom: var(--space-12);
    }

    .shell-header {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      padding-bottom: var(--space-3);
      border-bottom: 1px solid var(--border-light);

      @media (min-width: 720px) {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      min-width: 0;
    }

    .back-btn {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-light);
      background: var(--bg-surface);
      color: var(--ink-secondary);
      display: grid;
      place-items: center;
      flex-shrink: 0;
      box-shadow: var(--shadow-xs);
      transition: background-color var(--transition-fast), border-color var(--transition-fast),
        color var(--transition-fast);

      &:hover {
        background: var(--bg-subtle);
        border-color: var(--border-default);
        color: var(--ink-primary);
      }
    }

    .game-icon {
      width: 40px;
      height: 40px;
      border-radius: var(--radius-sm);
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }

    .title-copy {
      min-width: 0;
    }

    .title-line {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;

      h1 {
        font-size: clamp(1.22rem, 2.2vw, 1.5rem);
        letter-spacing: -0.024em;
        line-height: 1.2;
      }
    }

    .daily-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.28rem;
      padding: 0.16rem 0.55rem;
      border-radius: var(--radius-pill);
      background: var(--accent-warm-soft);
      color: var(--accent-warm);
      font-size: 0.72rem;
      font-weight: 700;
    }

    .subtitle {
      font-size: 0.84rem;
      color: var(--ink-muted);
      margin-top: 1px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;

      @media (max-width: 560px) {
        white-space: normal;
        line-height: 1.35;
      }
    }

    .shell-actions {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-shrink: 0;
    }

    .timer-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      height: 36px;
      padding: 0 0.82rem;
      border-radius: var(--radius-sm);
      background: var(--bg-surface);
      border: 1px solid var(--border-light);
      color: var(--ink-primary);
      font-weight: 600;
      font-size: 0.86rem;
      box-shadow: var(--shadow-xs);
    }

    .action-btn {
      min-height: 36px;
      padding: 0.4rem 0.88rem;
      font-size: 0.84rem;
    }

    .shell-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: var(--space-2);
      margin-top: var(--space-3);

      &:empty {
        display: none;
      }
    }

    .shell-body {
      margin-top: var(--space-4);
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
