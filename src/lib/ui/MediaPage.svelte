<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { media } from '../content';
  import type { MediaItem, MediaShelf } from '../content/types';
  import { dateKey } from '../engine/learner';
  import {
    fitsNow,
    isLater,
    itemMinutes,
    learnerLevel,
    listeningWeek,
    logListening,
    minutesOn,
    todaysPick,
    totalListening,
    unlogListening,
  } from '../engine/media';
  import { openExternal } from '../platform';
  import { app, save } from '../store.svelte';
  import Tally from './Tally.svelte';

  let { focus = null }: { focus?: MediaShelf | null } = $props();

  const SHELVES: { id: MediaShelf; fr: string; en: string }[] = [
    { id: 'learn', fr: 'Apprendre en écoutant', en: 'Made for learners: slow, clear, often with transcripts' },
    { id: 'canada', fr: 'Le Canada, à voir et à entendre', en: 'History and culture to watch and hear' },
    { id: 'music', fr: 'Le Québec en chansons', en: 'Songs from Québec and the rest of French Canada' },
    { id: 'later', fr: 'Pour plus tard', en: 'Natural speed, and one app for after the move' },
  ];
  const KIND: Record<MediaItem['kind'], string> = {
    podcast: 'Balado',
    channel: 'Chaîne',
    video: 'Vidéo',
    song: 'Chanson',
    film: 'Film',
    radio: 'Radio',
    app: 'Appli',
  };
  const ACCENT = { qc: 'Québec', on: 'Ontario', fr: 'France' } as const;
  const SPEED = { slow: 'Slow', clear: 'Clear', natural: 'Natural speed' } as const;
  const LANG = { fr: '', en: 'In English', both: 'English and French versions', lesson: 'Taught in English' } as const;
  const AMOUNTS = [5, 10, 15, 20, 30, 45, 60];

  let accent = $state<'all' | 'qc' | 'on' | 'fr'>('all');
  let mineOnly = $state(false);
  /** The item whose "how long?" prompt is showing. */
  let asking = $state<string | null>(null);
  let lastLog = $state<{ itemId: string; minutes: number } | null>(null);

  const now = new Date();
  const today = dateKey(now);
  const learner = $derived(app.learner);
  const level = $derived(learnerLevel(learner));
  const goal = $derived(learner.settings.listenGoal);
  const pick = $derived(todaysPick(media.items, learner, now));
  const todayMinutes = $derived(minutesOn(learner, today));
  const week = $derived(listeningWeek(learner, now));
  const weekTotal = $derived(week.reduce((a, d) => a + d.minutes, 0));
  const weekMax = $derived(Math.max(goal * 1.5, ...week.map((d) => d.minutes), 1));
  const total = $derived(totalListening(learner));

  const shelves = $derived(
    SHELVES.map((s) => ({
      ...s,
      items: media.items
        .filter((i) => i.shelf === s.id)
        .filter((i) => accent === 'all' || i.accent === accent)
        .filter((i) => !mineOnly || fitsNow(i, level))
        // Things for later sink to the bottom of each shelf.
        .sort((a, b) => Number(isLater(a, level)) - Number(isLater(b, level))),
    })).filter((s) => s.items.length),
  );

  onMount(async () => {
    if (!focus) return;
    await tick();
    document.getElementById(`shelf-${focus}`)?.scrollIntoView({ block: 'start' });
  });

  function verb(i: MediaItem) {
    return i.kind === 'channel' || i.kind === 'video' || i.kind === 'film' ? 'Watch' : i.kind === 'app' ? 'Open' : 'Listen';
  }

  function open(e: MouseEvent, item: MediaItem, url = item.url) {
    openExternal(e, url);
    asking = item.id;
    lastLog = null;
  }

  function log(itemId: string, minutes: number) {
    logListening(app.learner, itemId, minutes);
    lastLog = { itemId, minutes };
    asking = null;
    save();
  }

  function undo() {
    if (!lastLog) return;
    unlogListening(app.learner, lastLog.itemId, lastLog.minutes);
    lastLog = null;
    save();
  }

  function levelText(i: MediaItem) {
    return i.level[0] === i.level[1] ? i.level[0] : `${i.level[0]}–${i.level[1]}`;
  }

  function hours(min: number) {
    if (min < 60) return `${min} min`;
    const h = Math.floor(min / 60);
    const m = min % 60;
    return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
  }
