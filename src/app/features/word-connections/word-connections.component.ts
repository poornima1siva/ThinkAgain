import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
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
  ConnectionGroup,
  evaluateConnectionSelection,
  generateConnectionsPuzzle,
} from './word-connections.logic';

@Component({
  selector: 'app-word-connections',
  standalone: true,
  imports: [GameShell, LevelBar, ResultBanner, Icon],
  template: `
    <app-game-shell
      title="Word Connections"
      subtitle="Create 4 groups of 4 words that share a hidden theme."
      icon="word-connections"
      accentBg="var(--tint-connections-bg)"
      accentFg="var(--tint-connections-fg)"
      [timerLabel]="timerLabel()"
      restartLabel="Retry"
      (restart)="startLevel(currentLevel())"
    >
      <ng-container toolbar>
        <app-level-bar
          gameId="word-connections"
          [currentLevel]="currentLevel()"
          (levelChange)="startLevel($event)"
        />
        <span class="pill" [class.warn]="mistakesLeft() <= 1">
          Mistakes left: <strong class="mono-num">{{ mistakesLeft() }}</strong>
        </span>
      </ng-container>

      <div class="conn-wrap">
        @for (group of solvedGroups(); track group.category) {
          <div class="solved-bar animate-pop-in" [attr.data-tier]="group.colorTier">
            <span class="cat-title">{{ group.category }}</span>
            <span class="cat-words">{{ group.words.join(' · ') }}</span>
          </div>
        }

        @if (remainingWords().length > 0) {
          <div class="word-grid" role="group" aria-label="Word tiles">
            @for (word of remainingWords(); track word) {
              <button
                type="button"
                class="word-tile"
                [class.selected]="selectedSet().has(word)"
                [disabled]="status() !== 'playing'"
                (click)="toggleWord(word)"
              >
                {{ word }}
              </button>
            }
          </div>
        }

        @if (feedback()) {
          <div class="toast" role="status">{{ feedback() }}</div>
        }

        @if (status() === 'playing') {
          <div class="controls">
            <button type="button" class="btn btn-secondary" (click)="shuffleRemaining()">
              <app-icon name="shuffle" [size]="15" />
              <span>Shuffle</span>
            </button>
            <button
              type="button"
              class="btn btn-ghost"
              [disabled]="selected().length === 0"
              (click)="selected.set([])"
            >
              Deselect
            </button>
            <button
              type="button"
              class="btn btn-primary"
              [disabled]="selected().length !== 4"
              (click)="submit()"
            >
              Submit ({{ selected().length }}/4)
            </button>
          </div>
        }

        @if (status() !== 'playing') {
          <app-result-banner
            [tone]="status() === 'won' ? 'success' : 'error'"
            [title]="status() === 'won' ? 'Level ' + currentLevel() + ' cleared!' : 'Out of mistakes'"
            [message]="status() === 'won'
              ? 'All 4 themes uncovered! Next level is unlocked.'
              : 'All groups have been revealed above. Retry to beat this level.'"
            [stats]="resultStats()"
            [primaryLabel]="status() === 'won' ? 'Next Level (Lv. ' + (currentLevel() + 1) + ')' : 'Retry Level'"
            (primaryAction)="status() === 'won' ? startLevel(currentLevel() + 1) : startLevel(currentLevel())"
          />
        }
      </div>
    </app-game-shell>
  `,
  styles: `
    .pill { font-size: .82rem; color: var(--ink-secondary); background: var(--bg-surface); border: 1px solid var(--border-light); border-radius: var(--radius-sm); padding: .36rem .74rem; strong { color: var(--ink-primary); } &.warn { background: var(--status-error-bg); border-color: var(--status-error-border); color: var(--status-error); strong { color: var(--status-error); } } }
    .conn-wrap { max-width: 640px; margin-inline: auto; display: flex; flex-direction: column; gap: var(--space-3); }
    .solved-bar { border-radius: var(--radius-md); padding: .85rem 1rem; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 2px; color: #0b1117; }
    .solved-bar[data-tier='0'] { background: #facc15; }
    .solved-bar[data-tier='1'] { background: #4ade80; }
    .solved-bar[data-tier='2'] { background: #38bdf8; }
    .solved-bar[data-tier='3'] { background: #fb7185; }
    .cat-title { font-family: var(--font-display); font-weight: 800; font-size: .92rem; text-transform: uppercase; letter-spacing: .04em; }
    .cat-words { font-size: .82rem; font-weight: 600; opacity: .88; }
    .word-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    .word-tile { min-height: 62px; padding: .45rem; border-radius: var(--radius-sm); border: 1px solid var(--border-default); background: var(--bg-surface); color: var(--ink-primary); font-family: var(--font-display); font-size: clamp(.68rem, 2.2vw, .88rem); font-weight: 700; transition: background-color 120ms ease, border-color 120ms ease, transform 120ms ease; &:hover:not(:disabled):not(.selected) { background: var(--bg-elevated); } &.selected { background: var(--tint-connections-solid); border-color: #7dd3fc; color: #082f49; transform: translateY(-2px); } }
    .toast { align-self: center; font-size: .84rem; font-weight: 700; color: var(--accent-warm); background: var(--accent-warm-soft); border: 1px solid rgba(245,158,11,.35); padding: .3rem .85rem; border-radius: var(--radius-pill); }
    .controls { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-2); margin-top: var(--space-2); }
  `,
})
export class WordConnections implements OnInit, OnDestroy {
  private readonly progress = inject(ProgressService);
  private timerHandle: ReturnType<typeof setInterval> | null = null;

