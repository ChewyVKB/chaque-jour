<script lang="ts">
  // A textbook chapter. French is woven into the story; click any French line
  // to hear it and see what it means.
  import type { Reading } from '../content/types';
  import { frenchShare } from '../content/reading';
  import GlossedText from './GlossedText.svelte';

  let { reading, number }: { reading: Reading; number: number } = $props();

  let showAll = $state(false);
  const share = $derived(Math.round(frenchShare(reading) * 100));
</script>

<article class="chapter">
  <header>
    <p class="kicker">Chapitre {number}</p>
    <h1 class="fr">{reading.title}</h1>
    <p class="title-en">{reading.titleEn}</p>
    <div class="meta">
      <span class="share" title="How much of this chapter is in French">
        <span class="share-bar"><span style="width: {share}%"></span></span>
        {share}% in French
      </span>
      <label class="toggle">
        <input type="checkbox" bind:checked={showAll} />
        Show all translations
      </label>
    </div>
    <p class="how">Click any <span class="fr">blue French</span> to hear it and see what it means.</p>
  </header>

  <GlossedText paragraphs={reading.paragraphs} {showAll} />
</article>

<style>
  .chapter {
    max-width: 42rem;
  }
  .kicker {
    color: var(--action);
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--t-l);
    margin: 0;
  }
  h1 {
    font-size: var(--t-4xl);
  }
  .title-en {
    color: var(--chalk-2);
    font-size: var(--t-l);
    margin: 0.3rem 0 1rem;
  }
  .meta {
    display: flex;
    flex-wrap: wrap;
    gap: 1.5rem;
    align-items: center;
    color: var(--dim);
    font-size: var(--t-s);
  }
  .share {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
  }
  .share-bar {
    width: 6rem;
    height: 6px;
    border-radius: 6px;
    background: var(--well);
    overflow: hidden;
  }
  .share-bar span {
    display: block;
    height: 100%;
    background: var(--fr);
  }
  .toggle {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    cursor: pointer;
  }
  .toggle input {
    accent-color: var(--action);
    width: 1.05rem;
    height: 1.05rem;
  }
  .how {
    color: var(--dim);
    font-size: var(--t-s);
    margin: 0.8rem 0 2rem;
    padding-bottom: 1.2rem;
    border-bottom: 1px dashed var(--edge-hi);
  }
</style>
