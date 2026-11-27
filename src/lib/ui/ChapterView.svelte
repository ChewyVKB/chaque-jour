<script lang="ts">
  // A textbook chapter. French is woven into the story; click any French line
  // to hear it and see what it means.
  import type { Reading } from '../content/types';
  import { frenchShare, parseGlossed } from '../content/reading';
  import { speak } from '../audio';
  import { app } from '../store.svelte';
  import { inline } from '../text';

  let { reading, number }: { reading: Reading; number: number } = $props();

  let showAll = $state(false);
  let revealed = $state<Set<string>>(new Set());
  const share = $derived(Math.round(frenchShare(reading) * 100));
  const paragraphs = $derived(reading.paragraphs.map(parseGlossed));

  function tap(key: string, fr: string) {
    const next = new Set(revealed);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    revealed = next;
    if (app.audio?.available) speak(fr, app.learner.settings.voice, app.learner.settings.slowSpeech);
  }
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

  {#each paragraphs as segs, pi}
    <p class="para">
      {#each segs as seg, si}
        {#if seg.kind === 'text'}
          {@html inline(seg.text)}
        {:else}
          {@const key = `${pi}-${si}`}
          <button class="gloss" class:open={showAll || revealed.has(key)} onclick={() => tap(key, seg.fr)}>
            <span class="g-fr">{seg.fr}</span>
            {#if showAll || revealed.has(key)}<span class="g-en">{seg.en}</span>{/if}
          </button>
        {/if}
      {/each}
    </p>
  {/each}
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
  .para {
    font-family: var(--serif);
    font-size: 1.2rem;
    line-height: 1.85;
    color: var(--chalk);
    margin-bottom: 1.1em;
  }
  .para :global(em) {
    color: var(--fr);
  }
  .gloss {
    display: inline;
    border: none;
    background: none;
    padding: 0 0.1em;
    margin: 0;
    font: inherit;
    color: var(--fr);
    text-align: inherit;
    border-radius: 4px;
    cursor: pointer;
    text-decoration: underline dotted rgba(163, 212, 245, 0.45);
    text-underline-offset: 5px;
  }
  .gloss:hover {
    background: var(--fr-soft);
  }
  .g-en {
    font-family: var(--sans);
    font-size: 0.82em;
    color: var(--chalk-2);
    margin-left: 0.4em;
    font-style: italic;
  }
  .g-en::before {
    content: '(';
  }
  .g-en::after {
    content: ')';
  }
</style>
