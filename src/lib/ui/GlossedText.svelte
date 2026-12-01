<script lang="ts">
  // Paragraphs with French woven in as {français|English}. Click French to hear it and see its meaning.
  import { parseGlossed } from '../content/reading';
  import { speak } from '../audio';
  import { app } from '../store.svelte';
  import { inline } from '../text';

  let { paragraphs, showAll = false }: { paragraphs: string[]; showAll?: boolean } = $props();

  let revealed = $state<Set<string>>(new Set());
  const parsed = $derived(paragraphs.map(parseGlossed));

  function tap(key: string, fr: string) {
    const next = new Set(revealed);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    revealed = next;
    if (app.audio?.available) speak(fr, app.learner.settings.voice, app.learner.settings.slowSpeech);
  }
</script>

{#each parsed as segs, pi}
  <p class="para">
    {#each segs as seg, si}
      {#if seg.kind === 'text'}
        {@html inline(seg.text)}
      {:else}
        {@const key = `${pi}-${si}`}
        <button class="gloss" onclick={() => tap(key, seg.fr)}>
          <span class="g-fr">{seg.fr}</span>
          {#if showAll || revealed.has(key)}<span class="g-en">{seg.en}</span>{/if}
        </button>
      {/if}
    {/each}
  </p>
{/each}

<style>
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
