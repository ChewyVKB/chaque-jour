# Roadmap

The goal: take an English speaker from zero to **B2 / NCLC 7 in reading, writing, listening and speaking**, the level for Canada's French-language Express Entry category. The plan assumes about an hour a day for two years, which works out to roughly the 600–750 hours the U.S. Foreign Service Institute estimates for French.

## The daily class (about 60 minutes)

| Part | What happens | Status |
|---|---|---|
| Révision | Spaced-repetition reviews, including your mistakes | ✅ |
| Lecture | Today's textbook chapter, French woven into a story | ✅ |
| Leçon | New grammar and vocabulary, with audio | ✅ |
| Pratique | Multiple choice, fill-in-the-blank, translation | ✅ |
| Mémorisation | Lock in the new cards | ✅ |
| Dictée | Listen and type what you hear | Phase 2 |
| Conversation | Spoken roleplay with a local AI tutor | Phase 3 |
| Le Canada | A chapter of Canadian history and culture, a quiz, three facts | ✅ |
| Devoirs | Homework on the chapter: questions and writing | ✅ |
| Écoute | Listen to the chapter read aloud | Phase 2 |

## Phase 1 — The core class ✅

- [x] Tauri 2 + Svelte desktop app (Linux first: .deb and AppImage)
- [x] FSRS spaced repetition with in-session relearning
- [x] Answer checking that explains accents, gender, articles and typos
- [x] Copy-the-correction step for wrong answers
- [x] Offline French audio with Piper
- [x] Attendance register, streak, totals
- [x] Mistake log and mistake practice
- [x] Le manuel: 12 story chapters that move from 14% to ~70% French, with click-to-hear glosses
- [x] Homework: comprehension questions and writing with a checklist and model answer
- [x] Dark chalkboard design
- [x] Le Canada, track 1: 12 chapters on geography, Indigenous peoples, New France, the Conquest and Loyalists, Confederation, government, official languages, Québec, rights, reconciliation, the world wars and everyday customs
- [x] A1 Units 1–4: greetings, être, gender and articles, numbers, avoir, -er verbs, negation, questions, places, days, dates, time, aller
- [x] Content validation tests (unique ids, valid answers, no ambiguous prompts)

## Phase 2 — Listening and speaking

- [ ] Dictée: hear a sentence, type it
- [ ] Listening cards: hear French, type the meaning
- [ ] Microphone input with whisper.cpp (runs on the CPU, offline)
- [ ] Pronunciation check: does Whisper understand you?
- [ ] Minimal-pair drills (tu/tout, u/ou, nasal vowels)
- [x] A1 Units 5–8: food and ordering, Québec meal names, family and possessives, describing people, colours and winter clothes, apartments, faire, weather, the passé composé with avoir and être
- [x] Textbook chapters 13–24: a second trip to Gatineau for the holidays, mostly in French
- [x] La médiathèque: 28 curated podcasts, videos, songs and films, tagged by level, accent and speed, with a daily pick and a listening log
- [ ] Play the médiathèque's podcasts inside the app, so there's no browser to get distracted in

## Phase 3 — AI tutor (local, via Ollama)

- [ ] Ollama connection setting (default model: Mistral Small 3.2 24B on a 16 GB GPU)
- [ ] Spoken roleplay conversations tied to each unit
- [ ] Tutor corrections saved into your mistake log
- [ ] Writing practice graded on a TEF Canada–style rubric
- [ ] Graded readings generated from words you know
- [ ] The app works fully without AI; the tutor is optional

## Phase 4 — Story and Québec

- [ ] Continue the textbook story through A2 (apartment hunting, an IT job interview, a hockey game)
- [ ] B1–B2 readings from public-domain French and Québécois literature (Louis Hémon's *Maria Chapdelaine*, Maupassant's short stories)
- [ ] Chapter-end conversation challenges
- [ ] Québécois listening track: accent, everyday vocabulary, joual you'll hear

## Le Canada — next tracks

- [ ] Track 2: the provinces and territories, one by one
- [ ] Track 3: arts, sports, science and the economy
- [ ] Later tracks written mostly in French, at B1–B2 level
- [ ] Citizenship-test practice mode drawing on all Canada fact cards

## Phase 5 — Measuring progress and public release

- [ ] Monthly four-skill mock tests with an estimated NCLC level (an estimate, not an official score)
- [ ] Weekly report card
- [ ] Windows and macOS builds
- [ ] Contributor guide for writing lessons, translations of the interface

## Content plan

A1 (Units 1–12) → A2 (13–24) → B1 (25–36) → B2 (37–48), with roughly 3 lessons per unit and 1 lesson per class day.
