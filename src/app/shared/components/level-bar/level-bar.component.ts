import { Component, computed, inject, input, output, signal } from '@angular/core';
import { GameId } from '../../../core/models/game.model';
import { ProgressService } from '../../../core/services/progress.service';
import { getMilestoneInfo } from '../../../core/utils/level-progression';
import { Icon } from '../icon/icon.component';

@Component({
  selector: 'app-level-bar',
  standalone: true,
  imports: [Icon],
  template: `
    <div class="level-bar" role="region" aria-label="Level progression controls">
      <div class="nav-cluster">
        <button
          type="button"
          class="step-btn"
          [disabled]="currentLevel() <= 1 || disabled()"
          (click)="goTo(currentLevel() - 1)"
          aria-label="Previous level"
        >
          <app-icon name="chevron-left" [size]="15" />
        </button>

        <button
          type="button"
          class="level-trigger"
          (click)="togglePicker()"
          [attr.aria-expanded]="pickerOpen()"
          aria-label="Open level selector"
        >
          <span class="lvl-num mono-num">Lv. {{ currentLevel() }}</span>
          <span
            class="milestone-badge"
            [style.color]="milestone().colorVar"
            [style.background]="milestone().bgVar"
          >
            {{ milestone().label }}
          </span>
          @if (isCompleted(currentLevel())) {
            <span class="cleared-dot" title="Completed">
              <app-icon name="check" [size]="11" />
            </span>
          }
        </button>

        <button
          type="button"
          class="step-btn"
          [disabled]="currentLevel() >= highestUnlocked() || disabled()"
          (click)="goTo(currentLevel() + 1)"
          aria-label="Next unlocked level"
        >
          <app-icon name="chevron-right" [size]="15" />
        </button>
      </div>

      <div class="level-meta">
        <span class="unlocked-text">
          Unlocked <strong class="mono-num">{{ highestUnlocked() }}</strong>
        </span>
        @if (currentLevel() < highestUnlocked()) {
          <button
            type="button"
            class="resume-btn"
            (click)="goTo(highestUnlocked())"
          >
            Resume Lv. {{ highestUnlocked() }}
          </button>
        }
      </div>

      @if (pickerOpen()) {
        <div class="picker-backdrop" (click)="pickerOpen.set(false)">
          <div
            class="picker-modal animate-pop-in"
            role="dialog"
            aria-label="Select level"
            (click)="$event.stopPropagation()"
          >
            <div class="picker-head">
              <div>
                <h3>Select Level</h3>
                <p>{{ completedCount() }} completed · Highest unlocked: Lv. {{ highestUnlocked() }}</p>
              </div>
              <button
                type="button"
                class="close-btn"
                (click)="pickerOpen.set(false)"
                aria-label="Close level selector"
              >
                <app-icon name="x" [size]="16" />
              </button>
            </div>

            <div class="page-controls">
              <button
                type="button"
                class="btn btn-secondary btn-xs"
                [disabled]="pageStart() <= 1"
                (click)="shiftPage(-pageSize)"
              >
                Prev {{ pageSize }}
              </button>
              <span class="page-range mono-num">
                Levels {{ pageStart() }}–{{ pageEnd() }}
              </span>
              <button
                type="button"
                class="btn btn-secondary btn-xs"
                [disabled]="pageEnd() >= maxDisplayLevel()"
                (click)="shiftPage(pageSize)"
              >
                Next {{ pageSize }}
              </button>
            </div>

            <div class="level-grid">
              @for (lvl of visibleLevels(); track lvl) {
                <button
                  type="button"
                  class="lvl-tile mono-num"
                  [class.current]="lvl === currentLevel()"
                  [class.completed]="isCompleted(lvl)"
                  [class.locked]="lvl > highestUnlocked()"
                  [disabled]="lvl > highestUnlocked()"
                  (click)="pickLevel(lvl)"
                >
                  <span>{{ lvl }}</span>
                  @if (isCompleted(lvl)) {
                    <app-icon name="check" [size]="10" />
                  } @else if (lvl > highestUnlocked()) {
                    <app-icon name="lock" [size]="10" />
                  }
                </button>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .level-bar {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .nav-cluster {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      padding: 2px;
      border-radius: var(--radius-sm);
      background: var(--bg-surface);
      border: 1px solid var(--border-light);
    }

    .step-btn {
      width: 30px;
      height: 30px;
      border: none;
      border-radius: 7px;
      background: transparent;
      color: var(--ink-secondary);
      display: grid;
      place-items: center;
      transition: background-color var(--transition-fast), color var(--transition-fast);

      &:hover:not(:disabled) {
        background: var(--bg-elevated);
        color: var(--ink-primary);
      }

      &:disabled {
        opacity: 0.3;
        cursor: not-allowed;
      }
    }

    .level-trigger {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      height: 30px;
      padding: 0 0.65rem;
      border: none;
      border-radius: 7px;
      background: var(--bg-elevated);
      color: var(--ink-primary);
      transition: background-color var(--transition-fast);

      &:hover {
        background: var(--bg-hover);
      }
    }

    .lvl-num {
      font-size: 0.84rem;
      font-weight: 700;
    }

    .milestone-badge {
      font-size: 0.68rem;
      font-weight: 700;
      padding: 0.12rem 0.46rem;
      border-radius: var(--radius-pill);
      font-family: var(--font-display);
      letter-spacing: 0.01em;
    }

    .cleared-dot {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: var(--status-success-bg);
      color: var(--status-success);
      display: grid;
      place-items: center;
    }

    .level-meta {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
    }

    .unlocked-text {
      font-size: 0.78rem;
      color: var(--ink-muted);

      strong {
        color: var(--ink-secondary);
      }
    }

    .resume-btn {
      font-size: 0.76rem;
      font-weight: 700;
      padding: 0.24rem 0.62rem;
      border-radius: var(--radius-pill);
      border: 1px solid var(--accent-primary-border);
      background: var(--accent-primary-soft);
      color: var(--accent-primary);

      &:hover {
        background: var(--accent-primary);
        color: var(--ink-inverse);
      }
    }

    .picker-backdrop {
      position: fixed;
      inset: 0;
      z-index: 60;
      background: rgba(5, 7, 11, 0.76);
      backdrop-filter: blur(4px);
      display: grid;
      place-items: center;
      padding: var(--space-4);
    }

    .picker-modal {
      width: 100%;
      max-width: 460px;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-lg);
      padding: var(--space-5);
      box-shadow: var(--shadow-lg);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .picker-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-3);

      h3 {
        font-size: 1.1rem;
      }

      p {
        font-size: 0.82rem;
        color: var(--ink-muted);
        margin-top: 2px;
      }
    }

    .close-btn {
      width: 32px;
      height: 32px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-light);
      background: var(--bg-elevated);
      color: var(--ink-secondary);
      display: grid;
      place-items: center;

      &:hover {
        color: var(--ink-primary);
        background: var(--bg-hover);
      }
    }

    .page-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
    }

    .page-range {
      font-size: 0.82rem;
      font-weight: 700;
      color: var(--ink-secondary);
    }

    .btn-xs {
      min-height: 30px;
      padding: 0.28rem 0.65rem;
      font-size: 0.78rem;
    }

    .level-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: var(--space-2);
      max-height: 300px;
      overflow-y: auto;
    }

    .lvl-tile {
      height: 44px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-light);
      background: var(--bg-elevated);
      color: var(--ink-primary);
      font-size: 0.84rem;
      font-weight: 700;
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;

      &:hover:not(:disabled) {
        border-color: var(--accent-primary);
        background: var(--accent-primary-soft);
      }

      &.completed {
        background: var(--status-success-bg);
        border-color: var(--status-success-border);
        color: var(--status-success);
      }

      &.current {
        background: var(--accent-primary);
        border-color: var(--accent-primary);
        color: var(--ink-inverse);
      }

      &.locked {
        opacity: 0.35;
        cursor: not-allowed;
      }
    }
  `,
})
export class LevelBar {
  private readonly progress = inject(ProgressService);

