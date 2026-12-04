# Design

## Context

`EffectList.vue` is the one list used by every effects drawer (Effects, Conditions) and every
bonus drawer. Each entry's apply button contains a `q-menu` (300px wide) with `ApplyEffect.vue`
in it. `ApplyEffect` renders the whole form plus its own Cancel/Apply button row, and emits
`apply` (the application) or `cancel`. `EffectList` tracks the open entry in `applying`.

The app already has `hk-dialog` (a `q-dialog` wrapping `hk-card` with a header slot, a body and
an optional footer slot) and uses `persistent` dialogs elsewhere (`DemoStartDialog`,
`TutorialFinishedDialog`). `.hk-card` is already a flex column.

## Goals / Non-Goals

**Goals:**
- Apply form in a persistent modal: the effect's name in the header, the form in a scrolling
  body, Cancel and Apply in a footer that stay visible.
- One change in `EffectList`, so every drawer gets it.

**Non-Goals:**
- Changing the form's fields, validation or the application it produces.
- Changing shift+click, removing, or the list itself.

## Decisions

**One `hk-dialog` per list, not per entry.** The `q-menu` inside each apply button goes away.
`EffectList` renders a single `hk-dialog` after the list, open while `applying` is set, and the
form inside it is for the entry with that id. `persistent` blocks closing on a click outside and
on Escape; `hk-dialog`'s own close button (X, `v-close-popup`) stays, and its hide goes through
the same `@input` handler as Cancel. The header slot shows the entry's name (for
a condition with its `hki-` icon, as in the list). Because `q-dialog` renders its content only
while open, the form starts fresh every time it opens, as the popover did.

**Footer buttons live in the modal, the form stays in `ApplyEffect`.** `ApplyEffect` drops its
button row and the `cancel` event. It keeps `apply()` as the method that builds and emits the
application, and reports its footer state with an immediate watcher: a `status` event with
`{ valid, replace }` (`replace` is `plan.action === "replace"`). `EffectList` keeps that in data
and renders the footer: Cancel (`bg-neutral-5`, clears `applying`) and Apply (disabled unless
`valid`, "Replace and apply" when `replace`), which calls `this.$refs.applyForm.apply()`. Both
stay `type="button"`.
- Alternative: move the `hk-dialog` into `ApplyEffect`. Rejected: the form would own the open
  state and the list's `applying` would have to be mirrored in.
- Alternative: footer slot in `ApplyEffect`. Rejected: `hk-dialog`'s footer is a sibling of the
  body, so the buttons can't be rendered from inside the body's component.

**Open state.** `applying` holds the entry (not its id) and a separate `applyOpen` flag drives
the dialog. Cancel and Apply only clear `applyOpen`, so the header and form don't go empty while
the dialog fades out; `q-dialog` destroys the form once hidden.

**Scrolling body.** The modal gets the card class `apply-effect-modal`, styled from a
non-scoped style block in `EffectList` (the dialog is teleported, so scoped styles and
`::v-deep` don't reach it), as `.q-dialog__inner .hk-card.apply-effect-modal` to beat
`hk-dialog`'s scoped margin:
- the card: `max-height` the viewport minus the dialog's own margins, and no `margin-top`
  (`hk-dialog` sets 100px, which would push the footer off small screens)
- the header and footer: `flex: none`
- the body (`.card-body`): `flex: 1 1 auto; min-height: 0; overflow-y: auto`

Only the body scrolls; `q-dialog`'s own inner scroll is never needed because the card fits.
Width: `hk-dialog`'s default (576px, max 95vw); the form's fields are full-width already.

**Shift+click.** Unchanged code path: `quickApply` sets `applying` when a choice is missing,
which now opens the modal.

## Risks / Trade-offs

- [Refs aren't reactive] → validity comes from the `status` event, not from reading
  `$refs.applyForm.valid` in a computed.
- [The `ApplyEffect` comment about being inside another form (a bonus drawer)] → the dialog is
  teleported to `body`, so it no longer is; keep `type="button"` anyway and update the comment.
- [Persistent modal with Escape disabled] → keyboard users close it with Cancel; focus starts in
  the form, and Tab reaches the footer.
