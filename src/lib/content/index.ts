import type { Unit } from './types';

// Every unit JSON under /content is bundled into the app at build time.
const modules = import.meta.glob<Unit>('/content/**/*.json', { eager: true, import: 'default' });

export const units: Unit[] = Object.values(modules).sort(
  (a, b) => ['A1', 'A2', 'B1', 'B2'].indexOf(a.level) - ['A1', 'A2', 'B1', 'B2'].indexOf(b.level) || a.number - b.number,
);
