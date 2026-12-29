import { getLevelSeed } from '../../core/utils/level-progression';
import { createSeededRng } from '../../core/utils/seeded-rng';

export interface GridCoord {
  row: number;
  col: number;
}

export interface PlacedWord {
  word: string;
  cells: GridCoord[];
}

export interface WordSearchPuzzle {
  level: number;
  size: number;
  theme: string;
  grid: string[][];
  placedWords: PlacedWord[];
}

const WORD_THEMES: readonly { theme: string; words: readonly string[] }[] = [
  { theme: 'Cognition', words: ['MIND', 'LOGIC', 'FOCUS', 'THINK', 'BRAIN', 'MEMORY', 'REASON', 'SKILL', 'SOLVE', 'INSIGHT'] },
  { theme: 'Nature', words: ['RIVER', 'FOREST', 'CLOUD', 'OCEAN', 'STONE', 'MEADOW', 'VALLEY', 'BREEZE', 'CANYON', 'SUMMIT'] },
  { theme: 'Science', words: ['ATOM', 'ORBIT', 'PRISM', 'LASER', 'QUARK', 'ENERGY', 'VECTOR', 'SIGNAL', 'PHOTON', 'MATRIX'] },
  { theme: 'Technology', words: ['CODE', 'STACK', 'CACHE', 'ARRAY', 'ROUTE', 'PIXEL', 'KERNEL', 'SOCKET', 'THREAD', 'BUFFER'] },
  { theme: 'Space', words: ['STAR', 'COMET', 'LUNAR', 'ORBIT', 'SOLAR', 'NEBULA', 'GALAXY', 'PULSAR', 'METEOR', 'COSMOS'] },
  { theme: 'Music', words: ['NOTE', 'CHORD', 'TEMPO', 'SCALE', 'FLUTE', 'RHYTHM', 'MELODY', 'OCTAVE', 'SONATA', 'TIMBRE'] },
];

const ALL_DIRS: readonly [number, number][] = [
  [0, 1],   // right
  [1, 0],   // down
  [1, 1],   // diag down-right
  [-1, 1],  // diag up-right
  [0, -1],  // left
  [-1, 0],  // up
  [-1, -1], // diag up-left
  [1, -1],  // diag down-left
];

export function getWordSearchSize(level: number): number {
  if (level <= 10) return 8;
  if (level <= 25) return 9;
  if (level <= 50) return 10;
  return 11;
}

export function generateWordSearchPuzzle(level: number): WordSearchPuzzle {
  const rng = createSeededRng(getLevelSeed('word-search', level));
  const size = getWordSearchSize(level);
  const themeObj = WORD_THEMES[(level - 1) % WORD_THEMES.length];

  const wordCount = level <= 10 ? 5 : level <= 25 ? 6 : level <= 50 ? 7 : 8;
  const maxDirCount = level <= 10 ? 2 : level <= 25 ? 4 : 8;
  const allowedDirs = ALL_DIRS.slice(0, maxDirCount);

  const candidates = [...themeObj.words]
    .filter((w) => w.length <= size)
    .sort(() => rng() - 0.5)
    .slice(0, wordCount)
    .sort((a, b) => b.length - a.length);

  const grid: string[][] = Array.from({ length: size }, () => Array<string>(size).fill(''));
  const placedWords: PlacedWord[] = [];

  for (const word of candidates) {
    let placed = false;
    for (let attempt = 0; attempt < 200; attempt++) {
      const [dr, dc] = allowedDirs[Math.floor(rng() * allowedDirs.length)];
      const r0 = Math.floor(rng() * size);
      const c0 = Math.floor(rng() * size);
      const rEnd = r0 + dr * (word.length - 1);
      const cEnd = c0 + dc * (word.length - 1);
      if (rEnd < 0 || rEnd >= size || cEnd < 0 || cEnd >= size) continue;

      let ok = true;
      const cells: GridCoord[] = [];
      for (let i = 0; i < word.length; i++) {
        const r = r0 + dr * i;
        const c = c0 + dc * i;
        if (grid[r][c] !== '' && grid[r][c] !== word[i]) {
          ok = false;
          break;
        }
        cells.push({ row: r, col: c });
      }
      if (!ok) continue;

      cells.forEach((cell, i) => (grid[cell.row][cell.col] = word[i]));
      placedWords.push({ word, cells });
      placed = true;
      break;
    }

    if (!placed) {
      // Deterministic fallback horizontal placement in first clear row
      for (let r = 0; r < size; r++) {
        const emptyStart = findEmptyRun(grid[r], word);
        if (emptyStart !== -1) {
          const cells: GridCoord[] = [];
          for (let i = 0; i < word.length; i++) {
            grid[r][emptyStart + i] = word[i];
            cells.push({ row: r, col: emptyStart + i });
          }
          placedWords.push({ word, cells });
          break;
        }
      }
    }
  }

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === '') {
        grid[r][c] = alphabet[Math.floor(rng() * alphabet.length)];
      }
    }
  }

  return { level, size, theme: themeObj.theme, grid, placedWords };
}

function findEmptyRun(row: string[], word: string): number {
  for (let start = 0; start <= row.length - word.length; start++) {
    let ok = true;
    for (let i = 0; i < word.length; i++) {
      if (row[start + i] !== '' && row[start + i] !== word[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return start;
  }
  return -1;
}

export function getLineCells(a: GridCoord, b: GridCoord): GridCoord[] | null {
  const dr = b.row - a.row;
  const dc = b.col - a.col;
  if (dr === 0 && dc === 0) return [a];
  const absR = Math.abs(dr);
  const absC = Math.abs(dc);
  if (dr !== 0 && dc !== 0 && absR !== absC) return null;

  const steps = Math.max(absR, absC);
  const stepR = dr === 0 ? 0 : dr / absR;
  const stepC = dc === 0 ? 0 : dc / absC;
  return Array.from({ length: steps + 1 }, (_, i) => ({
    row: a.row + stepR * i,
    col: a.col + stepC * i,
  }));
}
