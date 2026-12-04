# Proposal

## Why

The combat card shows only an NPC's walking Speed. A creature without a walking Speed, such as
a fish with only a swim Speed, shows no Speed at all. A creature with several Speeds, such as a
dragon that can fly, hides every Speed except walking. The DM has to open the full stat block
during combat to see how a monster can move.

## What Changes

- The Speed stat on an NPC's combat card shows the walking Speed. When there is no walking
  Speed, it shows the first other Speed in the order the stat block lists them: swim, fly,
  burrow, climb. The label and
  icon name the Speed that is shown, for example "Fly Speed".
- Each Speed type gets its own icon: walk, fly, swim, climb and burrow.
- When an NPC has more than one Speed, hovering the Speed stat opens a popover. The popover lists the other Speeds, each with its icon, its name and its value.
- The values follow effects and manual bonuses, as the shown Speed already does. A Speed that
  effects changed is marked in the popover in the same way as on the card.
- Players and old-format NPCs (Speed stored as text) are unchanged. They have a single Speed
  field.

## Capabilities

### New Capabilities
- `combat-card-speeds`: how the combat card shows an entity's Speeds: which Speed is shown, its
  label and icon, and the popover that lists the other Speeds.

### Modified Capabilities
<!-- None: effects-stat-modifiers already applies `speed` to every Speed and the specific
     speed sub-types to their own Speed. This change only shows those values. -->

## Impact

- `src/components/combat/entities/Card/CardDetails.vue`: the Speed stat, its label and icon,
  and the new popover
- `src/utils/entityFunctions.js`: `displayStats` (the shown Speed falls back to another Speed)
  and a helper that lists an entity's Speeds with their icons and labels
- `src/components/combat/entities/EffectModifiedValue.vue`: resolves the `speed` field to the
  Speed actually shown, so the effect highlight and tooltip match the fallback Speed
- No data model, Firebase or dependency changes. The icons come from the Font Awesome kit the
  app already loads.
