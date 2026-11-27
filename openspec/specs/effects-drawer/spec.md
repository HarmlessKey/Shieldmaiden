# effects-drawer Specification

## Purpose

The combat tracker's Effects drawer: where a DM chooses an SRD condition, SRD effect or
custom effect for the campaign's rules edition, fills in how it is applied, and applies or
removes the resulting active effect instances on the targeted entities.

## Requirements

### Requirement: Drawer opens for the targeted entities and from the Conditions option

The tracker SHALL offer an "Effects" option wherever the Conditions and Reminders options
are offered for targeted entities (the targeted-entity options bar with a keyboard
shortcut, the per-entity target menu, and the mobile menu), and so SHALL the set initiative
screen's Overview header for the entities targeted there. Choosing it SHALL open the
Effects drawer for the targeted entities, or for the entity keys passed to the drawer when
opened from a single entity's menu. The drawer SHALL list its targets at the top. With no
targets it SHALL show a prompt to select one or more targets and SHALL NOT offer apply
actions. The Conditions option SHALL stay in the same places, with the same keyboard
shortcut, and SHALL open the Effects drawer in conditions mode for the same targets. There
SHALL be no separate legacy Conditions drawer.

#### Scenario: Open from the options bar
- **WHEN** the DM has targeted two entities and chooses the Effects option
- **THEN** the Effects drawer opens listing both entities as targets

#### Scenario: Open from an entity's menu
- **WHEN** the DM chooses Effects from one entity's target menu
- **THEN** the drawer opens with only that entity as target, regardless of the current targeting

#### Scenario: No targets
- **WHEN** the drawer is open and no entity is targeted
- **THEN** it shows a prompt to select targets and no effect can be applied

#### Scenario: Conditions option opens conditions mode
- **WHEN** the DM has targeted an entity and chooses Conditions (or presses its shortcut)
- **THEN** the Effects drawer opens in conditions mode for that entity, listing only the SRD conditions

#### Scenario: Conditions from an entity's menu
- **WHEN** the DM chooses Conditions from one entity's target menu or from the mobile menu
- **THEN** the Effects drawer opens in conditions mode with only that entity as target

#### Scenario: From the set initiative screen
- **WHEN** the DM targets two entities in the set initiative screen's Overview and chooses Effects in its header
- **THEN** the Effects drawer opens listing both entities as targets

### Requirement: Effects are listed by source and campaign edition

Without a mode, the drawer SHALL list available effects in two groups, in this order: SRD
effects, custom effects. SRD conditions SHALL NOT be listed there; they are listed only in
conditions mode. The SRD effects and conditions SHALL be the ones fetched from the HK API
for the encounter's campaign edition (`"5e"` or `"5.5e"`): the effects without `edition` and
those with the campaign edition, and that edition's conditions. The entity's own edition SHALL NOT affect which SRD definitions are listed. Custom
effects SHALL be the signed-in user's custom effects and SHALL be listed for every edition.
When no user is signed in (demo) or the user has no custom effects, the custom group SHALL
be omitted. Entries within a group SHALL be sorted by name. Conditions SHALL show their
condition icon. When there are several groups, each SHALL be a tab with its number of entries
(Effects, Custom). A list of effects SHALL show at most 10 entries at a time, with pagination.
A list of conditions SHALL NOT be paginated: all conditions SHALL be shown at once.

#### Scenario: 5e campaign lists 2014 definitions
- **WHEN** the drawer is opened without a mode in an encounter of a campaign with edition `"5e"`
- **THEN** the SRD effects group lists the effects with `edition: "5e"` (Concentration with the 2014 description) and the effects without `edition` (Armor Class Bonus), and no conditions group is shown

#### Scenario: 5.5e campaign lists 2024 definitions
- **WHEN** the drawer is opened in an encounter of a campaign with edition `"5.5e"`
- **THEN** the SRD groups list the 5.5e definitions, e.g. Concentration with the 2024 description, and in conditions mode Exhaustion with the 2024 description

