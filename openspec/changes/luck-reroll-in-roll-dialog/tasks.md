# Tasks

## 1. Shared reroll

- [ ] 1.1 Split `rerollD` in `src/mixins/dice.js` into a `rerollRoll` helper (rolls again, picks the kept roll, builds the note, consumes a single-use offer) and the toast
- [ ] 1.2 Store `critRange` and `critRangeNames` on attack actions in `rollAction`

## 2. To-hit in the roll dialog

- [ ] 2.1 Show a Reroll (<effect>) button per offer on the to-hit in `hk-single-roll.vue`
- [ ] 2.2 On click: replace the to-hit with the kept roll, re-check the critical hit (crit range, natural 20, `critOnHit`), and rerun hit or miss and the duplicate check for that action
- [ ] 2.3 When the critical state changed, roll that action's damage again with the new state
- [ ] 2.4 Remove the used offer and add the "rerolled" note

## 3. Target save in the roll dialog

- [ ] 3.1 Show the target's reroll offers on a save rolled in the dialog, with the same button
- [ ] 3.2 On click: replace the save total and its result against the DC, and add the note

## 4. Checks

- [ ] 4.1 `npm run lint` passes
- [ ] 4.2 Update the effects documentation page (`src/docs/effects.md`) on rerolls
- [ ] 4.3 Add the scenarios from the spec to the PR's manual test plan
