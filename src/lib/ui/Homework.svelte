<script lang="ts">
  import type { Lesson, Unit } from '../content/types';
  import { completeHomework, dateKey, pendingHomework } from '../engine/learner';
  import { app, flush, index } from '../store.svelte';
  import ChapterView from './ChapterView.svelte';
  import ExerciseRunner from './ExerciseRunner.svelte';
  import WritingTask from './WritingTask.svelte';

  let { start = null }: { start?: string | null } = $props();

  type Working = { unit: Unit; lesson: Lesson; step: 'questions' | 'writing'; score: { answered: number; correct: number } };
  let working = $state<Working | null>(null);
  let rereading = $state<{ lesson: Lesson; number: number } | null>(null);
  let justDone = $state('');

  const pending = $derived(pendingHomework(app.learner, index));
  const done = $derived(
    index.lessonOrder
      .filter(({ lesson }) => app.learner.homework[lesson.id]?.done)
      .reverse(),
  );
  const today = dateKey();

  function chapterNumber(lessonId: string) {
    return index.lessonOrder.findIndex((l) => l.lesson.id === lessonId) + 1;
  }

  function begin(unit: Unit, lesson: Lesson) {
    justDone = '';
    working = { unit, lesson, step: 'questions', score: { answered: 0, correct: 0 } };
  }

  function finish(text: string) {
    if (!working) return;
    completeHomework(app.learner, working.lesson.id, {
      correct: working.score.correct,
      total: working.score.answered,
      writing: text,
    });
    flush();
    justDone = working.lesson.reading!.title;
    working = null;
  }

  $effect(() => {
    // Opened from the class or Today page: jump straight into that homework.
    if (start && !working) {
      const target = index.lessonOrder.find((l) => l.lesson.id === start);
      if (target && !app.learner.homework[start]?.done) begin(target.unit, target.lesson);
      start = null;
    }
  });
</script>

{#if working && working.lesson.reading}
  {@const reading = working.lesson.reading}
  <div class="work">
    <button class="link" onclick={() => (working = null)}>Back to Devoirs</button>
    <h1 class="page-title">Devoirs — <span class="fr">{reading.title}</span></h1>
    <p class="page-lead">
      {working.step === 'questions' ? 'Part 1 of 2: questions about the chapter.' : 'Part 2 of 2: a short piece of writing.'}
      <button class="link" onclick={() => (rereading = { lesson: working!.lesson, number: chapterNumber(working!.lesson.id) })}>Reread the chapter</button>
    </p>
    <div class="board sheet">
      {#if working.step === 'questions'}
        <ExerciseRunner
          exercises={reading.questions}
          onDone={(s) => {
            working!.score = s;
            working!.step = 'writing';
          }}
        />
      {:else}
        <WritingTask task={reading.writing} onDone={finish} />
      {/if}
    </div>
  </div>
{:else}
  <div class="homework">
    <h1 class="page-title">Devoirs</h1>
    <p class="page-lead">Each class gives you homework on that day's chapter: questions, then a little writing. It's due at your next class.</p>

    {#if justDone}
      <p class="handed-in">Rendu ! Homework for <span class="fr">{justDone}</span> is handed in.</p>
    {/if}

    {#if pending.length}
      <h2>To do</h2>
      <ul class="list">
        {#each pending as { unit, lesson }}
          {@const hw = app.learner.homework[lesson.id]}
          <li class="board item">
            <div>
              <p class="ch">Chapitre {chapterNumber(lesson.id)}</p>
              <p class="name fr">{lesson.reading?.title}</p>
              <p class="due" class:late={hw.assigned < today}>
                {hw.assigned < today ? 'Due now — before today’s class' : 'Due at your next class'}
              </p>
            </div>
            <button class="btn" onclick={() => begin(unit, lesson)}>Start homework</button>
          </li>
        {/each}
      </ul>
    {:else}
      <div class="board empty">
        <p>Nothing due. Homework appears here after each class.</p>
      </div>
    {/if}

    {#if done.length}
      <h2>Handed in</h2>
      <ul class="list">
        {#each done as { lesson }}
          {@const hw = app.learner.homework[lesson.id]}
          <li class="board item done">
            <div>
              <p class="ch">Chapitre {chapterNumber(lesson.id)} · handed in {hw.done}</p>
              <p class="name fr">{lesson.reading?.title}</p>
              <p class="score">Questions: {hw.correct ?? 0} of {hw.total ?? 0} right</p>
              {#if hw.writing}<p class="mine fr">“{hw.writing}”</p>{/if}
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
{/if}

{#if rereading && rereading.lesson.reading}
  <div class="overlay" role="dialog" aria-modal="true" aria-label="Chapter">
    <div class="board panel">
      <button class="btn quiet close" onclick={() => (rereading = null)}>Close</button>
      <ChapterView reading={rereading.lesson.reading} number={rereading.number} />
    </div>
  </div>
{/if}

<style>
  .homework,
  .work {
    max-width: 60rem;
  }
  h2 {
    font-size: var(--t-xl);
    margin: 1.5rem 0 0.8rem;
  }
  .list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 0.8rem;
  }
  .item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    padding: 1.1rem 1.4rem;
    flex-wrap: wrap;
  }
  .item p {
    margin: 0;
  }
  .ch {
    color: var(--dim);
    font-size: var(--t-s);
  }
  .name {
    font-size: var(--t-xl);
  }
  .due {
    color: var(--chalk-2);
    font-size: var(--t-s);
  }
  .due.late {
    color: var(--pen);
    font-weight: 700;
  }
  .score {
    color: var(--good);
    font-size: var(--t-s);
  }
  .mine {
    margin-top: 0.4rem !important;
    color: var(--chalk-2);
    font-style: italic;
  }
  .empty {
    padding: 1.3rem 1.5rem;
    color: var(--chalk-2);
  }
  .empty p {
    margin: 0;
  }
  .handed-in {
    background: var(--good-soft);
    border: 1px solid rgba(143, 224, 179, 0.35);
    color: var(--good);
    padding: 0.8rem 1.1rem;
    border-radius: 12px;
    font-weight: 600;
  }
  .sheet {
    padding: 2rem 2.4rem 2.4rem;
  }
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(5, 8, 7, 0.7);
    display: grid;
    place-items: center;
    padding: 2rem;
    z-index: 10;
  }
  .panel {
    max-width: 50rem;
    max-height: 100%;
    overflow-y: auto;
    padding: 2rem 2.4rem;
    position: relative;
  }
  .close {
    position: sticky;
    top: 0;
    float: right;
  }
</style>
