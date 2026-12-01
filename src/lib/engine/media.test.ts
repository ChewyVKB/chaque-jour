import { describe, expect, it } from 'vitest';
import type { MediaItem } from '../content/types';
import { newLearnerState } from './learner';
import {
  fitsNow,
  isLater,
  itemMinutes,
  learnerLevel,
  listeningWeek,
  logListening,
  minutesOn,
  todaysPick,
  totalListening,
  unlogListening,
} from './media';

const item = (id: string, over: Partial<MediaItem> = {}): MediaItem => ({
  id,
  shelf: 'learn',
  kind: 'podcast',
  title: id,
  creator: 'x',
  lang: 'fr',
  level: ['A1', 'A2'],
  speed: 'slow',
  why: 'x',
  url: 'https://example.org',
  free: true,
  availability: 'everywhere',
  ...over,
});

describe('listening log', () => {
  it('adds, totals and undoes minutes by day and item', () => {
    const s = newLearnerState();
    const d = new Date(2026, 11, 1, 19);
    logListening(s, 'a', 15, d);
    logListening(s, 'a', 10, d);
    logListening(s, 'other', 5, d);
    expect(minutesOn(s, '2026-12-01')).toBe(30);
    expect(itemMinutes(s, 'a')).toBe(25);
    unlogListening(s, 'a', 10, d);
    expect(totalListening(s)).toBe(20);
    unlogListening(s, 'a', 15, d);
    unlogListening(s, 'other', 5, d);
    expect(s.listening).toEqual({});
  });

  it('builds the week from Monday', () => {
    const s = newLearnerState();
    const tue = new Date(2026, 11, 1, 9); // Tuesday 1 December 2026
    logListening(s, 'a', 20, tue);
    const week = listeningWeek(s, tue);
    expect(week.map((d) => d.letter).join('')).toBe('LMMJVSD');
    expect(week[0].key).toBe('2026-11-30');
    expect(week[1]).toMatchObject({ key: '2026-12-01', minutes: 20, today: true, future: false });
    expect(week[2].future).toBe(true);
  });
});

describe('levels', () => {
  it('follows completed lessons, 36 per level', () => {
    const s = newLearnerState();
    expect(learnerLevel(s)).toBe(0);
    s.completedLessons = Array.from({ length: 40 }, (_, i) => `l${i}`);
    expect(learnerLevel(s)).toBe(1);
  });

  it('allows one level of stretch and marks the rest for later', () => {
    expect(fitsNow(item('a', { level: ['A2', 'B1'] }), 0)).toBe(true);
    expect(isLater(item('b', { level: ['B1', 'B2'] }), 0)).toBe(true);
    expect(fitsNow(item('c', { level: ['A1', 'A1'] }), 2)).toBe(false);
  });
});

describe("today's pick", () => {
  const items = [
    item('pod1'),
    item('pod2'),
    item('song', { shelf: 'music', kind: 'song' }),
    item('film', { kind: 'film' }),
    item('paid', { free: false }),
    item('canada-only', { availability: 'canada' }),
    item('hard', { level: ['B2', 'B2'] }),
  ];

  it('is a fitting, free podcast or video on weekdays and a song on Friday', () => {
    const s = newLearnerState();
    const tue = new Date(2026, 11, 1, 10);
    const fri = new Date(2026, 11, 4, 10);
    expect(['pod1', 'pod2']).toContain(todaysPick(items, s, tue)?.id);
    expect(todaysPick(items, s, fri)?.id).toBe('song');
  });

  it('prefers what you have not heard lately, but stays put once you log it today', () => {
    const s = newLearnerState();
    const mon = new Date(2026, 10, 30, 10);
    const tue = new Date(2026, 11, 1, 10);
    const first = todaysPick(items, s, tue)!;
    logListening(s, first.id, 15, tue);
    expect(todaysPick(items, s, tue)?.id).toBe(first.id);

    const s2 = newLearnerState();
    logListening(s2, 'pod1', 15, mon);
    expect(todaysPick(items, s2, tue)?.id).toBe('pod2');
  });
});
