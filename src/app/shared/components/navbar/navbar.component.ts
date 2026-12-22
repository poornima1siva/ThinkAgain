import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProgressService } from '../../../core/services/progress.service';
import { Icon } from '../icon/icon.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, Icon],
  template: `
    <header class="navbar">
      <div class="container navbar-inner">
        <a routerLink="/" class="brand" aria-label="ThinkAgain home">
          <span class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
              <path d="M5.5 7.5h13M12 7.5v10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
              <circle cx="17.5" cy="15.5" r="2.2" fill="#D97B48"/>
            </svg>
          </span>
          <span class="brand-name">ThinkAgain</span>
        </a>

        <div class="navbar-stats">
          @if (progress.dailyStreak() > 0) {
            <span class="stat-pill streak" title="Current daily streak">
              <app-icon name="flame" [size]="14" />
              <span class="mono-num">{{ progress.dailyStreak() }}</span>
              <span class="stat-label">streak</span>
            </span>
          }
          <span class="stat-pill" title="Challenges completed">
            <app-icon name="trophy" [size]="14" />
            <span class="mono-num">{{ progress.totalWon() }}</span>
            <span class="stat-label">solved</span>
          </span>
        </div>
      </div>
    </header>
  `,
  styles: `
    .navbar {
      position: sticky;
      top: 0;
      z-index: 40;
      background: rgba(247, 246, 242, 0.86);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border-light);
    }

    .navbar-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 62px;
      gap: var(--space-4);
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 0.65rem;
      font-family: var(--font-display);
      font-weight: 800;
      font-size: 1.08rem;
      letter-spacing: -0.02em;
      color: var(--ink-primary);
    }

    .brand-mark {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      background: var(--accent-primary);
      color: var(--ink-inverse);
      display: grid;
      place-items: center;
      box-shadow: var(--shadow-xs);
    }

    .navbar-stats {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .stat-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.3rem 0.68rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-light);
      background: var(--bg-surface);
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--ink-secondary);

      &.streak {
        color: var(--accent-warm);
        border-color: rgba(196, 93, 44, 0.28);
        background: var(--accent-warm-soft);
      }
    }

    .stat-label {
      display: none;
      font-weight: 500;
      color: var(--ink-muted);

      @media (min-width: 520px) {
        display: inline;
      }
    }

    .streak .stat-label {
      color: var(--accent-warm);
      opacity: 0.85;
    }
  `,
})
export class Navbar {
  protected readonly progress = inject(ProgressService);
}
