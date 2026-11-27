<script lang="ts">
  // Guided practice right after a lesson: multiple choice, fill-in-the-blank and translation.
  import type { Exercise } from '../content/types';
  import { checkFrench, type CheckResult } from '../engine/check';
  import { recordPractice } from '../engine/learner';
  import { app, save } from '../store.svelte';
  import AnswerInput from './AnswerInput.svelte';
  import Feedback from './Feedback.svelte';

  let { exercises, onDone }: { exercises: Exercise[]; onDone: (s: { answered: number; correct: number }) => void } = $props();

  let i = $state(0);
  let answer = $state('');
  let picked = $state<number | null>(null);
  let result = $state<CheckResult | null>(null);
  let given = $state('');
  let correct = $state(0);

  const ex = $derived(exercises[i]);

  function finish(r: CheckResult, givenText: string, prompt: string) {
    result = r;
    given = givenText;
    const ok = r.verdict !== 'wrong';
    if (ok) correct++;
    recordPractice(app.learner, ok, ok ? undefined : { itemId: ex.id, prompt, expected: r.expected, given: givenText });
    save();
  }

  function check() {
    if (result) return next();
    if (ex.type === 'mcq') return;
    const r = checkFrench(answer, ex.answers);
    finish(r, answer, ex.type === 'fill' ? ex.prompt : ex.en);
  }

  function choose(n: number) {
    if (result || ex.type !== 'mcq') return;
    picked = n;
    const ok = n === ex.answer;
    const r: CheckResult = {
      verdict: ok ? 'correct' : 'wrong',
      issue: null,
      expected: ex.choices[ex.answer],
      message: ok ? '' : '',
    };
    finish(r, ex.choices[n], ex.prompt);
  }

  function next() {
    if (i + 1 >= exercises.length) {
      onDone({ answered: exercises.length, correct });
      return;
    }
    i++;
    answer = '';
    picked = null;
    result = null;
    given = '';
  }

  function keydown(e: KeyboardEvent) {
    if (e.defaultPrevented || (e.target as HTMLElement)?.tagName === 'BUTTON') return;
    if (result && e.key === 'Enter') {
      e.preventDefault();
      next();
    } else if (!result && ex?.type === 'mcq') {
      const n = Number(e.key) - 1;
      if (n >= 0 && n < ex.choices.length) choose(n);
    }
  }
</script>

<svelte:window onkeydown={keydown} />

{#if ex}
  <div class="runner">
    <div class="top">
      <p class="instruction">
        {ex.type === 'mcq' ? 'Choose the answer' : ex.type === 'fill' ? (ex.en ? `Fill the blank — “${ex.en}”` : 'Fill in the blank') : 'Translate into French'}
      </p>
      <span class="count">{i + 1} of {exercises.length}</span>
    </div>
    <div class="bar" aria-hidden="true"><span style="width: {Math.round((100 * (i + (result ? 1 : 0))) / exercises.length)}%"></span></div>
    {#if ex.type === 'mcq'}
      <p class="prompt">{ex.prompt}</p>
      <div class="choices">
        {#each ex.choices as c, n}
          <button
            class="choice fr"
            class:right={result && n === ex.answer}
            class:picked-wrong={result && picked === n && n !== ex.answer}
            disabled={!!result}
            onclick={() => choose(n)}
          >
            <kbd>{n + 1}</kbd> {c}
          </button>
        {/each}
      </div>
      {#if result}
        <p class="explain" class:wrong={result.verdict === 'wrong'}>
          {result.verdict === 'correct' ? 'Très bien !' : 'Pas tout à fait.'}
          {#if ex.explain}<span>{ex.explain}</span>{/if}
        </p>
      {/if}
    {:else}
      <p class="prompt" class:fr={ex.type === 'fill'}>
        {#if ex.type === 'fill'}
          {#each ex.prompt.split('___') as part, n}{part}{#if n < ex.prompt.split('___').length - 1}<span class="blank">{result ? ex.answers[0] : '      '}</span>{/if}{/each}
        {:else}
          {ex.en}
        {/if}
      </p>
      {#if ex.type === 'fill' && ex.hint}<p class="hint">Hint: {ex.hint}</p>{/if}
      <AnswerInput bind:value={answer} disabled={!!result} onsubmit={check} />
      {#if result}
        <Feedback {result} {given} speakText={ex.type === 'fill' ? ex.prompt.replace('___', ex.answers[0]) : ex.answers[0]} note={ex.explain} />
      {/if}
    {/if}

    <div class="actions">
      {#if result}
        <button class="btn" onclick={next}>Continue</button>
        <span class="keys"><kbd>Enter</kbd> to continue</span>
      {:else if ex.type !== 'mcq'}
        <button class="btn" onclick={check}>Check</button>
        <span class="keys"><kbd>Enter</kbd> to check</span>
      {:else}
        <span class="keys">Click an answer or press its number</span>
      {/if}
    </div>
  </div>
{/if}

<style>
  .runner {
    max-width: 46rem;
  }
  .top {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 1rem;
    margin-bottom: 0.4rem;
  }
  .instruction {
    color: var(--dim);
    font-size: var(--t-s);
    margin: 0;
  }
  .count {
    color: var(--dim);
    font-size: var(--t-s);
    white-space: nowrap;
  }
  .bar {
    height: 4px;
    background: var(--well);
    border-radius: 4px;
    margin-bottom: 1.6rem;
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--action);
    border-radius: 4px;
    transition: width 0.3s;
  }
  .prompt {
    font-size: var(--t-xl);
    margin-bottom: 1.2rem;
    line-height: 1.35;
  }
  .prompt.fr {
    font-family: var(--serif);
    color: var(--fr);
    font-size: var(--t-2xl);
  }
  .blank {
    display: inline-block;
    min-width: 4ch;
    border-bottom: 2px solid var(--action);
    white-space: pre;
    color: var(--pen);
    font-style: italic;
  }
  .choices {
    display: grid;
    gap: 0.55rem;
  }
  .choice {
    text-align: left;
    font-size: var(--t-l);
    padding: 0.7rem 1rem;
    border: 1px solid var(--edge-hi);
    background: var(--well);
    border-radius: 12px;
    color: var(--fr);
    display: flex;
    gap: 0.9rem;
    align-items: center;
    min-height: 52px;
    transition: border-color 0.12s, background 0.12s;
  }
  .choice:hover:not(:disabled) {
    border-color: var(--fr);
    background: var(--fr-soft);
  }
  .choice.right {
    border-color: var(--good);
    background: var(--good-soft);
    color: var(--good);
  }
  .choice.picked-wrong {
    border-color: var(--pen);
    background: var(--pen-soft);
    color: var(--pen);
    text-decoration: line-through;
  }
  .choice:disabled:not(.right):not(.picked-wrong) {
    opacity: 0.55;
  }
  .explain {
    margin-top: 1rem;
    font-family: var(--serif);
    font-weight: 700;
    color: var(--good);
    font-size: var(--t-l);
  }
  .explain.wrong {
    color: var(--pen);
  }
  .explain span {
    font-family: var(--sans);
    font-weight: 400;
    color: var(--chalk-2);
    font-size: var(--t-m);
    margin-left: 0.4rem;
  }
  .hint {
    color: var(--chalk-2);
    font-size: var(--t-s);
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin-top: 1.4rem;
  }
  .keys {
    color: var(--dim);
    font-size: var(--t-s);
  }
</style>
