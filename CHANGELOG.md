# Changelog

## 0.7.0 - 2026-12-24

From a study of the design resources and tips listed at vibedesign.tips. Each of 81 candidate rules was checked against its source and against what the skill already said; most were reworded, some merged, two dropped.

Corrected:
- `assets/tokens.css`: `--text-3` was 3.4:1 on white and is now 5.4:1; new `--border-input` for field edges at 3:1; the Chinese line-height rule no longer overrides titles and code; buttons and inputs inherit the typeface and tabular figures; placeholders have a colour in both themes; the default accent is ink, not a blue. Two larger type steps and one larger space for Attract web pages.
- `craft.md`: the ban on legends and gridlines made charts with several lines unreadable and is replaced; fixed bars now require room in the page; items are cited by fixed numbers, new ones from #35.
- `motion.md`: one deliberate height animation is allowed, which its own first section already asked for.
- `flows.md`: a long run shows Stop, not a disabled button; Enter that confirms Chinese input never submits.

Added:
- `references/direction.md`: how to find an idea from the subject, build a page around the visitor's job, study references, and review the first screen before the rest. The skill mostly removed things; this is the part that decides what is there.
- `references/data.md`: figures, charts and tables (missing is not zero, honest scale, a change names its base, limits, forecasts).
- `references/ai-interfaces.md`: states, steps, streaming, approvals, sources and long runs for products that show model output.
- `scripts/lint-render.mjs`: measures the page as laid out in Chrome (contrast, covered text, wrapped labels, sideways scroll, hit areas, missing names, cut text, near-miss edges). `scripts/inventory.mjs`: what a change lost. `tests/`: a page with every fault and a page with none.
- `flows.md`: reasons for an empty place, overlay position and height, refresh against first load, failure in place, focus after a delete. `craft.md`: text that does not fit, icons, Chinese title breaks, state changes that move nothing. `ai-tells.md`: 13 more tells and a section on using component libraries.
- `cold-read.md`: the taste review also asks what is specific to this product, and what the old version did better.

Tested: three briefs built once with 0.6.0 and once with this version, compared by reviewers who did not know which was which. Landing page: this version preferred by 2 of 2. Usage dashboard: 2 of 2. Agent conversation: the first draft of the rules lost, because folded steps hid the work; after the revision, 1 of 2. Most margins were slight, and one build per brief is a small sample. Wording changed after the last comparison was not tested again.

## 0.6.0 - 2026-12-24

From one long-running project: a page revised many times and used on a phone while out.

- `scripts/shot.mjs --dump` saves the page as displayed, scripts run and CSS inlined, for the lints. Both lints now print NOT CHECKED when the text or CSS is not in the file; before, a page built by scripts passed with "none".
- `scripts/shot.mjs --now` and `--tz` set the page's clock and time zone, for rendering before, during and after a date.
- `scripts/lint-copy.mjs`: flags list rows over about 60 Chinese characters or 33 words; searches the whole source for the strings under "Banned strings" in `DESIGN-NOTES.md`; reads text per element instead of per source line; accepts several files.
- Principle 2 corrected: only the prompt disappears when something is done; the finished item stays in its list, marked. The old wording led to finished items being removed.
- Principle 4: after a fact changes or an item is dropped, search for the old value everywhere, exports and image names included. Revise step 2 does the same.
- Principle 5 and `copy.md`: unfamiliar proper names say what they are; familiar things give only the deciding fact; new section on text the reader must show or say in a language they do not speak.
- Principle 11 and `craft.md`: like items all have an image or none do; three map rules (opening view, labels, base map).
- `flows.md`: a lookup list in the navigation model; rules with checks for content used on site, content tied to dates and times, and hand-offs to other apps.
- Review gate: T1 and T2 run both lints; question 9 covers dates; question 10 asks whether what the reader will need mid-task is at most two taps away. The cold read gains the matching question 10.
- `evolve.md`: the `DESIGN-NOTES.md` template gains private details by channel, banned strings, rejected content and release checks; every correction becomes a check that runs before each later release.
- New step 2: once the owner has decided what may be shown, apply it and do not reopen it.
- Two symptoms added to the table in `principles.md`; one open lesson in `LESSONS.md`.

## 0.5.0 - 2026-11-26

