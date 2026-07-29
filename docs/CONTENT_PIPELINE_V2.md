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

## 2. Google Drive picker — M4 (port of lost PR #2)

Amanda's longest-standing upload request: browse Drive instead of downloading files to the
desktop first. Version B shipped this (unmerged PR #2, behavior recovered from the bundle):
Google Picker API + popup OAuth (no redirect URIs), Docs/Slides/Sheets auto-converted on
download, alongside the existing drag-drop/browse/paste paths.

Port notes:
- Needs a **new, restricted API key** (the old one shipped in Version B's public JS — treat as
  burned; [SETUP.md](SETUP.md)'s Google console step already tells Amanda to delete it) plus
  Picker API + Drive API enabled on project 706566925915, and the app's origins authorized.
  These are Amanda-manual steps → written click-by-click when M4 starts, appended to SETUP.md.
- Scope: `drive.file` / picker-mediated read of the chosen file only — keeps the IT/privacy story
  clean ("no Drive access beyond files you pick").
- The picker's chosen file feeds the **existing** parser pipeline untouched.

Effort: ~1 day code + Amanda console steps.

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
