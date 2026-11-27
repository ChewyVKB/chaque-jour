<script lang="ts">
  import type { Lesson, Unit } from '../content/types';
  import { inline } from '../text';
  import SpeakButton from './SpeakButton.svelte';

  let { unit, lesson, showVocab = true }: { unit: Unit; lesson: Lesson; showVocab?: boolean } = $props();
</script>

<article class="lesson">
  <p class="where">Unit {unit.number}, lesson {unit.lessons.findIndex((l) => l.id === lesson.id) + 1} of {unit.lessons.length}</p>
  <h1 class="title">{lesson.title}</h1>
  <p class="title-en">{lesson.titleEn}</p>

  <section class="goals" aria-label="Goals">
    <h2>Today you'll learn to…</h2>
    <ul>
      {#each lesson.goals as g}<li>{g}</li>{/each}
    </ul>
  </section>

  {#each lesson.explanation as b}
    {#if b.type === 'h'}
      <h2>{b.text}</h2>
    {:else if b.type === 'p'}
      <p>{@html inline(b.text)}</p>
    {:else if b.type === 'tip'}
      <aside class="tip"><p>{@html inline(b.text)}</p></aside>
    {:else if b.type === 'qc'}
      <aside class="qc"><span class="flag">Au Québec</span><p>{@html inline(b.text)}</p></aside>
    {:else if b.type === 'examples'}
      <ul class="examples">
        {#each b.items as ex}
          <li>
            <span class="fr">{ex.fr}</span>
            <SpeakButton text={ex.fr} />
            <span class="en">{ex.en}</span>
          </li>
        {/each}
      </ul>
    {:else if b.type === 'table'}
      <table>
        {#if b.headers.some((h) => h)}
          <thead><tr>{#each b.headers as h}<th>{h}</th>{/each}</tr></thead>
        {/if}
        <tbody>
          {#each b.rows as row}
            <tr>
              {#each row as cell, ci}
                <td class:fr={ci === 0 || !b.headers.some((h) => h)}>{@html inline(cell)}</td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}
  {/each}

  {#if showVocab && lesson.vocab.length}
    <h2>New words</h2>
    <ul class="vocab">
      {#each lesson.vocab as v}
        <li>
          <span class="fr">{v.fr}</span>
          {#if v.gender}<span class="g">({v.gender})</span>{/if}
          <SpeakButton text={v.fr} />
          <span class="en">{v.en[0]}</span>
        </li>
      {/each}
    </ul>
  {/if}
</article>

<style>
  .lesson {
    max-width: 46rem;
  }
  .where {
    color: var(--dim);
    font-size: var(--t-s);
    margin-bottom: 0.3rem;
  }
  .title {
    font-size: var(--t-4xl);
    color: var(--fr);
  }
  .title-en {
    color: var(--chalk-2);
    font-size: var(--t-l);
    margin: 0.3rem 0 1.5rem;
  }
  h2 {
    font-size: var(--t-xl);
    margin: 2rem 0 0.7rem;
  }
  .goals {
    background: var(--well);
    border: 1px solid var(--edge);
    border-radius: 12px;
    padding: 1rem 1.3rem;
    margin-bottom: 1rem;
  }
  .goals h2 {
    margin-top: 0;
    font-size: var(--t-l);
  }
  .goals ul {
    margin: 0.4rem 0 0;
    padding-left: 1.2rem;
    color: var(--chalk-2);
  }
  p {
    max-width: 40rem;
    color: var(--chalk-2);
  }
  .tip,
  .qc {
    margin: 1.1rem 0;
    padding: 0.85rem 1.1rem;
    border-radius: 12px;
    max-width: 42rem;
    border: 1px solid var(--edge);
    background: var(--well);
  }
  .tip p,
  .qc p {
    margin: 0;
  }
  .qc {
    border-color: rgba(157, 183, 255, 0.3);
    background: var(--qc-soft);
  }
  .flag {
    display: block;
    font-weight: 700;
    color: var(--qc);
    font-size: var(--t-s);
    margin-bottom: 0.2rem;
  }
  .lesson :global(em) {
    color: var(--fr);
    font-family: var(--serif);
  }
  .examples,
  .vocab {
    list-style: none;
    padding: 0;
    margin: 0.5rem 0 1rem;
  }
  .examples li,
  .vocab li {
    padding: 0.4rem 0;
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    flex-wrap: wrap;
    border-bottom: 1px dashed var(--edge);
  }
  .examples .fr,
  .vocab .fr {
    font-size: var(--t-l);
  }
  .en {
    color: var(--dim);
  }
  .g {
    color: var(--dim);
    font-size: var(--t-s);
  }
  .vocab {
    columns: 2 18rem;
    column-gap: 2.5rem;
  }
  .vocab li {
    break-inside: avoid;
  }
  table {
    border-collapse: collapse;
    margin: 0.6rem 0 1.2rem;
    background: var(--well);
    border: 1px solid var(--edge);
    border-radius: 12px;
    overflow: hidden;
    display: block;
    max-width: 100%;
    overflow-x: auto;
  }
  th,
  td {
    text-align: left;
    padding: 0.5rem 1rem;
    border-bottom: 1px solid var(--edge);
    color: var(--chalk-2);
  }
  th {
    font-weight: 600;
    color: var(--dim);
    font-size: var(--t-s);
  }
  td.fr {
    color: var(--fr);
    font-size: var(--t-l);
  }
</style>
