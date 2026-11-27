<script lang="ts">
  import { fly } from 'svelte/transition';
  import type { CheckResult } from '../engine/check';
  import SpeakButton from './SpeakButton.svelte';

  let {
    result,
    given,
    speakText,
    note,
    qc,
    lang = 'fr',
  }: { result: CheckResult; given: string; speakText?: string; note?: string; qc?: string; lang?: 'fr' | 'en' } = $props();

  const headline = $derived(
    result.verdict === 'correct' ? 'Très bien !' : result.verdict === 'almost' ? 'Presque !' : 'Pas tout à fait.',
  );
</script>

<div class="feedback {result.verdict}" role="status" in:fly={{ y: 8, duration: 180 }}>
  <p class="headline">
    {headline}
    {#if result.verdict !== 'correct'}<span class="why">{result.message}</span>{/if}
  </p>
  {#if result.verdict !== 'correct' && given.trim()}
    <p class="given">You wrote <s>{given}</s></p>
  {/if}
  <p class="expected" class:in-french={lang === 'fr'}>
    {result.expected}
    {#if speakText && lang === 'fr'}<SpeakButton text={speakText} />{/if}
  </p>
  {#if note}<p class="note">{note}</p>{/if}
  {#if qc}<p class="qc"><span class="flag">Au Québec</span> {qc}</p>{/if}
</div>

<style>
  .feedback {
    margin-top: 1.1rem;
    padding: 1rem 1.2rem;
    border-radius: 12px;
    border: 1px solid;
  }
  .correct {
    background: var(--good-soft);
    border-color: rgba(143, 224, 179, 0.35);
  }
  .almost {
    background: var(--almost-soft);
    border-color: rgba(243, 198, 109, 0.35);
  }
  .wrong {
    background: var(--pen-soft);
    border-color: rgba(255, 146, 165, 0.35);
  }
  .headline {
    font-family: var(--serif);
    font-size: var(--t-l);
    font-weight: 700;
    margin-bottom: 0.25rem;
  }
  .correct .headline {
    color: var(--good);
  }
  .almost .headline {
    color: var(--almost);
  }
  .wrong .headline {
    color: var(--pen);
  }
  .why {
    font-family: var(--sans);
    font-size: var(--t-m);
    font-weight: 400;
    color: var(--chalk-2);
    margin-left: 0.3rem;
  }
  .given {
    color: var(--dim);
    margin: 0;
  }
  .given s {
    text-decoration-color: var(--pen);
    text-decoration-thickness: 2px;
    color: var(--chalk-2);
  }
  .expected {
    font-size: var(--t-xl);
    color: var(--chalk);
    margin: 0.2rem 0 0.2rem;
  }
  .expected.in-french {
    font-family: var(--serif);
    font-style: italic;
  }
  .wrong .expected.in-french,
  .almost .expected.in-french {
    color: var(--pen);
  }
  .correct .expected.in-french {
    color: var(--good);
  }
  .note,
  .qc {
    font-size: var(--t-s);
    color: var(--chalk-2);
    margin: 0.35rem 0 0;
  }
  .flag {
    font-weight: 700;
    color: var(--qc);
    margin-right: 0.2rem;
  }
</style>
