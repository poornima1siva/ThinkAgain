import { Component, input } from '@angular/core';
import { DifferenceSpot, MissMarker, SpotScene } from '../spot-difference.model';

@Component({
  selector: 'app-scene-svg',
  standalone: true,
  templateUrl: './scene-svg.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }

    svg {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 3 / 2;
      border-radius: 12px;
      user-select: none;
      cursor: crosshair;
      background: #efeae0;
    }

    .found-ring {
      fill: rgba(27, 107, 74, 0.14);
      stroke: #1b6b45;
      stroke-width: 3.5;
      transform-box: fill-box;
      transform-origin: center;
      animation: ringPulse 340ms cubic-bezier(0.2, 0, 0, 1) both;
      pointer-events: none;
    }

    .miss-ring {
      fill: none;
      stroke: #b63232;
      stroke-width: 3;
      pointer-events: none;
      opacity: 0.85;
    }
  `,
})
export class SceneSvg {
  readonly sceneId = input.required<SpotScene['id']>();
  readonly variant = input.required<'original' | 'modified'>();
  readonly foundSpots = input<readonly DifferenceSpot[]>([]);
  readonly misses = input<readonly MissMarker[]>([]);

  protected get isOriginal(): boolean {
    return this.variant() === 'original';
  }
}
