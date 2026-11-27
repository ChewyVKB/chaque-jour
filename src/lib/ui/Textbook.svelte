<script lang="ts">
  import type { Lesson } from '../content/types';
  import { frenchShare } from '../content/reading';
  import { nextLesson } from '../engine/learner';
  import { app, index } from '../store.svelte';
  import ChapterView from './ChapterView.svelte';

  let open = $state<{ lesson: Lesson; number: number } | null>(null);

  const upcoming = $derived(nextLesson(app.learner, index));
  const chapters = $derived(
    index.lessonOrder
      .filter(({ lesson }) => lesson.reading)
      .map(({ unit, lesson }, i) => ({
        unit,
        lesson,
        number: i + 1,
        read: app.learner.readChapters.includes(lesson.id),
        // Chapters open as the class reaches them: everything done so far plus today's.
        open: app.learner.completedLessons.includes(lesson.id) || upcoming?.lesson.id === lesson.id,
        share: Math.round(frenchShare(lesson.reading!) * 100),
      })),
  );
</script>

{#if open && open.lesson.reading}
  <div class="reader">
    <button class="link" onclick={() => (open = null)}>All chapters</button>
    <div class="board sheet">
      <ChapterView reading={open.lesson.reading} number={open.number} />
    </div>
  </div>
{:else}
  <div class="manuel">
    <h1 class="page-title">Le manuel</h1>
    <p class="page-lead">
      One story, told a chapter per lesson. It starts in English with French woven in, and turns into French as you go. Each chapter opens when your class reaches it.
    </p>

    <ol class="chapters">
      {#each chapters as ch}
        <li>
          <button class="board chapter" class:locked={!ch.open} disabled={!ch.open} onclick={() => (open = { lesson: ch.lesson, number: ch.number })}>
            <span class="num">{ch.number}</span>
            <span class="body">
              <span class="name fr">{ch.lesson.reading?.title}</span>
              <span class="en">{ch.lesson.reading?.titleEn}</span>
            </span>
            <span class="side">
              <span class="share" title="{ch.share}% French"><span style="width: {ch.share}%"></span></span>
              <span class="state">{ch.read ? 'Read' : ch.open ? 'Next' : 'Locked'}</span>
            </span>
          </button>
        </li>
      {/each}
    </ol>
    <p class="later">
      Coming at B1–B2: real French and Québécois literature, starting with public-domain classics like Louis Hémon's <em>Maria Chapdelaine</em> (1913), set in rural Québec.
    </p>
  </div>
{/if}

<style>
  .manuel,
  .reader {
    max-width: 56rem;
  }
  .chapters {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 24rem), 1fr));
    gap: 0.8rem;
  }
  .chapter {
    width: 100%;
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 1rem;
    align-items: center;
    text-align: left;
    padding: 1rem 1.2rem;
    transition: border-color 0.15s;
  }
  .chapter:hover:not(:disabled) {
    border-color: var(--edge-hi);
  }
  .chapter.locked {
    opacity: 0.45;
    cursor: default;
  }
  .num {
    font-family: var(--serif);
    font-size: var(--t-2xl);
    color: var(--action);
    width: 2.2rem;
    text-align: center;
  }
  .body {
    display: grid;
  }
  .name {
    font-size: var(--t-l);
  }
  .en {
    color: var(--dim);
    font-size: var(--t-s);
  }
  .side {
    display: grid;
    justify-items: end;
    gap: 0.35rem;
  }
  .share {
    width: 4rem;
    height: 5px;
    border-radius: 5px;
    background: var(--well);
    overflow: hidden;
  }
  .share span {
    display: block;
    height: 100%;
    background: var(--fr);
  }
  .state {
    font-size: var(--t-xs);
    color: var(--dim);
  }
  .later {
    color: var(--dim);
    font-size: var(--t-s);
    margin-top: 1.5rem;
    max-width: 40rem;
  }
  .later em {
    color: var(--fr);
    font-family: var(--serif);
  }
  .sheet {
    padding: 2.2rem 2.6rem 2.6rem;
    margin-top: 0.8rem;
  }
</style>
