// Turns course content into reviewable items. Every item has a stable id so its
// FSRS memory state survives content edits.

import type { CanadaChapter, Lesson, Unit } from '../content/types';

export type ItemKind = 'vocab-fr2en' | 'vocab-en2fr' | 'sentence-en2fr' | 'fill' | 'fact';

export interface ReviewItem {
  id: string;
  kind: ItemKind;
  unitId: string;
  lessonId: string;
  /** What the learner sees. */
  prompt: string;
  /** Small label above the prompt, e.g. "Translate into French". */
  instruction: string;
  answers: string[];
  answerLang: 'fr' | 'en';
  /** French text to read aloud (after answering, or as the prompt for fr→en). */
  speak?: string;
  hint?: string;
  note?: string;
  qc?: string;
}

const GENDER_LABEL = { m: 'masculine', f: 'feminine' } as const;

export function itemsForLesson(unit: Unit, lesson: Lesson): ReviewItem[] {
  const items: ReviewItem[] = [];
  const base = { unitId: unit.id, lessonId: lesson.id };
  for (const v of lesson.vocab) {
    const genderNote = v.gender ? GENDER_LABEL[v.gender] : undefined;
    const note = [genderNote, v.note].filter(Boolean).join(' · ') || undefined;
    const dir = v.directions ?? 'both';
    if (dir !== 'en2fr') items.push({
      ...base,
      id: `${v.id}:fr2en`,
      kind: 'vocab-fr2en',
      prompt: v.fr,
      instruction: 'What does this mean in English?',
      answers: v.en,
      answerLang: 'en',
      speak: v.fr,
      note,
      qc: v.qc,
    });
    if (dir !== 'fr2en') items.push({
      ...base,
      id: `${v.id}:en2fr`,
      kind: 'vocab-en2fr',
      prompt: v.en[0],
      instruction: v.pos === 'noun' ? 'In French — with the article' : 'In French',
      answers: [v.fr, ...(v.alt ?? [])],
      answerLang: 'fr',
      speak: v.fr,
      note,
      qc: v.qc,
    });
  }
  for (const s of lesson.sentences) {
    items.push({
      ...base,
      id: `${s.id}:en2fr`,
      kind: 'sentence-en2fr',
      prompt: s.en,
      instruction: 'Translate into French',
      answers: [s.fr, ...(s.alt ?? [])],
      answerLang: 'fr',
      speak: s.fr,
      note: s.note,
    });
  }
  for (const e of lesson.exercises) {
    if (e.type !== 'fill') continue;
    items.push({
      ...base,
      id: `${e.id}:fill`,
      kind: 'fill',
      prompt: e.prompt,
      instruction: e.en ? `Fill the blank — “${e.en}”` : 'Fill in the blank',
      answers: e.answers,
      answerLang: 'fr',
      speak: e.prompt.replace('___', e.answers[0]),
      hint: e.hint,
      note: e.explain,
    });
  }
  return items;
}

/** Review cards for a Canada chapter's key facts (answered in English). */
export function itemsForCanada(chapter: CanadaChapter): ReviewItem[] {
  return chapter.facts.map((f) => ({
    id: `${f.id}:fact`,
    kind: 'fact' as const,
    unitId: 'canada',
    lessonId: chapter.id,
    prompt: f.q,
    instruction: `Le Canada — ${chapter.title}`,
    answers: f.answers,
    answerLang: 'en' as const,
  }));
}

export interface ItemIndex {
  byId: Map<string, ReviewItem>;
  lessonOrder: { unit: Unit; lesson: Lesson }[];
  canada: CanadaChapter[];
}

export function buildIndex(units: Unit[], canada: CanadaChapter[] = []): ItemIndex {
  const byId = new Map<string, ReviewItem>();
  const lessonOrder: { unit: Unit; lesson: Lesson }[] = [];
  const sorted = [...units].sort((a, b) => levelRank(a.level) - levelRank(b.level) || a.number - b.number);
  for (const unit of sorted) {
    for (const lesson of unit.lessons) {
      lessonOrder.push({ unit, lesson });
      for (const item of itemsForLesson(unit, lesson)) byId.set(item.id, item);
    }
  }
  for (const chapter of canada) for (const item of itemsForCanada(chapter)) byId.set(item.id, item);
  return { byId, lessonOrder, canada };
}

function levelRank(l: string): number {
  return ['A1', 'A2', 'B1', 'B2'].indexOf(l);
}
