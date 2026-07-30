# Mastery Arcade — Brand Guide

Derived from Amanda's Pinterest board **"Mastery Arcade Brand Guide"** (57 pins, built 2026-07-29,
<https://pin.it/JzCttzt1y>), per [BRAND_BRIEF.md](BRAND_BRIEF.md) Part 2.

This is the first look Mastery Arcade has had that came from Amanda's own taste. The original
Viktor app went muted neons, then dark emerald; the interim system in
[DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) was a seed packet. Each was a reasonable guess by someone
else. This one is evidence-based, and every claim below points at pins you can go look at.

**Sample note:** Pinterest shows a logged-out viewer about 32 of the 57 pins. That's what this
reading is built on. The signal was consistent enough across those 32 that the rest are unlikely
to move it — but if a pin you love isn't reflected here, paste a screenshot and it gets weighed.

Visual companion (open in a browser): [`brand/mascot-candidates.html`](brand/mascot-candidates.html)
— the palette as swatches, plus the four mascot sketches to choose from.

---

## 1. The idea

**A hand-painted classroom poster, not a seed packet.**

The board is a room full of painted animals with opinions. A frog in sunglasses lying in the grass.
A bull who is clearly over it. A cow holding a cup of coffee. An alligator that has folded itself
into a square around a star. A turtle in heart-shaped sunglasses. None of them are cute in the
sanded-down, corporate way — they are *drawn*, by a hand, with visible brush marks and a wobbly
outline, on flat blocks of poster-paint color.

That is a different promise than the seed packet made. A seed packet says *this is precise and
quietly beautiful*. Amanda's board says *this is made by a person, it is on your side, and it is
allowed to be a bit silly.* For a room of students being asked to get things wrong in front of
each other, the second promise is the more useful one.

What does **not** change: the app is still a tool used in a real classroom. Everything in
[DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) that exists for classroom reasons rather than taste reasons
survives intact — see §10.

---

## 2. What the board actually says

Five themes, ordered by how often they repeat.

**2.1 — Hand-painted animals with personality.** The loudest theme by a distance. Frog in
sunglasses; sulky bull; cow with a coffee; cow with enormous eyes; alligator curled into a square;
turtle in heart sunglasses; cowboy duck on blue ticking stripe; ladybugs on green polka dot;
shoals of painted fish; a smiling star; a smiling sun. Gouache and crayon texture, thick uneven
outlines, eyes too big for the head.

**2.2 — Poster-paint color on flat saturated grounds.** Red apple on cerulean. Green alligator on
orange. Cow on cobalt. Turtle on bubblegum pink. Frog on rust. These are near-complementary pairs
at high chroma. Crucially they are **not neon and not muted** — they're the colors in a good pack
of tempera paint.

**2.3 — Green is still the anchor, but warmer.** Green recurs more than any other hue: the
star-scattered grass, the lime squiggle pattern, the green spiral painting, the green polka dot,
the frog, the alligator, the turtle shell. But it is chartreuse-and-grass green, not the app's
current deep forest.

**2.4 — Pattern instead of empty space.** Squiggles, spirals, stripes, gingham, polka dots, wavy
rainbow lines, visible canvas weave. Grounds on this board have texture; almost nothing is a flat
untouched field.

**2.5 — Warm, hand-lettered encouragement.** Two pins are literally just lettering: *"You are doing
your best"* around a smiling star, and *"Be weird! Who cares!"* around a kid doing a handstand.
Second person, present tense, kind, slightly goofy.

**Anti-signal.** Nothing on the board is minimal, grey, corporate, or sharp-cornered. There is no
neon-on-black anywhere — which independently confirms the "deliberately avoided" list in the
current system.

---

## 3. Palette

Tokens, ready to drop into `src/app/globals.css`. Measured table in §4.

