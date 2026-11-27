import { describe, expect, it } from 'vitest';
import { checkEnglish, checkFrench, normalizeFr } from './check';

describe('normalizeFr', () => {
  it('ignores punctuation, case, curly apostrophes and French spacing', () => {
    expect(normalizeFr('  Comment t’appelles-tu ? ')).toBe("comment t'appelles tu");
    expect(normalizeFr("L' ami.")).toBe("l'ami");
  });
});

describe('checkFrench', () => {
  it('accepts exact answers', () => {
    expect(checkFrench('Je suis fatigué.', ['Je suis fatigué.']).verdict).toBe('correct');
  });
  it('accepts alternates', () => {
    expect(checkFrench('je suis fatiguée', ['Je suis fatigué.', 'Je suis fatiguée.']).verdict).toBe('correct');
  });
  it('flags missing accents as almost', () => {
    const r = checkFrench('je suis fatigue', ['Je suis fatigué.']);
    expect(r.verdict).toBe('almost');
    expect(r.issue).toBe('accents');
  });
  it('flags a missing article on nouns', () => {
    const r = checkFrench('livre', ['le livre']);
    expect(r.verdict).toBe('almost');
    expect(r.issue).toBe('article');
  });
  it('marks wrong gender as wrong', () => {
    const r = checkFrench('la livre', ['le livre']);
    expect(r.verdict).toBe('wrong');
    expect(r.issue).toBe('gender');
  });
  it('tolerates a small typo in longer answers', () => {
    expect(checkFrench('je mapelle austin', ["je m'appelle Austin"]).verdict).toBe('almost');
  });
  it('rejects different words', () => {
    expect(checkFrench('bonsoir', ['bonjour']).verdict).toBe('wrong');
  });
  it('treats empty as wrong', () => {
    expect(checkFrench('  ', ['bonjour']).issue).toBe('empty');
  });
  it('accepts œ typed as oe only as almost', () => {
    expect(checkFrench('soeur', ['la sœur']).verdict).toBe('almost');
  });
});

describe('checkEnglish', () => {
  it('ignores articles, "to", contractions and notes in parentheses', () => {
    expect(checkEnglish('book', ['the book']).verdict).toBe('correct');
    expect(checkEnglish('speak', ['to speak']).verdict).toBe('correct');
    expect(checkEnglish("I'm tired", ['I am tired']).verdict).toBe('correct');
    expect(checkEnglish('hi', ['hi (informal)']).verdict).toBe('correct');
  });
  it('accepts any listed meaning', () => {
    expect(checkEnglish('goodbye', ['bye', 'goodbye']).verdict).toBe('correct');
  });
});
