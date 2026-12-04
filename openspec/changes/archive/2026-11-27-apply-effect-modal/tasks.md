# Tasks

Verification is static (`npm run lint` and reading the code); running the app is left to the
user.

## 1. Form

- [x] 1.1 In `ApplyEffect.vue`, remove the Cancel/Apply button row and the `cancel` event; keep `apply()` as the method that emits the application; add an immediate watcher that emits `status` with `{ valid, replace: plan.action === "replace" }`; update the component's doc comment and the "inside another form" comment; verify no remaining `$emit('cancel')` and `npm run lint` passes

## 2. Modal

- [x] 2.1 In `EffectList.vue`, remove the `q-menu` from the apply button and the `.apply-menu` style; add one `hk-dialog` after the list, `persistent`, with `hk-dialog`'s close button in the header, open while `applying` is set (closing clears it), with the `ApplyEffect` for the applying entry (same props as before) under `ref="applyForm"`, listening to `apply` and `status`; verify a single `data`/`methods`/`computed` block each
- [x] 2.2 Header slot: the applying entry's name, with its `hki-` condition icon when it is a condition
- [x] 2.3 Footer slot: Cancel (`bg-neutral-5`, clears `applying`) and Apply (disabled unless the last `status` is valid, "Replace and apply" when it replaces, calls `$refs.applyForm.apply()`), both `type="button"`
- [x] 2.4 Scrolling: give the modal a card class and style it with `::v-deep` so the card has a viewport-bounded `max-height` and no `margin-top`, the header and footer don't shrink, and only `.card-body` scrolls (`flex: 1 1 auto; min-height: 0; overflow-y: auto`)
- [x] 2.5 Check that shift+click still applies directly and opens the modal when a choice is missing (`quickApply` sets `applying`), and update the component's doc comment from "popover" to "modal"
- [x] 2.6 Drop `dense` from the apply form's inputs (its own selects and inputs, and `ApplicationDuration`), now that the modal has room for the app's regular input size
- [x] 2.7 Show avatars in the Caster select: the options as `BasicEntity` (color label, avatar and name, as in Select Actor), the selected caster's `Avatar` in the select's leading `prepend` slot; caster options get an `avatar` entity, the encounter entity in `applyEffect.js` and `{ name, img: storage_avatar || avatar, entityType: "player" }` in `campaignCasters`; the campaign Effects drawer uses `campaignCasters` instead of its own list; "None" has no avatar

## 3. Wrap-up

- [x] 3.1 Run `npm run lint` and verify it passes
- [x] 3.2 Run `openspec validate apply-effect-modal` (if the CLI is available) and verify it passes — skipped: the `openspec` CLI isn't installed on this machine