</script>

{#snippet logPrompt(itemId: string, question: string)}
  <div class="log" role="group" aria-label={question}>
    <span class="log-q">{question}</span>
    <span class="amounts">
      {#each AMOUNTS as m}<button class="amount" onclick={() => log(itemId, m)}>{m}</button>{/each}
      <span class="unit">min</span>
    </span>
    <button class="link" onclick={() => (asking = null)}>Not now</button>
  </div>
{/snippet}

{#snippet logged(itemId: string)}
  {#if lastLog?.itemId === itemId}
    <p class="logged" role="status">Logged {lastLog.minutes} minutes. <button class="link" onclick={undo}>Undo</button></p>
  {/if}
{/snippet}

{#snippet chips(i: MediaItem)}
  <span class="chips">
    {#if isLater(i, level)}<span class="chip later-chip">Later</span>{:else if i.start}<span class="chip start">Start here</span>{/if}
    <span class="chip">{levelText(i)}</span>
    {#if i.accent}<span class="chip accent-{i.accent}">{ACCENT[i.accent]}</span>{/if}
    <span class="chip speed-{i.speed}">{SPEED[i.speed]}</span>
    {#if LANG[i.lang]}<span class="chip">{LANG[i.lang]}</span>{/if}
    {#if !i.free}<span class="chip">Paid</span>{/if}
    {#if i.availability === 'canada'}<span class="chip">Canada only</span>{/if}
  </span>
{/snippet}

<div class="media-page">
  <h1 class="page-title">La médiathèque</h1>
  <p class="page-lead">
    Listening is one of the four skills scored for NCLC 7, and it only grows with hours of real French. Start with French made for learners, then move to Québec voices as soon as you can follow them. Links open in your browser; come back and log your minutes.
  </p>

  <section class="board today-panel" aria-labelledby="pick-h">
    <div class="pick">
      {#if pick}
        <p class="kicker">{now.getDay() === 5 ? 'Vendredi, c’est chanson' : 'Écoute du jour'}</p>
        <h2 id="pick-h" class="pick-title"><span class:fr={pick.titleFr}>{pick.title}</span></h2>
        <p class="pick-by"><span class="kind-inline">{KIND[pick.kind]}</span> {pick.creator}{pick.minutes ? `, about ${pick.minutes} min` : ''}</p>
        {@render chips(pick)}
        <p class="pick-why">{pick.why}</p>
        {#if pick.tip}<p class="pick-tip"><strong>How to use it.</strong> {pick.tip}</p>{/if}
        <div class="pick-actions">
          <a class="btn" href={pick.url} target="_blank" rel="noreferrer" onclick={(e) => open(e, pick)}>{verb(pick)}</a>
          {#each pick.links ?? [] as l}
            <a class="link" href={l.url} target="_blank" rel="noreferrer" onclick={(e) => open(e, pick, l.url)}>{l.label}</a>
          {/each}
        </div>
        {#if asking === pick.id}{@render logPrompt(pick.id, 'How long did you listen?')}{/if}
        {@render logged(pick.id)}
      {:else}
        <h2 id="pick-h" class="pick-title">Nothing to suggest today</h2>
      {/if}
    </div>

    <div class="count">
      <p class="count-title">Aujourd'hui</p>
      <Tally minutes={todayMinutes} {goal} label="{todayMinutes} of {goal} minutes today" />
      <p class="count-note">
        {#if todayMinutes >= goal && goal > 0}<strong class="met">{todayMinutes} min.</strong> Goal met.{:else}<strong>{todayMinutes}</strong> of {goal} min{/if}
      </p>

      <p class="count-title week-title">Cette semaine</p>
      <div class="week" role="img" aria-label="Listening this week: {weekTotal} minutes">
        <span class="goal-line" style="bottom: {(goal / weekMax) * 100}%"></span>
        {#each week as d}
          <span class="day" class:today={d.today} class:met={d.minutes >= goal && goal > 0} class:future={d.future}>
            <span class="bar" style="height: {(d.minutes / weekMax) * 100}%"></span>
          </span>
        {/each}
      </div>
      <div class="letters" aria-hidden="true">{#each week as d}<span class:today={d.today}>{d.letter}</span>{/each}</div>
      <p class="count-note">{hours(weekTotal)} this week. {hours(total)} in all.</p>

      {#if asking === 'other'}
        {@render logPrompt('other', 'Other French you heard today')}
      {:else}
        <button class="link other" onclick={() => { asking = 'other'; lastLog = null; }}>Log other listening</button>
      {/if}
      {@render logged('other')}
    </div>
  </section>

  <div class="filters" role="group" aria-label="Filter">
    <span class="seg" role="radiogroup" aria-label="Accent">
      {#each [['all', 'All accents'], ['qc', 'Québec'], ['on', 'Ontario'], ['fr', 'France']] as [id, text]}
        <button role="radio" aria-checked={accent === id} class:on={accent === id} onclick={() => (accent = id as typeof accent)}>{text}</button>
      {/each}
    </span>
    <label class="mine"><input type="checkbox" bind:checked={mineOnly} /> Only what fits my level</label>
  </div>

  {#each shelves as shelf (shelf.id)}
    <section class="shelf" id="shelf-{shelf.id}" aria-labelledby="h-{shelf.id}">
      <h2 id="h-{shelf.id}">{shelf.fr}<span class="shelf-en">{shelf.en}</span></h2>
      <ul class="items">
        {#each shelf.items as item (item.id)}
          {@const heard = itemMinutes(learner, item.id)}
          <li class="item" class:later={isLater(item, level)}>
            <div class="kind">
              <span>{KIND[item.kind]}</span>
              {#if item.minutes}<span class="len">{item.minutes} min</span>{/if}
            </div>
            <div class="main">
              <h3><span class:fr={item.titleFr}>{item.title}</span></h3>
              <p class="by">{item.creator}</p>
              {@render chips(item)}
              <p class="why">{item.why}</p>
              {#if item.tip}<p class="tip">{item.tip}</p>{/if}
              {#if item.note}<p class="note">{item.note}</p>{/if}
              {#if item.links?.length}
                <p class="more">
                  {#each item.links as l}
                    <a class="link" href={l.url} target="_blank" rel="noreferrer" onclick={(e) => open(e, item, l.url)}>{l.label}</a>
                  {/each}
                </p>
              {/if}
              {#if asking === item.id}{@render logPrompt(item.id, 'How long did you listen?')}{/if}
              {@render logged(item.id)}
            </div>
            <div class="act">
              <a class="btn quiet" href={item.url} target="_blank" rel="noreferrer" onclick={(e) => open(e, item)}>{verb(item)}</a>
              {#if asking !== item.id}
                <button class="link small" onclick={() => { asking = item.id; lastLog = null; }}>Log time</button>
              {/if}
              {#if heard}<span class="heard">{hours(heard)} so far</span>{/if}
            </div>
          </li>
        {/each}
      </ul>
    </section>
  {:else}
    <p class="empty">Nothing matches those filters. Try all accents, or untick “Only what fits my level”.</p>
  {/each}

  <p class="checked">
    List curated {media.asOf}. Search links go to YouTube or JustWatch, so they keep working when a video moves. To add to this list, edit <code>content/media/catalog.json</code>.
  </p>
</div>

<style>
  .media-page {
    max-width: 62rem;
  }
  .today-panel {
    display: grid;
    grid-template-columns: minmax(0, 1.55fr) minmax(15rem, 1fr);
    gap: 2.2rem;
    padding: 1.8rem 2.1rem;
    margin-bottom: 1.6rem;
    border-color: rgba(242, 220, 122, 0.35);
  }
  .kicker {
    font-family: var(--serif);
    font-style: italic;
    color: var(--action);
    font-size: var(--t-l);
    margin: 0;
  }
  .pick-title {
    font-size: clamp(1.8rem, 3.6vw, var(--t-3xl));
    font-weight: 400;
    line-height: 1.1;
    margin: 0.2rem 0 0.3rem;
  }
  .pick-by {
    color: var(--chalk-2);
    margin: 0 0 0.6rem;
  }
  .kind-inline {
    font-family: var(--serif);
    font-style: italic;
    color: var(--dim);
    margin-right: 0.4rem;
  }
  .pick-why {
    color: var(--chalk-2);
    margin: 0.9rem 0 0.5rem;
    max-width: 38rem;
  }
  .pick-tip {
    color: var(--dim);
    font-size: var(--t-s);
    max-width: 38rem;
  }
  .pick-tip strong {
    color: var(--chalk-2);
    font-weight: 600;
  }
  .pick-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem 1.2rem;
    margin-top: 1rem;
  }
  a.btn {
    text-decoration: none;
    display: inline-flex;
    align-items: center;
  }

  /* Right side: today's tally and the week */
  .count {
    border-left: 1px dashed var(--edge-hi);
    padding-left: 1.8rem;
  }
  .count-title {
    font-family: var(--serif);
    font-size: var(--t-l);
    margin: 0 0 0.4rem;
  }
  .week-title {
    margin-top: 1.4rem;
  }
  .count-note {
    color: var(--dim);
    font-size: var(--t-s);
    margin: 0.35rem 0 0;
  }
  .count-note strong {
    color: var(--chalk);
    font-family: var(--serif);
    font-size: var(--t-l);
  }
  .count-note .met {
    color: var(--good);
  }
  .week {
    position: relative;
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 6px;
    height: 4.5rem;
    border-bottom: 1px solid var(--edge-hi);
  }
  .day {
    display: flex;
    align-items: flex-end;
  }
  .bar {
    display: block;
    width: 100%;
    min-height: 0;
    border-radius: 4px 4px 0 0;
    background: var(--chalk-2);
    opacity: 0.55;
  }
  .day.met .bar {
    background: var(--good);
    opacity: 0.8;
  }
  .day.today .bar {
    opacity: 1;
  }
  .goal-line {
    position: absolute;
    left: 0;
    right: 0;
    border-top: 1px dashed var(--action);
    opacity: 0.6;
    pointer-events: none;
  }
  .letters {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 6px;
    text-align: center;
    font-size: var(--t-xs);
    color: var(--dim);
    margin-top: 0.3rem;
  }
  .letters .today {
    color: var(--action);
    font-weight: 700;
  }
  .other {
    margin-top: 1rem;
  }

  /* Logging */
  .log {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.9rem;
    margin-top: 0.9rem;
    padding: 0.7rem 0.9rem;
    border-radius: 10px;
    background: var(--well);
    border: 1px solid var(--edge);
  }
  .log-q {
    color: var(--chalk-2);
    font-size: var(--t-s);
  }
  .amounts {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.3rem;
  }
  .amount {
    font: inherit;
    font-size: var(--t-s);
    min-width: 2.4rem;
    min-height: 36px;
    padding: 0.2rem 0.5rem;
    color: var(--chalk);
    background: transparent;
    border: 1px solid var(--edge-hi);
    border-radius: 8px;
    cursor: pointer;
  }
  .amount:hover,
  .amount:focus-visible {
    border-color: var(--action);
    color: var(--action);
  }
  .unit {
    color: var(--dim);
    font-size: var(--t-s);
  }
  .logged {
    color: var(--good);
    font-size: var(--t-s);
    margin: 0.6rem 0 0;
  }

  /* Filters */
  .filters {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.8rem 1.6rem;
    margin-bottom: 0.6rem;
  }
  .seg {
    display: inline-flex;
    border: 1px solid var(--edge-hi);
    border-radius: 999px;
    padding: 3px;
  }
  .seg button {
    font: inherit;
    font-size: var(--t-s);
    background: none;
    border: none;
    color: var(--chalk-2);
    padding: 0.35rem 0.85rem;
    border-radius: 999px;
    min-height: 34px;
    cursor: pointer;
  }
  .seg button.on {
    background: rgba(242, 220, 122, 0.12);
    color: var(--action);
  }
  .mine {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    color: var(--chalk-2);
    font-size: var(--t-s);
  }
  .mine input {
    width: 1.1rem;
    height: 1.1rem;
    accent-color: var(--action);
  }

  /* Shelves */
  .shelf {
    margin-top: 2rem;
    scroll-margin-top: 1rem;
  }
  .shelf h2 {
    font-size: var(--t-2xl);
    font-weight: 400;
    margin-bottom: 0.4rem;
  }
  .shelf-en {
    display: block;
    font-family: var(--sans);
    font-size: var(--t-s);
    color: var(--dim);
    margin-top: 0.15rem;
  }
  .items {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .item {
    display: grid;
    grid-template-columns: 6rem minmax(0, 1fr) auto;
    gap: 0.4rem 1.4rem;
    padding: 1.1rem 0;
    border-top: 1px dashed var(--edge-hi);
  }
  .item.later {
    opacity: 0.72;
  }
  .kind {
    display: grid;
    align-content: start;
    gap: 0.1rem;
    font-family: var(--serif);
    font-style: italic;
    color: var(--chalk-2);
  }
  .len {
    font-family: var(--sans);
    font-style: normal;
    font-size: var(--t-xs);
    color: var(--dim);
  }
  h3 {
    font-size: var(--t-xl);
    font-weight: 400;
    margin: 0;
    line-height: 1.2;
  }
  .by {
    color: var(--dim);
    font-size: var(--t-s);
    margin: 0.1rem 0 0.5rem;
  }
  .why {
    color: var(--chalk-2);
    margin: 0.6rem 0 0;
    max-width: 40rem;
  }
  .tip,
  .note {
    color: var(--dim);
    font-size: var(--t-s);
    margin: 0.35rem 0 0;
    max-width: 40rem;
  }
  .note {
    color: var(--almost);
  }
  .more {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem 1.2rem;
    margin: 0.5rem 0 0;
    font-size: var(--t-s);
  }
  .act {
    display: grid;
    justify-items: end;
    align-content: start;
    gap: 0.4rem;
  }
  .small {
    font-size: var(--t-s);
  }
  .heard {
    font-size: var(--t-xs);
    color: var(--good);
  }

  /* Chips */
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .chip {
    font-size: var(--t-xs);
    line-height: 1.5;
    padding: 0 0.55rem;
    border-radius: 999px;
    border: 1px solid var(--edge-hi);
    color: var(--chalk-2);
    white-space: nowrap;
  }
  .chip.start {
    border-color: rgba(242, 220, 122, 0.55);
    color: var(--action);
  }
  .chip.later-chip {
    border-color: rgba(243, 198, 109, 0.45);
    color: var(--almost);
  }
  .chip.accent-qc {
    border-color: rgba(157, 183, 255, 0.5);
    color: var(--qc);
  }
  .chip.accent-on {
    border-color: rgba(143, 224, 179, 0.45);
    color: var(--good);
  }
  .chip.speed-slow {
    color: var(--good);
  }
  .empty,
  .checked {
    color: var(--dim);
    font-size: var(--t-s);
    margin-top: 2rem;
  }
  .checked code {
    font-size: var(--t-xs);
  }

  @media (max-width: 860px) {
    .today-panel {
      grid-template-columns: 1fr;
      padding: 1.4rem;
    }
    .count {
      border-left: none;
      border-top: 1px dashed var(--edge-hi);
      padding: 1.2rem 0 0;
    }
    .item {
      grid-template-columns: minmax(0, 1fr);
    }
    .kind {
      display: flex;
      gap: 0.6rem;
      align-items: baseline;
    }
    .act {
      justify-items: start;
      grid-auto-flow: column;
      justify-content: start;
      align-items: center;
      gap: 1rem;
    }
  }
</style>
