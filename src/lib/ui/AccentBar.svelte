<script lang="ts" module>
  /** Insert text at the cursor of an input or textarea and notify Svelte bindings. */
  export function insertAtCursor(el: HTMLInputElement | HTMLTextAreaElement, text: string) {
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    el.value = el.value.slice(0, start) + text + el.value.slice(end);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.focus();
    el.setSelectionRange(start + text.length, start + text.length);
  }
</script>

<script lang="ts">
  let { target, disabled = false }: { target: HTMLInputElement | HTMLTextAreaElement | undefined; disabled?: boolean } = $props();
  const ACCENTS = ['é', 'è', 'ê', 'à', 'â', 'ç', 'ô', 'î', 'ï', 'û', 'ù', 'ë', 'œ', '«', '»'];
</script>

<div class="accents" role="group" aria-label="French characters">
  {#each ACCENTS as ch}
    <button
      type="button"
      tabindex="-1"
      {disabled}
      onmousedown={(e) => e.preventDefault()}
      onclick={() => target && insertAtCursor(target, ch === '«' ? '« ' : ch === '»' ? ' »' : ch)}>{ch}</button
    >
  {/each}
</div>

<style>
  .accents {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    margin-top: 0.7rem;
  }
  button {
    font-family: var(--serif);
    font-size: var(--t-l);
    min-width: 2.3rem;
    height: 2.3rem;
    padding: 0 0.45rem;
    border: 1px solid var(--edge);
    border-radius: 8px;
    background: var(--well);
    color: var(--fr);
  }
  button:hover:not(:disabled) {
    border-color: var(--fr);
    background: var(--fr-soft);
  }
  button:disabled {
    opacity: 0.4;
  }
</style>
