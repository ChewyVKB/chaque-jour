// Answer checking: forgiving about punctuation and capitals, strict about what matters
// in French (accents, articles, gender) — but it tells you *why* instead of just "wrong".

export type Verdict = 'correct' | 'almost' | 'wrong';
export type Issue = 'accents' | 'typo' | 'article' | 'gender' | 'empty' | null;

export interface CheckResult {
  verdict: Verdict;
  issue: Issue;
  /** The answer to show as the right one. */
  expected: string;
  message: string;
}

const ARTICLES = ['les ', 'le ', 'la ', "l'", 'une ', 'un ', 'des '];
const MASC = new Set(['le ', 'un ']);
const FEM = new Set(['la ', 'une ']);

export function normalizeFr(s: string): string {
  return s
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[«»"“”]/g, ' ')
    .replace(/[  ]/g, ' ')
    .replace(/[.,!?;:…()\[\]]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/'\s+/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripAccents(s: string): string {
  return s
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

function splitArticle(s: string): [string, string] {
  for (const a of ARTICLES) if (s.startsWith(a)) return [a, s.slice(a.length)];
  return ['', s];
}

function typoAllowance(len: number): number {
  if (len < 4) return 0;
  return Math.max(1, Math.floor(len / 8));
}

const RANK: Record<Verdict, number> = { correct: 2, almost: 1, wrong: 0 };

function checkOneFr(given: string, accepted: string): CheckResult {
  const a = normalizeFr(given);
  const b = normalizeFr(accepted);
  const ok = (verdict: Verdict, issue: Issue, message: string): CheckResult => ({
    verdict,
    issue,
    expected: accepted,
    message,
  });
  if (!a) return ok('wrong', 'empty', 'No answer given.');
  if (a === b) return ok('correct', null, 'Correct!');
  if (stripAccents(a) === stripAccents(b)) {
    return ok('almost', 'accents', 'Right word — but watch the accents. They change pronunciation and sometimes meaning.');
  }
  const [artA, restA] = splitArticle(a);
  const [artB, restB] = splitArticle(b);
  if (artB && stripAccents(restA) === stripAccents(restB)) {
    if (!artA) {
      return ok('almost', 'article', `Include the article — "${artB.trim()}" is how you remember the gender.`);
    }
    if ((MASC.has(artA) && FEM.has(artB)) || (FEM.has(artA) && MASC.has(artB))) {
      const g = FEM.has(artB) ? 'feminine' : 'masculine';
      return ok('wrong', 'gender', `Gender mistake — this noun is ${g}.`);
    }
    return ok('almost', 'article', 'Right noun, slightly different article than asked.');
  }
  const d = levenshtein(stripAccents(a), stripAccents(b));
  if (d <= typoAllowance(b.length)) {
    return ok('almost', 'typo', 'Almost — check your spelling.');
  }
  return ok('wrong', null, 'Not quite.');
}

/** Check a French answer against the accepted answers (first one is canonical). */
export function checkFrench(given: string, accepted: string[]): CheckResult {
  let best: CheckResult | null = null;
  for (const acc of accepted) {
    const r = checkOneFr(given, acc);
    if (!best || RANK[r.verdict] > RANK[best.verdict]) best = r;
    if (r.verdict === 'correct') break;
  }
  if (!best || best.verdict === 'wrong') {
    // Keep the specific gender/empty message if we found one, but show the canonical answer.
    return { ...(best ?? { verdict: 'wrong', issue: null, message: 'Not quite.' }), expected: accepted[0] } as CheckResult;
  }
  return best;
}

const CONTRACTIONS: [RegExp, string][] = [
  [/\bi'm\b/g, 'i am'],
  [/\byou're\b/g, 'you are'],
  [/\bwe're\b/g, 'we are'],
  [/\bthey're\b/g, 'they are'],
  [/\bhe's\b/g, 'he is'],
  [/\bshe's\b/g, 'she is'],
  [/\bit's\b/g, 'it is'],
  [/\bthat's\b/g, 'that is'],
  [/\bwhat's\b/g, 'what is'],
  [/\bdon't\b/g, 'do not'],
  [/\bdoesn't\b/g, 'does not'],
  [/\bisn't\b/g, 'is not'],
  [/\baren't\b/g, 'are not'],
  [/\bcan't\b/g, 'cannot'],
  [/\bi've\b/g, 'i have'],
  [/\bi'll\b/g, 'i will'],
  [/\blet's\b/g, 'let us'],
];

export function normalizeEn(s: string): string {
  let t = s
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\([^)]*\)/g, ' ');
  for (const [re, rep] of CONTRACTIONS) t = t.replace(re, rep);
  t = t
    .replace(/[.,!?;:"…]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^to /, '')
    .replace(/^(the|a|an) /, '');
  return t;
}

/** Check an English answer (French → English cards). Lenient: meaning is what counts. */
export function checkEnglish(given: string, accepted: string[]): CheckResult {
  const a = normalizeEn(given);
  if (!a) return { verdict: 'wrong', issue: 'empty', expected: accepted[0], message: 'No answer given.' };
  for (const acc of accepted) {
    if (normalizeEn(acc) === a) return { verdict: 'correct', issue: null, expected: acc, message: 'Correct!' };
  }
  for (const acc of accepted) {
    const b = normalizeEn(acc);
    if (levenshtein(a, b) <= typoAllowance(b.length)) {
      return { verdict: 'almost', issue: 'typo', expected: acc, message: 'Close enough — check the spelling.' };
    }
  }
  return { verdict: 'wrong', issue: null, expected: accepted[0], message: 'Not quite.' };
}
