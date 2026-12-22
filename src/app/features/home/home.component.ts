import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GAMES_CATALOG } from '../../core/data/games-catalog';
import { GameId, GameMeta } from '../../core/models/game.model';
import { DailyChallengeService } from '../../core/services/daily-challenge.service';
import { ProgressService } from '../../core/services/progress.service';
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

  protected readonly daily = this.dailyChallenge.today;
  protected readonly progressPercent = computed(() =>
    Math.round((this.progress.gamesExplored() / this.games.length) * 100)
  );

  protected readonly difficultyLabel = computed(() => {
    const diff = this.daily().difficulty;
    return diff.charAt(0).toUpperCase() + diff.slice(1);
  });

  protected readonly recentEntries = computed(() =>
    this.progress.recentActivity().slice(0, 4).map((entry) => {
      const game = this.games.find((g) => g.id === entry.gameId)!;
      return {
        ...entry,
        gameTitle: game.shortTitle,
        gameRoute: game.route,
        formattedTime: formatDuration(entry.timeSeconds),
      };
    })
  );

  protected getGamePlayed(id: GameId): number {
    return this.progress.getGameProgress(id).played;
  }

  protected getGameWon(id: GameId): number {
    return this.progress.getGameProgress(id).won;
  }

  protected getGameBestTime(id: GameId): string | null {
    const best = this.progress.getGameProgress(id).bestTimeSeconds;
    return best !== null ? formatDuration(best) : null;
  }

  protected getGameAccuracy(id: GameId): number | null {
    return this.progress.getGameAverageAccuracy(id);
  }
}
