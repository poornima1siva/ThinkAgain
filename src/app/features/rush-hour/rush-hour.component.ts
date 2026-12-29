import { Component, computed, HostListener, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ProgressService } from '../../core/services/progress.service';
import { getLevelDifficulty } from '../../core/utils/level-progression';
import { formatDuration } from '../../core/utils/seeded-rng';
import { GameShell } from '../../shared/components/game-shell/game-shell.component';
import { Icon } from '../../shared/components/icon/icon.component';
import { LevelBar } from '../../shared/components/level-bar/level-bar.component';
import {
  ResultBanner,
  ResultStat,
} from '../../shared/components/result-banner/result-banner.component';
import {
  canMoveVehicle,
  cloneVehicles,
  EXIT_ROW,
  generateRushHourPuzzle,
  isRushHourSolved,
  moveVehicle,
  Vehicle,
} from './rush-hour.logic';

@Component({
  selector: 'app-rush-hour',
  standalone: true,
  imports: [GameShell, LevelBar, ResultBanner, Icon],
  template: `
    <app-game-shell
      title="Rush Hour"
      subtitle="Slide vehicles along their lanes to free the red car out the right exit."
      icon="rush-hour"
      accentBg="var(--tint-rushhour-bg)"
      accentFg="var(--tint-rushhour-fg)"
      [timerLabel]="timerLabel()"
      restartLabel="Reset"
      (restart)="resetLevel()"
    >
      <ng-container toolbar>
        <app-level-bar
          gameId="rush-hour"
          [currentLevel]="currentLevel()"
          (levelChange)="startLevel($event)"
        />
        <div class="meta-pills">
          <span class="pill">Moves: <strong class="mono-num">{{ moves() }}</strong></span>
          <span class="pill">Optimal: <strong class="mono-num">{{ optimalMoves() }}</strong></span>
        </div>
      </ng-container>

      <div class="rh-layout">
        <div class="lot-frame">
          <div class="lot" role="application" aria-label="Rush Hour 6 by 6 grid">
            @for (i of gridCells; track i) {
              <span class="slot" aria-hidden="true"></span>
            }

            <div class="exit-gate" [style.top.%]="(exitRow / 6) * 100" aria-hidden="true">EXIT →</div>

            @for (v of vehicles(); track v.id) {
              <button
                type="button"
                class="vehicle"
                [class.target]="v.isTarget"
                [class.selected]="selectedId() === v.id"
                [style.background]="v.color"
                [style.left.%]="(v.col / 6) * 100"
                [style.top.%]="(v.row / 6) * 100"
                [style.width.%]="((v.orientation === 'h' ? v.length : 1) / 6) * 100"
                [style.height.%]="((v.orientation === 'v' ? v.length : 1) / 6) * 100"
                [attr.aria-label]="(v.isTarget ? 'Red target car' : 'Vehicle ' + v.id) + (selectedId() === v.id ? ' selected' : '')"
                (click)="selectVehicle(v.id)"
              >
                @if (v.isTarget) {
                  <span>→</span>
                }
              </button>
            }
          </div>
        </div>

        <aside class="controls-panel">
          <h3>Move Controls</h3>
          <p class="hint">
            @if (selectedVehicle(); as sel) {
              Selected: <strong>{{ sel.isTarget ? 'Red Car' : 'Block ' + sel.id }}</strong>
              ({{ sel.orientation === 'h' ? 'horizontal' : 'vertical' }})
            } @else {
              Tap any vehicle to select it, then slide using the buttons or arrow keys.
            }
          </p>

          @if (selectedVehicle(); as sel) {
            <div class="slide-btns">
              @if (sel.orientation === 'h') {
                <button
                  type="button"
                  class="btn btn-secondary"
                  [disabled]="completed() || !canSlide(sel.id, -1)"
                  (click)="slide(sel.id, -1)"
                >
                  ← Left
                </button>
                <button
                  type="button"
                  class="btn btn-secondary"
                  [disabled]="completed() || !canSlide(sel.id, 1)"
                  (click)="slide(sel.id, 1)"
                >
                  Right →
                </button>
              } @else {
                <button
                  type="button"
                  class="btn btn-secondary"
                  [disabled]="completed() || !canSlide(sel.id, -1)"
                  (click)="slide(sel.id, -1)"
                >
                  ↑ Up
                </button>
                <button
                  type="button"
                  class="btn btn-secondary"
                  [disabled]="completed() || !canSlide(sel.id, 1)"
                  (click)="slide(sel.id, 1)"
                >
                  Down ↓
                </button>
              }
            </div>
          }

          <button
            type="button"
            class="btn btn-ghost undo-btn"
            [disabled]="undoStack().length === 0 || completed()"
            (click)="undo()"
          >
            <app-icon name="undo" [size]="15" />
            <span>Undo Move</span>
          </button>
        </aside>
      </div>

      @if (completed()) {
        <app-result-banner
          tone="success"
          [title]="'Level ' + currentLevel() + ' escaped!'"
          [message]="'Freedom in ' + moves() + ' moves (optimal: ' + optimalMoves() + '). Level ' + (currentLevel() + 1) + ' is unlocked!'"
          [stats]="resultStats()"
          [primaryLabel]="'Next Level (Lv. ' + (currentLevel() + 1) + ')'"
          secondaryLabel="Replay Level"
          (primaryAction)="startLevel(currentLevel() + 1)"
          (secondaryAction)="resetLevel()"
        />
      }
    </app-game-shell>
  `,
  styles: `
    .meta-pills { display: flex; flex-wrap: wrap; gap: var(--space-2); }
    .pill { font-size: .82rem; color: var(--ink-secondary); background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-sm); padding: .36rem .74rem; strong { color: var(--ink-primary); } }
    .rh-layout { display: grid; gap: var(--space-5); align-items: start; @media (min-width: 860px) { grid-template-columns: minmax(0, 440px) 280px; justify-content: center; gap: var(--space-6); } }
    .lot-frame { padding: 14px; background: var(--bg-surface); border: 1px solid var(--border-default); border-radius: var(--radius-lg); box-shadow: var(--shadow-lg); max-width: 440px; width: 100%; margin-inline: auto; }
    .lot { position: relative; display: grid; grid-template-columns: repeat(6, 1fr); aspect-ratio: 1; width: 100%; background: #0f131a; border: 2px solid #334155; border-radius: 10px; overflow: visible; }
    .slot { border: 1px solid rgba(255,255,255,.04); }
    .exit-gate { position: absolute; right: -12px; height: 16.666%; display: flex; align-items: center; padding-left: 6px; font-family: var(--font-mono); font-size: .62rem; font-weight: 700; color: #f87171; background: rgba(239,68,68,.18); border: 1px solid rgba(239,68,68,.45); border-radius: 0 6px 6px 0; pointer-events: none; z-index: 1; }
    .vehicle { position: absolute; padding: 0; border: 2px solid rgba(255,255,255,.22); border-radius: 10px; box-shadow: inset 0 2px 0 rgba(255,255,255,.25), 0 4px 10px rgba(0,0,0,.45); color: #fff; font-weight: 800; font-size: 1.2rem; display: grid; place-items: center; transform: scale(0.92); transition: left 140ms ease, top 140ms ease, transform 120ms ease, box-shadow 120ms ease; z-index: 2; &.selected { box-shadow: 0 0 0 3px #f8fafc, 0 6px 16px rgba(0,0,0,.55); transform: scale(0.95); z-index: 3; } &.target { border-color: #fecaca; } }
    .controls-panel { background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: var(--space-5); display: flex; flex-direction: column; gap: var(--space-4); }
    .hint { font-size: .88rem; color: var(--ink-secondary); strong { color: var(--ink-primary); } }
    .slide-btns { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-2); }
    .undo-btn { width: 100%; }
  `,
})
export class RushHour implements OnInit, OnDestroy {
  private readonly progress = inject(ProgressService);
  private timerHandle: ReturnType<typeof setInterval> | null = null;
  private initialVehicles: Vehicle[] = [];

