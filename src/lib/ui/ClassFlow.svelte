<script lang="ts">
  // Today's class: reviews → read the chapter → lesson → practice → memorize → homework.
  import { onDestroy } from 'svelte';
  import { itemsForCanada, itemsForLesson, type ReviewItem } from '../engine/items';
  import { canadaTracks } from '../content';
  import {
    addCards,
    assignHomework,
    dueItems,
    markCanadaRead,
    markRead,
    nextCanada,
    nextLesson,
    streak,
    touchDay,
    unstartedItems,
  } from '../engine/learner';
  import { app, flush, index, save } from '../store.svelte';
  import { plural } from '../text';
  import CanadaView from './CanadaView.svelte';
  import ChapterView from './ChapterView.svelte';
  import ExerciseRunner from './ExerciseRunner.svelte';
  import LessonView from './LessonView.svelte';
  import StudyRunner from './StudyRunner.svelte';

  let { onExit }: { onExit: (to?: { page: 'homework'; lessonId: string }) => void } = $props();

  type Step = 'review' | 'reading' | 'lesson' | 'practice' | 'learn' | 'canada' | 'done';
  const STEP_NAMES: Record<Step, string> = {
    review: 'Révision',
    reading: 'Lecture',
    lesson: 'Leçon',
    practice: 'Pratique',
    learn: 'Mémorisation',
    canada: 'Le Canada',
    done: 'Fin',
  };

  const started = Date.now();
  const reviews: ReviewItem[] = dueItems(app.learner, index).slice(0, app.learner.settings.maxReviewsPerClass);
  const upcoming = nextLesson(app.learner, index);
  const leftovers = unstartedItems(app.learner, index);
  const canada = nextCanada(app.learner, index);
  const canadaNumber = canada ? index.canada.indexOf(canada) + 1 : 0;
  let canadaPhase = $state<'read' | 'quiz' | 'facts'>('read');
  const canadaFacts = canada ? itemsForCanada(canada) : [];
  const chapterNumber = upcoming ? index.lessonOrder.filter((l) => l.lesson.reading).findIndex((l) => l.lesson.id === upcoming.lesson.id) + 1 : 0;
  let learnItems = $state<ReviewItem[]>([]);

  const steps: Step[] = [];
  if (reviews.length) steps.push('review');
  if (upcoming) {
    if (upcoming.lesson.reading) steps.push('reading');
    steps.push('lesson', 'practice', 'learn');
  } else if (leftovers.length) steps.push('learn');
  if (canada) steps.push('canada');
  steps.push('done');

  let stepIndex = $state(0);
  if (steps[0] === 'learn') startLearning();
  const step = $derived(steps[stepIndex]);
  let totals = $state({ answered: 0, correct: 0 });
  let finished = false;

  function tally(s: { answered: number; correct: number }) {
    totals.answered += s.answered;
    totals.correct += s.correct;
  }

  function advance() {
    if (steps[stepIndex] === 'reading' && upcoming) {
      markRead(app.learner, upcoming.lesson.id);
      save();
    }
    stepIndex++;
    if (steps[stepIndex] === 'learn') startLearning();
    if (steps[stepIndex] === 'done') finishClass();
    document.querySelector('main')?.scrollTo({ top: 0 });
  }

  function startLearning() {
    const items = upcoming ? itemsForLesson(upcoming.unit, upcoming.lesson) : [];
    addCards(app.learner, items);
    if (upcoming && !app.learner.completedLessons.includes(upcoming.lesson.id)) {
      app.learner.completedLessons.push(upcoming.lesson.id);
    }
    const ids = new Set(items.map((i) => i.id));
    // Recognize first (fr→en), then produce (en→fr), then sentences and grammar drills.
    const order = { 'vocab-fr2en': 0, 'vocab-en2fr': 1, 'sentence-en2fr': 2, fill: 3, fact: 4 } as const;
    learnItems = [...items, ...leftovers.filter((i) => !ids.has(i.id))].sort((a, b) => order[a.kind] - order[b.kind]);
    save();
  }

  function startCanadaFacts() {
    addCards(app.learner, canadaFacts);
    save();
    canadaPhase = 'facts';
    document.querySelector('main')?.scrollTo({ top: 0 });
  }

  function finishCanada() {
    if (canada) markCanadaRead(app.learner, canada.id);
    save();
    advance();
  }

  function minutesSoFar() {
    return Math.max(1, Math.round((Date.now() - started) / 60000));
  }

  function finishClass() {
    finished = true;
    const day = touchDay(app.learner);
    day.minutes += minutesSoFar();
    day.classCompleted = true;
    if (upcoming) {
      day.lessonId = upcoming.lesson.id;
      if (upcoming.lesson.reading) assignHomework(app.learner, upcoming.lesson.id);
    }
    flush();
  }

  onDestroy(() => {
    // Leaving mid-class still counts the time you put in.
    if (!finished && Date.now() - started > 60_000) {
      touchDay(app.learner).minutes += minutesSoFar();
      flush();
    }
  });

  const accuracy = $derived(totals.answered ? Math.round((100 * totals.correct) / totals.answered) : 0);
  const days = $derived(streak(app.learner));
