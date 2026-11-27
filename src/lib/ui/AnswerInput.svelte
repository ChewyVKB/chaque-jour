<script lang="ts">
  // Text box for typed answers, with a bar of French characters to click,
  // so a US keyboard is never in the way.
  import AccentBar from './AccentBar.svelte';

  let {
    value = $bindable(''),
    disabled = false,
    lang = 'fr',
    onsubmit,
  }: { value?: string; disabled?: boolean; lang?: 'fr' | 'en'; onsubmit: () => void } = $props();

  let input: HTMLInputElement | undefined = $state();

  export function focus() {
    input?.focus();
  }

  function keydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      onsubmit();
    }
  }

  $effect(() => {
    if (!disabled) input?.focus();
  });
</script>

<div class="answer">
  <input
    bind:this={input}
    bind:value
    {disabled}
    {lang}
    class:fr-input={lang === 'fr'}
    spellcheck="false"
    autocomplete="off"
    autocapitalize="off"
    placeholder={lang === 'fr' ? 'Écris en français…' : 'Type in English…'}
    onkeydown={keydown}
    aria-label={lang === 'fr' ? 'Your answer in French' : 'Your answer in English'}
  />
  {#if lang === 'fr'}
    <AccentBar target={input} {disabled} />
  {/if}
</div>

<style>
  .answer {
    width: 100%;
  }
  input {
    width: 100%;
    font: inherit;
    font-size: var(--t-xl);
    color: var(--chalk);
    background: var(--well);
    border: 1px solid var(--edge);
    border-bottom: 2px solid var(--edge-hi);
    border-radius: 10px;
    padding: 0.55rem 0.8rem;
    outline: none;
    transition: border-color 0.15s;
  }
  input.fr-input {
    font-family: var(--serif);
    color: var(--fr);
  }
  input::placeholder {
    color: #5d6a64;
  }
  input:focus {
    border-color: var(--edge-hi);
    border-bottom-color: var(--action);
  }
  input:disabled {
    opacity: 0.75;
  }
</style>
