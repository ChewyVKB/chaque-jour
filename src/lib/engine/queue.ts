// In-class study queue. Cards that FSRS wants to see again within minutes
// (learning steps, lapses) come back later in the same session instead of waiting.

import type { ReviewItem } from './items';

const REQUEUE_WINDOW_MS = 20 * 60 * 1000;
const REQUEUE_GAP = 4;

export class StudyQueue {
  private queue: ReviewItem[];
  readonly total: number;
  done = 0;
  correct = 0;
  /** How many times each item has been seen in this session. */
  private seen = new Map<string, number>();

  constructor(items: ReviewItem[]) {
    this.queue = [...items];
    this.total = items.length;
  }

  get current(): ReviewItem | null {
    return this.queue[0] ?? null;
  }

  get remaining(): number {
    return this.queue.length;
  }

  /** Remove the current item; requeue it if it is due again soon. */
  advance(correct: boolean, nextDue: Date | null, now = new Date()) {
    const item = this.queue.shift();
    if (!item) return;
    const count = (this.seen.get(item.id) ?? 0) + 1;
    this.seen.set(item.id, count);
    if (correct) this.correct++;
    const soon = nextDue && nextDue.getTime() - now.getTime() < REQUEUE_WINDOW_MS;
    // Cap repeats so one stubborn card can't trap you in a loop.
    if (soon && count < 5) {
      const pos = Math.min(this.queue.length, REQUEUE_GAP + Math.floor(Math.random() * 3));
      this.queue.splice(pos, 0, item);
    } else {
      this.done++;
    }
  }
}
