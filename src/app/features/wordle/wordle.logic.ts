import { getLevelSeed } from '../../core/utils/level-progression';
import { createSeededRng } from '../../core/utils/seeded-rng';

export type LetterState = 'empty' | 'tbd' | 'correct' | 'present' | 'absent';

export interface EvaluatedTile {
  letter: string;
  state: LetterState;
}

export const WORDLE_BEGINNER_WORDS: readonly string[] = [
  'APPLE', 'BRAIN', 'CHAIR', 'DREAM', 'EARTH', 'FLAME', 'GRAPE', 'HEART', 'INDEX', 'JUICE',
  'KNIFE', 'LIGHT', 'MUSIC', 'NIGHT', 'OCEAN', 'PLANT', 'QUIET', 'RIVER', 'SMART', 'TABLE',
  'UNION', 'VOICE', 'WATER', 'YOUTH', 'ZEBRA', 'BEACH', 'CLOUD', 'DANCE', 'EVENT', 'FOCUS',
  'GLASS', 'HOUSE', 'IMAGE', 'LAUGH', 'METAL', 'NORTH', 'PAINT', 'QUICK', 'ROUND', 'SMILE',
  'TRAIN', 'VALUE', 'WORLD', 'STONE', 'SHARP', 'CLEAR', 'POWER', 'THINK', 'SKILL', 'SOLVE',
];

export const WORDLE_ADVANCED_WORDS: readonly string[] = [
  'ABYSS', 'BLINK', 'CRAFT', 'DRIFT', 'EPOCH', 'FJORD', 'GLYPH', 'HINGE', 'IVORY', 'JOKER',
  'KNACK', 'LYRIC', 'MIRTH', 'NEXUS', 'OXIDE', 'PRISM', 'QUARK', 'RIDGE', 'SPINE', 'TONIC',
  'UMBER', 'VIVID', 'WHISK', 'XENON', 'YIELD', 'ZESTY', 'AMBER', 'BRISK', 'CRISP', 'DELTA',
  'EMBER', 'FROST', 'GLOBE', 'HAVEN', 'INERT', 'JOUST', 'KARMA', 'LUCID', 'MANGO', 'NOBLE',
  'ONSET', 'PILOT', 'QUIRK', 'RELIC', 'SWIFT', 'TREND', 'ULTRA', 'VALOR', 'WRECK', 'ZINGY',
  'PIXEL', 'CHUNK', 'STACK', 'TRACE', 'ARRAY', 'LOGIC', 'PROOF', 'CYCLE', 'DEPTH', 'SCOPE',
];

export const ALL_WORDLE_WORDS: readonly string[] = Array.from(
  new Set([...WORDLE_BEGINNER_WORDS, ...WORDLE_ADVANCED_WORDS])
);

export function getWordleMaxGuesses(level: number): number {
  return level > 100 ? 5 : 6;
}

export function pickWordleTarget(level: number): string {
  const pool =
    level <= 15
      ? WORDLE_BEGINNER_WORDS
      : level <= 40
        ? ALL_WORDLE_WORDS
        : WORDLE_ADVANCED_WORDS;
  const rng = createSeededRng(getLevelSeed('wordle', level));
  // Offset by level index so adjacent levels don't repeat quickly
  const baseIdx = (level - 1 + Math.floor(rng() * pool.length)) % pool.length;
  return pool[baseIdx];
}

/**
 * Strict two-pass Wordle evaluation handling duplicate letters accurately.
 */
export function evaluateWordleGuess(target: string, guess: string): EvaluatedTile[] {
  const t = target.toUpperCase();
  const g = guess.toUpperCase();
  const result: EvaluatedTile[] = Array.from({ length: t.length }, (_, i) => ({
    letter: g[i] ?? '',
    state: 'absent' as LetterState,
  }));

  const counts = new Map<string, number>();

  // Pass 1: exact matches
  for (let i = 0; i < t.length; i++) {
    if (g[i] === t[i]) {
      result[i].state = 'correct';
    } else {
      counts.set(t[i], (counts.get(t[i]) ?? 0) + 1);
    }
  }

  // Pass 2: present (wrong position) matches using remaining frequency map
  for (let i = 0; i < t.length; i++) {
    if (result[i].state === 'correct') continue;
    const ch = g[i];
    const remaining = counts.get(ch) ?? 0;
    if (remaining > 0) {
      result[i].state = 'present';
      counts.set(ch, remaining - 1);
    }
  }

  return result;
}
