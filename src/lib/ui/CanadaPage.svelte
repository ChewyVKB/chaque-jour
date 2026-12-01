<script lang="ts">
  import { canadaTracks } from '../content';
  import type { CanadaChapter } from '../content/types';
  import { nextCanada } from '../engine/learner';
  import { app, index } from '../store.svelte';
  import CanadaView from './CanadaView.svelte';

  let { onMedia }: { onMedia: () => void } = $props();
  let open = $state<{ chapter: CanadaChapter; number: number } | null>(null);
  const track = canadaTracks[0];
  const upcoming = $derived(nextCanada(app.learner, index));
  const chapters = $derived(
    index.canada.map((chapter, i) => ({
      chapter,
      number: i + 1,
      read: app.learner.canadaRead.includes(chapter.id),
      // Chapters open as your classes reach them: the ones you've read plus the next one.
      open: app.learner.canadaRead.includes(chapter.id) || upcoming?.id === chapter.id,
    })),
  );
</script>

{#if open}
  <div class="reader">
    <button class="link" onclick={() => (open = null)}>All Canada chapters</button>
    <div class="board sheet">
      <CanadaView chapter={open.chapter} number={open.number} asOf={track?.asOf ?? ''} />
    </div>
  </div>
{:else}
  <div class="canada-page">
    <h1 class="page-title">Le Canada</h1>
    <p class="page-lead">
      The country behind the language: its first peoples, its history, how it's governed, its two languages and how people live day to day. Each class ends with one chapter, a short quiz, and three facts that join your reviews.
    </p>

    <aside class="board why">
      <p>
        The chapters follow <em>Discover Canada</em>, the official study guide for the Canadian citizenship test, plus what a newcomer to Ottawa–Gatineau needs to know. They start in English with French terms woven in; later tracks move into French.
      </p>
    </aside>

    <ol class="chapters">
      {#each chapters as ch}
        <li>
          <button class="board chapter" class:locked={!ch.open} disabled={!ch.open} onclick={() => (open = { chapter: ch.chapter, number: ch.number })}>
            <span class="num">{ch.number}</span>
            <span class="body">
              <span class="name">{ch.chapter.title}</span>
              <span class="topic">{ch.chapter.topic}</span>
            </span>
            <span class="state">{ch.read ? 'Read' : ch.open ? 'Next' : 'Locked'}</span>
          </button>
        </li>
      {/each}
    </ol>
    <aside class="board watch">
      <p>
        <strong>To watch and hear:</strong> Heritage Minutes, <span class="fr">Le chandail</span>, Bon Cop, Bad Cop, and history podcasts in French and English.
      </p>
      <button class="btn quiet" onclick={onMedia}>Open la médiathèque</button>
    </aside>

    <p class="later">Next tracks: the provinces and territories one by one, Canadian arts and sports, and the economy — written more and more in French.</p>
  </div>
{/if}

<style>
  .canada-page,
  .reader {
    max-width: 56rem;
  }
  .watch {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.8rem 1.4rem;
    padding: 1rem 1.3rem;
    margin-top: 1.4rem;
  }
  .watch p {
    margin: 0;
    color: var(--chalk-2);
    max-width: 36rem;
  }
  .watch strong {
    font-family: var(--serif);
    font-weight: 600;
    color: var(--chalk);
  }
  .why {
    padding: 1rem 1.3rem;
    margin-bottom: 1.4rem;
    color: var(--chalk-2);
    border-color: rgba(143, 224, 179, 0.3);
  }
  .why p {
    margin: 0;
  }
  .why em {
    color: var(--good);
    font-family: var(--serif);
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
    grid-template-columns: auto minmax(0, 1fr) auto;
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
    color: var(--good);
    width: 2.2rem;
    text-align: center;
  }
  .body {
    display: grid;
  }
  .name {
    font-family: var(--serif);
    font-size: var(--t-l);
  }
  .topic {
    color: var(--dim);
    font-size: var(--t-s);
  }
  .state {
    font-size: var(--t-xs);
    color: var(--dim);
  }
  .later {
    color: var(--dim);
    font-size: var(--t-s);
    margin-top: 1.5rem;
  }
  .sheet {
    padding: 2.2rem 2.6rem 2.6rem;
    margin-top: 0.8rem;
  }
</style>
