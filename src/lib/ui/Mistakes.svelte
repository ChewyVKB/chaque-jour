<script lang="ts">
  import type { ReviewItem } from '../engine/items';
  import { app, index } from '../store.svelte';
  import StudyRunner from './StudyRunner.svelte';

  let practicing = $state<ReviewItem[] | null>(null);
  let finished = $state<{ answered: number; correct: number } | null>(null);

  const recent = $derived(app.learner.mistakes.slice(0, 60));

  /** The most recent distinct cards you got wrong. */
  const practiceItems = $derived.by(() => {
    const seen = new Set<string>();
    const items: ReviewItem[] = [];
    for (const m of app.learner.mistakes) {
      if (seen.has(m.itemId)) continue;
      seen.add(m.itemId);
      const item = index.byId.get(m.itemId);
      if (item && app.learner.cards[item.id]) items.push(item);
      if (items.length >= 25) break;
    }
    return items;
  });

  function when(iso: string) {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
</script>

<div class="mistakes">
  <h1 class="page-title">Mes erreurs</h1>
  {#if practicing}
    <div class="board sheet">
      {#if finished}
        <p class="done">Done — {finished.correct} of {finished.answered} right. Each card you practiced has been rescheduled.</p>
        <button class="btn" onclick={() => ((practicing = null), (finished = null))}>Back to my mistakes</button>
      {:else}
        <StudyRunner items={practicing} onDone={(s) => (finished = s)} />
      {/if}
    </div>
  {:else}
    <p class="page-lead">Everything you've gotten wrong, newest first. Missed cards already come back sooner in your reviews — practice here when you want an extra round.</p>
    {#if practiceItems.length}
      <button class="btn" onclick={() => (practicing = practiceItems)}>
        Practice my {practiceItems.length} most recent mistakes
      </button>
    {/if}
    {#if recent.length}
      <div class="board table-wrap"><table>
        <thead><tr><th>Question</th><th>You wrote</th><th>Correct answer</th><th>Date</th></tr></thead>
        <tbody>
          {#each recent as m}
            <tr>
              <td>{m.prompt}</td>
              <td class="given">{m.given || '—'}</td>
              <td class="fr right">{m.expected}</td>
              <td class="date">{when(m.at)}</td>
            </tr>
          {/each}
        </tbody>
      </table></div>
    {:else}
      <p class="board empty">No mistakes yet. Start today's class — they'll show up here as you learn.</p>
    {/if}
  {/if}
</div>

<style>
  .mistakes {
    max-width: 62rem;
  }
  .table-wrap {
    margin-top: 1.5rem;
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
  }
  th,
  td {
    text-align: left;
    padding: 0.65rem 1rem;
    border-bottom: 1px solid var(--edge);
    vertical-align: top;
  }
  th {
    font-size: var(--t-s);
    color: var(--dim);
    font-weight: 600;
  }
  .given {
    color: var(--dim);
    text-decoration: line-through;
    text-decoration-color: var(--pen);
  }
  .right {
    color: var(--pen);
    font-style: italic;
    font-size: var(--t-l);
  }
  .date {
    color: var(--dim);
    font-size: var(--t-s);
    white-space: nowrap;
  }
  .empty {
    margin-top: 1rem;
    padding: 1.3rem 1.5rem;
    color: var(--chalk-2);
  }
  .sheet {
    padding: 2.2rem 2.6rem 2.6rem;
  }
  .done {
    font-size: var(--t-l);
  }
</style>
