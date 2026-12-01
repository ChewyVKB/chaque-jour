// App-wide reactive state: the learner's save file, the course index and audio status.

import { canadaChapters, units } from './content';
import { buildIndex } from './engine/items';
import { dateKey, migrate, newLearnerState, type LearnerState } from './engine/learner';
import { audioStatus, loadStateJson, saveStateJson, type AudioStatus } from './platform';

export const index = buildIndex(units, canadaChapters);

export const app = $state({
  ready: false,
  learner: newLearnerState() as LearnerState,
  audio: null as AudioStatus | null,
  saveError: '' as string,
});

export async function init() {
  try {
    const json = await loadStateJson();
    app.learner = json ? migrate(JSON.parse(json)) : newLearnerState();
  } catch (e) {
    app.saveError = `Couldn't read your progress: ${e}`;
  }
  await refreshAudio();
  app.ready = true;
}

export async function refreshAudio() {
  try {
    app.audio = await audioStatus(app.learner.settings.voice);
  } catch (e) {
    app.audio = { available: false, piper: null, voice: null, voices_dir: '', message: String(e) };
  }
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;

/** Save soon (debounced). Call after every change. */
export function save() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 400);
}

export async function flush() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = null;
  try {
    await saveStateJson(JSON.stringify($state.snapshot(app.learner)), dateKey());
    app.saveError = '';
  } catch (e) {
    app.saveError = `Couldn't save your progress: ${e}`;
  }
}
