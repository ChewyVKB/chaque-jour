<script lang="ts">
  import { speak } from '../audio';
  import { app } from '../store.svelte';

  let { text, label = 'Listen' }: { text: string; label?: string } = $props();
  let failed = $state(false);

  async function play() {
    failed = !(await speak(text, app.learner.settings.voice, app.learner.settings.slowSpeech));
  }
</script>

{#if app.audio?.available}
  <button class="speak-btn" class:failed title={failed ? 'Audio failed — check Settings' : label} aria-label={label} onclick={play}>
    <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" />
    </svg>
  </button>
{/if}

<style>
  .failed {
    color: var(--pen);
  }
</style>
