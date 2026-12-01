<script lang="ts">
  import { onMount } from 'svelte';
  import { speak } from '../audio';
  import { dataLocation } from '../platform';
  import { app, refreshAudio, save } from '../store.svelte';

  let location = $state('');
  let checking = $state(false);
  const s = $derived(app.learner.settings);

  onMount(async () => {
    location = await dataLocation();
  });

  async function check() {
    checking = true;
    await refreshAudio();
    checking = false;
    if (app.audio?.available) speak('Bonjour ! Bienvenue dans ta classe de français.', s.voice, s.slowSpeech);
  }
</script>

<div class="settings">
  <h1 class="page-title">Réglages</h1>

  <section class="board">
    <h2>You</h2>
    <label>
      <span>Your first name</span>
      <input type="text" bind:value={app.learner.settings.learnerName} oninput={save} placeholder="Used in greetings" />
    </label>
  </section>

  <section class="board">
    <h2>Class</h2>
    <label>
      <span>Most reviews per class</span>
      <input type="number" min="20" max="500" step="10" bind:value={app.learner.settings.maxReviewsPerClass} oninput={save} />
      <small>Caps a class after missed days so you're never buried. Leftovers wait for tomorrow.</small>
    </label>
  </section>

  <section class="board">
    <h2>Listening</h2>
    <label>
      <span>Daily listening goal (minutes)</span>
      <input type="number" min="0" max="240" step="5" bind:value={app.learner.settings.listenGoal} oninput={save} />
      <small>Logged in La médiathèque. Fifteen minutes a day is about 90 hours a year of real French in your ears.</small>
    </label>
  </section>

  <section class="board">
    <h2>Audio</h2>
    <label class="check">
      <input type="checkbox" bind:checked={app.learner.settings.autoSpeak} onchange={save} />
      <span>Read French aloud automatically</span>
    </label>
    <label class="check">
      <input type="checkbox" bind:checked={app.learner.settings.slowSpeech} onchange={save} />
      <span>Speak slower</span>
    </label>
    <label>
      <span>Voice</span>
      <input type="text" bind:value={app.learner.settings.voice} onchange={() => { save(); refreshAudio(); }} />
      <small>A Piper voice name. The default, fr_FR-siwis-medium, is clear standard French.</small>
    </label>
    <p class="status" class:ok={app.audio?.available}>{app.audio?.message ?? 'Checking…'}</p>
    {#if app.audio && !app.audio.available && app.audio.voices_dir}
      <p class="help">
        In a terminal, from the Chaque Jour project folder, run <code>./scripts/setup-voice.sh</code>. It installs Piper and puts the voice in
        <code>{app.audio.voices_dir}</code>.
      </p>
    {/if}
    <button class="btn quiet" onclick={check} disabled={checking}>{checking ? 'Checking…' : 'Check audio'}</button>
  </section>

  <section class="board">
    <h2>Your progress file</h2>
    <p class="help">Saved after every answer to <code>{location}</code>, with a daily backup in its <code>backups</code> folder (last 30 days).</p>
  </section>
</div>

<style>
  .settings {
    max-width: 42rem;
  }
  section {
    padding: 1.3rem 1.6rem;
    margin-bottom: 1rem;
  }
  h2 {
    font-size: var(--t-l);
    margin-bottom: 0.8rem;
  }
  label {
    display: grid;
    gap: 0.35rem;
    margin-bottom: 1rem;
  }
  label.check {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 44px;
    margin-bottom: 0.2rem;
  }
  input[type='text'],
  input[type='number'] {
    font: inherit;
    color: var(--chalk);
    background: var(--well);
    padding: 0.55rem 0.75rem;
    border: 1px solid var(--edge-hi);
    border-radius: 8px;
    max-width: 22rem;
  }
  input[type='checkbox'] {
    width: 1.15rem;
    height: 1.15rem;
    accent-color: var(--action);
  }
  small,
  .help {
    color: var(--dim);
    font-size: var(--t-s);
  }
  .status {
    font-weight: 700;
    color: var(--pen);
  }
  .status.ok {
    color: var(--good);
  }
  code {
    font-size: 0.88em;
    background: var(--well);
    border: 1px solid var(--edge);
    padding: 0.05rem 0.35rem;
    border-radius: 4px;
    word-break: break-all;
  }
</style>
