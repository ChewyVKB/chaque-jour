# Chaque Jour

**A French class on your desktop, every day.** *Chaque jour* means "every day".

Chaque Jour is a free, open-source app that teaches French the way a good teacher would. Each day you get a structured class: review what's fading from memory, learn a new lesson, practice it, then lock it in. It runs offline on your own computer, and nothing you do leaves your machine.

It's built for one clear goal: get an English speaker from zero to **B2 / NCLC 7 in all four skills**, the level Canada's French-language immigration programs ask for. It also teaches the Québécois French you'll actually hear in Gatineau, Montréal and Ottawa.

## What makes it different

- **A textbook that tells a story.** Each lesson starts with a chapter of *Le manuel*: one continuing story about a week in Gatineau–Ottawa. Chapter 1 is English with French dialogue woven in; each chapter shifts more into French. Click any French line to hear it and see its meaning. You meet every word in context before you drill it.
- **Le Canada.** Each class ends with a short chapter on Canada's history, government, two languages and everyday customs, following *Discover Canada*, the official citizenship study guide. A quick quiz follows, and three key facts join your reviews.
- **La médiathèque.** A curated list of 28 podcasts, videos, songs and films to train your ear, each tagged by level, accent (Québec, Ontario or France) and speed. Every day it suggests one that fits your level (Fridays are for a song), and you log your minutes toward a daily listening goal, counted in chalk tallies.
- **Homework.** Each class assigns homework on its chapter: comprehension questions plus a short writing task with a live checklist and a model answer. It's due at your next class.
- **A real course, in order.** CEFR-aligned units with real grammar explanations, from A1 up to B2. It's not random gamified drills.
- **You type the answers.** Recalling French yourself builds far stronger memory than tapping tiles. An accent bar handles é, è, ç and œ on a US keyboard.
- **Corrections that explain.** The checker tells you *why* an answer was wrong: missing accent, wrong gender, forgotten article, small typo. When you miss one, you copy the correction once before moving on, just like in class.
- **Spaced repetition on everything.** FSRS (the current best scheduling algorithm) schedules vocabulary, sentences *and* grammar drills, so you review each card right before you'd forget it.
- **Your mistakes become your homework.** Every error is logged, missed cards come back sooner, and you can drill your recent mistakes at any time.
- **Québec built in.** Notes on what Quebecers actually say (*char*, *fin de semaine*, *bienvenue*, *Tu parles-tu français ?*) appear right next to standard French.
- **Attendance, honestly.** A school-style attendance register shows the days you showed up and the days you didn't.
- **Offline voice.** French audio comes from [Piper](https://github.com/OHF-Voice/piper1-gpl), a text-to-speech engine that runs on your own machine.

## Status

Phase 1 of the [roadmap](ROADMAP.md) is done: the daily class, the textbook and homework, the Canada history and culture track (12 chapters), the médiathèque (28 curated podcasts, videos, songs and films with a listening log), spaced repetition, typed drills, audio, and A1 Units 1–8 (24 lessons and 24 textbook chapters, ~340 words, ~140 sentences, ~215 exercises). Next up are speaking practice and dictation, then a local AI conversation tutor.

## Install (Ubuntu / Debian)

Download the `.deb` from Releases, then:

```bash
sudo apt install ./chaque-jour_0.1.0_amd64.deb
```

Then set up the French voice (one time):

```bash
./scripts/setup-voice.sh
```

This installs Piper with `pipx` and downloads the `fr_FR-siwis-medium` voice (about 60 MB) into `~/.local/share/org.chaquejour.app/voices`.

## Build from source

You need Node 20+, Rust, and Tauri's Linux dependencies:

```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh   # if you don't have Rust

git clone https://github.com/ChewyVKB/chaque-jour.git
cd chaque-jour
npm install
npm run tauri dev       # run it
npm run tauri build     # make .deb and AppImage in src-tauri/target/release/bundle/
npm test                # engine and course-content checks
```

To work on the interface only, `npm run dev` opens it in a browser. In that mode progress is kept in localStorage and audio uses the browser's built-in speech.

## Your data

Progress is saved after every answer to `~/.local/share/org.chaquejour.app/state.json`, with a daily backup in `backups/` (the last 30 days are kept). It's plain JSON, so you can read it, back it up or move it.

## Contributing

Lessons are plain JSON in [`content/`](content/). You can write a lesson without touching any code. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

- Code: [MIT](LICENSE)
- Course content in `content/`: [CC BY-SA 4.0](content/LICENSE)
