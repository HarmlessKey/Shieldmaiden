# combat-card-speeds Specification

## Purpose

Defines how the combat card shows an entity's Speeds, so the DM can see every way a creature
moves without opening its full stat block.

## Requirements

### Requirement: The card shows the walking Speed or the first other Speed

The combat card SHALL show one Speed stat. It SHALL be the walking Speed when the entity has
one. Otherwise, it SHALL be the first Speed the entity has, in stat block order: swim, fly,
burrow, climb. A Speed that is 0 or has no value before effects counts as missing. If the entity has no Speed,
the card SHALL leave out the stat.

#### Scenario: Walking Speed is shown first
- **WHEN** an NPC has walking Speed 40 and fly Speed 80
- **THEN** the card's Speed stat shows 40 as its walking Speed

#### Scenario: Fallback to the first other Speed
- **WHEN** an NPC has no walking Speed, a swim Speed of 40 and a fly Speed of 60
- **THEN** the card's Speed stat shows 40 as its swim Speed

#### Scenario: Walking Speed of 0
- **WHEN** an NPC has walking Speed 0 and fly Speed 60
- **THEN** the card's Speed stat shows 60 as its fly Speed

#### Scenario: No Speed at all
- **WHEN** an NPC has no walking, swim, fly, burrow or climb Speed
- **THEN** the card shows no Speed stat

#### Scenario: Players and old-format NPCs
- **WHEN** the card shows a player, or an old-format NPC whose Speed is stored as text
- **THEN** it shows that single Speed as its walking Speed, as before

### Requirement: Each Speed type has its own label and icon

The Speed stat's label and icon SHALL name the type of the Speed that is shown: Walk Speed,
Swim Speed, Fly Speed, Burrow Speed or Climb Speed, each with its own icon. The popover SHALL
use the same names and icons.

#### Scenario: Label and icon follow the fallback
- **WHEN** an NPC with only a fly Speed of 60 is shown on the card
- **THEN** the stat is labelled "Fly Speed" and shows the fly icon

### Requirement: Other Speeds are listed in a popover on hover

When an entity has more than one Speed, hovering anywhere on the Speed stat SHALL open a
popover that lists each other Speed with its icon, its name and its value in feet, in stat
block order. An entity with one Speed SHALL show no popover.

#### Scenario: Monster with several Speeds
- **WHEN** an NPC has walking Speed 40, swim Speed 40 and fly Speed 80
- **THEN** the card shows walking Speed 40
- **AND** hovering the Speed stat lists swim 40 ft. and fly 80 ft., each with its icon

#### Scenario: Fallback Speed is left out of the popover
- **WHEN** an NPC has no walking Speed, a swim Speed of 40 and a fly Speed of 60
- **THEN** the card shows swim Speed 40
- **AND** hovering the Speed stat lists only fly 60 ft.

#### Scenario: Single Speed
- **WHEN** an NPC has only a walking Speed of 30
- **THEN** hovering the Speed stat shows no popover

### Requirement: Shown Speeds follow effects and manual bonuses

The shown Speed and every Speed in the popover SHALL be the effective values after effects and
manual bonuses. A Speed that effects or manual bonuses changed SHALL be marked as changed, as
other changed values on the card are. The shown Speed SHALL keep its tooltip that lists what
changed it.

#### Scenario: Grappled monster with several Speeds
- **WHEN** an NPC with walking Speed 40 and fly Speed 80 is Grappled
- **THEN** the card shows walking Speed 0, marked as changed
- **AND** the popover lists fly 0 ft., marked as changed

#### Scenario: Effect on the fallback Speed
- **WHEN** an NPC with only a fly Speed of 60 has a `bonus` `fly_speed` effect of 10
- **THEN** the card shows fly Speed 70, marked as changed, and its tooltip names the effect

### Requirement: Clicking the Speed stat opens the bonuses of every Speed

In a running encounter, clicking the Speed stat SHALL open the bonuses drawer for the `speed`
bonus and for each specific Speed the entity has (swim, fly, burrow, climb).

#### Scenario: Bonuses drawer for a flying monster
- **WHEN** the DM clicks the Speed stat of an NPC with walking Speed 40 and fly Speed 80
- **THEN** the bonuses drawer opens with the Speed and Fly Speed values