#### Scenario: Other edition's effects are hidden
- **WHEN** the drawer is opened in a `"5e"` campaign
- **THEN** Burning (`edition: "5.5e"`) is not listed, and no `url` is listed twice

#### Scenario: Campaign without edition
- **WHEN** the campaign has no edition set
- **THEN** the drawer lists the 5e definitions

#### Scenario: Demo encounter uses 5.5e
- **WHEN** the drawer is opened in the demo encounter
- **THEN** the SRD groups list the 5.5e definitions and no custom group is shown

#### Scenario: Custom effects are edition-agnostic
- **WHEN** a signed-in user with custom effects opens the drawer in a `"5e"` and in a `"5.5e"` campaign
- **THEN** both show the same custom effects group

#### Scenario: API not reachable
- **WHEN** the SRD definitions couldn't be fetched and the drawer is opened
- **THEN** the SRD effects group is omitted, the custom effects are listed, and conditions mode says the conditions couldn't be loaded

### Requirement: Effect lists have a name search

Every list to pick an effect from SHALL have a search field that filters it by name:
- the encounter's Effects drawer, without a mode and in conditions mode
- the campaign's Effects drawer
- the effect pickers of the effect, NPC and spell forms
- the reminder form's effect select
- the custom effects list under My content

The search SHALL match a part of the name, ignoring case and accents. It SHALL filter all of
the list's groups at once: conditions, SRD effects and custom effects. A group without
matches SHALL be hidden. An empty search SHALL show the whole list. When nothing matches, the
list SHALL say so. The search SHALL filter what is already loaded and SHALL NOT request
anything.

#### Scenario: Search in the drawer
- **WHEN** the DM types "bless" in the Effects drawer's search
- **THEN** only Bless is listed in the SRD effects tab, and a custom effect "Blessing of the Forge" in the Custom tab

#### Scenario: Case and accents
- **WHEN** the DM types "ENERVATION" and the user has a custom effect "Énervation"
- **THEN** "Énervation" is listed

#### Scenario: Nothing found
- **WHEN** the search matches no effect
- **THEN** the drawer shows that no effects match, with no empty groups

#### Scenario: Picker
- **WHEN** the user types "incap" in an Includes sub-effect's effect picker
- **THEN** Incapacitated is offered

### Requirement: Conditions-only mode

The drawer SHALL accept a mode that limits the list to SRD conditions. In conditions mode
only the SRD conditions group SHALL be shown, listing the 15 conditions of the campaign
edition's condition data. The SRD effects and custom effects groups SHALL NOT be shown.
Without a mode the SRD conditions group SHALL NOT be shown.

#### Scenario: Conditions mode
- **WHEN** the drawer is opened in conditions mode
- **THEN** only the SRD conditions group is listed

#### Scenario: Effects option lists no conditions
- **WHEN** the DM opens the drawer with the Effects option
- **THEN** no SRD conditions are listed, only SRD and custom effects

### Requirement: Effect details are expandable

Each listed effect SHALL be expandable to show its description and the descriptions of
its sub-effects. For Exhaustion the expanded view SHALL also show the per-level table of
the campaign edition. For a custom effect the full definition SHALL be loaded when it is
first expanded or applied; if it cannot be loaded, the entry SHALL show that no details are
available and SHALL still be applicable by name.

#### Scenario: Expand a condition
- **WHEN** the DM expands Prone
- **THEN** the drawer shows Prone's description and a line per sub-effect

#### Scenario: Expand Exhaustion
- **WHEN** the DM expands Exhaustion in a `"5.5e"` campaign
- **THEN** the drawer shows the description and the 2024 per-level table

#### Scenario: Custom effect details missing
- **WHEN** the DM expands a custom effect whose full definition cannot be loaded
- **THEN** the entry says no details are available and can still be applied

