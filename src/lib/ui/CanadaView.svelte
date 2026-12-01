<script lang="ts">
  import type { CanadaChapter } from '../content/types';
  import { openExternal } from '../platform';
  import GlossedText from './GlossedText.svelte';

  let { chapter, number, asOf }: { chapter: CanadaChapter; number: number; asOf: string } = $props();
</script>

<article class="canada">
  <header>
    <p class="kicker">{chapter.topic}</p>
    <h1>{chapter.title}</h1>
    <p class="title-fr fr">{chapter.titleFr}</p>
    <p class="how">Chapter {number}. Click any <span class="fr">blue French</span> to hear it and see what it means.</p>
  </header>

  <GlossedText paragraphs={chapter.paragraphs} />

  <footer class="sources">
    <p class="src-title">Sources</p>
    <ul>
      {#each chapter.sources as s}
        <li><a href={s.url} target="_blank" rel="noreferrer" onclick={(e) => openExternal(e, s.url)}>{s.title}</a></li>
      {/each}
    </ul>
    <p class="as-of">Current office holders and figures checked {asOf}.</p>
  </footer>
</article>

<style>
  .canada {
    max-width: 42rem;
  }
  .kicker {
    color: var(--good);
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--t-l);
    margin: 0;
  }
  h1 {
    font-size: var(--t-4xl);
  }
  .title-fr {
    font-size: var(--t-l);
    margin: 0.3rem 0 1rem;
  }
  .how {
    color: var(--dim);
    font-size: var(--t-s);
    margin: 0.4rem 0 2rem;
    padding-bottom: 1.2rem;
    border-bottom: 1px dashed var(--edge-hi);
  }
  .sources {
    margin-top: 2rem;
    padding-top: 1rem;
    border-top: 1px dashed var(--edge-hi);
    font-size: var(--t-s);
    color: var(--dim);
  }
  .src-title {
    font-weight: 700;
    color: var(--chalk-2);
    margin-bottom: 0.3rem;
  }
  ul {
    margin: 0 0 0.6rem;
    padding-left: 1.1rem;
  }
  a {
    color: var(--chalk-2);
    text-underline-offset: 3px;
  }
  a:hover {
    color: var(--chalk);
  }
  .as-of {
    margin: 0;
  }
</style>
