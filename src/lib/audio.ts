import { isTauri, synthesize } from './platform';

const urls = new Map<string, string>();
let current: HTMLAudioElement | null = null;

function browserSpeak(text: string, slow: boolean): boolean {
  if (typeof speechSynthesis === 'undefined') return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = speechSynthesis.getVoices();
  u.voice =
    voices.find((v) => v.lang === 'fr-FR') ?? voices.find((v) => v.lang === 'fr-CA') ?? voices.find((v) => v.lang.startsWith('fr')) ?? null;
  u.lang = u.voice?.lang ?? 'fr-FR';
  u.rate = slow ? 0.7 : 0.95;
  speechSynthesis.speak(u);
  return true;
}

/** Speak French text. Returns false if audio isn't available. */
export async function speak(text: string, voice: string, slow = false): Promise<boolean> {
  const clean = text.replace(/___/g, '…').trim();
  if (!clean) return false;
  current?.pause();

  if (!isTauri) return browserSpeak(clean, slow);

  try {
    const key = `${voice}|${slow}|${clean}`;
    let url = urls.get(key);
    if (!url) {
      const bytes = await synthesize(clean, voice, slow);
      url = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
      urls.set(key, url);
    }
    current = new Audio(url);
    await current.play();
    return true;
  } catch (e) {
    console.warn('speech failed', e);
    return false;
  }
}