### Requirement: The apply button opens the application form, shift+click applies directly

Each listed effect SHALL have an apply button. Clicking it SHALL open the application form
(duration, repeat save, choices, Exhaustion level and, when offered, the Concentration
link) in a persistent modal. The modal's header SHALL show the name of the effect being
applied and a close button. Its footer SHALL have a Cancel and an Apply button; Apply SHALL be disabled while the
form is invalid and SHALL read "Replace and apply" when applying replaces a Concentration. The
modal's body SHALL hold the form and SHALL scroll on its own when the form is taller than the
space available, so that the header and footer always stay in view.

Applying from the modal SHALL apply the effect to all targets and close the modal. Cancel and
the header's close button SHALL close it without applying anything. Clicking outside the modal or pressing Escape SHALL
NOT close it.

Shift+clicking the apply button SHALL apply the effect directly to all targets with
duration "until removed", without opening the form. When the effect needs a choice, a
shift+click SHALL open the modal instead. For Exhaustion, a shift+click SHALL apply the
default level (the targets' highest current level plus one, capped at 6, or 1).

The application form SHALL only be reachable through the apply button. Expanding an entry
SHALL show its details only.

#### Scenario: Click opens the form
- **WHEN** the DM clicks the apply button of Prone with two targets
- **THEN** a modal with "Prone" in its header and the application form in its body opens, and nothing is applied yet

#### Scenario: Apply from the modal
- **WHEN** the DM sets a duration of 2 rounds in the modal and chooses Apply in its footer
- **THEN** both targets get a Prone instance with that duration and the modal closes

#### Scenario: Cancel
- **WHEN** the DM opens the modal and chooses Cancel in its footer
- **THEN** the modal closes and no effect is applied

#### Scenario: Close button
- **WHEN** the DM opens the modal and clicks the close button in its header
- **THEN** the modal closes and no effect is applied

#### Scenario: The modal is persistent
- **WHEN** the DM opens the modal, fills in a choice, then clicks outside the modal or presses Escape
- **THEN** the modal stays open with the choice still filled in, and nothing is applied

#### Scenario: Invalid form
- **WHEN** the DM opens the modal for an effect with a required value choice and leaves it empty
- **THEN** the Apply button in the footer is disabled

#### Scenario: Long form scrolls between header and footer
- **WHEN** the application form is taller than the screen, for example an effect with several choices, a repeat save and a Concentration link on a small screen
- **THEN** only the body scrolls, and the header with the effect's name and the footer with Cancel and Apply stay visible

#### Scenario: Shift+click applies until removed
- **WHEN** the DM shift+clicks the apply button of Prone
- **THEN** Prone is applied to the targets with `duration: { type: "cancelled" }` and no modal opens

#### Scenario: Shift+click on an effect that needs a choice
- **WHEN** the DM shift+clicks the apply button of an effect whose sub-effect has `choice: "ability"`
- **THEN** the modal opens so the ability can be chosen, and nothing is applied yet

#### Scenario: Shift+click on Exhaustion
- **WHEN** the DM shift+clicks the apply button of Exhaustion for a target at level 2
- **THEN** that target's Exhaustion becomes level 3 without a modal

#### Scenario: Expanding shows details only
- **WHEN** the DM expands an entry
- **THEN** its description and sub-effects are shown, and there is no application form or "Apply with options" button

### Requirement: Application captures duration

Applying an effect SHALL let the DM set its duration. The duration SHALL be captured at
application time and never read from the definition. Supported duration types SHALL be:
until removed (`cancelled`), a number of rounds/minutes/hours (`time`), concentration with
an optional maximum (`concentration`), until the start or end of the caster's or target's
next turn (`next_turn`, with `anchor` `caster`/`target` and `edge` `start`/`end`,
defaulting to caster/start), and until the end of the current turn (`end_of_turn`). The
default SHALL be `cancelled`. For a `time` duration the value SHALL be a positive integer.

#### Scenario: Condition applied without a duration
- **WHEN** the DM applies Prone without changing the duration
- **THEN** the resulting instance has `duration: { type: "cancelled" }`

#### Scenario: Timed effect
- **WHEN** the DM applies a custom Burning effect with duration 10 rounds
- **THEN** the instance has `duration: { type: "time", value: 10, unit: "round" }` and `rounds_remaining: 10`

#### Scenario: Minutes are converted to rounds
- **WHEN** the DM applies an effect with duration 1 minute
- **THEN** the instance has `duration: { type: "time", value: 1, unit: "minute" }` and `rounds_remaining: 10`

#### Scenario: Next-turn duration anchored to the target
- **WHEN** the DM applies Frightened "until the end of the target's next turn"
- **THEN** the instance has `duration: { type: "next_turn", anchor: "target", edge: "end" }`

#### Scenario: Invalid time value
- **WHEN** the DM chooses a `time` duration and enters 0 or leaves the value empty
- **THEN** the effect cannot be applied until a positive value is entered

### Requirement: Application captures an optional repeat save

The DM SHALL be able to add a repeat save to an application: the save ability, the DC
(a positive integer) and when the save is repeated (default: end of the target's turn;
also start of the target's turn and when it takes damage). With a repeat save, the DM
SHALL also be able to set:
- the number of successes needed to end the effect (a positive integer, default 1)
- an escalation: after a number of failures (a positive integer), the effect becomes an SRD
  condition of the campaign edition
- a time after which the save succeeds automatically (a positive integer with a unit of
  rounds, minutes or hours)

The save ability and DC SHALL be entered at application time and not read from the
definition. Without a repeat save the instance SHALL carry no save fields. Extras left at
their defaults SHALL NOT be stored.

#### Scenario: Hold-Person-style save
- **WHEN** the DM applies Paralyzed with a Wisdom repeat save DC 15 at the end of the target's turn
- **THEN** the instance has `duration.save: { ability: "wisdom", triggers: ["end_turn_target"] }` and `save_dc: 15`

#### Scenario: No repeat save
- **WHEN** the DM applies Prone without a repeat save
- **THEN** the instance has neither `duration.save` nor `save_dc`

#### Scenario: Flesh-to-Stone-style save
- **WHEN** the DM applies Restrained with a Constitution save DC 15, 3 successes needed, and "after 3 failures it becomes Petrified"
- **THEN** the instance has `duration.save: { ability: "constitution", triggers: ["end_turn_target"], successes_to_end: 3, failures_to_escalate: 3, escalate: { effect: { source: "srd", source_key: "petrified", name: "Petrified" } } }`

#### Scenario: Automatic success
- **WHEN** the DM sets "succeeds automatically after 1 minute"
- **THEN** the instance's save has `auto_success_after: { value: 1, unit: "minute" }`

### Requirement: Application asks for the definition's choices

When an effect's definition has sub-effects whose value comes from a caster choice
(ability, damage type, skill, condition, creature type, a free option, a number value or a
roll) or a roll whose damage type is chosen from a list, the application SHALL ask for each
distinct choice kind and SHALL NOT allow applying until every choice has a valid value. A
sub-effect whose `choice` lists several kinds SHALL add each of them. A kind used by several
sub-effects SHALL be asked once and shared by them. Ability, damage type, skill, condition and
creature type choices SHALL be picked from the corresponding fixed lists; a damage type choice
limited by a roll's or a sub-effect's list SHALL only offer those types; an option choice
SHALL be free text; a value choice SHALL be a number input that accepts negative numbers. A
roll choice SHALL be asked like every other roll (a reminder's damage, a sub-effect's Roll):
Dice (a count), Die (d4 to d20) and Fixed value, filled in with the sub-effect's defined dice
when it has them. It needs dice (count and die together), a fixed value, or both. The values
SHALL be stored in the instance's `choices` keyed by choice kind: as strings (a value choice of
2 is stored as `"2"`), and a roll as `{ dice_count, dice_type, fixed_val }` with only the parts
that are set. Effects without choices SHALL NOT show choice inputs and SHALL NOT carry
`choices`.

#### Scenario: Hex asks for an ability
- **WHEN** the DM applies an effect whose sub-effect has `choice: "ability"` and picks Wisdom
- **THEN** the instance has `choices: { ability: "wisdom" }`

#### Scenario: Missing choice blocks apply
- **WHEN** an effect requires a damage type choice and none is picked
- **THEN** the effect cannot be applied

#### Scenario: Conditions have no choices
- **WHEN** the DM applies Blinded
- **THEN** no choice inputs are shown and the instance has no `choices`

#### Scenario: A value is asked as a number
- **WHEN** the DM applies a custom "Armor Class Bonus" whose sub-effect has `choice: "value"` and enters 2
- **THEN** the instance has `choices: { value: "2" }`, and the effect can't be applied while the value is empty or not a number

#### Scenario: A roll is asked like other rolls
- **WHEN** the DM applies a custom "Burning" whose damage sub-effect has `choice: "roll"` and `roll: { dice_count: 1, dice_type: 6, damage_type: "fire" }`
- **THEN** the roll inputs show Dice 1, Die d6 and an empty Fixed value; changing Dice to 2 stores `choices: { roll: { dice_count: 2, dice_type: 6 } }`, and the effect can't be applied while all three are empty or Dice is set without a Die

#### Scenario: Two kinds on one sub-effect
- **WHEN** the DM applies Skill Bonus (`choice: ["skill", "value"]`), picks Stealth and enters 5
- **THEN** the application showed a skill input and a number input, and the instance has `choices: { skill: "stealth", value: "5" }`

#### Scenario: Shift+click asks for both kinds
- **WHEN** the DM shift+clicks the apply button of Damage Reduction
- **THEN** the application form opens instead of applying directly, because the effect needs a damage type and a value

### Requirement: Exhaustion is applied as one leveled instance

Applying Exhaustion SHALL ask for a level from 1 to 6. For a target without Exhaustion the
level SHALL default to 1 and one Exhaustion instance with that `level` SHALL be created. For
a target that already has Exhaustion, applying SHALL update the level of its existing
instance instead of adding a second instance; the default SHALL be its current level plus
one, capped at 6. When several targets have different current levels, the chosen level
SHALL be set on each of them. The drawer SHALL show each target's current Exhaustion level.

#### Scenario: First level of Exhaustion
- **WHEN** the DM applies Exhaustion to a target without Exhaustion, keeping the default
- **THEN** the target has one Exhaustion instance with `level: 1`

#### Scenario: Exhaustion increments
- **WHEN** the DM applies Exhaustion to a target whose Exhaustion instance has `level: 2`, keeping the default
- **THEN** that same instance now has `level: 3` and the target still has exactly one Exhaustion instance

#### Scenario: Level is capped
- **WHEN** a target has Exhaustion level 6
- **THEN** the default level offered is 6 and no level above 6 can be chosen

### Requirement: Applying creates an active effect instance per target

Applying SHALL create, for each target, an active effect instance with a newly generated
key unique within that entity's effects, and SHALL add it to that entity's effects in the
running encounter. The instance SHALL contain:
- `name` (the definition's display name)
- `source` (`"srd"` for SRD conditions and effects, `"custom"` for custom effects)
- `source_key` (the SRD definition's `url`, or the custom effect's id)
- `duration`
- `applied_round` (the current round, 0 before combat starts)
- `caster_key` and `caster_name`: the key and name of the chosen caster, both omitted for
  "None"
- `applied_turn_key`: the key of the entity whose turn it is, omitted when no entity has the
  turn

It SHALL also contain `choices`, `save_dc`, `level`, `rounds_remaining` and
`concentration_id` where the application provides them. The instance SHALL NOT contain the
definition's `sub_effects`, `description` or `cancelable`. Every created instance SHALL be
valid against the effects schema's active instance shape. An SRD condition other than
Exhaustion that a target already has SHALL NOT be added a second time to that target. Other
effects SHALL be added as a new instance on every apply.

#### Scenario: Stunned applied to two targets
- **WHEN** it is round 3, `player_1` "Lyra" has the turn and is the caster, and the DM applies Stunned to `npc_1` and `npc_2`
- **THEN** each of `npc_1` and `npc_2` has a new instance `{ name: "Stunned", source: "srd", source_key: "stunned", duration: { type: "cancelled" }, caster_key: "player_1", caster_name: "Lyra", applied_turn_key: "player_1", applied_round: 3 }` under its own generated key

#### Scenario: Custom effect reference
- **WHEN** the DM applies the custom effect with id `-Nx12` named "Burning"
- **THEN** the instance has `source: "custom"`, `source_key: "-Nx12"` and `name: "Burning"`

#### Scenario: Condition already present
- **WHEN** the DM applies Prone to `npc_1` (already Prone) and `npc_2` (not Prone)
- **THEN** `npc_1` keeps its single Prone instance and `npc_2` gets a new Prone instance

#### Scenario: Applied before combat starts
- **WHEN** the DM applies an effect in round 0 with no entity having the turn and the caster "None"
- **THEN** the instance has `applied_round: 0` and no `caster_key`, `caster_name` or `applied_turn_key`

#### Scenario: Caster other than the active entity
- **WHEN** it is `npc_1`'s turn and the DM applies an effect with `player_1` as the caster
- **THEN** the instance has `caster_key: "player_1"` and `applied_turn_key: "npc_1"`

### Requirement: Applied effects can be removed from the drawer

For each listed effect the drawer SHALL show whether all, some or none of the targets have
an instance of it. The DM SHALL be able to remove an effect from the targets, which removes
every instance of that definition (same `source` and `source_key`) from each target.
Removing Exhaustion SHALL remove the instance regardless of its level.

#### Scenario: Remove a condition from all targets
- **WHEN** both targets are Prone and the DM removes Prone
- **THEN** neither target has a Prone instance

#### Scenario: Partial presence is shown
- **WHEN** one of two targets is Poisoned
- **THEN** the Poisoned entry indicates that some, not all, targets have it

### Requirement: Application can link the effect to the caster's Concentration

For a duration type other than `concentration`, when the chosen caster has an active
Concentration instance, the application form SHALL offer an option "Ends with <caster>'s
Concentration", off by default. When on, every created instance SHALL have
`concentration_id` set to the key of that Concentration instance. When the caster has no
Concentration instance, or the caster is "None", the option SHALL NOT be shown.

For the `concentration` duration type, the Concentration options of effects-concentration
SHALL be offered instead: start, share, replace or link to the caster's Concentration.

#### Scenario: Ongoing effect linked to Concentration
- **WHEN** `player_1` is the caster, has a Concentration instance `eff_5c10`, and the DM applies an effect until removed to `npc_1` with the option on
- **THEN** the instance has `concentration_id: "eff_5c10"` and `caster_key: "player_1"`

#### Scenario: Hex linked to Concentration
- **WHEN** `player_1` is the caster, concentrates on Hex with Concentration `eff_5c10`, and the DM applies Hex to another creature with duration Concentration
- **THEN** the Hex instance has `concentration_id: "eff_5c10"`, shared as in effects-concentration

#### Scenario: No Concentration on the caster
- **WHEN** the chosen caster has no Concentration instance and the duration isn't Concentration
- **THEN** the application form shows no Concentration option and the instance has no `concentration_id`

### Requirement: Application captures an optional escape

The DM SHALL be able to add an escape to an application: the escape DC (a positive integer),
the allowed checks (Strength (Athletics) and/or Dexterity (Acrobatics), both by default),
and who may attempt it (the holder, the holder or a creature within reach, or anyone;
default the holder). The escape SHALL be stored as `duration.escape`. Without it, the
instance SHALL carry no escape.

#### Scenario: Grappled with escape DC
- **WHEN** the DM applies Grappled with escape DC 14 and the default checks
- **THEN** the instance has `duration.escape: { dc: 14, checks: [{ ability: "strength", skill: "athletics" }, { ability: "dexterity", skill: "acrobatics" }] }`

#### Scenario: No escape
- **WHEN** the DM applies Prone without an escape
- **THEN** the instance has no `duration.escape`

### Requirement: The application form chooses the caster

The application form SHALL have a **Caster** select listing every entity in the encounter by
name, plus "None". It SHALL default to the entity whose turn it is, or "None" when no entity
has the turn. The chosen caster SHALL be the caster of every instance created by that
application, of its Concentration options (effects-concentration) and its Concentration
link. Formulas that read the caster use it. Shift+click, which applies without the form,
SHALL use the default caster.

#### Scenario: Reaction out of turn
- **WHEN** it is `npc_1`'s turn and the DM applies an effect with Lyra (`player_1`) chosen as the caster
- **THEN** the instance has `caster_key: "player_1"` and `caster_name: "Lyra"`

#### Scenario: Before combat
- **WHEN** no entity has the turn and the DM opens the application form
- **THEN** the caster is "None", and choosing Lyra gives the instance `caster_key: "player_1"`

#### Scenario: Heroism from the chosen caster
- **WHEN** the DM applies Heroism with an Archmage (Intelligence +5) chosen as the caster, during another creature's turn
- **THEN** the temporary hit points offered at the start of the target's turn are 5

### Requirement: How the effect ends is configured in one End effect select

The application form SHALL have an **End effect** select (multiple) instead of separate
toggles, with these options, each with a short description:
- **Repeat save to end**: the repeat save of "Application captures an optional repeat save"
- **Escape**: the escape of "Application captures an optional escape"
- **Ends early when**: events of the holder that end the effect early

Every selected option SHALL get a tab, and the tab SHALL show that option's fields. Selecting
an option SHALL open its tab. Removing an option from the select SHALL remove its tab and leave
its values out of the application. The form SHALL show no add (+) buttons for these options.
The same End effect select SHALL be part of the duration fields the link dialog of NPC actions
uses, with the same labels.

**Ends early when** SHALL offer only events the tracker fires for the holder: it takes damage
(`damage_taken`), it deals damage (`damage_dealt`), it hits with an attack (`on_hit`), it
regains hit points (`on_heal`) and it becomes Bloodied (`on_bloodied`). At least one event is
required while the option is selected. The events SHALL be stored as
`duration.cancel_triggers` (`[{ trigger }]`); without the option the instance SHALL have no
`cancel_triggers`.

#### Scenario: Sleep until it takes damage
- **WHEN** the DM applies Unconscious with duration 1 minute, selects Ends early when in End effect and picks Takes damage in its tab
- **THEN** the instance has `duration: { type: "time", value: 1, unit: "minute", cancel_triggers: [{ trigger: "damage_taken" }] }`, and the effect ends when the holder takes damage

#### Scenario: Two ways to end it
- **WHEN** the DM selects Repeat save to end and Escape in End effect
- **THEN** the form shows a Repeat save tab and an Escape tab, each with its own fields, and the Escape tab is open

#### Scenario: Option removed
- **WHEN** the DM fills in an escape and then removes Escape from End effect
- **THEN** the Escape tab is gone and the instance has no `duration.escape`

#### Scenario: Ends early without an event
- **WHEN** Ends early when is selected but no event is picked
- **THEN** the form can't be applied until an event is picked or the option is removed
