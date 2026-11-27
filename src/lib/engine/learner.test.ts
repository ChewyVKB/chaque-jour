import { describe, expect, it } from 'vitest';
import type { Unit } from '../content/types';
import { buildIndex, itemsForLesson } from './items';
import { addCards, dateKey, dueItems, newLearnerState, nextLesson, recordAnswer, streak } from './learner';
import { StudyQueue } from './queue';

const unit: Unit = {
  id: 'a1-u01',
  level: 'A1',
  number: 1,
  title: 'Test',
  titleEn: 'Test',
  summary: '',
  lessons: [
    {
      id: 'a1-u01-l01',
      title: 'L1',
      titleEn: 'L1',
      goals: [],
      explanation: [],
      vocab: [{ id: 'v-bonjour', fr: 'bonjour', en: ['hello'] }],
      sentences: [{ id: 's-1', fr: 'Bonjour !', en: 'Hello!' }],
      exercises: [{ id: 'e-1', type: 'fill', prompt: 'Je ___ Austin.', answers: ['suis'] }],
    },
    { id: 'a1-u01-l02', title: 'L2', titleEn: 'L2', goals: [], explanation: [], vocab: [], sentences: [], exercises: [] },
  ],
};

describe('learner state', () => {
  it('builds items for vocab both ways, sentences and fill drills', () => {
    const ids = itemsForLesson(unit, unit.lessons[0]).map((i) => i.id);
    expect(ids).toEqual(['v-bonjour:fr2en', 'v-bonjour:en2fr', 's-1:en2fr', 'e-1:fill']);
  });

  it('walks lessons in order', () => {
    const index = buildIndex([unit]);
    const s = newLearnerState();
    expect(nextLesson(s, index)?.lesson.id).toBe('a1-u01-l01');
    s.completedLessons.push('a1-u01-l01');
    expect(nextLesson(s, index)?.lesson.id).toBe('a1-u01-l02');
  });

  it('schedules a correct answer into the future and logs mistakes', () => {
    const index = buildIndex([unit]);
    const s = newLearnerState();
    const items = itemsForLesson(unit, unit.lessons[0]);
    const now = new Date('2026-12-01T18:00:00');
    addCards(s, items, now);
    const due = recordAnswer(s, items[0], 'correct', 'hello', 'hello', now)!;
    expect(due.getTime()).toBeGreaterThan(now.getTime());
    recordAnswer(s, items[1], 'wrong', 'bonsoir', 'bonjour', now);
    expect(s.mistakes).toHaveLength(1);
    expect(s.days[dateKey(now)].answers).toBe(2);
    // Studied cards come due again later; new ones are not "due reviews".
    const later = new Date('2026-12-20T18:00:00');
    const due2 = dueItems(s, index, later).map((i) => i.id);
    expect(due2).toContain('v-bonjour:fr2en');
    expect(due2).not.toContain('s-1:en2fr');
  });

  it('counts a streak back from today or yesterday', () => {
    const s = newLearnerState();
    const today = new Date('2026-12-10T12:00:00');
    for (const d of ['2026-12-07', '2026-12-08', '2026-12-09']) {
      s.days[d] = { minutes: 30, answers: 1, correct: 1, classCompleted: true };
    }
    expect(streak(s, today)).toBe(3);
    s.days['2026-12-10'] = { minutes: 30, answers: 1, correct: 1, classCompleted: true };
    expect(streak(s, today)).toBe(4);
  });
});

describe('StudyQueue', () => {
  it('brings back cards due again within minutes', () => {
    const items = itemsForLesson(unit, unit.lessons[0]);
    const q = new StudyQueue(items);
    const now = new Date();
    const first = q.current!;
    q.advance(false, new Date(now.getTime() + 60_000), now);
    expect(q.remaining).toBe(items.length);
    expect(q.current!.id).not.toBe(first.id);
    while (q.current) q.advance(true, new Date(now.getTime() + 86_400_000), now);
    expect(q.done).toBe(items.length);
  });
});
