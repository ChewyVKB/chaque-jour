// Content format for Chaque Jour course units.
// Units live in /content/<level>/unit-XX.json and are validated by scripts/validate-content.ts.

export type Level = 'A1' | 'A2' | 'B1' | 'B2';

/** A block of lesson explanation. Text fields support **bold** and *italic*. */
export type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string }
  | { type: 'examples'; items: { fr: string; en: string }[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'tip'; text: string }
  /** A note about Québécois French. */
  | { type: 'qc'; text: string };

export interface VocabItem {
  id: string;
  /** French form as it should be typed, with article for nouns: "le livre", "l'ami (m)" is written fr: "l'ami", gender: "m". */
  fr: string;
  /** Accepted English meanings; the first is shown as the prompt. */
  en: string[];
  /** Other French forms accepted as correct (e.g. feminine form). */
  alt?: string[];
  gender?: 'm' | 'f';
  pos?: 'noun' | 'verb' | 'adj' | 'adv' | 'phrase' | 'num' | 'pron' | 'prep' | 'other';
  note?: string;
  /** Québec usage note, e.g. a word Quebecers use instead. */
  qc?: string;
  /** Which review cards to make. Default "both". Numbers use "en2fr" (seeing "7" → typing "sept"). */
  directions?: 'both' | 'en2fr' | 'fr2en';
}

export interface SentenceItem {
  id: string;
  fr: string;
  en: string;
  /** Other accepted French translations. */
  alt?: string[];
  note?: string;
}

export type Exercise =
  | {
      id: string;
      type: 'mcq';
      prompt: string;
      choices: string[];
      answer: number;
      explain?: string;
    }
  | {
      /** Fill in the blank. Use ___ in the prompt. Fill exercises also become review cards. */
      id: string;
      type: 'fill';
      prompt: string;
      answers: string[];
      /** English meaning of the full sentence. */
      en?: string;
      hint?: string;
      explain?: string;
    }
  | {
      id: string;
      type: 'translate';
      en: string;
      answers: string[];
      explain?: string;
    };

/** One item of a writing task's checklist: met when the text contains any of the phrases. */
export interface ChecklistItem {
  label: string;
  any: string[];
}

export interface WritingTask {
  prompt: string;
  checklist: ChecklistItem[];
  /** A model answer shown after submitting. */
  model: string;
}

/**
 * A textbook chapter. Paragraphs are English narration with French woven in:
 * write French as {français|English gloss}. **bold** and *italic* work outside the braces.
 * Early chapters are mostly English; later ones mostly French.
 */
export interface Reading {
  title: string;
  titleEn: string;
  paragraphs: string[];
  /** Comprehension questions, done as homework. */
  questions: Exercise[];
  /** Writing homework. */
  writing: WritingTask;
}

export interface Lesson {
  id: string;
  title: string;
  titleEn: string;
  goals: string[];
  explanation: Block[];
  vocab: VocabItem[];
  sentences: SentenceItem[];
  exercises: Exercise[];
  /** The textbook chapter read in class before the lesson. */
  reading?: Reading;
}

export interface Unit {
  id: string;
  level: Level;
  number: number;
  title: string;
  titleEn: string;
  summary: string;
  lessons: Lesson[];
}

// ---------- Le Canada: history and culture track ----------

/** A fact to remember, reviewed with spaced repetition (answered in English). */
export interface CanadaFact {
  id: string;
  q: string;
  answers: string[];
}

export interface CanadaChapter {
  id: string;
  title: string;
  titleFr: string;
  topic: string;
  /** English text; French terms written as {français|English}. */
  paragraphs: string[];
  quiz: Exercise[];
  facts: CanadaFact[];
  sources: { title: string; url: string }[];
}

export interface CanadaTrack {
  id: string;
  title: string;
  titleEn: string;
  summary: string;
  /** When time-sensitive facts (office holders, population) were last checked. */
  asOf: string;
  chapters: CanadaChapter[];
}

// ---------- La médiathèque: things to listen to and watch ----------

export type MediaKind = 'podcast' | 'channel' | 'video' | 'song' | 'film' | 'radio' | 'app';
export type MediaShelf = 'learn' | 'canada' | 'music' | 'later';

export interface MediaItem {
  id: string;
  shelf: MediaShelf;
  kind: MediaKind;
  title: string;
  /** The title is French (shown in the French colour). */
  titleFr?: boolean;
  creator: string;
  /** What you hear: French, English, both versions exist, or a lesson taught in English. */
  lang: 'fr' | 'en' | 'both' | 'lesson';
  /** Whose French it is. Left out when it varies or the item is in English. */
  accent?: 'qc' | 'on' | 'fr';
  /** The range of levels it suits, lowest first. */
  level: [Level, Level];
  speed: 'slow' | 'clear' | 'natural';
  /** Typical length in minutes. */
  minutes?: number;
  /** One or two sentences: what it is and why it's here. */
  why: string;
  /** How to get the most out of it. */
  tip?: string;
  url: string;
  /** Extra links, e.g. the English version. */
  links?: { label: string; url: string }[];
  free: boolean;
  availability: 'everywhere' | 'varies' | 'canada';
  /** Cost or availability caveat. */
  note?: string;
  /** Marks the best place to start at its lowest level. */
  start?: boolean;
}

export interface MediaCatalog {
  /** When the links were last checked. */
  asOf: string;
  items: MediaItem[];
}
