# AI and agent interfaces

Read when a product shows model output: chat, assistants, agents that use tools, generated documents or answers. It adds to `flows.md`; the anchor still supplies every value. Component kits for this are a good source of behaviour and a poor source of looks (`ai-tells.md`, When a library is involved).

## States

Add these to the state table of any answer or run. Generated designs usually leave them out.

| State | Reader sees | Next action |
|---|---|---|
| Sent, nothing back yet | their message in place; a status where the answer will start | Stop |
| Waiting for the reader | motion stopped; the request is the protagonist | Approve, or answer |
| Stopped by the reader | the text so far, marked Stopped, not styled as an error | Continue or Retry |
| Cut off (length) | the text, and that it is incomplete | Continue |
| Failed | the text so far, and the cause in plain words at that spot | Retry |
| Refused | that it will not do this | the nearest thing it can do |
| Connection lost, run continues | "Reconnecting", and that the work goes on | wait; no Retry yet |

The label is Continue only if the text really continues; if it starts over, the label is Retry.

**Outcome first.** Every settled state opens with one line on what did and did not happen, actions that reached other people included: "Moved to Tue 12 Jan. Email sent to 4 people", "Nothing was moved or sent". Detail follows it. When a run stops before any text exists, its steps stay open in place of the text.

Check: render each state. From the first line alone a reader can say what was done and what was not. The stopped and failed renders still hold the partial text or steps, and each state shows its next action.

## Steps

- One step is one line of plain text in the text column: verb and object, then duration or count in secondary colour ("Ran tests · 14s"). The tense carries the state: Running, Ran, Failed to run, Denied. No card, pill or icon per step; colour only on a failure.
- Reasoning, tool calls, searches and sub-agents all use this form. An approval or a question to the reader is not a step and sits outside the list.
- While the run is active or waiting, the last few finished steps (about 4) stay in view, each with what it found ("Checked 4 calendars: Dana and Luis free"); earlier ones fold above them. A result appears only once its step has ended. Just before the first word of the answer, the steps fold into one summary ("Used 6 tools · 14s"), so that nothing jumps later; a failure stays visible. Arguments and short results open in place, the one exception to principle 7; long output opens in the product's detail overlay.
- While a run is active, one element moves: a status line where the next content will appear. It names the current step ("Reading 12 pages") and, after a few seconds, the time elapsed. A percentage only when the total is known. When the reader must act, motion stops and the line says so.
- Reasoning is one folded line ("Thought for 12s"), quieter than the answer. If it opens and closes by itself, the reader's own click wins from then on.

Check: in the running render, a fresh reader says what has been done so far without opening anything. Render a finished turn with six steps. The answer is seen first at 25%, no function name shows at rest, and the states read in greyscale. Count running infinite animations: one while working, none while waiting or done. Stop mid-run: no line still says it is running.

## Streaming and scroll

- **Never move the reader.** Follow new text only while they are at the bottom (within about 100px). Scrolling up, selecting text or opening a step stops following; one "Jump to latest" control appears, and pressing it resumes. On send, prefer placing the question near the top so the answer grows into the space below.
- The answer starts where the status was and only grows downward. The status goes the moment text arrives, even within its usual minimum time (the exception to Loading in `flows.md`).
- Unfinished Markdown never shows raw: treat an open bold or code run as closed, show a table from its complete header row and a code block from its first full line. Sources and actions appear below once the text ends.
- Settled text never animates again. No per-letter blur, colour or typewriter effect unless the anchor asks.

Check: scroll up 300px mid-answer and wait for more text; `scrollTop` and the top visible line are unchanged, and the control is visible. Replay a recorded answer with a table and a code block in a frame burst: no visible `**` or pipe rows, and no earlier line changes its position.

## Composer

- While the run works, Send's position holds an enabled Stop, including before the first word; for about 500ms after the two swap, a click does nothing. While it waits for the reader, the request's own Deny takes Stop's place.
- The field stays editable. A message sent mid-run joins a visible queue (edit, remove), or the draft stays and the screen says why it cannot be sent yet. If the button queues while the field has text, Stop stays in view elsewhere.
- The composer may do without a visible label if it has an accessible name; other fields may not. Beside Queue and Stop, the field keeps room for a short message at 375px.
- On failure the text and attachments are still there.
- Enter and input methods: `flows.md`, Keyboard and gestures.
- Screen readers hear each new step and the finished answer once, not every token, and focus stays in the field when an answer arrives.

Check: click Send three times quickly; one message goes out and the run is not cancelled. Fail a request; the draft is intact. The thread has `role="log"`, and text still arriving is under `aria-busy`.

## Approvals

- Ask before what is hard to undo or reaches other people: send, pay, delete, publish, change access. Do not ask for reading, searching or drafting; a reader who is asked about everything approves everything.
- Show, in order: the action as one sentence with its object and amount ("Send this email to 3 people"), the inputs that matter, a preview of the result, and whether it can be undone. The button names the action, with Deny beside it as a secondary button, not a text link, and Edit when the content can be corrected. Recipients are full addresses, removed one by one, and those outside the organisation stay marked while editing. Deny says what else it cancels when one request covers two actions. State only what is known: someone not yet asked has not "not answered". A destructive action is never what Enter does by default.
- While pending it is the protagonist, with the reader's own message still in view above it on desktop, and it stays reachable from any scroll position. At 375 × 812 the action, who it reaches, and the buttons fit without scrolling; a long preview is cut at a line with "Show all", not faded under the buttons. Once answered, it becomes one line with the outcome ("Sent email to 3 people").
- If the approved action fails, offer Retry and a way back to the request, and say which part already happened.
- A standing permission is a separate choice: it states what it allows, where and for how long, is never the filled button, and can be revoked later.

Check: show only the request to a fresh reader; they can say what will happen, to whom, and whether it can be undone. No raw JSON or function name in the main line.

## Sources

- A quiet marker sits directly after the claim it supports; its accessible name is the source's title. Hover, focus or a tap previews title, site, date and the passage used. One line after the answer ("Used 3 sources") opens the full list.
- A claim with no source is worded as such. Never show a confidence percentage that is not a real, explained measure.

Check: pick three factual claims on the render; each has a marker, or wording that says it is unsourced. At 375px a tap on a marker opens the preview.

## Versions and long runs

- Retry keeps the earlier answer, one click away ("2 / 2"). Editing a sent message or going back to an earlier point says beforehand what is left behind ("3 later replies stay on the previous version"), or offers Undo.
- Message actions appear once the answer ends, and are visible without hover on the latest answer and on touch.
- Leaving and returning, or reloading, shows the same run and its elapsed time. Say that a run keeps going only if it does.
- A list of runs shows name, state in words (Needs you, Running, Done, Failed) and time or result, Needs you first. The end state is a receipt: what changed, what failed, total time. When steps are costly, show the plan and let the reader change it before it runs.

Check: retry once and reopen the first answer. Edit an early message and find the consequence stated before sending. Reload mid-run: the same run is there. In the list, a fresh reader names the one that needs them first.
