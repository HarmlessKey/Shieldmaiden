# Proposal

## Why

An NPC ability with a recharge (Breath Weapon, Recharge 5–6) is rolled for automatically at the
start of the creature's turn, in the `turn` watcher of `src/components/combat/top/index.vue`. The
DM only sees a warning afterwards ("4 Was rolled for a recharge of 5-6.") and can't roll it
themselves, with physical dice or otherwise, or overrule the result. Concentration saves, repeat
saves and Undead Fortitude already work differently: a prompt with **Roll / Succeeded / Failed**
that leaves the DM in control. Recharge should work the same way.

## What Changes

- At the start of a creature's turn, every spent ability with a dice recharge (`"5-6"`, `"6"`)
  gets a **recharge prompt** instead of an automatic roll. The prompt has three buttons:
  - **Roll**: rolls the recharge die, shows the roll, and recharges the ability when the roll is
    within the range; otherwise it stays spent
  - **Succeeded**: recharges the ability (its limited use is removed)
  - **Failed**: the ability stays spent
- The prompt is queued through the store's effect prompts (`ADD_EFFECT_PROMPTS`, new kind
  `recharge`) and shown by `EffectTriggerNotifier`, like the Concentration save prompt.
- A new prompt for the same ability replaces one that is still open, so ignored prompts don't
  stack up over rounds.
- Unchanged: abilities that aren't spent get no prompt; `"rest"` recharges are not rolled; turn
  limits (`limit_type: "turn"`) and used legendary actions still reset by themselves.

No data changes: `recharge` and `limited_uses` keep their shape.

## Capabilities

### New Capabilities
- `npc-recharge`: how the DM's combat tracker handles NPC abilities with a recharge at the start
  of the creature's turn.

### Modified Capabilities
None.

## Impact

- `src/components/combat/top/index.vue`: the `turn` watcher queues recharge prompts instead of
  rolling; the turn-limit and legendary resets stay.
- `src/components/combat/EffectTriggerNotifier.vue`: a `recharge` prompt kind with Roll /
  Succeeded / Failed.
- `src/store/modules/runEncounter.js`: no new actions; the prompt resolves through
  `remove_limitedUses`.
