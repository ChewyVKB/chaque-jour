<script lang="ts">
  import { onMount } from 'svelte';
  import { pendingHomework, streak } from './lib/engine/learner';
  import { app, flush, index, init } from './lib/store.svelte';
  import CanadaPage from './lib/ui/CanadaPage.svelte';
  import ClassFlow from './lib/ui/ClassFlow.svelte';
  import Course from './lib/ui/Course.svelte';
  import Homework from './lib/ui/Homework.svelte';
  import MediaPage from './lib/ui/MediaPage.svelte';
  import Mistakes from './lib/ui/Mistakes.svelte';
  import Settings from './lib/ui/Settings.svelte';
  import Textbook from './lib/ui/Textbook.svelte';
  import Today from './lib/ui/Today.svelte';

  type Page = 'today' | 'class' | 'textbook' | 'canada' | 'media' | 'homework' | 'course' | 'mistakes' | 'settings';
  let page = $state<Page>('today');
  let homeworkStart = $state<string | null>(null);
  let mediaFocus = $state<'canada' | null>(null);

  const NAV: { id: Page; fr: string; en: string }[] = [
    { id: 'today', fr: "Aujourd'hui", en: 'Today' },
    { id: 'textbook', fr: 'Le manuel', en: 'Textbook' },
    { id: 'canada', fr: 'Le Canada', en: 'History & culture' },
    { id: 'media', fr: 'La médiathèque', en: 'Listen & watch' },
    { id: 'homework', fr: 'Devoirs', en: 'Homework' },
    { id: 'course', fr: 'Le cours', en: 'Lessons' },
    { id: 'mistakes', fr: 'Mes erreurs', en: 'Mistakes' },
    { id: 'settings', fr: 'Réglages', en: 'Settings' },
  ];

  const due = $derived(app.ready ? pendingHomework(app.learner, index).length : 0);
  const days = $derived(app.ready ? streak(app.learner) : 0);

  function go(p: Page, lessonId?: string) {
    homeworkStart = p === 'homework' ? (lessonId ?? null) : null;
    mediaFocus = p === 'media' && lessonId === 'canada' ? 'canada' : null;
    page = p;
    document.querySelector('main')?.scrollTo({ top: 0 });
  }

  onMount(() => {
    init();
    const onHide = () => flush();
    window.addEventListener('beforeunload', onHide);
    return () => window.removeEventListener('beforeunload', onHide);
  });
</script>

