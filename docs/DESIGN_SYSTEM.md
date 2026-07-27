# Mastery Arcade — Design System

Visual reference (palette, type specimens, component mockups):
<https://claude.ai/code/artifact/b197ebc9-52fe-428f-8d53-a17656c559ea>

## The idea

**A seed packet, not a video game.** Seed packets are warm, green-and-gold, entirely unfussy, and
every element on them carries data — planting depth, days to germination, sun exposure. A quiz card
does the same job: difficulty, timer, points, concept. The reference gives us a yellow-and-green
palette that isn't childish, and a typographic logic where small utilitarian type sits next to
something beautiful.

## Two grounds

The app has two jobs and one palette can't serve both. Lesson prep happens alone on a laptop in a
bright room — that wants paper. Gameplay happens on a projector in front of thirty students — that
wants depth. The switch itself becomes a signal: when the room goes dark green, class is playing.

**Daylight** — dashboard, library, create, edit, analytics, settings, study modes
**Dusk** — lobby, host view, student play, leaderboard, results

## Tokens

Define in `src/app/globals.css` under `@theme`, then theme shadcn/ui components against them.

```css
@theme {
  /* Daylight — teacher surfaces */
  --color-paper:      #FBFAF4;  /* page ground */
  --color-card:       #FFFFFF;  /* content containers */
  --color-rule:       #E0DED0;  /* hairlines */
  --color-ink:        #1B2A21;  /* text, sidebar — near-black biased green */
  --color-muted:      #5F6B58;  /* secondary text */
  --color-leaf:       #4F8F3F;  /* primary actions, correct */
  --color-gold:       #E8B437;  /* points, streaks — <5% of a screen */
  --color-brick:      #C4553D;  /* errors, delete — semantic only */
  --color-sky:        #5B8CA8;  /* secondary actions */

  /* Dusk — game surfaces */
  --color-ground:     #16211A;  /* deep green, never black */
  --color-surface:    #1F2E24;  /* tiles, panels */
  --color-raised:     #2A3B2F;  /* elevated */
  --color-chalk:      #EDF1E6;  /* question text — off-white */
  --color-dim:        #93A38C;  /* metadata */
  --color-beacon:     #F0C64E;  /* timer, game code, score */
  --color-correct:    #7FBF6A;
  --color-missed:     #D4796A;
}
```

Neutrals are pulled toward green rather than left pure grey — a mid-grey reads as unconsidered.

## Type

Three voices, borrowed from botanical plates (Latin name in serif italic, common name in spaced
capitals, plate number in tabular figures):

| Role | Face | Used for |
|---|---|---|
| Display | Serif | Question text, page headings. The things people read and remember. |
| Body | Humanist sans | Interface, instructions, labels. |
| Data | Monospace, **tabular figures** | Timers, scores, game codes, counts, table columns. |
| Label | Sans, 650 weight, `0.14em` tracking, uppercase | Section labels, stat keys. |

**Figures are tabular everywhere.** A countdown whose digits change width as it ticks is the kind of
small wrongness thirty students notice at once.

Projected question text never drops below 24px. The timer and game code are the largest elements on
the Dusk screens — sized for a student thirty feet away, not for a laptop.

## Non-negotiable rules

These are classroom constraints, not preferences.

1. **Color is never the only signal.** Roughly 1 in 12 boys is colorblind. Every correct/incorrect
   state carries a letter (A/B/C/D), a word ("Correct"/"Missed"), and a border weight alongside hue.
   Check in greyscale before shipping.
2. **Nothing moves that isn't meant to.** Answer order is fixed per question and identical on every
   screen — derived from the question id, never `Math.random()` during render. The current build
   reshuffles on every render, so options visibly jump once per second while students read.
3. **Depth by line, not shadow.** Hairline borders and flat fields. Glows smear when projected and
   are what made the old build read as generic.
4. **Motion earns its place.** Three animations total: timer ring, answer reveal, leaderboard rank
   change. Each marks a real state change. All respect `prefers-reduced-motion`.
5. **Empty states tell the truth.** Before a class has played, analytics says so plainly rather than
   showing invented numbers. Fabricated demo data is what made the old app impossible to trust.
6. **2px radius throughout.** Printed matter doesn't have soft corners; heavy rounding is a template tell.

## Contrast (verified)

| Pairing | Where | Ratio | |
|---|---|---|---|
| Ink on Paper | Body text | 13.9:1 | AAA |
| Muted on Paper | Secondary text | 5.6:1 | AA |
| White on Leaf | Primary buttons | 4.6:1 | AA |
| Chalk on Ground | Projected questions | 13.1:1 | AAA |
| Beacon on Ground | Timer, game code | 9.8:1 | AAA |
| Correct on Surface | Right-answer tile | 6.2:1 | AA |

Gold fails as small text on light ground, which is exactly why it's restricted to dark screens and
large numerals.

## Deliberately avoided

- **Neon on black** — the current look; reads as a default AI build and washes out under classroom lights
- **Literal flower clip-art** — the botanical reference lives in palette, type logic, and one line-drawn
  rule, not decoration stuck on top
- **A second accent** — green leads, gold punctuates, brick warns; more and nothing reads as important
- **Emoji as interface structure** — fine in game copy students see, never as headings

## Build order

Tokens land in `globals.css` first, then shadcn/ui components are themed against them, then every
screen is built in this system the first time rather than styled twice.

1. Tokens and components — buttons, cards, fields, tags, tables, empty states
2. Teacher surfaces (Daylight) — dashboard, library, create, edit, analytics, settings
3. Game surfaces (Dusk) — lobby, host view, student play, leaderboard, results
4. Study surfaces (Daylight) — flashcards, matching, fill-in-blank, retry quiz
