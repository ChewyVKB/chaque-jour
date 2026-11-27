// Textbook helpers: parse {français|English} glosses, measure how much of a chapter
// is in French, and check a writing task's checklist.

import { normalizeFr, stripAccents } from '../engine/check';
import type { ChecklistItem, Reading } from './types';

export type Segment = { kind: 'text'; text: string } | { kind: 'fr'; fr: string; en: string };

const GLOSS = /\{([^{}|]+)\|([^{}]+)\}/g;

export function parseGlossed(paragraph: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of paragraph.matchAll(GLOSS)) {
    if (m.index! > last) out.push({ kind: 'text', text: paragraph.slice(last, m.index) });
    out.push({ kind: 'fr', fr: m[1].trim(), en: m[2].trim() });
    last = m.index! + m[0].length;
  }
  if (last < paragraph.length) out.push({ kind: 'text', text: paragraph.slice(last) });
  return out;
}

/** True when every brace in the paragraph belongs to a well-formed gloss. */
export function glossesWellFormed(paragraph: string): boolean {
  return !/[{}]/.test(paragraph.replace(GLOSS, ''));
}

/** Share of the chapter's words that are French (0–1). */
export function frenchShare(reading: Reading): number {
  let fr = 0;
  let all = 0;
  const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
  for (const p of reading.paragraphs) {
    for (const seg of parseGlossed(p)) {
      const n = words(seg.kind === 'fr' ? seg.fr : seg.text.replace(/\*+/g, ''));
      all += n;
      if (seg.kind === 'fr') fr += n;
    }
  }
  return all ? fr / all : 0;
}

/** Which checklist items a piece of writing meets. */
export function checklistMet(text: string, items: ChecklistItem[]): boolean[] {
  const raw = text.toLowerCase();
  const norm = ` ${normalizeFr(text)} `;
  const loose = stripAccents(norm);
  return items.map((item) =>
    item.any.some((phrase) => {
      if (/^[^\p{L}\d]+$/u.test(phrase)) return raw.includes(phrase);
      const p = normalizeFr(phrase);
      if (norm.includes(` ${p} `) || (p.endsWith("'") && norm.includes(` ${p}`))) return true;
      // Forgive accents on longer words; short ones (à / a, où / ou) must be exact.
      return p.length > 3 && loose.includes(` ${stripAccents(p)} `);
    }),
  );
}