- New `references/flows.md`: a model built before any screen (objects with one home and one name, a shortest path per trigger, a state table where every state has a visible next action, a navigation model), with a worked clinic-booking example; rules with checks for validation, destructive actions, choice controls, overlays, feedback channels, timing, loading and optimistic updates, keyboard and gestures, and repeated input.
- New `references/motion.md`: when to animate, easing by role, duration by size, choreography, interruptibility, properties, reduced motion, checks and motion smells. `tokens.css` gains role easings (`--ease-out`, `--ease-in`, `--ease-in-out`, `--ease-spring-small`) and `--dur-4`; `--ease` and `--dur-sheet` still work.
- `scripts/shot.mjs --steps`: click, hover, type, key, wait, scroll, shot and burst steps over the DevTools protocol, for rendering overlays, states and transition frames; `--emulate-reduced-motion`.
- The New procedure gains "Model the system"; the structure step designs every state in the state table; the build uses motion tokens only. T1 and T2 render every overlay and state with `--steps` and report unrendered states as not verified; a ninth gate question checks that states were rendered and that feedback arrives within about 100ms.
- The cold read receives the state renders in task order and a ninth question about where the task became unclear; a step named there is a must-fix.
- A symptom table ("the owner says → look first at") at the top of `principles.md`; principle 2 points to the state table; the `craft.md` motion section is reduced to three floors and a pointer.

## 0.4.0 - 2026-11-26

- "Anchor first" is a required step in New and Improve: the project's design system or brand guide, else a public system the owner names, else `assets/tokens.css`; values and a Never list go into `DESIGN-NOTES.md`, and the build uses nothing outside them. New also asks for real assets and falls back to typography, space and hairlines, never filler illustration.
- New `assets/tokens.css` and `references/tokens.md`: neutral default tokens (role-named greys, one accent, status as text, closed type scale, 4px spacing, radii 6/8, one floating shadow, control heights, durations, focus ring, light and dark).
- New `references/ai-tells.md`: the default kit (cream backgrounds, left-stripe callouts, eyebrow labels, status pills, cards around every group, dashed pending, donuts, KPI card rows, gradients, icon circles and more), each with what to do instead and how to check; findings unless the anchor requires them.
- New `references/craft.md`: a numbered, checkable craft floor; the craft defaults moved here from platforms.md.
- New `references/graphic.md`: document pages and attract pages, replacing the print section of platforms.md. Attract wording corrected throughout: intensity comes from the scale and contrast of one element and empty space, in one brand colour; a focal image only if it is real material.
- New `scripts/lint-design.mjs`: flags off-scale type, colour literals, shadows, gradients, dashed borders, stripe callouts, eyebrow labels, pills, cream backgrounds, `transition: all`, missing tabular figures and missing reduced-motion.
- Review gate: an eighth question on spec conformance and ai-tells; T1 adds lint-design and the craft floor; T2 adds lint first and a taste review by a strong model against anchor renders.
- The `DESIGN-NOTES.md` template gains Anchor, Tokens, Never and Assets. Principle 3 points to the anchor and ai-tells instead of fixed style lines; principle 11 requires real material or none.
- Visual direction comes from the anchor and the content; the separate styling pass is removed.

## 0.3.0 - 2026-11-26

- Principle 5 gains its positive half: state the conclusion the reader would otherwise compute; must-act sentences give what, by when, the consequence and what is still fine, from given facts only, with arithmetic shown for derived values. Before/after pairs in copy.md.
- Principle 2: every trigger gets a visible answer in the first viewport, the non-urgent ones at second emphasis; history and reference tables take the lower or narrower position.
- Principle 3 and review question 3: three levels of action (one filled primary, a few secondary, quiet row-level actions); identical columns of controls and more than about 5 bordered or filled controls per Utility viewport are findings.
- platforms.md print: stacked lists instead of separator runs, illustrations large and unambiguous or omitted, secondary messages no larger than the deciding facts' details.
- cold-read.md: anything the reader had to work out is a must-fix, fixed by stating the conclusion.

## 0.2.0 - 2026-11-26

- Principle 3 now covers both directions: exactly one top-emphasis element, seen first; having none is a failure; one filled primary button per view; bold and colour only where the reader's priority is.
- Principle 2 is now "Triggers first, then frequency": the job sentence lists the reader's triggers, each answerable in the first viewport; must-act items go at the top with their action, as a requirement.
- Principle 4: the lower instance of a must-act item is the bare fact, with no second warning or button.
- New attention-budget calibration (Utility or Attract) in SKILL.md and platforms.md; print guidance requires deciding facts at distance size, one colour per role, and safe margins.
- The structure step of the New procedure asks for a deliberate visual direction (colour roles, type personality, a signature element).
- Review gate: seven questions, starting with a 3-second glance at a 25% render and a trigger check; the cold read treats a mismatch between first-seen and triggers as a must-fix and requires a second round after structural fixes.
- The Revise collision list adds restraint against prominence.

## 0.1.0 - 2026-11-26

- First release: three modes (New, Improve, Revise), 12 principles with render checks, copy rules, platform notes, tiered review gate with cold read, project notes and lesson workflow, `shot.mjs` and `lint-copy.mjs`.