```css
/* ---- Daylight — teacher surfaces ---- */
--paper:      #FAF5E4;  /* page ground — warm cream, not white */
--card:       #FFFFFF;  /* content containers */
--fill:       #F0E9D2;  /* inset + hover ground on a card */
--rule:       #C7BA92;  /* hairlines */
--ink:        #22301C;  /* text — near-black biased green */
--muted:      #5A6B4A;  /* secondary text */

--grass:      #4E7A2A;  /* PRIMARY. Actions, correct, links */
--chartreuse: #B7D14A;  /* highlight fills, selection, progress */
--marigold:   #F2B733;  /* points, streaks, celebration */
--tomato:     #C4402A;  /* errors, delete, wrong */
--cobalt:     #2C6BA8;  /* secondary actions */
--blossom:    #F4A7BB;  /* illustration + category coding only */
--teal:       #26766B;  /* illustration + category coding only */

--on-grass:   #FFFFFF;
--on-chartreuse: #22301C;
--on-marigold:   #22301C;
--on-tomato:  #FFFFFF;
--on-cobalt:  #FFFFFF;
--on-blossom: #22301C;
--on-teal:    #FFFFFF;

/* ---- Dusk — projected game surfaces, constant in both themes ---- */
--ground:     #1C2C18;  /* deep warm green, never black */
--surface:    #26381F;  /* answer tiles, panels */
--raised:     #32492A;  /* elevated */
--chalk:      #F4EFE0;  /* question text */
--dim:        #9DAE8C;  /* metadata */
--beacon:     #F5C451;  /* timer, game code, score — the loud one */
--correct:    #8FCB5E;
--missed:     #EE8A6E;
--on-dusk:    #1C2C18;
```

**Dark theme** (Daylight inverts; Dusk does not):

```css
--paper: #1C2C18;  --card: #26381F;  --fill: #32492A;  --rule: #3E5634;
--ink:   #F4EFE0;  --muted: #9DAE8C;
--grass: #8FCB5E;  --chartreuse: #C8DE6B;  --marigold: #F5C451;
--tomato:#EE8A6E;  --cobalt: #7FB0DC;      --blossom: #F4A7BB;  --teal: #5FBAAC;
/* every --on-* flips to #1C2C18 */
```

### A note worth reading

The current system needed three extra `-deep` companion tokens (`--leaf-deep`, `--sky-deep`,
`--brick-deep`) because its mid-tone accents couldn't hold a 14px label above 4.5:1 against either
white or near-black. **This palette doesn't need them.** The board's colors are more saturated
*and* land further from mid-grey, so grass, tomato, cobalt and teal each clear AA behind white on
their own. Seven tokens disappear from the system. That is a genuine simplification, and it came
out of Amanda's taste rather than in spite of it.

---

## 4. Contrast (measured)

