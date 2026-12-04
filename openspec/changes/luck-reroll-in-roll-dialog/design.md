# Design

## Context

`rollAction` (`src/mixins/dice.js`) rolls the to-hit with `rollD`, which keeps the reroll
offers that apply on the roll (`toHit.rerolls`, natural-1 offers only on a 1). It decides the
critical hit there (natural ≥ crit range, or `critOnHit`), and rolls the damage dice with that
critical state before the dialog opens. `hk-single-roll.vue` shows the to-hit, works out
hit or miss in `checkHitOrMiss`, and lists the offers as notes. The card's button uses
`rerollD`, which rolls again, picks the kept roll, consumes a single-use offer and shows a
toast.

## Goals / Non-Goals

**Goals:**
- One reroll path for the card and the dialog, so `keep`, `reroll_bonus`, `with_advantage`
  and `consume` behave the same.
- Damage only changes when the critical state does.

**Non-Goals:**
- Rerolling damage dice for effects (Great Weapon Fighting style); this is d20 only.
- Rerolls in the public initiative or the player's view.

## Decisions

- **Split `rerollD`.** A `rerollRoll(roll, reroll, extras)` helper returns `{ kept, again,
  note }` and consumes the offer. `rerollD` uses it and shows the toast; the dialog uses it
  without a toast. Alternative: call `rerollD` and read its result, but the dialog would then
  show a stray toast.
- **Keep the crit range on the action.** `rollAction` stores the attacker's `critRange` and
  `critRangeNames` on the action next to `crit`, so the dialog can re-check a new natural die
  without collecting the effects again. `critOnHit` already lives on the action.
- **Reroll damage only on a critical change.** When the old and new critical state differ,
  the dialog rolls that action's damage again through the same roll code with the new state.
  Alternative: always reroll the damage; rejected because a reroll from Luck shouldn't
  change damage the DM may already have seen.
- **Hit or miss.** After the reroll, `checkHitOrMiss` runs for that action only, so a hit or
  miss the DM set by hand on another action stays.
- **Once per roll.** The used offer is removed from `toHit.rerolls` (or the save's offers)
  and the reroll note added, so the button disappears.

## Risks / Trade-offs

- [Duplicates (Mirror Image) were checked against the first to-hit] → rerun the duplicate
  check for that action after a reroll, as the dialog does when the target changes.
- [Triggers already fired for the first result (`on_crit`, `on_hit`)] → triggers fire when
  the DM applies the roll, not when it is rolled, so the applied result is the one that
  counts; verify this in `fireRollTriggers` while implementing.
