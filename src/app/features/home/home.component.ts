import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GAMES_CATALOG } from '../../core/data/games-catalog';
import { GameCategory, GameId, GameMeta } from '../../core/models/game.model';
import { DailyChallengeService } from '../../core/services/daily-challenge.service';
import { ProgressService } from '../../core/services/progress.service';
import { getMilestoneInfo, MilestoneInfo } from '../../core/utils/level-progression';
import { formatDuration } from '../../core/utils/seeded-rng';
import { Icon } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, Icon],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class Home {
  protected readonly games: readonly GameMeta[] = GAMES_CATALOG;
  protected readonly progress = inject(ProgressService);
  protected readonly dailyChallenge = inject(DailyChallengeService);

  protected readonly selectedCategory = signal<GameCategory>('all');
  protected readonly categories: readonly { id: GameCategory; label: string }[] = [
    { id: 'all', label: 'All Games' },
    { id: 'logic', label: 'Logic' },
    { id: 'word', label: 'Word' },
    { id: 'number', label: 'Number' },
    { id: 'memory', label: 'Memory' },
    { id: 'spatial', label: 'Spatial' },
  ];

  protected readonly daily = this.dailyChallenge.today;

  protected readonly filteredGames = computed(() => {
    const cat = this.selectedCategory();
    if (cat === 'all') return this.games;
    return this.games.filter((g) => g.category === cat);
  });

  protected readonly difficultyLabel = computed(() => {
    const diff = this.daily().difficulty;
    return diff.charAt(0).toUpperCase() + diff.slice(1);
  });

  protected readonly recentEntries = computed(() =>
    this.progress.recentActivity().slice(0, 5).map((entry) => {
      const game = this.games.find((g) => g.id === entry.gameId) ?? this.games[0];
      return {
        ...entry,
        gameTitle: game.shortTitle,
        gameRoute: game.route,
        formattedTime: formatDuration(entry.timeSeconds),
      };
    })
  );

  protected setCategory(cat: GameCategory): void {
    this.selectedCategory.set(cat);
  }

  protected categoryCount(cat: GameCategory): number {
    if (cat === 'all') return this.games.length;
    return this.games.filter((g) => g.category === cat).length;
  }

  protected getGamePlayed(id: GameId): number {
    return this.progress.getGameProgress(id).played;
  }

  protected getGameCompletedLevels(id: GameId): number {
    return this.progress.getLevelProgress(id).completedLevels.length;
  }

  protected getGameResumeLevel(id: GameId): number {
    return this.progress.getResumeLevel(id);
  }

  protected getGameMilestone(id: GameId): MilestoneInfo {
    return getMilestoneInfo(this.getGameResumeLevel(id));
  }

  protected getGameBestTime(id: GameId): string | null {
    const best = this.progress.getGameProgress(id).bestTimeSeconds;
    return best !== null ? formatDuration(best) : null;
  }
}
