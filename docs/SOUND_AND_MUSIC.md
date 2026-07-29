# Sound & Music

Laundry-list idea 6: *"Find copyright-free open source music to use (variety)."* Milestone
**M9**, parallel track — Amanda can pick tracks any time; code lands with the brand pass
([ROADMAP.md](ROADMAP.md)).

**Goal in Amanda's terms:** the game feels like a game show, not a worksheet — without driving
anyone insane in a room of thirty kids.

**Decision locked 2026-07-29: sound comes from the teacher/projector screen only.** Student
Chromebooks stay silent — thirty devices playing audio is chaos, and per-device correct/incorrect
sounds leak answers to neighbors. (Study modes at home may get soft completion chimes later;
out of scope for MVP.)

## Sourcing — $0, license-safe, in priority order

| Source | License | Attribution | Use |
|---|---|---|---|
| **Pixabay Audio** (pixabay.com/music, /sound-effects) | Pixabay License | none required | First stop — best curation-to-effort for both music and SFX |
| **OpenGameArt / Freesound, filtered to CC0** | CC0 | none | Game-show stings and arcade SFX; **always filter to CC0** on Freesound — it hosts many licenses |
| **Kevin MacLeod (incompetech.com)** | CC BY 4.0 | **required** | Huge variety of loopable game-show beds — use if the first two don't satisfy "variety" |

Rules: **avoid CC BY-SA and any NC-licensed audio** (share-alike and non-commercial terms create
ambiguity we don't need). Every file that ships gets a row in the **Credits** table at the bottom
of this doc (title, author, source URL, license); if anything CC BY is used, the same credit line
also appears in the app's footer. Files live in `public/audio/`, compressed (~96–128 kbps mono
is plenty for classroom speakers; target < 1 MB per music loop).

**Amanda's curation task (parallel with the Pinterest board):** browse the sources above and
collect links to 2–3 lobby-music candidates (upbeat, loopable, not annoying on repeat 40×) and
anything that makes you think "that's the game's sound." Paste links in chat — I'll check
licenses, trim, compress, and wire them in.

## Sound map (teacher/host screen only)

| Moment | Sound | Notes |
|---|---|---|
| Lobby (students joining) | music loop | the "walk-in music"; loops until start |
| Game start | 3-2-1 countdown | audio matches the visual countdown |
| Question reveal | short sting | ~0.5 s |
| Last 5 seconds of timer | tick / rising tension | synced to the existing 250 ms tick |
| Reveal / leaderboard | sting + rank-shift whoosh | pairs with the `rank-shift` animation |
| Streak milestone (class-wide) | brief fanfare | rare by design |
| Podium / game over | victory fanfare | the big one |
| Study/practice complete | soft chime | Daylight surfaces; quiet by default |

Variety = 2–3 interchangeable lobby loops rotating per game, so week five doesn't sound like
week one.

## Controls & implementation

- **Master volume + mute** on the host/live screen, persisted to `localStorage` (moves into
  teacher Settings game-defaults when [GRADEBOOK_AND_ADMIN.md](GRADEBOOK_AND_ADMIN.md) M7
  lands). Default volume modest; a **"quiet mode"** kills music but keeps the countdown/timer
  cues — for the days the class next door has a test.
- Browser autoplay policy: audio may only start after a user gesture — the host clicking **Start
  Game** *is* one, so the lobby loop starts there (or on an explicit 🔊 toggle click). Free
  compliance, no workarounds.
- Implementation: a small `useSound` hook over native `Audio` objects (preload on the live page,
  reuse instances). **No howler.js or other dependency** — eight short files don't justify one.
- Respect the design system's restraint: sounds accent moments; no sound on every click.
  `prefers-reduced-motion` users likely also appreciate the quiet-mode default — tie the two.

Effort: ~1–2 days code once files are chosen.

## Verification

- Host a live game on a laptop + projector: lobby loop starts on Start Game (not on page load),
  countdown/tick/reveal/podium fire at the right moments, mute persists across a refresh.
- Student device (`/play/[code]`): **zero** audio elements load — check the network tab.
- Quiet mode: music gone, timer cues remain.
- Every shipped file appears in the Credits table below; any CC BY file's credit shows in the
  app footer.

## Credits

| File | Title | Author | Source | License |
|---|---|---|---|---|
| *(none shipped yet)* | | | | |
