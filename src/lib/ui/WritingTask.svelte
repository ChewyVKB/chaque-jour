<script lang="ts">
  // Writing homework: free writing in French with a live checklist,
  // then a model answer to compare against.
  import type { WritingTask } from '../content/types';
  import { checklistMet } from '../content/reading';
  import AccentBar from './AccentBar.svelte';
  import SpeakButton from './SpeakButton.svelte';

  let { task, onDone }: { task: WritingTask; onDone: (text: string) => void } = $props();

  let text = $state('');
  let area: HTMLTextAreaElement | undefined = $state();
  let submitted = $state(false);
  const met = $derived(checklistMet(text, task.checklist));
  const metCount = $derived(met.filter(Boolean).length);
</script>

<div class="writing">
  <p class="prompt">{task.prompt}</p>

  <textarea
    bind:this={area}
    bind:value={text}
    lang="fr"
    rows="5"
    spellcheck="false"
    placeholder="Écris ici…"
    disabled={submitted}
    aria-label="Your writing in French"
  ></textarea>
  {#if !submitted}<AccentBar target={area} />{/if}

  <ul class="checklist" aria-label="Checklist">
    {#each task.checklist as item, i}
      <li class:met={met[i]}>
        <span class="box" aria-hidden="true">{met[i] ? '✓' : ''}</span>
        {item.label}
      </li>
    {/each}
  </ul>

  {#if !submitted}
    <div class="actions">
      <button class="btn" disabled={text.trim().length < 8} onclick={() => (submitted = true)}>Hand it in</button>
      <span class="keys">{metCount} of {task.checklist.length} on the checklist</span>
    </div>
  {:else}
    <div class="model">
      <p class="label">One good answer</p>
      <p class="fr model-text">{task.model} <SpeakButton text={task.model} /></p>
      <p class="compare">Compare it with yours. Different is fine — what matters is that each part of the checklist is there and the French is yours.</p>
    </div>
    <div class="actions">
      <button class="btn" onclick={() => onDone(text)}>Finish homework</button>
    </div>
  {/if}
</div>

<style>
  .writing {
    max-width: 46rem;
  }
  .prompt {
    font-size: var(--t-l);
    color: var(--chalk);
    margin-bottom: 1rem;
  }
  textarea {
    width: 100%;
    font-family: var(--serif);
    font-size: var(--t-l);
    line-height: 1.6;
    color: var(--fr);
    background: var(--well);
    border: 1px solid var(--edge);
    border-bottom: 2px solid var(--edge-hi);
    border-radius: 12px;
    padding: 0.8rem 1rem;
    resize: vertical;
    outline: none;
  }
  textarea:focus {
    border-bottom-color: var(--action);
  }
  textarea::placeholder {
    color: #5d6a64;
  }
  .checklist {
    list-style: none;
    padding: 0;
    margin: 1.2rem 0 0;
    display: grid;
    gap: 0.4rem;
  }
  .checklist li {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    color: var(--dim);
  }
  .checklist li.met {
    color: var(--good);
  }
  .box {
    width: 1.3rem;
    height: 1.3rem;
    border-radius: 6px;
    border: 1px solid var(--edge-hi);
    display: inline-grid;
    place-items: center;
    font-size: 0.85rem;
    font-weight: 700;
  }
  .met .box {
    border-color: var(--good);
    background: var(--good-soft);
  }
  .model {
    margin-top: 1.4rem;
    padding: 1rem 1.2rem;
    border-radius: 12px;
    background: var(--fr-soft);
    border: 1px solid rgba(163, 212, 245, 0.25);
  }
  .label {
    color: var(--dim);
    font-size: var(--t-s);
    margin-bottom: 0.3rem;
  }
  .model-text {
    font-size: var(--t-l);
    line-height: 1.6;
  }
  .compare {
    color: var(--chalk-2);
    font-size: var(--t-s);
    margin: 0;
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin-top: 1.3rem;
  }
  .keys {
    color: var(--dim);
    font-size: var(--t-s);
  }
</style>
