<script lang="ts">
  // Minutes counted the way you'd keep score on a chalkboard: one stroke per five minutes,
  // every fifth stroke crossing the group. Faint strokes show what's left to reach the goal.
  let { minutes, goal, label }: { minutes: number; goal: number; label?: string } = $props();

  const MAX_STROKES = 24; // two hours
  const filled = $derived(Math.min(MAX_STROKES, Math.floor(minutes / 5)));
  const total = $derived(Math.min(MAX_STROKES, Math.max(filled, Math.ceil(goal / 5))));
  const over = $derived(minutes >= MAX_STROKES * 5 + 5);

  // A little wobble so it looks drawn by hand, the same every time.
  const wob = (i: number, k: number) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1) * 1.6;

  const strokes = $derived.by(() => {
    const out: { d: string; on: boolean }[] = [];
    for (let i = 0; i < total; i++) {
      const group = Math.floor(i / 5);
      const pos = i % 5;
      const x0 = 4 + group * 46;
      if (pos < 4) {
        const x = x0 + pos * 9;
        out.push({ d: `M${x + wob(i, 1)} ${4 + wob(i, 2)} L${x + wob(i, 3)} ${32 + wob(i, 4)}`, on: i < filled });
      } else {
        out.push({ d: `M${x0 - 4 + wob(i, 1)} ${27 + wob(i, 2)} L${x0 + 33 + wob(i, 3)} ${9 + wob(i, 4)}`, on: i < filled });
      }
    }
    return out;
  });
  const width = $derived(Math.max(46, Math.ceil(total / 5) * 46));
</script>

<span class="tally" role="img" aria-label={label ?? `${minutes} of ${goal} minutes`}>
  <svg viewBox="0 0 {width} 36" width={width} height="36" aria-hidden="true">
    {#each strokes as s}<path d={s.d} class:on={s.on} />{/each}
  </svg>
  {#if over}<span class="plus">+</span>{/if}
</span>

<style>
  .tally {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    max-width: 100%;
    overflow: hidden;
  }
  svg {
    display: block;
    flex: none;
  }
  path {
    fill: none;
    stroke: var(--edge-hi);
    stroke-width: 3;
    stroke-linecap: round;
  }
  path.on {
    stroke: var(--chalk);
  }
  .plus {
    font-family: var(--serif);
    font-size: var(--t-xl);
    color: var(--chalk);
  }
</style>
