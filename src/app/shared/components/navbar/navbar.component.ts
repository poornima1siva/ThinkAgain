import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { GAMES_CATALOG } from '../../../core/data/games-catalog';
import { ProgressService } from '../../../core/services/progress.service';
import { Icon } from '../icon/icon.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, Icon],
  template: `
    <header class="navbar">
      <div class="container navbar-inner">
        <a routerLink="/" class="brand" aria-label="ThinkAgain home">
          <span class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
              <path d="M5.5 7.5h13M12 7.5v10" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
              <circle cx="17.8" cy="15.8" r="2.4" fill="#F59E0B"/>
            </svg>
          </span>
          <span class="brand-name">Think<span class="brand-accent">Again</span></span>
        </a>

        <nav class="quick-nav" aria-label="Primary navigation">
          <a
            routerLink="/"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }"
            class="nav-link"
          >
            All 12 Games
          </a>
          @for (game of featuredNav; track game.id) {
            <a
              [routerLink]="game.route"
              routerLinkActive="active"
              class="nav-link"
              [title]="game.title"
            >
              {{ navLabel(game.shortTitle) }}
            </a>
          }
        </nav>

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
      background: rgba(13, 15, 20, 0.84);
      backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--border-light);
    }

    .navbar-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 58px;
      gap: var(--space-4);
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 0.65rem;
      font-family: var(--font-display);
      font-weight: 700;
      font-size: 1.12rem;
      letter-spacing: -0.025em;
      color: var(--ink-primary);
      flex-shrink: 0;
    }

    .brand-accent {
      color: var(--accent-primary);
    }

    .brand-mark {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      background: var(--bg-elevated);
      border: 1px solid var(--accent-primary-border);
      color: var(--ink-primary);
      display: grid;
      place-items: center;
      box-shadow: 0 0 18px -6px rgba(45, 212, 191, 0.45);
    }

    .quick-nav {
      display: none;
      align-items: center;
      gap: 2px;
      padding: 3px;
      border-radius: var(--radius-pill);
      background: var(--bg-surface);
      border: 1px solid var(--border-light);

      @media (min-width: 960px) {
        display: inline-flex;
      }
    }

    .nav-link {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--ink-secondary);
      padding: 0.34rem 0.78rem;
      border-radius: var(--radius-pill);
      transition: background-color var(--transition-fast), color var(--transition-fast);
      white-space: nowrap;

      &:hover:not(.active) {
        color: var(--ink-primary);
        background: var(--bg-subtle);
      }

      &.active {
        background: var(--accent-primary-soft);
        color: var(--accent-primary);
      }
    }

    .navbar-stats {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-shrink: 0;
    }

    .stat-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.38rem;
      padding: 0.3rem 0.72rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-default);
      background: var(--bg-surface);
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--ink-primary);

      app-icon {
        color: var(--accent-primary);
      }

      &.streak {
        color: var(--accent-warm);
        border-color: rgba(245, 158, 11, 0.36);
        background: var(--accent-warm-soft);

        app-icon {
          color: var(--accent-warm);
        }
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
      opacity: 0.9;
    }
  `,
})
export class Navbar {
  protected readonly progress = inject(ProgressService);
  protected readonly featuredNav = GAMES_CATALOG.filter((g) =>
    ['sudoku', 'wordle', 'chess-puzzle', 'rush-hour'].includes(g.id)
  );

  protected navLabel(shortTitle: string): string {
    if (shortTitle === 'Number Memory') return 'Memory';
    if (shortTitle === 'Spot Difference') return 'Spot';
    if (shortTitle === 'Chess Puzzle') return 'Chess';
    return shortTitle;
  }
}