  protected readonly gridCells = Array.from({ length: 36 }, (_, i) => i);
  protected readonly exitRow = EXIT_ROW;
  protected readonly currentLevel = signal(1);
  protected readonly vehicles = signal<Vehicle[]>([]);
  protected readonly selectedId = signal<string | null>('X');
  protected readonly optimalMoves = signal(1);
  protected readonly moves = signal(0);
  protected readonly undoStack = signal<Vehicle[][]>([]);
  protected readonly completed = signal(false);
  protected readonly elapsedSeconds = signal(0);

  protected readonly timerLabel = computed(() => formatDuration(this.elapsedSeconds()));
  protected readonly selectedVehicle = computed(
    () => this.vehicles().find((v) => v.id === this.selectedId()) ?? null
  );

  protected readonly resultStats = computed<ResultStat[]>(() => [
    { label: 'Level', value: String(this.currentLevel()) },
    { label: 'Moves', value: String(this.moves()) },
    { label: 'Optimal', value: String(this.optimalMoves()) },
    { label: 'Time', value: this.timerLabel() },
  ]);

  ngOnInit(): void {
    this.startLevel(this.progress.getResumeLevel('rush-hour'));
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  @HostListener('window:keydown', ['$event'])
  handleKeydown(event: KeyboardEvent): void {
    if (this.completed()) return;
    const sel = this.selectedVehicle();
    if (!sel) return;
    if (sel.orientation === 'h' && event.key === 'ArrowLeft') {
      event.preventDefault();
      this.slide(sel.id, -1);
    } else if (sel.orientation === 'h' && event.key === 'ArrowRight') {
      event.preventDefault();
      this.slide(sel.id, 1);
    } else if (sel.orientation === 'v' && event.key === 'ArrowUp') {
      event.preventDefault();
      this.slide(sel.id, -1);
    } else if (sel.orientation === 'v' && event.key === 'ArrowDown') {
      event.preventDefault();
      this.slide(sel.id, 1);
    }
  }

  protected startLevel(level: number): void {
    this.stopTimer();
    const p = generateRushHourPuzzle(level);
    this.currentLevel.set(level);
    this.progress.setCurrentLevel('rush-hour', level);
    this.initialVehicles = cloneVehicles(p.vehicles);
    this.optimalMoves.set(p.optimalMoves);
    this.resetLevel();
  }

  protected resetLevel(): void {
    this.stopTimer();
    this.vehicles.set(cloneVehicles(this.initialVehicles));
    this.selectedId.set('X');
    this.moves.set(0);
    this.undoStack.set([]);
    this.completed.set(false);
    this.elapsedSeconds.set(0);
    this.timerHandle = setInterval(() => this.elapsedSeconds.update((s) => s + 1), 1000);
  }

  protected selectVehicle(id: string): void {
    if (this.completed()) return;
    this.selectedId.set(id);
  }

  protected canSlide(id: string, delta: -1 | 1): boolean {
    return canMoveVehicle(this.vehicles(), id, delta);
  }

  protected slide(id: string, delta: -1 | 1): void {
    if (this.completed()) return;
    const prev = this.vehicles();
    const next = moveVehicle(prev, id, delta);
    if (!next) return;

    this.undoStack.update((s) => [...s, prev]);
    this.vehicles.set(next);
    this.moves.update((m) => m + 1);

    if (isRushHourSolved(next)) {
      this.completed.set(true);
      this.stopTimer();
      const efficiency = Math.min(100, Math.round((this.optimalMoves() / Math.max(1, this.moves())) * 100));
      this.progress.recordAttempt({
        gameId: 'rush-hour',
        difficulty: getLevelDifficulty(this.currentLevel()),
        level: this.currentLevel(),
        won: true,
        timeSeconds: this.elapsedSeconds(),
        score: efficiency * 10,
        accuracyPercent: efficiency,
      });
    }
  }

  protected undo(): void {
    const stack = this.undoStack();
    if (stack.length === 0 || this.completed()) return;
    const previous = stack[stack.length - 1];
    this.undoStack.set(stack.slice(0, -1));
    this.vehicles.set(previous);
    this.moves.update((m) => Math.max(0, m - 1));
  }

  private stopTimer(): void {
    if (this.timerHandle !== null) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
  }
}