</script>

<div class="class">
  <nav class="timeline" aria-label="Class progress">
    {#each steps as s, i}
      <span class="stop" class:now={i === stepIndex} class:past={i < stepIndex}>
        <span class="dot" aria-hidden="true">{i < stepIndex ? '✓' : i + 1}</span>
        {STEP_NAMES[s]}
      </span>
    {/each}
  </nav>

  <div class="board sheet">
    {#if step === 'review'}
      <h2 class="step-title">Révision</h2>
      <p class="step-sub">{plural(reviews.length, 'card')} due. Memory fades on a schedule — this is where you beat it.</p>
      <StudyRunner items={reviews} onDone={(s) => { tally(s); advance(); }} />
    {:else if step === 'reading' && upcoming?.lesson.reading}
      <ChapterView reading={upcoming.lesson.reading} number={chapterNumber} />
      <div class="next">
        <button class="btn" onclick={advance}>I've read the chapter — on to the lesson</button>
      </div>
    {:else if step === 'lesson' && upcoming}
      <LessonView unit={upcoming.unit} lesson={upcoming.lesson} />
      <div class="next">
        <button class="btn" onclick={advance}>I've read the lesson — start practice</button>
      </div>
    {:else if step === 'practice' && upcoming}
      <h2 class="step-title">Pratique</h2>
      <p class="step-sub">Use what you just read. Mistakes here are expected — they show you what to look at again.</p>
      <ExerciseRunner exercises={upcoming.lesson.exercises} onDone={(s) => { tally(s); advance(); }} />
    {:else if step === 'learn'}
      <h2 class="step-title">Mémorisation</h2>
      <p class="step-sub">Lock in today's words and sentences. Anything you miss comes back in a few minutes.</p>
      {#if learnItems.length}
        <StudyRunner items={learnItems} onDone={(s) => { tally(s); advance(); }} />
      {/if}
    {:else if step === 'canada' && canada}
      {#if canadaPhase === 'read'}
        <CanadaView chapter={canada} number={canadaNumber} asOf={canadaTracks[0]?.asOf ?? ''} />
        <div class="next">
          <button class="btn" onclick={() => { canadaPhase = 'quiz'; document.querySelector('main')?.scrollTo({ top: 0 }); }}>I've read it — quick quiz</button>
        </div>
      {:else if canadaPhase === 'quiz'}
        <h2 class="step-title">Le Canada</h2>
        <p class="step-sub">Three questions on <strong>{canada.title}</strong>.</p>
        <ExerciseRunner exercises={canada.quiz} onDone={(s) => { tally(s); startCanadaFacts(); }} />
      {:else}
        <h2 class="step-title">À retenir</h2>
        <p class="step-sub">Three facts worth keeping. They'll come back in your reviews, like your French — and they're the kind of thing the citizenship test asks.</p>
        <StudyRunner items={canadaFacts} onDone={(s) => { tally(s); finishCanada(); }} />
      {/if}
    {:else if step === 'done'}
      <p class="kicker">Fin du cours</p>
      <h2 class="step-title">Bien joué.</h2>
      <dl class="stats">
        <div><dt>Time</dt><dd>{plural(minutesSoFar(), 'minute')}</dd></div>
        <div><dt>Answers</dt><dd>{totals.answered}</dd></div>
        <div><dt>Right</dt><dd>{accuracy}%</dd></div>
        <div><dt>Streak</dt><dd>{plural(days, 'day')}</dd></div>
      </dl>
      {#if upcoming?.lesson.reading}
        <div class="hw">
          <p class="hw-title">Devoirs</p>
          <p>Questions on <span class="fr">{upcoming.lesson.reading.title}</span> and a short writing task. Due at your next class.</p>
          <div class="hw-actions">
            <button class="btn" onclick={() => onExit({ page: 'homework', lessonId: upcoming.lesson.id })}>Do my homework now</button>
            <button class="btn quiet" onclick={() => onExit()}>Later — back to today</button>
          </div>
        </div>
      {:else}
        {#if !upcoming && !leftovers.length}
          <p class="summary">You've finished every lesson available so far. Keep up your daily reviews while new units are written.</p>
        {/if}
        <button class="btn" onclick={() => onExit()}>Back to today</button>
      {/if}
    {/if}
  </div>

  {#if step !== 'done'}
    <button class="link leave" onclick={() => onExit()}>Leave class (your progress is saved)</button>
  {/if}
</div>

<style>
  .class {
    max-width: 60rem;
  }
  .timeline {
    display: flex;
    gap: 0.4rem;
    margin-bottom: 1rem;
    flex-wrap: wrap;
  }
  .stop {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    font-size: var(--t-s);
    padding: 0.3rem 0.85rem 0.3rem 0.35rem;
    border-radius: 999px;
    color: var(--dim);
    border: 1px solid var(--edge);
  }
  .dot {
    width: 1.4rem;
    height: 1.4rem;
    border-radius: 50%;
    display: inline-grid;
    place-items: center;
    font-size: var(--t-xs);
    background: var(--well);
    font-weight: 700;
  }
  .stop.past {
    color: var(--good);
  }
  .stop.past .dot {
    background: var(--good-soft);
  }
  .stop.now {
    color: var(--chalk);
    border-color: var(--action);
  }
  .stop.now .dot {
    background: var(--action);
    color: var(--action-ink);
  }
  .sheet {
    padding: 2.2rem 2.6rem 2.6rem;
    min-height: 30rem;
  }
  .step-title {
    font-size: var(--t-3xl);
    margin-bottom: 0.35rem;
  }
  .step-sub {
    color: var(--dim);
    margin-bottom: 1.6rem;
    max-width: 38rem;
  }
  .kicker {
    color: var(--action);
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--t-l);
    margin: 0;
  }
  .next {
    margin-top: 2.2rem;
    padding-top: 1.4rem;
    border-top: 1px dashed var(--edge-hi);
  }
  .stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr));
    gap: 1rem;
    margin: 1.6rem 0;
  }
  .stats div {
    background: var(--well);
    border: 1px solid var(--edge);
    border-radius: 12px;
    padding: 0.8rem 1rem;
  }
  .stats dt {
    color: var(--dim);
    font-size: var(--t-xs);
  }
  .stats dd {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--t-xl);
  }
  .hw {
    border: 1px solid rgba(242, 220, 122, 0.35);
    background: rgba(242, 220, 122, 0.06);
    border-radius: 14px;
    padding: 1.2rem 1.4rem;
    max-width: 40rem;
  }
  .hw-title {
    font-family: var(--serif);
    font-size: var(--t-xl);
    color: var(--action);
    margin-bottom: 0.3rem;
  }
  .hw-actions {
    display: flex;
    gap: 0.8rem;
    flex-wrap: wrap;
    margin-top: 0.8rem;
  }
  .summary {
    color: var(--chalk-2);
    max-width: 36rem;
  }
  .leave {
    margin-top: 1rem;
  }
</style>
