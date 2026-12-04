# Design

## Context

Limited uses live in `entity.limited_uses[<group>][<index>]`; `set_limitedUses` spends an
ability and `remove_limitedUses` makes it available again. The `turn` watcher in
`src/components/combat/top/index.vue` walks the current creature's groups on every turn change:
turn-limited abilities and recharge abilities are removed from `limited_uses`, except that a
dice recharge is first rolled with `rollD` and kept spent on a low roll, with a `$snotify`
warning showing the result. Used legendary actions (`limited_uses.legendary_actions
.legendaries_used`) are reset there too.

Effect prompts are queued with `ADD_EFFECT_PROMPTS` and shown by `EffectTriggerNotifier`
(mounted once in RunEncounter), which turns each `kind` into a toast. `concentration_save`,
`save` and `drop_to_one` are the Roll / Succeeded / Failed prompts this change copies.

## Goals / Non-Goals

**Goals:**
- The DM decides every recharge: roll in the tracker, or report a result rolled at the table.
- Same look and behaviour as the other Roll / Succeeded / Failed prompts.

**Non-Goals:**
- Moving the turn-start limited-use logic out of `top/index.vue` into the store. Worth doing,
  but it isn't needed for the prompt and would widen the change.
- Recharge for player characters or companions, `"rest"` recharges, and changes to how
  abilities are spent.
- Showing the prompt on the player screen.

## Decisions

### D1. Queue a `recharge` effect prompt from the turn watcher

The watcher keeps deciding *which* abilities need a recharge, and commits one prompt per spent
dice-recharge ability instead of rolling:

```js
{
  kind: "recharge",
  id: `recharge:${key}:${category}:${index}`,
  holderKey: key,
  holderName: entity.name,
  category,
  index,
  abilityName: ability.name,
  recharge: ability.recharge,   // "5-6" or "6"
}
```

Routing it through the effect prompts, rather than a toast built in the top bar, keeps every
Roll / Succeeded / Failed prompt in one component and uses its existing toast styling.

Alternative rejected: keep the toast in `top/index.vue` with buttons. It would duplicate the
prompt code and the top bar isn't where prompts belong.

### D2. Resolving uses `remove_limitedUses` only

Recharged → `remove_limitedUses({ key, category, index })`; not recharged → nothing. Resolving
an ability that was made available in the meantime (the DM clicked it) is harmless.

### D3. Roll with `rollD`, not `rollEffectCheck`

A recharge is a plain die roll, not a save: no modifier, no Advantage, and roll modifiers
(Bless, Bane) don't apply. `rollD({}, die, 1, 0, "Recharge <ability>", <creature>, true)`
shows the roll toast and returns its total. The range is parsed as today: `"5-6"` → low 5,
die 6; `"6"` → low 6, die 6. A small helper `parseRecharge(recharge)` in
`src/utils/generalFunctions.js` returns `{ low, die }` (or `undefined` for `"rest"`/invalid), so
the watcher and the notifier read it the same way.

### D4. One open prompt per ability

The notifier keeps open recharge toasts by prompt id in a non-reactive map (like
`openReactionPrompts`). Showing a prompt with an id that is still open removes the old toast
first; resolving or closing removes it from the map.

## Risks / Trade-offs

- **Turn changes backwards** (the DM steps back to a previous turn) fire the watcher too, as
  today; now they show a prompt instead of rolling, which is easier to ignore. → Acceptable.
- **More clicks per round** for creatures with several recharge abilities. → The DM can still
  resolve each with one click (Roll), the same cost as a Concentration save.
- **The automatic roll disappears**, so a DM who ignores the prompt never gets the ability back.
  → The prompt stays open until answered, and the next turn shows it again (D4).
