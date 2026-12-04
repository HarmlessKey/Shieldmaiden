# Proposal

## Why

In the roll dialog a reroll effect such as Luck only shows a note ("Luck: reroll the 1"), so
the DM has to reroll the to-hit by hand and work out the new hit, miss or critical hit
themselves. Checks and saves rolled from the card already get a **Reroll (<effect>)** button.
Testers asked for the same button in the dialog (review of #366).

## What Changes

- The to-hit of an attack in the roll dialog gets a **Reroll (<effect>)** button for each
  reroll offer that applies, next to the note, with the same rules as the card's button: same
  modifiers plus `reroll_bonus`, Advantage when `with_advantage` is set, and the new, higher
  or lower roll kept as `keep` says.
- The kept roll replaces the to-hit: its total, its natural die, hit or miss against the
  target's AC, and whether it is a critical hit (natural 20, or the attacker's crit range).
- When the reroll changes whether the attack is a critical hit, that action's damage is
  rolled again with the new critical state. Otherwise the damage stays as rolled.
- A target's saving throw rolled in the dialog gets the same button for the target's reroll
  offers (Luck on a natural 1).
- A reroll with `consume` is used up when the button is used, as on the card. The button is
  offered once per roll: after it is used it is gone, and the note says what was rerolled.
- The note stays for offers whose condition the tracker can't check ("Indomitable: failed
  save"): those still get the button, as on the card.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `effects-roll-modifiers`: "Rerolls are offered, not applied" changes for rolls in the roll
  dialog, from a note only to a Reroll button that rerolls the to-hit or the target's save and
  updates hit, miss, critical hit and damage.

## Impact

- `src/components/hk-components/hk-rolls/hk-single-roll.vue`: Reroll buttons on the to-hit
  and the target save, re-evaluating hit or miss, critical hit and damage.
- `src/mixins/dice.js`: the reroll of `rerollD` reused without a toast for the dialog, and the
  crit range kept on the action so the dialog can re-check it.
- No data, schema or Firebase changes.
