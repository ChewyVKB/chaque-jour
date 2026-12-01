# Contributing

Thanks for helping. The most valuable contributions are **lessons** and **corrections to French**. Neither needs any coding.

## Writing or fixing a lesson

Each unit is one JSON file in `content/<level>/unit-XX.json`. The format is documented in [`src/lib/content/types.ts`](src/lib/content/types.ts). A lesson has:

- `goals`: what the learner will be able to do
- `explanation`: blocks of text (`p`, `h`, `tip`, `qc` for Québec notes, `examples`, `table`). Text supports `**bold**` and `*italic*`.
- `vocab`: words. Nouns include their article (`"le livre"`) and `gender`. Each word makes two review cards (French→English and English→French); set `"directions": "en2fr"` to make only one.
- `sentences`: English → French translation cards. Put other correct translations in `alt`.
- `exercises`: `mcq`, `fill` (use `___` for the blank; these also become review cards), and `translate`.
- `reading`: the lesson's textbook chapter. Paragraphs are narration with French written as `{français|English}`; early chapters are mostly English, later ones mostly French. It also holds the homework: `questions` and a `writing` task with a `checklist` and a `model` answer that meets it.

Rules:

1. **Ids never change.** A learner's memory of a card is stored by its id. Fix a typo in `fr`, but keep the `id`.
2. **List every correct answer.** If a sentence can be translated several natural ways, add them to `alt`. Learners get frustrated when a correct answer is marked wrong.
3. **No ambiguous prompts.** Two cards can't share the same English prompt with different French answers. Add a clarifier, e.g. `"hi (Québec, casual)"`.
4. **Write original content.** Don't copy from textbooks or other apps.
5. Run `npm test` before opening a pull request. It checks ids, answers and prompts.

## Writing a Canada chapter

Canada chapters live in `content/canada/track-N.json`. Each has `paragraphs` (English with French terms as `{français|English}`), a short `quiz`, three `facts` that become review cards, and `sources` (https links). Keep facts checkable against *Discover Canada* or another reliable source, stay neutral on contested political questions, and update the track's `asOf` date when you change anything time-sensitive, like who holds an office.

## Code

- `src/lib/engine/`: answer checking, scheduling and learner state, all plain TypeScript with unit tests
- `src/lib/ui/`: Svelte components
- `src-tauri/`: the Rust backend (saving progress, Piper speech)

Keep the app usable offline and without AI. AI features must be optional.
