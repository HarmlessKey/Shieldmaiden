# Design

## Context

- `CardDetails.vue` renders a fixed `stats` map (AC, HP, Speed, initiative). The Speed entry
  has a hard-coded label "Walk Speed" and the icon `fas fa-running`. Its value comes from
  `displayStats(entity).speed`, which is `entity.speed || entity.walk_speed`.
- `full_entity` is the effective entity. Non-old NPCs carry `walk_speed`, `swim_speed`,
  `fly_speed`, `burrow_speed` and `climb_speed`. Only truthy values are copied
  (`entityFunctions.js`, NPC stats), so a Speed of 0 is already missing. Players and old-format
  NPCs carry a single `speed`, which is a number for players and text for old NPCs.
- Effects already change every Speed field and record `stored` and `effect_modifiers` per
  field (`statFields` in `effectFunctions.js`). `EffectModifiedValue` maps `field: "speed"` to
  `walk_speed` when `entity.speed` is undefined.
- `displayStats` is only used for `speed` on the card. Other callers read AC and HP.
- Icons are Font Awesome classes from the Pro kit loaded in `index.template.html`. The Pro set
  is already in use (`fa-swords`, `fa-chevron-double-up`).

## Goals / Non-Goals

**Goals:**
- One helper that returns an entity's Speeds in stat block order, with field, label and icon,
  so the card and the popover use the same source.
- Keep effects highlighting and the bonuses drawer working for whichever Speed is shown.

**Non-Goals:**
- Changing players or old-format NPCs (single `speed` field, no type information).
- Hover-specific Speed qualifiers such as "(hover)". The data model has no field for them.
- Changing the stat blocks in `ViewEntity.vue` or the compendium.

## Decisions

### A `speedList(entity)` helper in `entityFunctions.js`

It returns `[{ field, type, label, icon, value }]` for each Speed with a truthy value, either
the effective value or the value before effects (`entity.stored`). Checking `stored` too means
a Grappled entity, whose effective Speeds are all 0, still lists its Speeds at 0 rather than
losing the stat. The order
is walk, swim, fly, burrow, climb, which matches the existing stat block text. When the entity
has a `speed` field (players, old NPCs), it returns a single walk entry for `speed`, as now.

A constant `SPEED_TYPES` defines field, label and icon per type. It lives in
`generalConstants.js` next to the other shared constants.

`displayStats` uses `speedList(entity)[0]?.value` for `speed`. Because the fallback is applied
there, the existing `v-if="displayStats(full_entity)[key] !== undefined"` still hides the stat
when the entity has no Speed.

*Alternative:* compute the list inside `CardDetails`. Rejected: `EffectModifiedValue` also needs
to know which field the shown Speed is, and a shared helper keeps the order in one place.

### Icons

| Type   | Icon               | Why                                                       |
|--------|--------------------|-----------------------------------------------------------|
| Walk   | `fas fa-running`   | Already used for Speed on the card; unchanged for players |
| Swim   | `fas fa-swimmer`   | Person swimming                                           |
| Fly    | `fas fa-dove`      | Bird in flight, readable at small size                    |
| Burrow | `fas fa-shovel`    | Digging (Pro icon)                                        |
| Climb  | `fas fa-mountain`  | Climbing a slope; FA has no person-climbing glyph          |

The kit loads Font Awesome 5.15.4 Pro (`"version":"5.15.4","license":"pro"` in the kit
script). All five names exist in that version: `running`, `swimmer`, `dove` and `mountain` in
the free solid set, `shovel` in Pro solid. Checked against the 5.15 icon list, not the kit's
own CSS, so the icons still need a visual check in the app.

### Label and icon of the shown Speed

The static `stats.speed` entry keeps its `bonus` key. The template takes the label and icon
from `speedList(full_entity)[0]` when `key === "speed"`. For players and old NPCs, this is the
walk entry, so they still show "Walk Speed" with the running icon.

### Popover on the whole stat, no marker

The popover is a `q-tooltip` on the whole Speed column (label and value): one row per other
Speed with icon, label and value in feet. This makes it easy to hit, and clicking the value
still opens the bonuses drawer. There is no marker on the card that signals more Speeds; the
user chose to leave it out.

Trade-off: when effects changed the shown Speed, hovering the value also shows the
`EffectModifiedValue` tooltip, so both tooltips open at once. On touch devices a q-tooltip
shows on long press.

Each row in the popover renders its value through `EffectModifiedValue` with
`field = entry.field`, so a changed Speed is marked in blue as on the card. The nested tooltip
of each row is not shown, because the popover itself is a tooltip. Use the existing `changed`
state (field in `entity.stored`) for the highlight.

*Alternative:* a `q-menu` opened on hover. Rejected: Quasar 1 `q-menu` has no hover trigger,
and adding one would need manual timers.

### `EffectModifiedValue` resolves `speed` to the shown field

`resolvedField` for `speed` becomes `speedList(entity)[0]?.field ?? "speed"` when
`entity.speed` is undefined. A fly-only monster with a `fly_speed` bonus then shows the effect
highlight and tooltip for `fly_speed`. The current behaviour (`walk_speed` for NPCs, `speed`
for players) doesn't change.

### Bonuses drawer opens for all Speeds

`openBonuses` already accepts an array. For `key === "speed"`, the card passes `["speed",
...other speed bonus keys the entity has]`. The other keys are `swim_speed`, `fly_speed`,
`burrow_speed` and `climb_speed`, which are already in the bonus list. `walk_speed` has no
bonus key of its own. Its bonuses go through `speed`.

## Risks / Trade-offs

- [Without a marker, the DM may not know there are more Speeds to hover for] → Accepted by the
  user. The label of the stat still says which Speed is shown.
- [An FA icon name doesn't exist in the kit] → Check each glyph during implementation (task
  1.3) and swap it for another icon before finishing.
- [Changing `displayStats.speed` affects other callers] → Only `CardDetails` reads `speed` from
  `displayStats`. This was confirmed by searching the code.
