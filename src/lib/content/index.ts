import type { CanadaChapter, CanadaTrack, Unit } from './types';

const LEVELS = ['A1', 'A2', 'B1', 'B2'];

// Course units live in /content/<level>/; every JSON there is bundled at build time.
const unitModules = import.meta.glob<Unit>(['/content/a1/*.json', '/content/a2/*.json', '/content/b1/*.json', '/content/b2/*.json'], {
  eager: true,
  import: 'default',
});

export const units: Unit[] = Object.values(unitModules).sort(
  (a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.number - b.number,
);

// The Canada track: history, government and customs, one chapter per class.
const canadaModules = import.meta.glob<CanadaTrack>('/content/canada/*.json', { eager: true, import: 'default' });

export const canadaTracks: CanadaTrack[] = Object.entries(canadaModules)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, t]) => t);

export const canadaChapters: CanadaChapter[] = canadaTracks.flatMap((t) => t.chapters);
