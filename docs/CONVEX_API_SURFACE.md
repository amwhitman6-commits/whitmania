# Convex Backend API Surface (recovered)

The live app's backend source is lost, but every function the frontend calls was recovered from the
deployed JS bundle (`salvage/live-frontend-bundle.pretty.js`). This is the contract a rebuilt backend
must satisfy, whichever stack we use.

> **Known gaps (found 2026-07-29 on a deeper bundle pass):** this doc missed four modules the
> bundle demonstrably calls — **`skillGroups`** (`generate`, `listByClass`), **`assignments`**
> (`create`), **`studentPortal`** (`getTasks`/`createTask`/`toggleTask`/`deleteTask`/
> `getAssignmentsForStudent`/`syncAssignmentTasks`), and **`seed`** (`seedDemoData`, `clearAll`).
> Consequently the rebuilt schema lacks `assignments`, `skill_groups`, and `student_tasks`
> tables. The **canonical rebuild specs** for these now live in
> [CLASSES_AND_GROUPS.md](CLASSES_AND_GROUPS.md) and
> [STUDY_PLANS_AND_PRACTICE.md](STUDY_PLANS_AND_PRACTICE.md) — this doc stays as the historical
> record.

## Tables (inferred)

`games`, `questions`, `concepts`, `sourceDocuments`, `sessions` (live game sessions), `players`,
`answers`, `studyPlans` (+ study activities), `classes` (+ students/rosters).

## Functions by module

### games
- `games.list` — all games for the teacher (dashboard, games list)
- `games.get` — single game detail
- `games.create`, `games.update`, `games.remove`

### questions
- `questions.listByGame`
- `questions.create`, `questions.bulkCreate`, `questions.update`, `questions.remove`

### concepts
- `concepts.listByGame`
- `concepts.bulkCreate`

### ai
- `ai.isAiConfigured` — powers the "AI-Powered Generation Active" badge
- `ai.generateFromContent` — content → questions via OpenRouter (`google/gemini-2.5-flash`;
  the earlier `google/gemini-2.0-flash-001` model id 404s), with a local text-parsing fallback
- `ai.storeSource` — saves uploaded source document for regeneration

### sessions (live multiplayer)
- `sessions.create` — host starts a session, generates join code
- `sessions.get`, `sessions.getByCode`, `sessions.getActiveForGame`
- `sessions.advancePhase` — teacher advances lobby → question → leaderboard → finished
- `sessions.endStaleForGame`

### players
- `players.join` — student joins by code
- `players.get`, `players.listBySession`
- `players.submitAnswer` — records answer + score/streak/time
- `players.getAnswersForQuestion` — live answer-count for the host view

### studyPlans
- `studyPlans.generate` — post-game personalized plan from missed questions
- `studyPlans.getByPlayer`, `studyPlans.listAll`, `studyPlans.listActivities`
- `studyPlans.startActivity`, `studyPlans.completeActivity`
  (activity modes: flashcards, matching, fill-in-the-blank, retry quiz, connections)

### classes
- `classes.list`, `classes.get`, `classes.create`, `classes.remove`
- `classes.listStudents`, `classes.listAllStudents`
- `classes.addStudent`, `classes.bulkAddStudents` (roster upload), `classes.removeStudent`

## Known client-side pieces (fully recoverable from the bundle)

- File parsers for `.pptx` and `.docx` (unzip + XML text extraction), `.txt`/`.csv`, plus PDF support
- Google Drive Picker flow (Picker API + OAuth token, auto-converts Google Docs/Slides/Sheets)
- Create-game wizard with a Question Settings step: question count presets (5–30 or custom) and
  format (multiple choice / short answer / mix)
- Live game phases and scoring display (accuracy-first with speed bonus and streaks)
