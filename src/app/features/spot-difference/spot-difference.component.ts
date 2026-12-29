import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Difficulty } from '../../core/models/game.model';
import { DailyChallengeService } from '../../core/services/daily-challenge.service';
import { ProgressService } from '../../core/services/progress.service';
import { formatDuration } from '../../core/utils/seeded-rng';
import { DifficultySelector } from '../../shared/components/difficulty-selector/difficulty-selector.component';
import { GameShell } from '../../shared/components/game-shell/game-shell.component';
import { Icon } from '../../shared/components/icon/icon.component';
import { LevelBar } from '../../shared/components/level-bar/level-bar.component';
import {
  ResultBanner,
  ResultStat,
} from '../../shared/components/result-banner/result-banner.component';
import { getLevelDifficulty } from '../../core/utils/level-progression';
import { SceneSvg } from './scenes/scene-svg.component';
import { findMatchingDifference, mapClientPointToViewBox } from './spot-difference.logic';
import { MissMarker, SpotScene } from './spot-difference.model';
import { SPOT_SCENES } from './spot-scenes.data';

@Component({
  selector: 'app-spot-difference',
  standalone: true,
  imports: [GameShell, DifficultySelector, LevelBar, SceneSvg, ResultBanner, Icon],
  templateUrl: './spot-difference.component.html',
  styleUrl: './spot-difference.component.scss',
})
export class SpotDifference implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly progress = inject(ProgressService);
  private readonly dailyService = inject(DailyChallengeService);

  private timerHandle: ReturnType<typeof setInterval> | null = null;
  private missCounter = 0;

  protected readonly difficulty = signal<Difficulty>('easy');
  protected readonly currentLevel = signal(1);
  protected readonly isDaily = signal(false);
  protected readonly activeScene = signal<SpotScene>(SPOT_SCENES[0]);
  protected readonly foundIds = signal<string[]>([]);
  protected readonly misses = signal<MissMarker[]>([]);
  protected readonly missCount = signal(0);
  protected readonly elapsedSeconds = signal(0);
  protected readonly completed = signal(false);
  protected readonly lastFoundLabel = signal<string | null>(null);

  protected readonly foundIdSet = computed(() => new Set(this.foundIds()));
  protected readonly foundSpots = computed(() => {
    const set = this.foundIdSet();
    return this.activeScene().differences.filter((d) => set.has(d.id));
  });

  protected readonly leftMisses = computed(() =>
    this.misses().filter((m) => m.side === 'left')
  );
  protected readonly rightMisses = computed(() =>
    this.misses().filter((m) => m.side === 'right')
  );

  protected readonly totalCount = computed(() => this.activeScene().differences.length);
  protected readonly foundCount = computed(() => this.foundIds().length);
  protected readonly timerLabel = computed(() => formatDuration(this.elapsedSeconds()));

  protected readonly accuracyPercent = computed(() => {
    const hits = this.foundCount();
    const totalClicks = hits + this.missCount();
    if (totalClicks === 0) return 100;
    return Math.round((hits / totalClicks) * 100);
  });

  protected readonly resultStats = computed<ResultStat[]>(() => [
    { label: 'Level', value: String(this.currentLevel()) },
    { label: 'Time', value: this.timerLabel() },
    { label: 'Found', value: `${this.foundCount()}/${this.totalCount()}` },
    { label: 'Accuracy', value: `${this.accuracyPercent()}%` },
  ]);

  ngOnInit(): void {
    const resumeLevel = this.progress.getResumeLevel('spot-difference');
    this.currentLevel.set(resumeLevel);
    const params = this.route.snapshot.queryParamMap;
    const requestedDiff = params.get('difficulty') as Difficulty | null;

    if (params.get('daily') === '1') {
      const today = this.dailyService.today();
      if (today.game.id === 'spot-difference') {
        this.isDaily.set(true);
        this.difficulty.set(today.difficulty);
        this.loadSceneForDifficulty(today.difficulty);
        return;
      }
    }

    if (requestedDiff === 'easy' || requestedDiff === 'medium' || requestedDiff === 'hard') {
      this.difficulty.set(requestedDiff);
      this.loadSceneForDifficulty(requestedDiff);
      return;
    }

    this.loadLevelScene(resumeLevel);
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  protected onLevelChange(level: number): void {
    this.isDaily.set(false);
    this.currentLevel.set(level);
    this.loadLevelScene(level);
  }

  protected changeDifficulty(diff: Difficulty): void {
    this.isDaily.set(false);
    this.difficulty.set(diff);
    this.loadSceneForDifficulty(diff);
  }

  protected restartScene(): void {
    this.loadScene(this.activeScene());
  }

  protected nextScene(): void {
    const nextLevel = this.currentLevel() + 1;
    this.currentLevel.set(nextLevel);
    this.progress.setCurrentLevel('spot-difference', nextLevel);
    this.loadLevelScene(nextLevel);
  }

  private loadLevelScene(level: number): void {
    const diff = getLevelDifficulty(level);
    this.difficulty.set(diff);
    const scene = SPOT_SCENES[(level - 1) % SPOT_SCENES.length];
    this.loadScene(scene);
  }

  protected handleSceneClick(event: MouseEvent, side: 'left' | 'right'): void {
    if (this.completed()) return;
    const container = event.currentTarget as HTMLElement;
    const svgEl = container.querySelector('svg');
    if (!svgEl) return;

    const scene = this.activeScene();
    const mapped = mapClientPointToViewBox(
      event.clientX,
      event.clientY,
      svgEl.getBoundingClientRect(),
      scene.viewBoxWidth,
      scene.viewBoxHeight
    );
    if (!mapped) return;

    const match = findMatchingDifference(
      mapped.x,
      mapped.y,
      scene.differences,
      this.foundIdSet()
    );

    if (match) {
      const nextFound = [...this.foundIds(), match.id];
      this.foundIds.set(nextFound);
      this.lastFoundLabel.set(match.label);

      if (nextFound.length >= scene.differences.length) {
        this.completed.set(true);
        this.stopTimer();
        this.progress.recordAttempt({
          gameId: 'spot-difference',
          difficulty: this.difficulty(),
          level: this.isDaily() ? undefined : this.currentLevel(),
          won: true,
          timeSeconds: this.elapsedSeconds(),
          score: Math.max(100, this.accuracyPercent() * 5),
          accuracyPercent: this.accuracyPercent(),
          isDaily: this.isDaily(),
        });
      }
      return;
    }

    // Record miss ripple briefly
    this.missCount.update((m) => m + 1);
    const id = ++this.missCounter;
    this.misses.update((list) => [...list, { id, x: mapped.x, y: mapped.y, side }]);
    setTimeout(() => {
      this.misses.update((list) => list.filter((item) => item.id !== id));
    }, 650);
  }

  private loadSceneForDifficulty(diff: Difficulty): void {
    const scene = SPOT_SCENES.find((s) => s.difficulty === diff) ?? SPOT_SCENES[0];
    this.loadScene(scene);
  }

  private loadScene(scene: SpotScene): void {
    this.stopTimer();
    this.activeScene.set(scene);
    this.foundIds.set([]);
    this.misses.set([]);
    this.missCount.set(0);
    this.elapsedSeconds.set(0);
    this.completed.set(false);
    this.lastFoundLabel.set(null);

    this.timerHandle = setInterval(() => {
      this.elapsedSeconds.update((s) => s + 1);
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timerHandle !== null) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
  }
}
