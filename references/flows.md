# Flows: information system and interaction logic

Read before designing any screen in New; in Improve and Revise when the change touches navigation, a multi-step task, a form, an async action or a destructive action. Screens are views of a system, so model the system first and derive the screens from it.

## Part A: the model

Write the four parts into `DESIGN-NOTES.md` (or a `FLOWS.md` beside it). Each has a completion criterion.

**1. Objects.** List the things the product holds, their key attributes and relations. Each object has one home screen and one name used everywhere (labels, buttons, URLs, notifications). Done when every noun on every planned screen is one of these objects or an attribute of one, and no object has two names.

**2. Tasks.** For each trigger in the job sentence, write the shortest path as numbered steps. Count steps and decisions. Remove or default every step the system can do itself: do not make the reader configure what you can decide, or type what you already know. Done when each trigger has a path, and every remaining step is either a real decision or real input.

**3. States.** For each object and each async action, a small table of states and transitions: empty, loading, partial, error, offline, cancelled, expired, permission denied, success, undone, and any domain states (draft, confirmed, past). Split "empty" by its reason (Part B, Empty places); for model output add the states in `ai-interfaces.md`. For each: what the reader sees, and the next action available. Done when no state lacks a visible next action (even if it is "nothing to do; here is when this changes"). In a prototype, open states by URL parameter; a switcher for them stays out of the product's layout.

**4. Navigation.** Where each object lives, how the reader reaches it from each trigger, how they get back, what the URL and the back button do, and what persists across leaving and returning (filters, scroll position, drafts, the open tab). Then write the lookup list: the 5–10 questions the reader will ask in the middle of the task, including those that cut across objects ("what is still unpaid, and how much?", "which one was that?"). Give each a path of at most two taps from the home screen; add search or a flat list when a collection outgrows about 30 items. Done when every screen has a defined way back, every shareable view has a URL and every lookup question has a path.

### Worked example: clinic appointment booking

Objects

| Object | Key attributes | Relations | Home |
|---|---|---|---|
| Appointment | time, clinician, type, status | belongs to patient; uses a slot | Appointments |
| Slot | start, length, clinician | free or held by one appointment | inside Book |
| Clinician | name, specialty | has slots | clinician detail |

Task: "book a check-up next week" = 1 choose type (defaulted to the last one) → 2 pick a slot (week view, nearest free first) → 3 confirm. 3 steps, 1 decision. Patient details are not asked; they are known.

States of Appointment

| State | Reader sees | Next action |
|---|---|---|
| Holding slot (async) | the slot marked as held, button shows progress | Cancel |
| Slot taken meanwhile | inline message on the slot, nearest alternatives | Pick another |
| Confirmed | time, place, what to bring | Add to calendar, Reschedule, Cancel |
| Cancelled | struck row for 5s with Undo | Undo, Book again |
| Past | moved to History | Book follow-up |
| Offline | last known list, a line saying it may be out of date | Retry |

Navigation: Appointments is home; Book opens as a page with its own URL; back from Book returns to Appointments with scroll kept; an unfinished booking keeps its chosen type for 24 hours.

## Part B: rules with checks

**Input and validation**
- Validate on blur or on submit, not on the first keystroke; once a field has shown an error, re-check it as the reader types so the error clears promptly.
- The message sits next to the field and says what to do ("Use 5–20 characters"), not just what is wrong.
- Never clear the form on error. Keep drafts across leaving and returning.
- The right input type and keyboard (email, tel, numeric, date); autocomplete attributes set; sensible defaults from what is known.
- Check: submit an invalid form; every error is beside its field, focus moves to the first, nothing typed is lost.

**Destructive and irreversible actions**
- Reversible: act at once and offer Undo. Irreversible: confirm first, and the confirmation names the consequence ("Delete 3 invoices. This cannot be undone.") with the verb on the button ("Delete invoices").
- After a delete, focus moves to the next item, else the previous one, else the empty state. Undo puts the item back in its original place, with its counts. A `role="status"` region already in the page announces the removal and the undo.
- When the system asks permission for its own action, see Approvals in `ai-interfaces.md`.
- Check: every delete either has Undo or a confirmation that names what is lost. Delete by keyboard: `document.activeElement` is the neighbour, not `body`.

**Choice controls**
- Switch: takes effect immediately, in lists that save on their own. Checkbox in a form: applies on save. One on/off thing is never two radios.
- One of 2–5 short options: segmented control. Options that each need a line of explanation: radios, stacked. 6 or more, or labels that change or grow: select. Hundreds: searchable select that says when nothing matches.
- A select holds a value and shows it; a menu holds actions and keeps its own label.
- Check: list each control with its option count and when it takes effect.

**Overlays**
- Choose the kind by principle 7's logic. One layer deep: an overlay does not open another overlay of the same kind.
- Dismissing returns focus to what opened it. Closing with unsaved input asks first.
- Menus, popovers and tooltips stay whole inside the viewport less 16px, clear of sticky headers and bottom bars: about 8px from the trigger, else flip, then shift, then cap the height and scroll inside. Use the top layer or a portal so no scrolling parent clips them; re-place on scroll, resize and content change. Toasts sit 16px above a bottom bar.
- A dialog is at most the viewport less 16px at each edge (`max-height` in `dvh`). Its title, close and action row stay put; only the body scrolls, with a hairline where it passes under them.
- A task with steps stays in one overlay and replaces its content: one job and its own title per step. The corner control closes on the first step and becomes Back, in the same place, on later ones; Back keeps what was entered. More than about 3 steps, or a need for a URL: a page.
- Opening a dialog does not move the page: when it locks scrolling, the page scroller has `scrollbar-gutter: stable`. Check in code, since `shot.mjs` hides scroll bars.
- Check: at the smallest and largest widths open from the last visible row, the rightmost header control and inside a scrolling panel; nothing is cut off or covers a bar. With the longest content at 375 × 560, title, close and the primary action are all visible.
- Check: open, dismiss with Escape, with the close button and by clicking outside; focus lands back on the trigger.

