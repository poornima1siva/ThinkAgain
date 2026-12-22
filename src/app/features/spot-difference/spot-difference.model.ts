import { Difficulty } from '../../core/models/game.model';

export interface DifferenceSpot {
  id: string;
  label: string;
  /** Center X in SVG viewBox coordinate space (0..600) */
  x: number;
  /** Center Y in SVG viewBox coordinate space (0..400) */
  y: number;
  /** Click tolerance radius in SVG viewBox units */
  radius: number;
}

export interface SpotScene {
  id: 'study-desk' | 'park-bench' | 'lighthouse';
  title: string;
  difficulty: Difficulty;
  description: string;
  viewBoxWidth: 600;
  viewBoxHeight: 400;
  differences: DifferenceSpot[];
}

export interface MissMarker {
  id: number;
  x: number;
  y: number;
  side: 'left' | 'right';
}