  protected readonly currentLevel = signal(1);
  protected readonly remainingGroups = signal<ConnectionGroup[]>([]);
  protected readonly solvedGroups = signal<ConnectionGroup[]>([]);
  protected readonly remainingWords = signal<string[]>([]);
  protected readonly selected = signal<string[]>([]);
  protected readonly mistakesLeft = signal(4);
  protected readonly status = signal<'playing' | 'won' | 'lost'>('playing');
  protected readonly feedback = signal('');
  protected readonly elapsedSeconds = signal(0);

  protected readonly selectedSet = computed(() => new Set(this.selected()));
  protected readonly timerLabel = computed(() => formatDuration(this.elapsedSeconds()));

  protected readonly resultStats = computed<ResultStat[]>(() => [
    { label: 'Level', value: String(this.currentLevel()) },
    { label: 'Mistakes', value: String(4 - this.mistakesLeft()) },
    { label: 'Time', value: this.timerLabel() },
  ]);

  ngOnInit(): void {
    this.startLevel(this.progress.getResumeLevel('word-connections'));
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  protected startLevel(level: number): void {
    this.stopTimer();
    const puzzle = generateConnectionsPuzzle(level);
    this.currentLevel.set(level);
    this.progress.setCurrentLevel('word-connections', level);
    this.remainingGroups.set(puzzle.groups);
    this.solvedGroups.set([]);
    this.remainingWords.set(puzzle.shuffledWords);
    this.selected.set([]);
    this.mistakesLeft.set(4);
    this.status.set('playing');
    this.feedback.set('');
    this.elapsedSeconds.set(0);
    this.timerHandle = setInterval(() => this.elapsedSeconds.update((s) => s + 1), 1000);
  }

  protected toggleWord(word: string): void {
    if (this.status() !== 'playing') return;
    this.feedback.set('');
    const current = this.selected();
    if (current.includes(word)) {
      this.selected.set(current.filter((w) => w !== word));
    } else if (current.length < 4) {
      this.selected.set([...current, word]);
    }
  }

  protected shuffleRemaining(): void {
    const arr = [...this.remainingWords()];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    this.remainingWords.set(arr);
  }

  protected submit(): void {
    if (this.selected().length !== 4 || this.status() !== 'playing') return;
    const { matchedGroup, oneAway } = evaluateConnectionSelection(
      this.selected(),
      this.remainingGroups()
    );

    if (matchedGroup) {
      const matchedSet = new Set(matchedGroup.words);
      this.solvedGroups.update((list) => [...list, matchedGroup]);
      const nextRemainingGroups = this.remainingGroups().filter(
        (g) => g.category !== matchedGroup.category
      );
      this.remainingGroups.set(nextRemainingGroups);
      this.remainingWords.update((list) => list.filter((w) => !matchedSet.has(w)));
      this.selected.set([]);
      this.feedback.set(`Found: ${matchedGroup.category}`);

      if (nextRemainingGroups.length === 0) {
        this.finish('won');
      }
      return;
    }

    const left = this.mistakesLeft() - 1;
    this.mistakesLeft.set(left);
    this.feedback.set(oneAway ? 'One away!' : 'Not a group — try another combination.');
    if (left <= 0) {
      this.solvedGroups.update((list) => [...list, ...this.remainingGroups()]);
      this.remainingGroups.set([]);
      this.remainingWords.set([]);
      this.selected.set([]);
      this.finish('lost');
    }
  }

  private finish(outcome: 'won' | 'lost'): void {
    this.status.set(outcome);
    this.stopTimer();
    this.progress.recordAttempt({
      gameId: 'word-connections',
      difficulty: getLevelDifficulty(this.currentLevel()),
      level: this.currentLevel(),
      won: outcome === 'won',
      timeSeconds: this.elapsedSeconds(),
      score: outcome === 'won' ? 200 + this.mistakesLeft() * 150 : 0,
      accuracyPercent: outcome === 'won' ? Math.round((this.mistakesLeft() / 4) * 100) : 0,
    });
  }

  private stopTimer(): void {
    if (this.timerHandle !== null) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
  }
}