<div class="shell">
  <aside class="side">
    <div class="brand">
      <span class="name">Chaque Jour</span>
      <span class="tag">a French class, every day</span>
    </div>
    <nav aria-label="Main">
      {#each NAV as item}
        <button
          class="nav"
          class:active={page === item.id || (item.id === 'today' && page === 'class')}
          aria-current={page === item.id ? 'page' : undefined}
          onclick={() => go(item.id)}
        >
          <span class="fr-label">{item.fr}</span>
          <span class="en">{item.en}</span>
          {#if item.id === 'homework' && due > 0}<span class="badge" aria-label="{due} due">{due}</span>{/if}
        </button>
      {/each}
    </nav>
    <div class="foot">
      {#if app.saveError}<p class="error">{app.saveError}</p>{/if}
      {#if days > 0}
        <p class="streak"><strong>{days}</strong> {days === 1 ? 'jour' : 'jours'} de suite</p>
      {/if}
    </div>
  </aside>

  <main>
    {#if !app.ready}
      <p class="loading">Ouverture de la classe…</p>
    {:else if page === 'today'}
      <Today onStart={() => go('class')} onGo={(p, id) => go(p, id)} />
    {:else if page === 'class'}
      <ClassFlow onExit={(to) => (to ? go(to.page, to.lessonId) : go('today'))} />
    {:else if page === 'textbook'}
      <Textbook />
    {:else if page === 'canada'}
      <CanadaPage onMedia={() => go('media', 'canada')} />
    {:else if page === 'media'}
      <MediaPage focus={mediaFocus} />
    {:else if page === 'homework'}
      <Homework start={homeworkStart} />
    {:else if page === 'course'}
      <Course />
    {:else if page === 'mistakes'}
      <Mistakes />
    {:else if page === 'settings'}
      <Settings />
    {/if}
  </main>
</div>

<style>
  .shell {
    display: grid;
    grid-template-columns: 15rem minmax(0, 1fr);
    height: 100%;
  }
  .side {
    background: #0b100e;
    border-right: 1px solid var(--edge);
    padding: 1.8rem 1rem 1.4rem;
    display: flex;
    flex-direction: column;
    gap: 2rem;
  }
  .brand {
    padding: 0 0.7rem;
  }
  .name {
    display: block;
    font-family: var(--serif);
    font-style: italic;
    font-size: var(--t-2xl);
    color: var(--chalk);
    line-height: 1.1;
  }
  .tag {
    font-size: var(--t-xs);
    color: var(--dim);
  }
  nav {
    display: grid;
    gap: 0.15rem;
  }
  .nav {
    position: relative;
    text-align: left;
    background: none;
    border: none;
    color: var(--chalk-2);
    padding: 0.55rem 0.7rem;
    border-radius: 10px;
    display: grid;
    border-left: 3px solid transparent;
    min-height: 44px;
  }
  .nav:hover {
    background: rgba(255, 255, 255, 0.04);
    color: var(--chalk);
  }
  .nav.active {
    background: rgba(242, 220, 122, 0.07);
    border-left-color: var(--action);
    color: var(--chalk);
  }
  .fr-label {
    font-family: var(--serif);
    font-size: var(--t-l);
  }
  .en {
    font-size: var(--t-xs);
    color: var(--dim);
  }
  .badge {
    position: absolute;
    right: 0.7rem;
    top: 50%;
    transform: translateY(-50%);
    background: var(--pen);
    color: #2a0d13;
    font-weight: 700;
    font-size: var(--t-xs);
    min-width: 1.4rem;
    height: 1.4rem;
    border-radius: 999px;
    display: grid;
    place-items: center;
    padding: 0 0.35rem;
  }
  .foot {
    margin-top: auto;
    padding: 0 0.7rem;
  }
  .streak {
    font-family: var(--serif);
    color: var(--chalk-2);
    margin: 0;
  }
  .streak strong {
    color: var(--action);
    font-size: var(--t-xl);
  }
  .error {
    background: var(--pen-soft);
    color: var(--pen);
    font-size: var(--t-s);
    padding: 0.6rem;
    border-radius: 8px;
  }
  main {
    overflow-y: auto;
    padding: 2rem clamp(1rem, 3vw, 2.8rem) 4rem;
  }
  .loading {
    font-family: var(--serif);
    font-style: italic;
    color: var(--dim);
  }
  @media (max-width: 760px) {
    .shell {
      grid-template-columns: 1fr;
      grid-template-rows: auto 1fr;
    }
    .side {
      flex-direction: row;
      align-items: center;
      padding: 0.6rem;
      gap: 0.8rem;
      overflow-x: auto;
      border-right: none;
      border-bottom: 1px solid var(--edge);
    }
    nav {
      display: flex;
      gap: 0.2rem;
    }
    .nav {
      flex: none;
      white-space: nowrap;
      min-height: 40px;
      padding: 0.35rem 0.7rem;
      border-left: none;
      border-bottom: 2px solid transparent;
      border-radius: 8px;
    }
    .nav.active {
      border-bottom-color: var(--action);
    }
    .fr-label {
      font-size: var(--t-m);
    }
    .brand {
      flex: none;
      padding: 0 0.3rem;
    }
    .name {
      font-size: var(--t-l);
      white-space: nowrap;
    }
    .badge {
      position: static;
      transform: none;
      display: inline-grid;
      margin-left: 0.3rem;
    }
    .tag,
    .en,
    .foot {
      display: none;
    }
  }
</style>
