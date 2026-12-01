// Listening practice: what to listen to today, and the minutes you've logged.

import type { Level, MediaItem } from '../content/types';
import { dateKey, type LearnerState } from './learner';

export const LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2'];
/** Lessons per level in the full course plan (12 units × 3 lessons). */
const LESSONS_PER_LEVEL = 36;

export function levelIndex(l: Level): number {
  return LEVELS.indexOf(l);
}

/** Where the learner is now, from lessons completed: 0 = A1 … 3 = B2. */
export function learnerLevel(state: LearnerState): number {
  return Math.min(3, Math.floor(state.completedLessons.length / LESSONS_PER_LEVEL));
}

/** True when an item is more than one level above the learner. Still listed, just marked for later. */
export function isLater(item: MediaItem, level: number): boolean {
  return levelIndex(item.level[0]) > level + 1;
}

/** Fits now: no more than one level above you (a healthy stretch) and not far below. */
export function fitsNow(item: MediaItem, level: number): boolean {
  return !isLater(item, level) && levelIndex(item.level[1]) >= level;
}

export function logListening(state: LearnerState, itemId: string, minutes: number, now = new Date()) {
  const m = Math.round(Math.max(1, Math.min(600, minutes)));
  const day = (state.listening[dateKey(now)] ??= {});
  day[itemId] = (day[itemId] ?? 0) + m;
}

export function unlogListening(state: LearnerState, itemId: string, minutes: number, now = new Date()) {
  const key = dateKey(now);
  const day = state.listening[key];
  if (!day?.[itemId]) return;
  day[itemId] -= minutes;
  if (day[itemId] <= 0) delete day[itemId];
  if (!Object.keys(day).length) delete state.listening[key];
}

export function minutesOn(state: LearnerState, key: string): number {
  return Object.values(state.listening[key] ?? {}).reduce((a, b) => a + b, 0);
}

export function totalListening(state: LearnerState): number {
  let n = 0;
  for (const key of Object.keys(state.listening)) n += minutesOn(state, key);
  return n;
}

/** Minutes logged for one item, ever. */
export function itemMinutes(state: LearnerState, itemId: string): number {
  let n = 0;
  for (const day of Object.values(state.listening)) n += day[itemId] ?? 0;
  return n;
}

const DAY_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** This week, Monday to Sunday, with minutes per day. */
export function listeningWeek(state: LearnerState, now = new Date()) {
  const monday = new Date(now);
  monday.setHours(12, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const today = dateKey(now);
  return DAY_LETTERS.map((letter, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const key = dateKey(d);
    return { key, letter, minutes: minutesOn(state, key), today: key === today, future: key > today };
  });
}

/** The day's suggestion. Fridays are for a song; other days, a podcast or video that fits your level.
 *  Prefers things you haven't heard in the last two weeks, and stays the same all day. */
export function todaysPick(items: MediaItem[], state: LearnerState, now = new Date()): MediaItem | undefined {
  const level = learnerLevel(state);
  const friday = now.getDay() === 5;
  const usable = items.filter(
    (i) => i.free && i.availability !== 'canada' && i.kind !== 'film' && i.kind !== 'app' && fitsNow(i, level),
  );
  const pool = usable.filter((i) => (i.shelf === 'music') === friday);
  const candidates = pool.length ? pool : usable;
  if (!candidates.length) return undefined;

  // Freshness ignores today, so logging today's pick doesn't swap it for another.
  const today = dateKey(now);
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - 14);
  const since = dateKey(cutoff);
  const recent = new Set<string>();
  for (const [key, day] of Object.entries(state.listening)) {
    if (key >= since && key < today) for (const id of Object.keys(day)) recent.add(id);
  }
  const fresh = candidates.filter((i) => !recent.has(i.id));
  const list = fresh.length ? fresh : candidates;
  const dayNumber = Math.floor(new Date(today + 'T12:00:00').getTime() / 86_400_000);
  return list[dayNumber % list.length];
}
