// Validates every course unit. Run with `npm test` before opening a pull request.
import { describe, expect, it } from 'vitest';
import { checkFrench } from '../engine/check';
import { buildIndex, itemsForLesson } from '../engine/items';
import { canadaChapters, canadaTracks, units } from './index';
import { checklistMet, frenchShare, glossesWellFormed } from './reading';

describe('course content', () => {
  it('has units', () => {
    expect(units.length).toBeGreaterThan(0);
  });

  it('uses unique ids everywhere', () => {
    const seen = new Map<string, string>();
    const dupes: string[] = [];
    const add = (id: string, where: string) => {
      if (seen.has(id)) dupes.push(`${id} (${seen.get(id)} and ${where})`);
      seen.set(id, where);
    };
    for (const u of units) {
      add(u.id, 'unit');
      for (const l of u.lessons) {
        add(l.id, u.id);
        for (const v of l.vocab) add(v.id, l.id);
        for (const s of l.sentences) add(s.id, l.id);
        for (const e of l.exercises) add(e.id, l.id);
        for (const q of l.reading?.questions ?? []) add(q.id, l.id);
      }
    }
    expect(dupes).toEqual([]);
  });

  for (const u of units) {
    for (const l of u.lessons) {
      describe(`${l.id} ${l.title}`, () => {
        it('has the required parts', () => {
          expect(l.goals.length).toBeGreaterThan(0);
          expect(l.explanation.length).toBeGreaterThan(0);
          expect(l.vocab.length + l.sentences.length).toBeGreaterThan(0);
        });

        it('has valid exercises', () => {
          for (const e of l.exercises) {
            if (e.type === 'mcq') {
              expect(e.answer, e.id).toBeGreaterThanOrEqual(0);
              expect(e.answer, e.id).toBeLessThan(e.choices.length);
            }
            if (e.type === 'fill') expect(e.prompt, e.id).toContain('___');
            if (e.type !== 'mcq') expect(e.answers.length, e.id).toBeGreaterThan(0);
          }
        });

        it('has a well-formed textbook chapter', () => {
          const r = l.reading;
          expect(r, 'every lesson has a chapter').toBeTruthy();
          if (!r) return;
          for (const p of r.paragraphs) expect(glossesWellFormed(p), p).toBe(true);
          expect(r.questions.length).toBeGreaterThan(0);
          for (const q of r.questions) if (q.type === 'mcq') expect(q.answer).toBeLessThan(q.choices.length);
          expect(r.writing.checklist.length).toBeGreaterThan(0);
          expect(checklistMet(r.writing.model, r.writing.checklist), 'model answer meets its checklist').not.toContain(false);
        });

        it('accepts its own answers', () => {
          for (const item of itemsForLesson(u, l)) {
            if (item.answerLang !== 'fr') continue;
            for (const a of item.answers) expect(checkFrench(a, item.answers).verdict, `${item.id}: ${a}`).toBe('correct');
          }
        });
      });
    }
  }

  it('never asks the same English prompt for two different French answers', () => {
    const index = buildIndex(units);
    const byPrompt = new Map<string, string[][]>();
    for (const item of index.byId.values()) {
      if (item.answerLang !== 'fr' || item.kind === 'fill') continue;
      const key = item.prompt.toLowerCase();
      byPrompt.set(key, [...(byPrompt.get(key) ?? []), item.answers]);
    }
    const clashes: string[] = [];
    for (const [prompt, answerSets] of byPrompt) {
      for (const a of answerSets) for (const b of answerSets) {
        if (checkFrench(a[0], b).verdict !== 'correct') clashes.push(`"${prompt}": ${a[0]} vs ${b[0]}`);
      }
    }
    expect(clashes).toEqual([]);
  });

  it('moves the textbook from English toward French', () => {
    const chapters = buildIndex(units).lessonOrder.map((l) => l.lesson.reading).filter((r) => !!r);
    const first = frenchShare(chapters[0]!);
    const last = frenchShare(chapters[chapters.length - 1]!);
    expect(last).toBeGreaterThan(first + 0.25);
  });

  describe('Le Canada', () => {
    it('has chapters with unique ids, valid quizzes, facts and https sources', () => {
      const seen = new Set<string>();
      const dupes: string[] = [];
      const add = (id: string) => (seen.has(id) ? dupes.push(id) : seen.add(id));
      expect(canadaTracks.length).toBeGreaterThan(0);
      for (const t of canadaTracks) expect(t.asOf).toBeTruthy();
      for (const c of canadaChapters) {
        add(c.id);
        for (const p of c.paragraphs) expect(glossesWellFormed(p), `${c.id}: ${p}`).toBe(true);
        expect(c.quiz.length, c.id).toBeGreaterThan(0);
        for (const q of c.quiz) {
          add(q.id);
          if (q.type === 'mcq') expect(q.answer).toBeLessThan(q.choices.length);
        }
        expect(c.facts.length, c.id).toBeGreaterThan(0);
        for (const f of c.facts) {
          add(f.id);
          expect(f.answers.length, f.id).toBeGreaterThan(0);
        }
        expect(c.sources.length, c.id).toBeGreaterThan(0);
        for (const s of c.sources) expect(s.url.startsWith('https://'), s.url).toBe(true);
      }
      expect(dupes).toEqual([]);
    });

    it('adds fact cards to the review index', () => {
      const index = buildIndex(units, canadaChapters);
      expect(index.byId.get('cf-capital:fact')?.answers).toContain('Ottawa');
      expect(index.canada.length).toBe(canadaChapters.length);
    });
  });

  it('builds a single ordered course', () => {
    const index = buildIndex(units);
    expect(index.lessonOrder[0].lesson.id).toBe('a1-u01-l01');
    expect(index.byId.size).toBeGreaterThan(100);
  });
});
