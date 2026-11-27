<script lang="ts">
  // Runs a set of review cards: type the answer, get corrected, and cards you miss
  // come back later in the same session. Wrong answers must be copied out once —
  // the way a teacher makes you write the correction.
  import { checkEnglish, checkFrench, type CheckResult } from '../engine/check';
  import type { ReviewItem } from '../engine/items';
  import { recordAnswer } from '../engine/learner';
  import { StudyQueue } from '../engine/queue';
  import { speak } from '../audio';
  import { app, save } from '../store.svelte';
  import AnswerInput from './AnswerInput.svelte';
  import Feedback from './Feedback.svelte';
  import SpeakButton from './SpeakButton.svelte';

  let { items, onDone }: { items: ReviewItem[]; onDone: (s: { answered: number; correct: number }) => void } = $props();

  // svelte-ignore state_referenced_locally
  const queue = new StudyQueue(items);
  let current = $state<ReviewItem | null>(queue.current);
  let phase = $state<'answer' | 'feedback' | 'copy'>('answer');
  let answer = $state('');
  let result = $state<CheckResult | null>(null);
  let given = $state('');
  let showHint = $state(false);
  let answered = $state(0);
  let correct = $state(0);
  let remaining = $state(queue.remaining);
  let doneCount = $state(0);
  let input: AnswerInput | undefined = $state();

  const settings = $derived(app.learner.settings);

  $effect(() => {
    // Hear French prompts right away on French → English cards.
    if (current && phase === 'answer' && current.kind === 'vocab-fr2en' && settings.autoSpeak && current.speak) {
      speak(current.speak, settings.voice, settings.slowSpeech);
    }
  });

  function submit() {
    if (!current) return;
    if (phase === 'answer') {
      given = answer;
      result = current.answerLang === 'fr' ? checkFrench(answer, current.answers) : checkEnglish(answer, current.answers);
      answered++;
      if (result.verdict === 'correct') correct++;
      if (settings.autoSpeak && current.speak) speak(current.speak, settings.voice, settings.slowSpeech);
      if (result.verdict === 'wrong' && current.answerLang === 'fr') {
        phase = 'copy';
        answer = '';
      } else {
        phase = 'feedback';
      }
      return;
    }
    if (phase === 'copy') {
      const r = checkFrench(answer, [result!.expected]);
      if (r.verdict === 'wrong') return;
    }
    next(result!.verdict === 'correct');
  }

  /** The checker was too strict: count it as right. */
  function overrule() {
    if (result && result.verdict !== 'correct') {
      correct++;
      result = { ...result, verdict: 'correct', issue: null, message: 'Counted as correct.' };
    }
    next(true);
  }

  function next(isCorrect: boolean) {
    if (!current || !result) return;
    const due = recordAnswer(app.learner, current, result.verdict, given, result.expected);
    save();
    queue.advance(isCorrect, due);
    current = queue.current;
    remaining = queue.remaining;
    doneCount = queue.done;
    phase = 'answer';
    answer = '';
    result = null;
    showHint = false;
    if (!current) onDone({ answered, correct });
  }

  function promptParts(p: string) {
    return p.split('___');
  }
</script>

{#if current}
  <div class="runner">
    <div class="top">
      <p class="instruction">{current.instruction}</p>
      <span class="count" aria-live="polite">{remaining} to go</span>
    </div>
    <div class="bar" aria-hidden="true"><span style="width: {Math.round((100 * doneCount) / Math.max(1, queue.total))}%"></span></div>

    <div class="prompt" class:fr={current.kind === 'vocab-fr2en' || current.kind === 'fill'}>
      {#if current.kind === 'fill'}
        {#each promptParts(current.prompt) as part, i}
          {part}{#if i < promptParts(current.prompt).length - 1}<span class="blank">{phase === 'answer' ? '      ' : result?.expected}</span>{/if}
        {/each}
      {:else}
        {current.prompt}
      {/if}
      {#if current.kind === 'vocab-fr2en' && current.speak}<SpeakButton text={current.speak} />{/if}
    </div>

    {#if current.hint && phase === 'answer'}
      {#if showHint}
        <p class="hint">Hint: {current.hint}</p>
      {:else}
        <button class="link" onclick={() => (showHint = true)}>Show hint</button>
      {/if}
    {/if}

    <AnswerInput
      bind:this={input}
      bind:value={answer}
      lang={phase === 'copy' ? 'fr' : current.answerLang}
      disabled={phase === 'feedback'}
      onsubmit={submit}
    />

    {#if result && phase !== 'answer'}
      <Feedback {result} {given} speakText={current.speak} note={current.note} qc={current.qc} lang={current.answerLang} />
    {/if}

    <div class="actions">
      {#if phase === 'answer'}
        <button class="btn" onclick={submit}>Check</button>
        <span class="keys"><kbd>Enter</kbd> to check</span>
      {:else if phase === 'copy'}
        <button class="btn" onclick={submit}>Continue</button>
        <span class="keys">Type the correct answer once to continue</span>
        <button class="link" onclick={overrule}>My answer was right</button>
      {:else}
        <button class="btn" onclick={submit}>Continue</button>
        <span class="keys"><kbd>Enter</kbd> to continue</span>
        {#if result && result.verdict !== 'correct'}
          <button class="link" onclick={overrule}>My answer was right</button>
        {/if}
      {/if}
    </div>
  </div>
{/if}

<svelte:window
  onkeydown={(e) => {
    // Ignore the Enter that just submitted the answer, and Enter on focused buttons.
    if (e.defaultPrevented || (e.target as HTMLElement)?.tagName === 'BUTTON') return;
    if (phase === 'feedback' && e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  }}
/>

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
    font-size: var(--t-2xl);
    color: var(--chalk);
    margin-bottom: 1.2rem;
    line-height: 1.3;
  }
  .prompt.fr {
    color: var(--fr);
    font-size: var(--t-3xl);
  }
  .blank {
    display: inline-block;
    min-width: 4ch;
    border-bottom: 2px solid var(--action);
    white-space: pre;
    color: var(--pen);
    font-style: italic;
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
    flex-wrap: wrap;
  }
  .keys {
    color: var(--dim);
    font-size: var(--t-s);
  }
</style>
