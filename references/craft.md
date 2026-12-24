# Craft floor

Read when building or auditing components. Each item is a minimum, with how to check it in code or on a render. Values refer to the anchor; where the project has none, to `assets/tokens.css`. Numbers are stable names, so later items are not in order; cite them as `craft.md` #35. `scripts/lint-render.mjs` measures the ones marked (render).

## Typography
- **#1** Type sizes, weights and families come only from the anchor's closed scale. Check: `lint-design.mjs` counts; no value outside `DESIGN-NOTES.md`.
- **#2** Hierarchy by size and colour first, weight second; at most three weights. Check: bold appears only where the reader's priority is.
- **#3** Measure: body lines about 45–75 Latin characters or 25–40 Chinese characters. Check: widest body line on the largest render.
- **#4** No synthetic bold or italic. Check: `font-synthesis-weight: none`; each weight used exists in the loaded font.

- **#35** Contrast, in both themes, against the actual background: text at least 4.5:1 (3:1 from 24px, or from 18.66px bold); meaningful icons, focus rings and field edges at least 3:1. Disabled controls are exempt; placeholders and captions are not. A rule that paints a dark or coloured surface sets its text colour in the same rule. Check: (render); look yourself at text over images.

## Numbers
- **#5** Tabular figures on all numbers that align, update or compare. A `font:` shorthand resets them, so set `tabular-nums` again after it. Where the digit count can grow, give the number a min-width in `ch`. Check: (render); change 9 to 10, and the neighbour does not move.
- **#6** Monospace only for codes, IDs and aligned time columns. Check: no mono on prices or counts.
- **#7** One format per kind (time, date, money, duration), written in `DESIGN-NOTES.md`. Check: grep the build for other formats.

## Chinese and Latin
- **#8** Space between Chinese and Latin or digits, handled once: `text-autospace` or server-side, not typed by hand. Check: no double spaces; codes and mono excluded.
- **#9** No negative letter-spacing and no italics on Chinese. Check: computed `letter-spacing` ≥ 0 on `:lang(zh)`.
- **#10** Chinese body text has line height 1.5–1.6, secondary paragraphs included (14px text: 22px); titles and controls keep the scale's own. Check: computed line-height of a 14px and a 16px paragraph and of the page title.
- **#11** System Chinese stack as fallback after the Latin face (PingFang SC, Noto Sans SC, Microsoft YaHei). Check: no Chinese webfont download in the network log.
- **#43** Chinese titles break between words. `text-wrap: balance` does not know Chinese words, so in display titles also mark the phrase breaks with `<wbr>` and set `word-break: keep-all; overflow-wrap: anywhere`. Never `keep-all` without marked breaks (the title becomes one unbreakable run), nor `word-break: break-all` on prose. Join a number and its unit with a no-break space. Check: read every title line by line at each target width; no word is split. A last line of one or two characters: (render).

## Lines and alignment
- **#12** Where two levels have the same size and colour, separate them with a 1px hairline, not a box. Check: no bordered box whose only job is separation.
- **#13** Optical alignment: icons, bullets and quotation marks nudged 1–2px so their visual edge, not their box, meets the text edge. Check: zoom the render at the left margin.
- **#14** One shared left margin per column; images align to text column edges. Related edges line up exactly or are clearly apart (8px or more); 1–3px apart is a mistake, fixed by giving both the same track or padding, not by nudging one. Check: (render); the optical nudges of #13 are the only exceptions.
- **#15** Concentric radii: inner = outer − padding. Check: nested rounded shapes on the render.
- **#42** Space above a heading is about twice the space below it, and a grid does not leave one item alone on its last row. Check: (render).

## Text that does not fit
- **#36** Labels of buttons, tabs, chips and table headers stay on one line (`white-space: nowrap; flex-shrink: 0`). The text beside them gives way, with `min-width: 0` on it and on every flex or grid parent up to the row; without this a squeezed Chinese button becomes a column of single characters. Check: (render) at the narrowest width with the longest real data; no sideways page scroll either.
- **#37** When room runs out, give way in order and cut last: wrap a title to two lines, drop secondary details, move rare actions into a menu, then truncate. Never cut a number, price, date, status or must-act text; use a shorter format. Where items share a start (IDs, file names, paths), cut the middle and keep the end. Every cut text can be read in full by hover, focus and tap. Check: (render) lists what was cut.
- **#38** A row or panel that scrolls shows a cut-off item or an edge fade on the side with more, and only while there is more. Tabs scroll as a row; they are not each truncated. The chosen item is fully in view on load. Check: render both ends of each scroller at 375px.