  readonly gameId = input.required<GameId>();
  readonly currentLevel = input.required<number>();
  readonly disabled = input<boolean>(false);
  readonly levelChange = output<number>();

  protected readonly pickerOpen = signal(false);
  protected readonly pageSize = 25;
  protected readonly pageStart = signal(1);

  protected readonly levelProgress = computed(() =>
    this.progress.getLevelProgress(this.gameId())
  );

  protected readonly highestUnlocked = computed(
    () => this.levelProgress().highestUnlocked
  );

  protected readonly completedCount = computed(
    () => this.levelProgress().completedLevels.length
  );

  protected readonly completedSet = computed(
    () => new Set(this.levelProgress().completedLevels)
  );

  protected readonly milestone = computed(() =>
    getMilestoneInfo(this.currentLevel())
  );

  protected readonly maxDisplayLevel = computed(() => {
    const unlocked = this.highestUnlocked();
    return Math.ceil(Math.max(unlocked + 5, 25) / this.pageSize) * this.pageSize;
  });

  protected readonly pageEnd = computed(() =>
    Math.min(this.maxDisplayLevel(), this.pageStart() + this.pageSize - 1)
  );

  protected readonly visibleLevels = computed(() => {
    const start = this.pageStart();
    const end = this.pageEnd();
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  });

  protected isCompleted(level: number): boolean {
    return this.completedSet().has(level);
  }

  protected goTo(level: number): void {
    const clamped = Math.max(1, Math.min(this.highestUnlocked(), level));
    if (clamped !== this.currentLevel()) {
      this.progress.setCurrentLevel(this.gameId(), clamped);
      this.levelChange.emit(clamped);
    }
  }

  protected togglePicker(): void {
    const opening = !this.pickerOpen();
    if (opening) {
      const start = Math.floor((this.currentLevel() - 1) / this.pageSize) * this.pageSize + 1;
      this.pageStart.set(start);
    }
    this.pickerOpen.set(opening);
  }

  protected shiftPage(delta: number): void {
    const next = Math.max(1, Math.min(this.maxDisplayLevel() - this.pageSize + 1, this.pageStart() + delta));
    this.pageStart.set(next);
  }

  protected pickLevel(level: number): void {
    if (level > this.highestUnlocked()) return;
    this.pickerOpen.set(false);
    this.goTo(level);
  }
}
