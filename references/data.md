# Data: figures, tables and charts

Read when a screen shows figures that change over time, a table, or any chart. These are the rules for being honest and readable, whatever draws the chart; for building a complex one, use a dedicated charting tool or skill and hold it to them. The short floor is in `craft.md`, Charts; fixed pages are in `graphic.md`.

## Figures

- **Of what, over when, against what.** A figure carries its unit and period, and a change carries its base: "$4,210, 1–18 Nov", and below it "12% more than 1–18 Oct". Compare equal lengths of time.
- The arrow gives direction; colour says good or bad for the reader (latency going up is bad), and is plain ink when that is unknown.
- A heading over a chart or table states the finding when there is one ("search-index is 47% of spend, up 64%"), and the row or bar it names is the one emphasised.
- On phones, the block that answers a trigger comes before the chart that supports it.
- A filter says what it covers. A block it cannot filter says so ("all projects").
- One range control sits directly above everything it governs and shows the resolved dates. A block with another range says so in its title. Show when the data was last updated.

Check: point at any figure and give its unit, start, end, base and update time from the render alone.

## Charts

- **Missing is not zero.** A line breaks where data is missing. It is never drawn as 0, and never joined across the hole unless the joined part is dashed and labelled. In cells and figures, "–" means no data and 0 means a measured zero. The current, unfinished period is marked ("so far", dashed or lighter). Say why data is missing when it is known ("collector outage").
- **Honest scale.** Bars and filled areas start at 0; a line may start higher only if the axis shows its lowest value. A chart switched between periods, and charts meant to be compared by size, keep the same range; if that flattens one of them, say that the scales differ. No second y-axis: stack two charts on one x-axis.
- **Colour follows meaning.** Bars of one measure share one colour; a second colour marks only the bar that matters. A series keeps its colour when others are filtered out and across every chart on the screen: map colour by name, not by position. Status colours are not used for ordinary categories. Every difference shown by colour also has a label, shape or line style. Declare series colours in `DESIGN-NOTES.md`.
- **Limits are drawn.** When a value is good or bad against a budget, quota or target, draw it as one dashed line on the same axis with its name and value, colour only the part that is over, and state the verdict in words above ("Over budget from 27 Nov", marked as a forecast if it is one).
- **A forecast shows its assumption**: the rate, what it leaves out and what must hold ("$207 a day, if the re-index job ends today"). One freak day is not the rate.
- **Values without hover.** The value the reader came for is printed. A tooltip also opens on tap and with the arrow keys, and lists every series at that point with units. Each chart has a text equivalent: a table with the same numbers (it may be visually hidden), or one sentence for a simple chart.

Check:
- Render with a hole of three intervals, one real zero and an open period: all three look different. Search chart code for `?? 0`, `|| 0`, `connectNulls` and `spanGaps`.
- The lowest tick on every bar and area chart is 0; switch the period, and the top tick does not change, or the chart says that the scales differ.
- Filter out the first series: the others keep their colours. In greyscale each series can still be named.
- With the title covered, a reader can say whether a limit is passed, and by how much.
- Every chart in the DOM has an accessible name and a table or summary.

## Tables

- Numbers align right with their header, with the same decimals down a column and the unit in the header; text aligns left. The header stays visible when the table is taller than the view.
- On phones keep the 2–3 columns that decide and move the rest to the detail layer, or fix the first column and scroll inside the table, never the page.
- Actions sit where they apply: the whole table, above it; one column, in its header with the current sort shown; one row, at its end (at most one visible, the rest in a menu); several rows, in a bar that appears with a count only while something is selected.
- Clicking a row opens its detail layer; another page is a link in a cell.

Check: at 375px the page has no sideways scroll; computed `text-align` of a numeric header and its cells match; with nothing selected, no bulk action shows.