## Icons
- **#39** An icon has a visible label unless nearly everyone knows it (search, close, back, more) or it shows the thing itself; a tooltip is not a label. One icon has one meaning across the product, and one action one icon: a chevron opens here, an outward arrow leaves the product. Check: list each icon with its meaning; no repeats either way.
- **#40** Icon-only controls have an `aria-label`; icons beside text are `aria-hidden`. Every field has a visible label; a placeholder is not one. Check: (render).

## Interaction states
- **#16** One press-state definition for the whole product: instant on press, about 150ms on release, pressed only half a step darker than hover, no scale or translate jump. Check: one shared rule in the CSS, not per component.
- **#17** Hover styles only under `(hover: hover)`, also inside width queries (a tablet in landscape is wider than 1024px); `:focus-visible` and `:active` rules stay outside it, so split any selector that joins them with `:hover`. Everything shown on hover is reachable by tap. Check: `lint-design.mjs`; render at 1180px with `shot.mjs --touch`.
- **#18** Visible focus on `:focus-visible` for every interactive element. Check: tab through the page.
- **#19** Action levels: one filled primary per view, quieter secondaries, text or icon row actions. Check: gate question 3.

## Touch
- **#20** Inputs 16px or larger on touch, so iOS does not zoom on focus. Check: computed font-size of inputs at 375px width.
- **#21** Control heights from a closed set (32/36/40), with 44px hit areas on touch. Check: (render).
- **#22** Fixed bars have safe-area insets, and the page has room for them: bottom padding of at least bar height + offset + `env(safe-area-inset-bottom)` + 16px, and `scroll-padding-top` and `-bottom` of the bar heights + 8px. Check: (render); tab through the page, and no focused control is hidden under a bar.

## Motion
Rules, tokens and checks: `motion.md`. Three floors:
- **#23** Animate transform and opacity only, with named role easings and tier durations. Check: no `transition: all`; no width, height, top or margin transitions, except one container opening or closing in the flow (`motion.md` section 6).
- **#24** Nothing blocks input; the state commits at once and the animation follows. Check: act again mid-animation in a `--steps` run.
- **#25** Reduced motion honoured: short opacity and colour changes stay, movement goes. Check: a `prefers-reduced-motion` block exists; `shot.mjs --emulate-reduced-motion` frames show no travel.

Undo over confirm, feedback channels and timing rules: `flows.md`.

## Charts
- **#26** Direct labels on the marks, a baseline only, numbers on bars where they fit. With several lines, label each at its end; where the labels collide, the table beside the chart carries the colour mark in each row instead of a separate legend. Three or four hairline gridlines only where the reader must read values off the axis. Above about 5 series, colour the ones that matter and set the rest in one grey, or split into small charts with the same scale. As a chart shrinks, drop annotations, then tick labels down to first, middle and last; do not shrink or rotate text. Check: every series can be named without hovering; at 375px no labels overlap. More rules: `data.md`.
- **#27** A single ratio is a number, not a donut. Check: `ai-tells.md`.

## States
- **#28** Empty, loading and error share one layout and position with the full state; skeletons match real sizes; loader timing is in `flows.md`. Check: render each state; nothing jumps when data arrives.
- **#41** Changing state does not move the neighbours. A selected tab is marked by colour or underline, or keeps its bold width in every state; a busy button holds its pressed width; hover and focus use outline or shadow, not added border or padding; an error message has room kept for it, or opens with the height animation of `motion.md`. Check: in a `--steps` run select each tab, submit, trigger an error; nothing else moves except in that animation.
- **#29** A setting the owner would choose once is a default, not a control; tell the reader only what they need. Check: every setting has a reason to vary per reader.

## Dark mode
- **#30** Light and dark each have a full tuned token set; nothing is a computed inversion. Check: render both; contrast holds; photos are not dimmed.
- **#31** Floating shadows in dark mode carry a faint light ring so edges stay visible. Check: menus on the dark render.

## Maps
- **#32** The opening view fits the items of the main task; far outliers (the airport the reader leaves from) do not stretch it. Check: on the opening render, no large area without items; the outliers are still reachable by selecting them.
- **#33** Every item in the selected view has its name on the map; when labels collide, the selected and the must-act items win. Check: count markers and labels on the smallest render.
- **#34** The base map covers every place the reader can select, and shows enough (coast, main roads, city names) to tell where that is. Check: select each outermost item and render.
