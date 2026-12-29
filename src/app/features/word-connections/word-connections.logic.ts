import { getLevelSeed } from '../../core/utils/level-progression';
import { createSeededRng } from '../../core/utils/seeded-rng';

export interface ConnectionGroup {
  category: string;
  words: readonly [string, string, string, string];
  colorTier: 0 | 1 | 2 | 3; // yellow, green, blue, rose
}

export interface ConnectionsPuzzle {
  level: number;
  groups: ConnectionGroup[];
  shuffledWords: string[];
}

export const CONNECTION_BANK: readonly { category: string; words: readonly [string, string, string, string] }[] = [
  { category: 'Planets', words: ['MARS', 'VENUS', 'SATURN', 'NEPTUNE'] },
  { category: 'Citrus Fruits', words: ['LEMON', 'LIME', 'ORANGE', 'POMELO'] },
  { category: 'Programming Languages', words: ['PYTHON', 'RUST', 'SWIFT', 'KOTLIN'] },
  { category: 'Chess Pieces', words: ['KNIGHT', 'BISHOP', 'ROOK', 'QUEEN'] },
  { category: 'Musical Instruments', words: ['CELLO', 'FLUTE', 'HARP', 'OBOE'] },
  { category: 'Weather Phenomena', words: ['THUNDER', 'DRIZZLE', 'SLEET', 'HAIL'] },
  { category: 'Coffee Drinks', words: ['LATTE', 'MOCHA', 'CORTADO', 'LUNGO'] },
  { category: 'Precious Stones', words: ['RUBY', 'TOPAZ', 'GARNET', 'OPAL'] },
  { category: 'Geometric Shapes', words: ['RHOMBUS', 'PRISM', 'TORUS', 'HELIX'] },
  { category: 'Ocean Zones & Features', words: ['TRENCH', 'ATOLL', 'REEF', 'LAGOON'] },
  { category: 'Spices', words: ['CUMIN', 'SAFFRON', 'FENNEL', 'CLOVE'] },
  { category: 'Web Protocols', words: ['HTTP', 'SMTP', 'MQTT', 'FTP'] },
  { category: 'Keyboard Keys', words: ['SHIFT', 'ENTER', 'TAB', 'ESCAPE'] },
  { category: 'Types of Wood', words: ['CEDAR', 'BIRCH', 'MAPLE', 'EBONY'] },
  { category: 'Card Suits & Ranks', words: ['SPADE', 'CLUB', 'ACE', 'JACK'] },
  { category: 'Time Units', words: ['EPOCH', 'DECADE', 'FORTNIGHT', 'MINUTE'] },
  { category: 'Mountain Terms', words: ['RIDGE', 'SUMMIT', 'CAIRN', 'COL'] },
  { category: 'Book Parts', words: ['SPINE', 'INDEX', 'PREFACE', 'GLOSSARY'] },
  { category: 'Camera Terms', words: ['LENS', 'SHUTTER', 'BOKEH', 'APERTURE'] },
  { category: 'Kitchen Tools', words: ['WHISK', 'LADLE', 'TONGS', 'GRATER'] },
  { category: 'Board Games', words: ['CATAN', 'CLUE', 'RISK', 'OTHELLO'] },
  { category: 'Colors of Teal & Blue', words: ['CYAN', 'AZURE', 'INDIGO', 'COBALT'] },
  { category: 'Astronomy Objects', words: ['COMET', 'PULSAR', 'QUASAR', 'NEBULA'] },
  { category: 'Olympic Sports', words: ['FENCING', 'ROWING', 'ARCHERY', 'JUDO'] },
  { category: 'Fabric Types', words: ['LINEN', 'DENIM', 'TWEED', 'SILK'] },
  { category: 'Desktop OS Names', words: ['LINUX', 'MACOS', 'WINDOWS', 'HAIKU'] },
  { category: 'Math Operations', words: ['MODULO', 'FACTOR', 'MATRIX', 'VECTOR'] },
  { category: 'Cloud Types', words: ['CIRRUS', 'NIMBUS', 'STRATUS', 'CUMULUS'] },
  { category: 'Currency Names', words: ['EURO', 'RUPEE', 'YEN', 'FRANC'] },
  { category: 'Mythical Creatures', words: ['GRIFFIN', 'PHOENIX', 'KRAKEN', 'HYDRA'] },
];

export function generateConnectionsPuzzle(level: number): ConnectionsPuzzle {
  const rng = createSeededRng(getLevelSeed('word-connections', level));
  const indices = Array.from({ length: CONNECTION_BANK.length }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  const chosen: ConnectionGroup[] = [];
  const usedWords = new Set<string>();
  for (const idx of indices) {
    const candidate = CONNECTION_BANK[idx];
    if (candidate.words.some((w) => usedWords.has(w))) continue;
    chosen.push({
      category: candidate.category,
      words: candidate.words,
      colorTier: chosen.length as 0 | 1 | 2 | 3,
    });
    for (const w of candidate.words) usedWords.add(w);
    if (chosen.length === 4) break;
  }

  const allWords = chosen.flatMap((g) => [...g.words]);
  for (let i = allWords.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [allWords[i], allWords[j]] = [allWords[j], allWords[i]];
  }

  return { level, groups: chosen, shuffledWords: allWords };
}

export function evaluateConnectionSelection(
  selected: readonly string[],
  remainingGroups: readonly ConnectionGroup[]
): { matchedGroup: ConnectionGroup | null; oneAway: boolean } {
  const selSet = new Set(selected);
  let oneAway = false;
  for (const group of remainingGroups) {
    const hits = group.words.filter((w) => selSet.has(w)).length;
    if (hits === 4) {
      return { matchedGroup: group, oneAway: false };
    }
    if (hits === 3) {
      oneAway = true;
    }
  }
  return { matchedGroup: null, oneAway };
}
