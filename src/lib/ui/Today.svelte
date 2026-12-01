<script lang="ts">
  import { itemsForLesson } from '../engine/items';
  import { dateKey, dueItems, nextCanada, nextLesson, pendingHomework, streak, totals, unstartedItems } from '../engine/learner';
  import { media } from '../content';
  import { minutesOn, todaysPick, totalListening } from '../engine/media';
  import { app, index } from '../store.svelte';
  import { frenchDate, plural } from '../text';
  import Tally from './Tally.svelte';

  type Go = 'homework' | 'textbook' | 'mistakes' | 'course' | 'media';
  let { onStart, onGo }: { onStart: () => void; onGo: (page: Go, lessonId?: string) => void } = $props();

  // The full course plan: 4 levels × 12 units × 3 lessons.
  const PLANNED_LESSONS = 144;
  const LEVELS = ['A1', 'A2', 'B1', 'B2'];

  const now = new Date();
  const learner = $derived(app.learner);
  const due = $derived(dueItems(learner, index, now).slice(0, learner.settings.maxReviewsPerClass));
  const upcoming = $derived(nextLesson(learner, index));
  const canada = $derived(nextCanada(learner, index));
  const leftovers = $derived(unstartedItems(learner, index));
  const newItems = $derived(upcoming ? itemsForLesson(upcoming.unit, upcoming.lesson).length : leftovers.length);
  const doneToday = $derived(!!learner.days[dateKey(now)]?.classCompleted);
  const days = $derived(streak(learner, now));
  const t = $derived(totals(learner));
  const homework = $derived(pendingHomework(learner, index));
  const nothingToDo = $derived(!due.length && !upcoming && !leftovers.length && !canada);
  const lessonsDone = $derived(learner.completedLessons.length);
  const progress = $derived(Math.min(1, lessonsDone / PLANNED_LESSONS));
  const listenPick = $derived(todaysPick(media.items, learner, now));
  const listened = $derived(minutesOn(learner, dateKey(now)));
  const listenGoal = $derived(learner.settings.listenGoal);

  const estimate = $derived(
    Math.max(
      5,
      Math.round(
        due.length * 0.25 + (upcoming ? 12 + upcoming.lesson.exercises.length * 0.5 : 0) + newItems * 0.6 + (canada ? 7 : 0),
      ),
    ),
  );

  const greeting = now.getHours() >= 18 ? 'Bonsoir' : 'Bonjour';

  // Attendance register: the last 12 weeks, one column per week, Monday at the top.
  const weeks = $derived.by(() => {
    const start = new Date(now);
    start.setDate(start.getDate() - 7 * 11 - ((start.getDay() + 6) % 7));
    const created = dateKey(new Date(learner.createdAt));
    const out: { key: string; state: string; today: boolean }[][] = [];
    for (let w = 0; w < 12; w++) {
      const col = [];
      for (let d = 0; d < 7; d++) {
        const day = new Date(start);
        day.setDate(start.getDate() + w * 7 + d);
        const key = dateKey(day);
        const rec = learner.days[key];
        const today = key === dateKey(now);
        let state = 'blank';
        if (rec?.classCompleted) state = 'done';
        else if (rec && rec.minutes > 0) state = 'partial';
        else if (!today && day < now && key >= created) state = 'absent';
        col.push({ key, state, today });
      }
      out.push(col);
    }
    return out;
  });
</script>

