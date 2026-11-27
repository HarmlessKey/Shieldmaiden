# Tasks

## 1. Speed data helper

- [x] 1.1 Add `SPEED_TYPES` (field, type, label, icon for walk, swim, fly, burrow, climb, in that order) to `src/utils/generalConstants.js`; verify with `npm run lint`
- [x] 1.2 Add `speedList(entity)` to `src/utils/entityFunctions.js`. It returns the entity's truthy Speeds in `SPEED_TYPES` order, or a single walk entry for an entity with a `speed` field (players, old NPCs). Make `displayStats().speed` use its first value. Verify with a scratchpad script covering: walk+fly, swim+fly (no walk), walk 0 + fly, no Speeds, a player `speed` and an old NPC text `speed`
- [x] 1.3 Check each chosen icon (`fa-running`, `fa-swimmer`, `fa-dove`, `fa-shovel`, `fa-mountain`) against the Font Awesome kit's icon set. Swap any missing one and record it in design.md

## 2. Card Speed stat

- [x] 2.1 In `CardDetails.vue`, take the Speed stat's label and icon from `speedList(full_entity)[0]` (keep "Walk Speed" with the running icon for players and old NPCs); verify with `npm run lint` and by reading the template for one `data`/`computed`/`methods` block each
- [x] 2.2 In `EffectModifiedValue.vue`, resolve `field: "speed"` to the shown Speed's field when `entity.speed` is undefined, so a fly-only monster's `fly_speed` effects highlight and list in the tooltip; verify with `npm run lint` and the scratchpad script from 1.2
- [x] 2.3 Make the Speed stat open the bonuses drawer for `speed` plus each specific Speed bonus key the entity has (`swim_speed`, `fly_speed`, `burrow_speed`, `climb_speed`); verify that these keys are in the drawer's bonus list (`effectFunctions.js`) and run `npm run lint`

## 3. Other Speeds popover

- [x] 3.1 Show no marker for the other Speeds (user decision); verify with `npm run lint`
- [x] 3.2 Attach a `q-tooltip` to the whole Speed column that lists the other Speeds (icon, label, value in ft.) in stat block order. Mark changed values in blue through `EffectModifiedValue` without a nested tooltip. Verify with `npm run lint`, and by checking the template against the spec scenarios "Monster with several Speeds", "Fallback Speed is left out of the popover" and "Grappled monster with several Speeds"

## 4. Integration check

- [x] 4.1 Run `npm run lint` on the whole project. Walk through every scenario in `specs/combat-card-speeds/spec.md` against the code paths, and note any that need a manual check in the app by the user (hover behaviour, icon rendering)

## Workflow follow-up

- The user checks the card in the running app: a walk+fly monster, a swim-only monster, a Grappled flyer and a player
- Archive the change with `/opsx:archive` once it is merged into `develop`
