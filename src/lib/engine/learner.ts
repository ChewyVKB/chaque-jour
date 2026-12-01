// The learner's saved state and the pure functions that change it.
// Everything here is plain data so it serializes to one JSON file.

import { createEmptyCard, fsrs, Rating, State, type Card, type CardInput, type Grade } from 'ts-fsrs';
import type { Verdict } from './check';
import type { ItemIndex, ReviewItem } from './items';

export const STATE_VERSION = 1;

export interface Settings {
  learnerName: string;
  classMinutes: number;
  /** Max reviews per class so a missed week doesn't bury you. */
  maxReviewsPerClass: number;
  /** Speak French automatically after each answer. */
  autoSpeak: boolean;
  /** Slower speech for new learners. */
  slowSpeech: boolean;
  voice: string;
  /** Daily listening goal in minutes. */
  listenGoal: number;
}

export interface DayRecord {
  /** Minutes spent in class. */
  minutes: number;
  answers: number;
  correct: number;
  lessonId?: string;
  classCompleted: boolean;
}

export interface Mistake {
  at: string;
  itemId: string;
  prompt: string;
  expected: string;
  given: string;
}

export interface Homework {
  /** Date assigned (YYYY-MM-DD). */
  assigned: string;
  /** Date handed in. */
  done?: string;
  correct?: number;
  total?: number;
  writing?: string;
}

export interface LearnerState {
  version: number;
  createdAt: string;
  settings: Settings;
  /** FSRS cards by item id (dates stored as ISO strings). */
  cards: Record<string, CardInput>;
  completedLessons: string[];
  /** Textbook chapters read, by lesson id. */
  readChapters: string[];
  /** Homework by lesson id. */
  homework: Record<string, Homework>;
  /** Canada chapters read, by chapter id. */
  canadaRead: string[];
  /** Keyed by local date YYYY-MM-DD. */
  days: Record<string, DayRecord>;
  mistakes: Mistake[];
  /** Listening minutes: day (YYYY-MM-DD) → media item id → minutes. */
  listening: Record<string, Record<string, number>>;
}

export const DEFAULT_SETTINGS: Settings = {
  learnerName: '',
  classMinutes: 60,
  maxReviewsPerClass: 150,
  autoSpeak: true,
  slowSpeech: false,
  voice: 'fr_FR-siwis-medium',
  listenGoal: 15,
};

export function newLearnerState(now = new Date()): LearnerState {
  return {
    version: STATE_VERSION,
    createdAt: now.toISOString(),
    settings: { ...DEFAULT_SETTINGS },
    cards: {},
    completedLessons: [],
    readChapters: [],
    homework: {},
    canadaRead: [],
    days: {},
    mistakes: [],
    listening: {},
  };
}

/** Fill in anything missing from an older or hand-edited save file. */
export function migrate(raw: unknown): LearnerState {
  const fresh = newLearnerState();
  if (!raw || typeof raw !== 'object') return fresh;
  const s = raw as Partial<LearnerState>;
  return {
    version: STATE_VERSION,
    createdAt: s.createdAt ?? fresh.createdAt,
    settings: { ...DEFAULT_SETTINGS, ...(s.settings ?? {}) },
    cards: s.cards ?? {},
    completedLessons: s.completedLessons ?? [],
    readChapters: s.readChapters ?? [],
    homework: s.homework ?? {},
    canadaRead: s.canadaRead ?? [],
    days: s.days ?? {},
    mistakes: s.mistakes ?? [],
    listening: s.listening ?? {},
  };
}

export const scheduler = fsrs({
  request_retention: 0.9,
  enable_fuzz: true,
  enable_short_term: true,
  learning_steps: ['1m', '10m'],
  relearning_steps: ['10m'],
});

export function gradeFor(v: Verdict): Grade {
  return v === 'correct' ? Rating.Good : v === 'almost' ? Rating.Hard : Rating.Again;
}

function serialize(card: Card): CardInput {
  return {
    ...card,
    due: card.due.toISOString(),
    last_review: card.last_review ? card.last_review.toISOString() : null,
  };
}

export function dateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Add cards for a lesson's items (idempotent). */
export function addCards(state: LearnerState, items: ReviewItem[], now = new Date()) {
  for (const item of items) {
    if (!state.cards[item.id]) state.cards[item.id] = serialize(createEmptyCard(now));
  }
}