<div class="today">
  <header class="hero board">
    <div class="when">
      <h1 class="date">{frenchDate(now)}</h1>
      <svg class="chalk-line" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
        <path d="M2 8 C 60 3, 120 10, 180 6 S 270 4, 298 7" />
      </svg>
      <p class="hello">{greeting}{learner.settings.learnerName ? `, ${learner.settings.learnerName}` : ''}.</p>
    </div>

    <div class="path" aria-label="Your path to B2">
      <p class="path-title">Chemin vers B2</p>
      <div class="track">
        {#each LEVELS as lvl, i}
          {@const fill = Math.max(0, Math.min(1, progress * 4 - i))}
          <div class="seg">
            <div class="seg-bar"><span style="width: {fill * 100}%"></span></div>
            <span class="seg-label" class:current={fill > 0 && fill < 1 || (i === 0 && progress === 0)}>{lvl}</span>
          </div>
        {/each}
        <span class="goal">NCLC 7</span>
      </div>
      <p class="path-note">
        {lessonsDone === 0 ? 'Lesson 1 is waiting for you.' : `${plural(lessonsDone, 'lesson')} done of ${PLANNED_LESSONS}.`}
        Two years of daily classes gets you there.
      </p>
    </div>
  </header>

  <div class="grid">
    <section class="board card class-card" aria-labelledby="class-h">
      {#if doneToday}
        <h2 id="class-h">Today's class is done</h2>
        <p class="lead">Bien joué. Tomorrow's reviews are already scheduled.</p>
        {#if upcoming}
          <div class="next-up">
            <p class="next-label">Next class</p>
            {#if upcoming.lesson.reading}<p><span class="slot">Lecture</span> <span class="fr">{upcoming.lesson.reading.title}</span></p>{/if}
            <p><span class="slot">Leçon</span> <span class="fr">{upcoming.lesson.title}</span></p>
            {#if canada}<p><span class="slot">Canada</span> {canada.title}</p>{/if}
          </div>
        {/if}
        <div class="buttons">
          {#if due.length || upcoming || canada}
            <button class="btn quiet" onclick={onStart}>
              {due.length ? `Do ${plural(due.length, 'more review')}` : "Take tomorrow's lesson early"}
            </button>
          {/if}
          {#if learner.mistakes.length}
            <button class="btn quiet" onclick={() => onGo('mistakes')}>Practice my mistakes</button>
          {/if}
        </div>
      {:else if nothingToDo}
        <h2 id="class-h">Nothing scheduled today</h2>
        <p class="lead">You've finished every lesson available so far and no reviews are due. New units are on the way.</p>
      {:else}
        <h2 id="class-h">Today's class</h2>
        <p class="lead">About {estimate} minutes</p>
        <ol class="schedule">
          {#if due.length}
            <li><span class="slot">Révision</span><span>{plural(due.length, 'card')} to review</span></li>
          {/if}
          {#if upcoming?.lesson.reading}
            <li><span class="slot">Lecture</span><span><span class="fr">{upcoming.lesson.reading.title}</span></span></li>
          {/if}
          {#if upcoming}
            <li><span class="slot">Leçon</span><span><span class="fr">{upcoming.lesson.title}</span><span class="dim block">{upcoming.lesson.titleEn}</span></span></li>
            <li><span class="slot">Pratique</span><span>{plural(upcoming.lesson.exercises.length, 'exercise')}</span></li>
          {/if}
          {#if newItems}
            <li><span class="slot">Mémorisation</span><span>{plural(newItems, 'new card')}</span></li>
          {/if}
          {#if canada}
            <li><span class="slot">Le Canada</span><span>{canada.title}<span class="dim block">{canada.topic}</span></span></li>
          {/if}
        </ol>
        <button class="btn big" onclick={onStart}>Start today's class</button>
      {/if}
    </section>

    <div class="side">
      <section class="board card hw" class:due={homework.length > 0} aria-labelledby="hw-h">
        <h2 id="hw-h">Devoirs</h2>
        {#if homework.length}
          {@const first = homework[0]}
          <p class="lead">
            <span class="fr">{first.lesson.reading?.title}</span>: questions and a short writing task.
            {#if homework.length > 1}Plus {plural(homework.length - 1, 'more')}.{/if}
          </p>
          <button class="btn" onclick={() => onGo('homework', first.lesson.id)}>Do my homework</button>
        {:else}
          <p class="lead">Nothing due. Each class gives you homework on its chapter.</p>
        {/if}
      </section>

      <section class="board card listen" class:met={listened >= listenGoal && listenGoal > 0} aria-labelledby="listen-h">
        <h2 id="listen-h">Écoute</h2>
        <div class="listen-count">
          <Tally minutes={listened} goal={listenGoal} label="{listened} of {listenGoal} minutes listened today" />
          <span class="lead">{listened >= listenGoal && listenGoal > 0 ? `${listened} min today. Goal met.` : `${listened} of ${listenGoal} min today`}</span>
        </div>
        {#if listenPick}
          <p class="lead">Today's pick: <span class:fr={listenPick.titleFr} class:pick-name={!listenPick.titleFr}>{listenPick.title}</span>, {listenPick.creator}.</p>
        {/if}
        <button class="btn quiet" onclick={() => onGo('media')}>Open la médiathèque</button>
      </section>

      <section class="board card" aria-labelledby="att-h">
        <h2 id="att-h">Présence</h2>
        <p class="streak">
          {#if days > 0}<strong>{days}</strong> {days === 1 ? 'day' : 'days'} in a row{:else}Today starts your streak.{/if}
        </p>
        <div class="register" role="img" aria-label="Attendance for the last 12 weeks">
          {#each weeks as col}
            <div class="col">
              {#each col as d}<span class="cell {d.state}" class:today={d.today} title={d.key}></span>{/each}
            </div>
          {/each}
        </div>
        <p class="legend">
          <span><span class="cell done"></span> attended</span>
          <span><span class="cell partial"></span> started</span>
          <span><span class="cell absent"></span> missed</span>
        </p>
      </section>
    </div>
  </div>

  <dl class="totals">
    <div><dt>Classes attended</dt><dd>{t.classes}</dd></div>
    <div><dt>Hours in class</dt><dd>{(t.minutes / 60).toFixed(1)}</dd></div>
    <div><dt>Hours listening</dt><dd>{(totalListening(learner) / 60).toFixed(1)}</dd></div>
    <div><dt>Cards learned</dt><dd>{t.learned}</dd></div>
    <div><dt>Chapters read</dt><dd>{learner.readChapters.length}</dd></div>
    <div><dt>Canada chapters</dt><dd>{learner.canadaRead.length}</dd></div>
    <div><dt>Accuracy</dt><dd>{t.answers ? Math.round((100 * t.correct) / t.answers) : 0}%</dd></div>
  </dl>
</div>

<style>
  .today {
    max-width: 68rem;
  }
  .hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
    gap: 2rem;
    align-items: center;
    padding: 2rem 2.4rem;
    margin-bottom: 1.2rem;
  }
  .date {
    font-size: clamp(2.2rem, 4.5vw, var(--t-4xl));
    font-weight: 400;
    font-style: italic;
    line-height: 1.05;
  }
  .date::first-letter {
    text-transform: uppercase;
  }
  .chalk-line {
    display: block;
    width: min(100%, 22rem);
    height: 12px;
    margin: 0.4rem 0 0.6rem;
  }
  .chalk-line path {
    fill: none;
    stroke: var(--action);
    stroke-width: 3;
    stroke-linecap: round;
    opacity: 0.85;
  }
  .hello {
    font-family: var(--serif);
    font-size: var(--t-xl);
    color: var(--chalk-2);
    margin: 0;
  }
  .path-title {
    font-family: var(--serif);
    font-size: var(--t-l);
    margin-bottom: 0.8rem;
  }
  .track {
    display: flex;
    align-items: flex-start;
    gap: 6px;
  }
  .seg {
    flex: 1;
    display: grid;
    gap: 0.4rem;
  }
  .seg-bar {
    height: 10px;
    border-radius: 10px;
    background: var(--well);
    border: 1px solid var(--edge);
    overflow: hidden;
  }
  .seg-bar span {
    display: block;
    height: 100%;
    background: var(--action);
    border-radius: 10px;
    min-width: 0;
  }
  .seg-label {
    font-size: var(--t-s);
    color: var(--dim);
    font-weight: 700;
  }
  .seg-label.current {
    color: var(--action);
  }
  .goal {
    font-size: var(--t-xs);
    color: var(--good);
    border: 1px solid rgba(143, 224, 179, 0.4);
    border-radius: 999px;
    padding: 0 0.5rem;
    white-space: nowrap;
    margin-top: -4px;
  }
  .path-note {
    color: var(--dim);
    font-size: var(--t-s);
    margin: 0.8rem 0 0;
  }
  .grid {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
    gap: 1.2rem;
  }
  .side {
    display: grid;
    gap: 1.2rem;
    align-content: start;
  }
  .card {
    padding: 1.5rem 1.7rem;
  }
  .class-card {
    border-color: rgba(242, 220, 122, 0.35);
  }
  h2 {
    font-size: var(--t-xl);
    margin-bottom: 0.25rem;
  }
  .lead {
    color: var(--dim);
  }
  .dim {
    color: var(--dim);
    font-size: var(--t-s);
  }
  .block {
    display: block;
  }
  .next-up {
    margin: 1.2rem 0 0.4rem;
    padding: 0.9rem 1.1rem;
    border-radius: 12px;
    background: var(--well);
    border: 1px solid var(--edge);
  }
  .next-up p {
    margin: 0.15rem 0;
  }
  .next-label {
    color: var(--dim);
    font-size: var(--t-s);
  }
  .next-up .slot {
    display: inline-block;
    width: 5.5rem;
  }
  .schedule {
    list-style: none;
    padding: 0;
    margin: 1rem 0 1.5rem;
    counter-reset: slot;
  }
  .schedule li {
    display: grid;
    grid-template-columns: 9rem minmax(0, 1fr);
    gap: 0.5rem;
    padding: 0.65rem 0;
    border-top: 1px dashed var(--edge);
    align-items: baseline;
  }
  .slot {
    font-family: var(--serif);
    font-weight: 600;
    color: var(--chalk);
  }
  .btn.big {
    font-size: var(--t-l);
    padding: 0.85rem 1.9rem;
  }
  .buttons {
    display: flex;
    gap: 0.8rem;
    flex-wrap: wrap;
    margin-top: 1rem;
  }
  .listen.met {
    border-color: rgba(143, 224, 179, 0.4);
  }
  .listen-count {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem 0.9rem;
    margin: 0.4rem 0 0.2rem;
  }
  .listen-count .lead {
    margin: 0;
  }
  .pick-name {
    color: var(--chalk);
  }
  .hw.due {
    border-color: rgba(255, 146, 165, 0.4);
  }
  .streak {
    font-size: var(--t-l);
    color: var(--chalk-2);
  }
  .streak strong {
    font-family: var(--serif);
    font-size: var(--t-2xl);
    color: var(--action);
  }
  .register {
    display: flex;
    gap: 4px;
    margin: 0.5rem 0;
  }
  .col {
    display: grid;
    gap: 4px;
  }
  .cell {
    display: inline-block;
    width: 14px;
    height: 14px;
    border-radius: 4px;
    background: var(--well);
    vertical-align: middle;
  }
  .cell.done {
    background: var(--action);
  }
  .cell.partial {
    background: rgba(242, 220, 122, 0.35);
  }
  .cell.absent {
    background: rgba(255, 146, 165, 0.28);
  }
  .cell.today {
    outline: 2px solid var(--chalk);
    outline-offset: 1px;
  }
  .legend {
    font-size: var(--t-xs);
    color: var(--dim);
    display: flex;
    gap: 1rem;
    flex-wrap: wrap;
    margin: 0;
  }
  .legend .cell {
    width: 10px;
    height: 10px;
    margin-right: 0.2rem;
  }
  .totals {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
    gap: 0.8rem;
    margin: 1.2rem 0 0;
  }
  .totals div {
    border: 1px solid var(--edge);
    border-radius: 12px;
    padding: 0.8rem 1rem;
  }
  .totals dt {
    font-size: var(--t-xs);
    color: var(--dim);
  }
  .totals dd {
    margin: 0;
    font-family: var(--serif);
    font-size: var(--t-xl);
  }
  @media (max-width: 920px) {
    .hero,
    .grid {
      grid-template-columns: 1fr;
    }
  }
</style>
