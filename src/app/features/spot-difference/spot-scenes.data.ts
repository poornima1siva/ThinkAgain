import { SpotScene } from './spot-difference.model';

export const SPOT_SCENES: readonly SpotScene[] = [
  {
    id: 'study-desk',
    title: 'Morning Study Desk',
    difficulty: 'easy',
    description: 'A quiet workspace by the window — spot all 5 subtle differences.',
    viewBoxWidth: 600,
    viewBoxHeight: 400,
    differences: [
      { id: 'desk-clock', label: 'Clock hands', x: 112, y: 118, radius: 46 },
      { id: 'desk-cloud', label: 'Cloud in window', x: 325, y: 108, radius: 42 },
      { id: 'desk-bookmark', label: 'Bookmark ribbon', x: 472, y: 136, radius: 34 },
      { id: 'desk-mug', label: 'Coffee mug colour', x: 204, y: 274, radius: 38 },
      { id: 'desk-lamp', label: 'Lamp glow', x: 492, y: 222, radius: 42 },
    ],
  },
  {
    id: 'park-bench',
    title: 'Quiet Park Bench',
    difficulty: 'medium',
    description: 'An afternoon stroll by the pond — find all 6 changes between the scenes.',
    viewBoxWidth: 600,
    viewBoxHeight: 400,
    differences: [
      { id: 'park-bird', label: 'Third bird in sky', x: 422, y: 78, radius: 34 },
      { id: 'park-apple', label: 'Apple on tree', x: 118, y: 176, radius: 34 },
      { id: 'park-lamp', label: 'Lamp post light colour', x: 242, y: 120, radius: 36 },
      { id: 'park-scarf', label: 'Scarf on bench', x: 318, y: 246, radius: 38 },
      { id: 'park-flower', label: 'Flower colour', x: 206, y: 318, radius: 34 },
      { id: 'park-boat', label: 'Paper boat on pond', x: 486, y: 318, radius: 42 },
    ],
  },
  {
    id: 'lighthouse',
    title: 'Harbor Lighthouse',
    difficulty: 'hard',
    description: 'Sunset over the rocky bay — catch all 7 careful differences.',
    viewBoxWidth: 600,
    viewBoxHeight: 400,
    differences: [
      { id: 'lh-seagull', label: 'Upper-left seagull', x: 152, y: 88, radius: 32 },
      { id: 'lh-star', label: 'Evening star', x: 484, y: 74, radius: 32 },
      { id: 'lh-stripe', label: 'Lighthouse stripe colour', x: 316, y: 196, radius: 38 },
      { id: 'lh-smoke', label: 'Cottage chimney smoke', x: 432, y: 184, radius: 36 },
      { id: 'lh-door', label: 'Cottage door colour', x: 454, y: 274, radius: 32 },
      { id: 'lh-flag', label: 'Sailboat mast flag', x: 130, y: 200, radius: 34 },
      { id: 'lh-buoy', label: 'Harbor buoy', x: 526, y: 342, radius: 36 },
    ],
  },
];