WCAG 2.1 relative luminance, same method as the table in
[DESIGN_SYSTEM.md](DESIGN_SYSTEM.md#contrast-measured). Recomputed for every pairing below.

### Daylight (light)

| Pairing | Where | Ratio | |
|---|---|---|---|
| Ink on Paper | Body text | 12.8:1 | AAA |
| Ink on Card | Text in a card | 13.9:1 | AAA |
| Ink on Fill | Text on an inset | 11.5:1 | AAA |
| Muted on Paper | Secondary text | 5.3:1 | AA |
| White on Grass | Primary buttons | 5.1:1 | AA |
| Grass on Paper | Links, icons | 4.6:1 | AA |
| Ink on Chartreuse | Label on a highlight fill | 8.1:1 | AAA |
| Ink on Marigold | Points, streak chips | 7.7:1 | AAA |
| White on Tomato | Destructive buttons | 5.1:1 | AA |
| Tomato on Paper | Error text | 4.7:1 | AA |
| White on Cobalt | Secondary buttons | 5.6:1 | AA |
| Cobalt on Paper | Secondary link text | 5.1:1 | AA |
| Ink on Blossom | Label on a soft fill | 7.4:1 | AAA |
| White on Teal | Category chip | 5.4:1 | AA |
| Teal on Paper | Category text | 5.0:1 | AA |

### Dusk (projected, constant)

| Pairing | Where | Ratio | |
|---|---|---|---|
| Chalk on Ground | Projected questions | 12.8:1 | AAA |
| Chalk on Surface | Answer tile text | 11.0:1 | AAA |
| Dim on Ground | Metadata | 6.2:1 | AA |
| Beacon on Ground | Timer, game code | 9.1:1 | AAA |
| Correct on Surface | Right-answer tile | 6.5:1 | AA |
| Missed on Surface | Wrong-answer tile | 5.1:1 | AA |
| Ground on Beacon | Label on a beacon fill | 9.1:1 | AAA |
| Ground on Correct | Label on a correct fill | 7.6:1 | AAA |
| Ground on Missed | Label on a missed fill | 6.0:1 | AA |

### Dark theme (Daylight inverted)

| Pairing | Ratio | | | Pairing | Ratio | |
|---|---|---|---|---|---|---|
| Ink on Paper | 12.8:1 | AAA | | Tomato on Paper | 6.0:1 | AA |
| Ink on Card | 11.0:1 | AAA | | Cobalt on Paper | 6.4:1 | AA |
| Muted on Paper | 6.2:1 | AA | | Blossom on Paper | 7.8:1 | AAA |
| Grass on Paper | 7.6:1 | AAA | | Teal on Paper | 6.4:1 | AA |
| Chartreuse on Paper | 9.9:1 | AAA | | Marigold on Paper | 9.1:1 | AAA |

Every `--on-*` foreground on its own fill measures identically to the row above it (the dark theme
flips foregrounds to `--ground`, so the pair is symmetric).

### The greyscale finding — read this one

Converted to greyscale, `--correct` (#8FCB5E) and `--missed` (#EE8A6E) sit at relative luminance
0.494 and 0.375. **They contrast with each other at 1.28:1 — effectively identical to a colorblind
student.**

This is not a defect to design away; it is unavoidable for any green/red pair bright enough to
carry AA against a dark tile. Darkening `--missed` to separate them in greyscale drops it to 4.06:1
on `--surface`, failing AA. The trade was measured, and legibility won.

**Therefore rule 1 of the design system is load-bearing and stays absolutely non-negotiable:**
every correct/incorrect state must carry a letter (A/B/C/D), a word ("Correct" / "Missed"), *and* a
border weight alongside the hue. Roughly 1 in 12 boys is colorblind; in a class of thirty that is
one or two students every single game. The color is decoration on top of a signal that already
works without it.

---

## 5. Using the accents

The current system's rule was "one accent leads, a second and nothing reads as important." The
board is unmistakably multi-color, so the rule changes shape rather than disappearing:

> **Grass leads everywhere. Every other hue has one fixed job and is never chosen decoratively.**

| Hue | Its only job |
|---|---|
| **Grass** | Primary actions, correct states, links, the wordmark. The app's color. |
| **Chartreuse** | Highlight fills — selection, progress bars, the "you are here" marker. Never text. |
| **Marigold** | Points, streaks, celebration. Under 5% of any screen. |
| **Tomato** | Destructive and wrong. Semantic only — never a decorative red. |
| **Cobalt** | Secondary actions. |
| **Blossom, Teal** | Illustration and subject/category coding **only**. Never interface chrome, never a button. |

If a color is on screen and you can't name its job from this table, it is wrong.

### Amendment (2026-07-29): answer options and concept tags

Two jobs turned out to need the softer hues in places the table above reads as forbidden. Both are
category coding, which the table already permits — writing them down so the rule stays honest
rather than quietly broken:

- **Answer options** get four dedicated paints, `--option-a` … `--option-d`: blue, pink, yellow,
  mint. A tile is a button, so this is a genuine exception to "never a button" — but it is
  *position* coding, the same job as a category chip, and the four are their own tokens rather
  than reuses of blossom and teal. **No green and no coral among them**, so a tile's own paint can
  never be mistaken for the correct/missed reveal landing on top of it.

  Their greyscale luminances are spread deliberately — **0.30 / 0.47 / 0.60 / 0.72** — so the four
  stay distinguishable without hue at all. The first pass had blue and teal at 0.407 and 0.405,
  which is the same tile to a colorblind student. The A/B/C/D letter is still the real signal
  (rule 1); this just stops the color being actively unhelpful.

  Same four paints, same order, on the projector and on the student's device. A student looking up
  at the board and down at their phone has to see one game, not two.

- **Concept tags** are painted by a hash of the tag name (`conceptPaint()` in `src/lib/utils.ts`),
  so a concept keeps its paint everywhere it appears. Category coding, exactly as permitted.

---

## 6. Type

Three voices, same structure as before, warmer in feel.

| Role | Direction | Used for |
|---|---|---|
| Display | **Warm rounded/humanist sans**, not serif | Question text, page headings, the wordmark |
| Body | Humanist sans | Interface, instructions, labels |
| Data | Monospace, **tabular figures** | Timers, scores, game codes, counts |
| Label | Sans, 650 weight, `0.14em` tracking, uppercase | Section labels, stat keys |

The serif goes. A serif was right for a botanical plate; it is wrong for a painted poster — the
board contains no serif type at all, and its two lettering pins are both round hand-drawn caps.

**Hard constraint kept: no webfont from a CDN.** The CSP blocks them, and a projector must never
wait on a network font to paint a question. Two acceptable routes for the display voice:

1. **System stack first.** `ui-rounded, "SF Pro Rounded", "Nunito", "Varela Round", system-ui` —
   free, instant, zero risk. On the Mac Amanda preps on, and on iPads, this renders genuinely
   rounded. On a school Chromebook it falls back to plain system sans: acceptable, less characterful.
2. **One self-hosted file** in `public/fonts/`, `font-display: swap`, subset to Latin. This is the
   only way the display voice is consistent on Chromebooks, which is where the students actually are.

**Recommendation: route 2, one weight, display voice only.** Body and data stay on the system stack.
That is a single ~30KB file for the one thing thirty students look at, and it is measured and
budgeted rather than assumed.

Unchanged: **figures are tabular everywhere**, and **projected question text never drops below
24px**. A countdown whose digits change width as it ticks is the kind of small wrongness thirty
students notice at once.

---

## 7. Shape, texture, and corners

**Corner radius: 2px → 14px** (`--radius: 14px`, with the tighter `--radius-sm: 8px` for chips and
inputs). This overrides rule 6 of the current system. That rule's stated reason — "printed matter
doesn't have soft corners" — is a taste argument, and taste is exactly what this board exists to
overrule. There is not one hard corner anywhere on the board.

**Depth by line, not shadow — kept, and made hand-drawn.** No glows, no soft shadows; they smear
when projected and are what made the old build read as generic. But the line itself changes: a
2px `--ink` outline with slight weight variation, the way a marker line has, rather than a
mechanical hairline. Borders are the structure.

**Pattern is allowed, in one place at a time.** From §2.4: a page may carry *one* patterned ground
(dots, squiggle, or ticking stripe) at low contrast, and never behind text that must be read at
speed. See §8 for where.

**Paper texture.** A very subtle canvas/paper grain over `--paper` and `--ground`, at an opacity
low enough not to register as noise on a projector. This is the single cheapest way to get the
board's made-by-hand feeling, and it costs one tiled PNG.

---

## 8. Illustration: where it lives

**Decision locked 2026-07-29: quiet moments only.**

| Allowed | Not allowed |
|---|---|
| Lobby and waiting screens | The live question screen |
| Empty states ("no quizzes yet") | Behind answer tiles |
| Results, podium, celebration | Anywhere text must be read against a deadline |
| Landing page, sign-in | Dense data tables and analytics |
| Loading and between-question beats | |

The reason is thirty feet of classroom. A student at the back reading a question over a patterned
ground with a cartoon frog on it is a student who gets the question wrong for a reason that has
nothing to do with what they know. The question screen stays plain, dark, and enormous. Everything
*around* it gets to be the board.

**Style spec.** Flat saturated fills; thick, slightly wobbly `--ink` outline; a texture pass
(gouache/crayon grain); big eyes; no gradients; no drop shadows. Characters read at 32px as a
silhouette. Format: SVG, hand-drawn paths — not traced geometry.

**Patterned grounds** (§2.4) ship as `PatternGround` in
[`src/components/ui/patterns.tsx`](../src/components/ui/patterns.tsx): dots, squiggle, ticking
stripe, stars, coil. Three rules, enforced by the component's own docstring — **one pattern per
screen**, **quiet moments only**, and **always low-contrast**, painted in `currentColor` so a
single component tints correctly on both grounds. In use: the coil on sign-in, stars on the
student join screen.

---

## 9. Mascot

> ## ✅ Locked 2026-07-29: **the turtle.**
>
> Amanda picked it. Steady, unhurried, gets there. Implemented as
> [`src/components/ui/turtle.tsx`](../src/components/ui/turtle.tsx) with five moods (idle,
> waiting, correct, missed, celebrating) and as a 16px-safe silhouette in
> [`src/components/ui/wordmark.tsx`](../src/components/ui/wordmark.tsx) for the header and
> favicon. The three candidates it beat stay in the HTML file below as a record.

**Decision locked: yes, one recurring character.** The board makes this obvious — it is more than
half animals, and they all have faces.

Four candidates, drawn from animals Amanda pinned more than once. **Open
[`brand/mascot-candidates.html`](brand/mascot-candidates.html) in a browser to see them.**

| | Personality | Argument for | Argument against |
|---|---|---|---|
| **Turtle** ★ | Steady, unhurried, gets there | *Mastery* is the whole thesis: slow is fine, arriving is the point. Shell is a natural progress meter and a natural badge shape. Reads at any size. | The least "arcade" of the four |
| **Frog** | Cheerful, springy, a bit of a show-off | The single most charming pin on the board. Jumping is a great correct-answer animation. | Frog-as-education-mascot is well-trodden |
| **Cow** | Deadpan, patient, mildly unimpressed | Funniest of the four; the deadpan is genuinely disarming when you get something wrong | Harder to draw small; spots fight with patterned grounds |
| **Alligator** | Bold, toothy, up for it | Best "game show" energy; the fold-into-a-shape trick is a real visual signature | Teeth read as threatening at small sizes to younger students |

**Recommendation: the turtle** — chosen, see above. It is the only one whose personality is also
the product's argument.

**Where the mascot appears:** empty states, the lobby, loading beats, the results screen, the
favicon, and one small mark in the header. **Not** on the question screen. It reacts — it does not
narrate.

---

## 10. Reconciling with DESIGN_SYSTEM.md

Per [BRAND_BRIEF.md](BRAND_BRIEF.md) Part 2 step 3: keep / adjust / replace, with reasons.

| Part of the current system | Verdict | Why |
|---|---|---|
| **Two grounds** (Daylight teacher / Dusk projector) | **Keep** | Classroom logic, not taste. The board says nothing against it, and "the room goes dark green, class is playing" is a real signal. |
| **Rule 1 — color is never the only signal** | **Keep, hardened** | §4's greyscale finding makes it load-bearing, not decorative. |
| **Rule 2 — answer order never reshuffles** | **Keep** | A correctness bug, unrelated to brand. |
| **Rule 4 — three animations, all respecting reduced-motion** | **Keep** | Projector discipline. The mascot may react *within* those three; it does not add a fourth. |
| **Rule 5 — empty states tell the truth** | **Keep** | The reason the old app couldn't be trusted. Illustration makes an honest empty state *friendlier*, never fuller. |
| **Tabular figures; 24px projected floor** | **Keep** | Legibility from the back of the room. |
| **The contrast method** | **Keep** | Reused verbatim in §4. |
| **Rule 3 — depth by line, not shadow** | **Adjust** | Kept in substance; the line becomes hand-drawn rather than mechanical. Still projects clean. |
| **Green as the anchor hue** | **Adjust** | Survives — it's the most-pinned hue — but moves warmer and brighter, forest → grass/chartreuse. |
| **"One accent leads"** | **Adjust** | Becomes "grass leads, every other hue has one fixed job" (§5). The discipline survives; the monochrome doesn't. |
| **The palette** | **Replace** | §3. Muted mid-tones → poster paint. |
| **The `-deep` companion tokens** | **Delete** | No longer needed; the new accents clear AA unaided. |
| **Rule 6 — 2px radius** | **Replace** | 14px. The rule's own justification was taste, and the board overrules it. |
| **Serif display voice** | **Replace** | Warm rounded. There is no serif anywhere on the board. |
| **"No mascot, no literal illustration"** | **Replace** | The board is more than half animal characters. This was the single biggest misread of Amanda's taste. |
| **"Emoji never as interface structure"** | **Keep** | Real drawn illustration replaces emoji rather than joining it. |
| **The seed-packet framing** | **Replace** | §1. |

`DESIGN_SYSTEM.md` is **not** deleted. Its measurement method and its classroom-constraint rules
are the parts that survived the board, and that's worth being able to point at later.

---

## 11. Voice

From the two lettering pins: *"You are doing your best."* *"Be weird! Who cares!"*

- **Second person, present tense, plain words.** "You haven't played this one yet," not "No game
  sessions recorded for this quiz."
- **Warm, never saccharine.** Encouraging without praising nothing. A student who got 4 of 10 is
  told what to practise, not congratulated.
- **Honest above all.** Rule 5 stays: before a class has played, analytics says so. No invented
  numbers, ever — that is what made the old app impossible to trust.
- **Goofy is allowed in student-facing game copy**, never in teacher-facing data.
- **Never shame a wrong answer.** "Missed" — not "Incorrect," not "Wrong."

---

## 12. Logo, wordmark, favicon

- **Wordmark:** "Mastery Arcade" in the display face, `--grass`, letterforms with a hand-drawn
  wobble. Lowercase or sentence case — not all caps.
- **Mark:** the chosen mascot, reduced to a silhouette that survives 16px.
- **Favicon:** the mark on `--chartreuse`. The app currently ships the default Next.js favicon —
  that is the single most visible unfinished thing in the product.
- **Header:** mark + wordmark, left-aligned, small.

---

## 13. M9 application checklist

Status as of 2026-07-29.

- [x] Amanda picks the mascot (§9) — **the turtle**.
- [x] Replace the token blocks in `src/app/globals.css` with §3 — all three (`:root`,
      `[data-theme="dark"]`, and the `prefers-color-scheme` block, which stay in sync).
- [x] Delete `--leaf-deep` / `--sky-deep` / `--brick-deep`; rename `leaf`→`grass`, `sky`→`cobalt`,
      `brick`→`tomato`, `gold`→`marigold` across `src/` (~270 call sites).
- [x] `--radius` scale 2px → 14px / 12px / 8px (§7); 190 hardcoded `rounded-[2px]` converted.
- [x] **Fix the known violation:** `AVATAR_COLORS` in `src/lib/utils.ts` — 12 hardcoded hexes
      rendered as inline styles. Now `var(--avatar-0…7)` token references, drawn from §3, each
      checked to carry a white label at AA in both themes. `avatarTint()` replaces the
      `color + "20"` hex-alpha concatenation, which `var()` would have silently broken.
- [x] Paper/canvas texture (§7) — inline SVG turbulence at 3.5%, no image file, dropped under
      `prefers-contrast: more`.
- [x] Mascot component with five moods (§8); wordmark + turtle mark (§12).
- [x] Real favicon — `src/app/icon.svg`, turtle on chartreuse. Default Next.js `favicon.ico`
      deleted.
- [x] Headings moved to the display voice — 43 of them; the spaced-caps label headings correctly
      stay on the sans stack.
- [x] `data-ground="dusk"` re-points the Daylight tokens inside a projected root, so shared
      components land correctly on both grounds without a second copy.
- [ ] **Display font on Chromebooks (§6).** Currently the system-rounded stack: genuinely rounded
      on macOS/iPadOS, plain system sans on a Chromebook — which is where the students are.
      Needs one licensed weight self-hosted in `public/fonts/`. **Blocked on picking a font.**
- [x] Turtle holds every brand position — landing nav and footer, sign-in, student join, the
      dashboard sidebar (the mark you land on after Google sign-in), the student game header, the
      favicon. The three remaining `Gamepad2` icons are action glyphs on buttons, not brand marks.
- [x] Colourful answer options (§5 amendment) — four position paints, contrast- and
      greyscale-checked, identical on projector and student device. The student "picked" state no
      longer turns green: that read as *right* before the reveal, when it only means *locked in*.
- [x] Patterned grounds (§8) on sign-in and join; concept tags painted by name; dashboard stat
      tiles and landing tiles widened to four distinct hues.
- [ ] Illustrated empty states across dashboard, library, analytics (§11). `EmptyState` carries
      the turtle, and the library empty state uses it — but most screens still hand-roll their own.
- [ ] Landing page copy rewritten to §11 voice (paired with the M3 honesty pass —
      [DB_AUDIT.md](DB_AUDIT.md) F10).
- [ ] **shadcn/ui decision:** 7 of 10 installed components still unused while pages hand-roll
      Tailwind. Adopt or remove. No half-state.

### Verification

- [x] `grep -rn "#[0-9a-fA-F]\{6\}" src/` returns only the Google sign-in mark in
      `src/app/login/page.tsx`, whose colours are fixed by Google's brand terms and are the one
      sanctioned exception, noted in `globals.css` and at the call site.
- [x] Every text pair in §4 measured before shipping; all AA or better in both themes.
- [x] `tsc` and `eslint` add no new errors. (Two pre-existing `TS2531`s in `src/lib/live.ts:359`
      and `:372` are present on `HEAD` and untouched by this pass.)
- [x] Landing, `/join` (Dusk), `/login` and the empty state verified rendering in light and dark.
- [ ] **Teacher dashboard screens not visually verified** — `/dashboard` redirects to sign-in, and
      Google OAuth isn't enabled on this Supabase project yet ([SETUP.md](SETUP.md)). They are
      reskinned through the same tokens, so they should be right, but nobody has looked at them.
- [ ] Live game screens not verified — needs migration 0002 applied.
- [ ] Greyscale pass on a real reveal screen.
- [ ] Dusk screens read from the back of a classroom (M10 rehearsal).
- [ ] Amanda looks at the dashboard and the live screen and says it matches the board.