/** Record an answer: update the FSRS card, log mistakes and today's stats. Returns the card's next due date. */
export function recordAnswer(
  state: LearnerState,
  item: ReviewItem,
  verdict: Verdict,
  given: string,
  expected: string,
  now = new Date(),
): Date | null {
  const day = touchDay(state, now);
  day.answers += 1;
  if (verdict === 'correct') day.correct += 1;
  if (verdict === 'wrong') {
    state.mistakes.unshift({ at: now.toISOString(), itemId: item.id, prompt: item.prompt, expected, given });
    if (state.mistakes.length > 1000) state.mistakes.length = 1000;
  }
  const existing = state.cards[item.id];
  if (!existing) return null;
  const result = scheduler.next(existing, now, gradeFor(verdict));
  state.cards[item.id] = serialize(result.card);
  return result.card.due;
}

/** Log a practice answer that isn't tied to a review card (multiple choice etc). */
export function recordPractice(state: LearnerState, correct: boolean, mistake?: Omit<Mistake, 'at'>, now = new Date()) {
  const day = touchDay(state, now);
  day.answers += 1;
  if (correct) day.correct += 1;
  if (!correct && mistake) state.mistakes.unshift({ ...mistake, at: now.toISOString() });
}

export function touchDay(state: LearnerState, now = new Date()): DayRecord {
  const key = dateKey(now);
  return (state.days[key] ??= { minutes: 0, answers: 0, correct: 0, classCompleted: false });
}

export function dueItems(state: LearnerState, index: ItemIndex, now = new Date()): ReviewItem[] {
  const due: { item: ReviewItem; due: number }[] = [];
  for (const [id, card] of Object.entries(state.cards)) {
    const item = index.byId.get(id);
    if (!item) continue; // content removed
    if (card.state === State.New || card.state === 'New') continue; // new cards are introduced in lessons
    const t = new Date(card.due).getTime();
    if (t <= now.getTime()) due.push({ item, due: t });
  }
  due.sort((a, b) => a.due - b.due);
  return due.map((d) => d.item);
}

/** New cards that were added but never studied (e.g. class interrupted). */
export function unstartedItems(state: LearnerState, index: ItemIndex): ReviewItem[] {
  const out: ReviewItem[] = [];
  for (const [id, card] of Object.entries(state.cards)) {
    const item = index.byId.get(id);
    if (item && (card.state === State.New || card.state === 'New')) out.push(item);
  }
  return out;
}

export function nextLesson(state: LearnerState, index: ItemIndex) {
  return index.lessonOrder.find((l) => !state.completedLessons.includes(l.lesson.id)) ?? null;
}

/** Consecutive days with a completed class, counting back from today (or yesterday if today isn't done yet). */
export function streak(state: LearnerState, now = new Date()): number {
  const d = new Date(now);
  if (!state.days[dateKey(d)]?.classCompleted) d.setDate(d.getDate() - 1);
  let n = 0;
  while (state.days[dateKey(d)]?.classCompleted) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function totals(state: LearnerState) {
  let minutes = 0;
  let answers = 0;
  let correct = 0;
  let classes = 0;
  for (const d of Object.values(state.days)) {
    minutes += d.minutes;
    answers += d.answers;
    correct += d.correct;
    if (d.classCompleted) classes++;
  }
  const learned = Object.values(state.cards).filter((c) => c.state === State.Review || c.state === 'Review').length;
  return { minutes, answers, correct, classes, learned, cards: Object.keys(state.cards).length };
}

// ---------- Textbook and homework ----------

export function markRead(state: LearnerState, lessonId: string) {
  if (!state.readChapters.includes(lessonId)) state.readChapters.push(lessonId);
}

export function assignHomework(state: LearnerState, lessonId: string, now = new Date()) {
  state.homework[lessonId] ??= { assigned: dateKey(now) };
}

export function completeHomework(
  state: LearnerState,
  lessonId: string,
  result: { correct: number; total: number; writing: string },
  now = new Date(),
) {
  const hw = (state.homework[lessonId] ??= { assigned: dateKey(now) });
  Object.assign(hw, result, { done: dateKey(now) });
}

/** Homework assigned but not handed in, oldest first. */
export function pendingHomework(state: LearnerState, index: ItemIndex) {
  return index.lessonOrder
    .filter(({ lesson }) => lesson.reading && state.homework[lesson.id] && !state.homework[lesson.id].done)
    .sort((a, b) => state.homework[a.lesson.id].assigned.localeCompare(state.homework[b.lesson.id].assigned));
}

// ---------- Le Canada ----------

export function nextCanada(state: LearnerState, index: ItemIndex) {
  return index.canada.find((c) => !state.canadaRead.includes(c.id)) ?? null;
}

export function markCanadaRead(state: LearnerState, chapterId: string) {
  if (!state.canadaRead.includes(chapterId)) state.canadaRead.push(chapterId);
}