**Feedback channel** (most specific first)
- Inline next to the cause → status in place of the control ("Saving…" → "Saved") → toast for confirmations that need no action → notification for things the reader needs later.
- Anything that requires action never lives only in a toast. Status toasts stay about 3–5s; toasts with Undo at least about 5s; both pause on hover and focus. One toast at a time.
- Progress turns into its result in the same place.
- Check: every async action has a visible in-place status within about 100ms of input.

**Time-based behaviour**
- Tooltips: about 500ms delay for the first, at once for neighbours in the same group and on keyboard focus; text only. Pressing the trigger hides its tooltip until the pointer leaves.
- Hover cards: open after about 700ms, close about 300ms after leaving; the gap to the card counts as inside. If its main job is an action or typing, open it on click.
- Escape closes either, and the pointer can move onto it. Set the library's own delay options; do not add timers.
- Nested menus: a short open delay (about 200ms), a longer close delay (about 300–400ms) and a safe corridor so a diagonal move toward the submenu does not switch it.
- Touch acts immediately; nothing depends on hover.

**Loading and optimistic updates**
- No loader for waits under about 300ms (the control's own pressed or busy state is still immediate); once a loader shows, it stays at least about 500ms.
- Skeletons only for content whose shape is known, at real sizes. After about 10s, say it is taking longer and let the reader leave or keep it running.
- Optimistic updates only for reversible, nearly-always-successful actions; never for payments, sending to others or permanent deletion. On failure, revert everywhere it showed (row, counts, totals), keep what the reader typed and offer Retry.
- Skeletons are for the first load. When refreshing, filtering, sorting or paging, keep the current content with one quiet mark, then swap. One wait, one indicator, where the reader acted. Show the title, tabs and headers at once, never a lone spinner on an empty page.
- A failed part fails alone: only that card or list changes, at its skeleton's size, and the rest stays usable. Say what did not load, whether anything was lost if known, and offer Retry in place. No status codes, exception names or server text as the message.
- A run that outlives the screen: `ai-interfaces.md`, Versions and long runs.
- Check: delay the response, refresh and burst: the old rows are in every frame, with one indicator. Block one request and render: the rest of the page works.

**Empty places**
- Each reason has its own text, and its own action where there is one. Nothing yet: name what will live here, and one action that makes the first one. Nothing matches: keep the query and filters visible, name them ("No tasks match 'invoice q3'"), offer Clear. All done: say so, no button. No access: name the item and who can grant it, or the plain "none available" when its existence is private. A failure to load is an error, never "no data", and an empty result is never styled as an error.
- The header, tabs, search and filters stay. Size it to its container: a page gets a title, one sentence and a button; a card one row with a quiet action; a list part or menu one line.
- Check: render each reason, including a nonsense search with a filter on, and the screen with everything empty: no two share a text, and at most one button is filled.

**Keyboard and gestures**
- Every action reachable by keyboard, with visible focus. Escape closes the top layer; Enter submits a single-field form.
- Enter that confirms an input-method choice (Chinese, Japanese, Korean) never submits, in any field. In a multi-line field for messages, Enter sends and Shift+Enter adds a line; on touch keyboards Enter adds a line and the button sends. Check: search every Enter handler for an `isComposing` guard; type pinyin, press Enter, and nothing is sent.
- Every gesture has a visible alternative (a swipe-to-delete also has a menu item). Drag cancels on Escape or drop outside.

**Rapid and repeated input**
- Guard double submit: the control shows its in-flight state and ignores repeats. Cancel mid-way works and leaves a consistent state. Exception: a run the reader may want to end shows Stop in that place, not a disabled button (`ai-interfaces.md`).
- When a button in the same place goes from moving on to committing (Continue, then Pay $168), the label names the amount or object, the entered figures stay in view, and it ignores input until the new step has been painted.
- Check: click the submit control three times quickly; one request goes out. Double-click Continue; nothing is committed.

**Content used on site** (at a counter, at a door, on the move)
- The first screen of an item's detail holds what the reader will be asked for: the code in large type with Copy, or the QR code on a white ground in both themes. Then, in the order they need it: how to get in, what to bring, address and phone, money and cancellation.
- New facts that arrive during use (a room number, a changed gate) go into that same place the moment they are known.
- What is needed where the signal is poor works offline.
- Check: from the home render, count taps to the code: at most two. Scan the QR from the phone-width render. Reload with the network off.

**Content tied to dates and times**
- Past, now, next and later look different, and now or next is visible in the first viewport on opening. Past items stay, quieter.
- A reminder sits on the day the reader can still act on it, not on the day it is about. It leaves the strip when its time passes; badges and counts drop it at the same moment.
- Compute countdowns in the time zone of the place, and name the zone when the reader's device may be in another.
- Check: render with `shot.mjs --now` before, during, just after and long after, and once with `--tz` set to another zone. No expired prompt, no wrong countdown, no blank screen, no lost item.

**Handing off to another app** (maps, calendar, phone, mail)
- Open the object there; do not start an action the reader did not choose (show the place, not start navigation). When readers commonly use more than one app for it, let them choose.
- Pass an exact identifier (coordinates, full address, time with zone). A bare name makes the other app guess.
- Check: open every hand-off in the receiving app; it lands on the right object at the right time. If you cannot, report it as not verified.
