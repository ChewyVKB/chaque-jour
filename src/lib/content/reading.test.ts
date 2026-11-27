import { describe, expect, it } from 'vitest';
import { checklistMet, glossesWellFormed, parseGlossed } from './reading';

describe('parseGlossed', () => {
  it('splits English narration and French glosses', () => {
    const segs = parseGlossed('She smiles. {Bonjour !|Hello!} Then she waits.');
    expect(segs).toEqual([
      { kind: 'text', text: 'She smiles. ' },
      { kind: 'fr', fr: 'Bonjour !', en: 'Hello!' },
      { kind: 'text', text: ' Then she waits.' },
    ]);
  });
  it('spots broken braces', () => {
    expect(glossesWellFormed('{Bonjour|Hello}')).toBe(true);
    expect(glossesWellFormed('{Bonjour Hello}')).toBe(false);
  });
});

describe('checklistMet', () => {
  const items = [
    { label: 'greeting', any: ['bonjour', 'salut'] },
    { label: 'à', any: ['à'] },
    { label: 'question', any: ['?'] },
    { label: 'je m', any: ["je m'appelle"] },
  ];
  it('matches whole words and phrases', () => {
    expect(checklistMet("Salut ! Je m’appelle Alex. Tu vas à Ottawa ?", items)).toEqual([true, true, true, true]);
  });
  it('does not match inside other words or confuse a with à', () => {
    expect(checklistMet('Il a un chat.', items)).toEqual([false, false, false, false]);
  });
  it('forgives missing accents on longer words only', () => {
    expect(checklistMet('J aime ma soeur', [{ label: 's', any: ['sœur'] }])).toEqual([true]);
  });
});
