// Thin layer over where the app runs:
// - Desktop (Tauri): progress in a JSON file, audio from Piper.
// - Browser (`npm run dev`): localStorage and the browser's own speech.

import { invoke } from '@tauri-apps/api/core';

export const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

const LS_KEY = 'chaque-jour-state';

// ---------- Progress ----------

export async function loadStateJson(): Promise<string | null> {
  if (isTauri) return invoke<string | null>('load_state');
  try {
    return localStorage.getItem(LS_KEY);
  } catch {
    return null;
  }
}

export async function saveStateJson(json: string, day: string): Promise<void> {
  if (isTauri) return invoke('save_state', { json, day });
  try {
    localStorage.setItem(LS_KEY, json);
  } catch (e) {
    throw new Error(`browser storage is unavailable (${e})`);
  }
}

export async function dataLocation(): Promise<string> {
  if (isTauri) return invoke<string>('data_location');
  return "this browser's storage";
}

// ---------- Speech ----------

export interface AudioStatus {
  available: boolean;
  piper: string | null;
  voice: string | null;
  voices_dir: string;
  message: string;
}

export async function audioStatus(voice: string): Promise<AudioStatus> {
  if (isTauri) return invoke<AudioStatus>('audio_status', { voice });
  const browser = typeof speechSynthesis !== 'undefined';
  return {
    available: browser,
    piper: null,
    voice: null,
    voices_dir: '',
    message: browser ? "Audio ready (your browser's French voice)." : "This browser can't play speech.",
  };
}

export async function synthesize(text: string, voice: string, slow: boolean): Promise<ArrayBuffer> {
  return invoke<ArrayBuffer>('speak', { text, voice, slow });
}

// ---------- Links ----------

/** In the desktop app, open web links in the system browser instead of the app window. */
export function openExternal(e: MouseEvent, url: string) {
  if (!isTauri) return;
  e.preventDefault();
  invoke('open_url', { url }).catch((err) => console.warn('could not open link', err));
}
