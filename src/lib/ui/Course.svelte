<script lang="ts">
  import type { Lesson, Unit } from '../content/types';
  import { nextLesson } from '../engine/learner';
  import { app, index } from '../store.svelte';
  import { units } from '../content';
  import LessonView from './LessonView.svelte';

  let open = $state<{ unit: Unit; lesson: Lesson } | null>(null);
  const upcoming = $derived(nextLesson(app.learner, index));
</script>

{#if open}
  <button class="link back" onclick={() => (open = null)}>All lessons</button>
  <div class="board sheet">
    <LessonView unit={open.unit} lesson={open.lesson} />
  </div>
{:else}
  <div class="course">
    <h1 class="page-title">Le cours</h1>
    <p class="page-lead">Every lesson, in order. Your daily class takes you through them one at a time. Open any lesson here to reread its grammar and words.</p>
    {#each units as unit}
      <section class="board unit">
        <h2>
          Unit {unit.number}: <span class="fr">{unit.title}</span>
          <span class="en">{unit.titleEn}</span>
        </h2>
        <p class="summary">{unit.summary}</p>
        <ol class="lessons">
          {#each unit.lessons as lesson}
            {@const done = app.learner.completedLessons.includes(lesson.id)}
            <li>
              <button class="lesson" onclick={() => (open = { unit, lesson })}>
                <span class="status" class:done class:next={upcoming?.lesson.id === lesson.id}>
                  {done ? 'Done' : upcoming?.lesson.id === lesson.id ? 'Next' : ''}
                </span>
                <span class="fr name">{lesson.title}</span>
                <span class="en">{lesson.titleEn}</span>
              </button>
            </li>
          {/each}
        </ol>
      </section>
    {/each}
    <p class="more">Units 5 and up are being written. A1 → A2 → B1 → B2.</p>
  </div>
{/if}

<style>
  .course {
    max-width: 52rem;
  }
  .unit {
    padding: 1.3rem 1.6rem;
    margin-bottom: 1rem;
  }
  h2 {
    font-size: var(--t-xl);
  }
  h2 .en,
  .lesson .en {
    font-family: var(--sans);
    font-size: var(--t-s);
    font-weight: 400;
    color: var(--dim);
    margin-left: 0.5rem;
  }
  .summary {
    color: var(--dim);
    margin: 0.3rem 0 0.8rem;
  }
  .lessons {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  .lesson {
    width: 100%;
    text-align: left;
    background: none;
    border: none;
    border-top: 1px dashed var(--edge);
    padding: 0.7rem 0.4rem;
    display: grid;
    grid-template-columns: 3.8rem auto minmax(0, 1fr);
    align-items: baseline;
    border-radius: 6px;
    min-height: 44px;
  }
  .lesson:hover {
    background: rgba(255, 255, 255, 0.03);
  }
  .name {
    font-size: var(--t-l);
  }
  .status {
    font-size: var(--t-xs);
    color: var(--dim);
  }
  .status.done {
    color: var(--good);
    font-weight: 700;
  }
  .status.next {
    color: var(--action);
    font-weight: 700;
  }
  .more {
    color: var(--dim);
    font-size: var(--t-s);
  }
  .back {
    margin-bottom: 0.8rem;
  }
  .sheet {
    padding: 2.2rem 2.6rem 2.6rem;
    max-width: 60rem;
  }
</style>
