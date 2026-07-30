# Content Pipeline v2 — Combine Games, Drive Import, Regenerate

Three upgrades to how games get made. Milestones: Combine Games in **M3**, Drive picker in
**M4**, regenerate as a stretch ([ROADMAP.md](ROADMAP.md)).

## 1. Combine Games (laundry-list idea 8) — M3, the cheapest big win

**Goal in Amanda's terms:** "I have three separate games for three units of vocab. Before the
test, I combine them into one cumulative review game — without re-uploading a single file."

### Design: copy, don't reference

The combined game receives **independent copies** of every question and concept from the source
games. Editing the review game never mutates the originals (and vice versa); deleting an original
later can't hollow out the review. Provenance is kept for display only:

```sql
alter table games add column combined_from uuid[];  -- source game ids, display-only
```

Implementation: a single `combine_games(game_ids uuid[], title text)` — as a db.ts function or a
SECURITY DEFINER RPC for atomicity (RPC preferred; ownership-check every source id). Copies
questions (+ `concept_tag`s, concepts) into a new game (`status='ready'`), links existing
`source_documents` rows to the new game so provenance survives, and returns the new id — landing
the teacher in the normal editor.

**Dedupe option:** a checkbox ("skip questions with identical text"), default **on** — units
often share warm-up questions, and duplicates in a review game are noise. Exact-text match only;
anything fuzzier is over-engineering.

### UI

On `/dashboard/games`: multi-select checkboxes (or a "Combine…" action) → modal: chosen games
listed with question counts, title field pre-filled ("Units 1–3 Review"), dedupe checkbox →
Create → editor. The currently dead ⋯ menu ([DB_AUDIT.md](DB_AUDIT.md) F9) gets "Add to
combine" as one of its actions.

Effort: **0.5–1 day.** No dependencies. Do it in M3 as a visible morale win.

## 2. Google Drive picker — ✅ shipped (pulled forward from M4)

Amanda's longest-standing upload request: browse Drive instead of downloading files to the
desktop first. Version B shipped this (unmerged PR #2, behavior recovered from the bundle):
Google Picker API + popup OAuth (no redirect URIs), Docs/Slides/Sheets auto-converted on
download, alongside the existing drag-drop/browse/paste paths.

As built:
- `src/lib/google-drive.ts` (token + picker + download), `src/components/drive-import-button.tsx`,
  ambient types in `src/types/google-api.d.ts`. Wired into the wizard's drop zone beside "Browse
  files". No new npm dependency; `src/lib/file-parsers.ts` is untouched.
- Scope is `drive.file` — picker-mediated access to the chosen file only. The salvage bundle used
  `drive.readonly`, which is a *restricted* scope requiring a paid annual CASA assessment; that
  was **not** ported. IT story stays "no Drive access beyond the file you pick."
- Login is unchanged. Consent happens at picker time via a Google Identity Services popup token,
  held in memory only, so no `provider_token` plumbing or refresh-token store was needed.
- Google-native files are exported before parsing: Docs → `text/plain`, Slides → `.pptx` (keeps
  speaker notes, which the plain-text export drops), Sheets → `text/csv` (first tab only, with a
  warning). Everything else downloads its real bytes. The picker's file then feeds the **existing**
  parser pipeline untouched, as planned.
- Amanda's console steps are [SETUP.md](SETUP.md) Step 8. Requires a new restricted API key (the
  old one shipped in Version B's public JS — burned) plus Picker + Drive APIs enabled on project
  706566925915 and the app's JavaScript origins authorized. Until those exist the button does not
  render at all.
- Known limitation: Vercel preview deployments get random hostnames that can't be pre-authorized,
  so Drive import works on localhost and production only.

## 3. Regenerate from stored sources — stretch (M3 if time, else backlog)

Every upload already stores its text in `source_documents` — which nothing ever reads
([DB_AUDIT.md](DB_AUDIT.md) F8). Close the loop with a "More questions" action on the game
detail page: re-run `POST /api/generate` on the stored text (excluding existing question texts in
the prompt), append to the game. Gives that table its intended purpose and makes small games
grow without re-upload. Effort: ~0.5 day.

## Verification

- Combine 3 real games (with one shared duplicate question) → new game has the right count with
  the duplicate dropped, sources unchanged; edit the review → originals untouched; delete an
  original → review still plays.
- Combined game plays a full live session and generates study plans normally (concept tags
  survived the copy).
- Drive: pick a Google Doc from the picker → parsed and generated exactly as a `.docx` upload;
  network tab shows no Drive scopes beyond the picked file.
- Regenerate: "More questions" on a 10-question game yields new, non-duplicate questions
  appended in the editor.
