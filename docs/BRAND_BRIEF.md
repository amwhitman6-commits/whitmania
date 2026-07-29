# Brand Brief — your Pinterest board, and what happens after

Laundry-list idea 2: *"Pinterest board for ideal design → brand guide throughout product."*
Milestone **M9** — a **parallel track**: you can start the board today, while the code
milestones run ([ROADMAP.md](ROADMAP.md)).

Decision locked 2026-07-29: **board first, then decide.** You collect what you love, I distill it
into a brand guide, and we keep whatever parts of the current design still fit. Nothing about the
current look is precious; nothing gets thrown out reflexively either.

---

> ## ✅ Status — Parts 1 and 2 are done (2026-07-29)
>
> **Part 1 (Amanda): complete.** Board *"Mastery Arcade Brand Guide"*, 57 pins —
> <https://pin.it/JzCttzt1y>.
>
> **Part 2 (distillation): complete.** → **[BRAND_GUIDE.md](BRAND_GUIDE.md)**, plus the visual
> companion [`brand/mascot-candidates.html`](brand/mascot-candidates.html) (open it in a browser).
>
> Three decisions locked with Amanda while writing the guide:
>
> 1. **Full reskin, keep the bones.** New palette, type, corner radius and illustration; the
>    structural classroom rules in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) stay.
> 2. **Mascot: yes.** Four candidates drawn (turtle, frog, cow, alligator) — turtle recommended.
>    **Amanda's pick is the one thing still outstanding.**
> 3. **Illustration in quiet moments only** — lobby, empty states, results, celebration. The live
>    question screen stays plain and huge, because it has to read from thirty feet.
>
> **Part 3 (applying it) is not done** — it's the M9 code session, which per
> [ROADMAP.md](ROADMAP.md) runs after deploy (M2). Its checklist is BRAND_GUIDE.md §13.

---

## Part 1 — Amanda: building the board

Make a Pinterest board (private is fine) called anything you like. Pin **15–40 things**. Don't
overthink any single pin — volume and gut reaction beat curation. Aim for a few pins in each
bucket:

1. **Color moods** — rooms, posters, packaging, nature photos whose colors feel like Mastery
   Arcade *should* feel. (Not app screenshots — anything with colors you love.)
2. **Type feelings** — book covers, signage, magazine layouts. Notice: do you keep pinning clean
   geometric type, warm bookish type, playful rounded type?
3. **App/website screens you like** — any apps or sites whose *look* you'd steal. Dashboards,
   games, anything.
4. **Logo / mascot references** — marks, badges, characters. Should Mastery Arcade have a mascot?
   Pin some maybes.
5. **Game-show energy** — what should the projector screen feel like when the whole class is
   playing? Pin the vibe (stage lighting, scoreboards, quiz shows, arcades — whatever it is).
6. **Anti-pins (optional but gold):** 2–3 things that are exactly what you *don't* want, noted
   as such.

**How to share it with me:** screenshots of the board pasted into our chat is perfect (a link to
a public board also works). A sentence or two of "here's what I notice I keep pinning" is worth
ten pins.

While you're in collecting mode, the music picks from
[SOUND_AND_MUSIC.md](SOUND_AND_MUSIC.md) make a good companion task.

## Part 2 — What I do with it (the distillation)

From the board I write **`docs/BRAND_GUIDE.md`** (doesn't exist yet — deliberately waits for the
board):

1. Name the 3–4 recurring themes in what you pinned, in plain words.
2. Derive: palette (with accessibility-checked contrast, same rigor as the current system's WCAG
   table), type direction, imagery/illustration style, logo/wordmark direction (+ favicon — the
   app still ships the default Next.js one), voice for UI copy.
3. **Reconcile with the current system** — [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)'s "seed packet"
   look (warm paper + leaf green/gold for teacher screens; deep-green chalkboard for game
   screens). For each part: *keep / adjust / replace*, with the reason. The two-ground idea
   (light teacher surfaces, dark projector surfaces) has strong classroom logic and survives
   unless the board points hard away from it. For history: the original Viktor app went "muted
   neons," then a dark emerald look — you've never yet had a design derived from your own taste,
   which is what this fixes.
4. Produce the application checklist for the M9 code session.

## Part 3 — Applying it (M9 code session)

- Update the tokens in `src/app/globals.css` — the app is token-driven, so a palette change is
  cheap by design.
- Fix the known violation: `AVATAR_COLORS` in `src/lib/utils.ts` — 12 hardcoded hexes rendered as
  inline styles, against the system's own "never hardcode a hex" rule → becomes a tokenized
  palette derived from the brand guide.
- Logo + wordmark in the header, real favicon, consistent empty-state illustrations.
- Decide shadcn/ui drift: 7 of 10 installed components are unused while pages hand-roll Tailwind
  — either adopt them during the reskin or remove them; no half-state.
- Landing page rewritten to the brand voice (already getting an honesty pass in M3 —
  [DB_AUDIT.md](DB_AUDIT.md) F10).

## Verification

- Every screen renders in both themes with no hardcoded hexes outside `globals.css`
  (`grep -rn "#[0-9a-fA-F]\{6\}" src/ --include="*.tsx"` comes back clean).
- Contrast table in BRAND_GUIDE.md shows AA for all text pairs (same method as
  DESIGN_SYSTEM.md's existing table).
- The projector (Dusk) screens stay readable from the back of a classroom — font sizes unchanged
  or larger.
- Amanda looks at the dashboard and the live screen and says it matches the board.
