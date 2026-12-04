## MODIFIED Requirements

### Requirement: Rerolls are offered, not applied

A `reroll` sub-effect SHALL be collected like other roll modifiers. When it applies to a d20
roll, the tracker SHALL offer it and never reroll by itself:
- **Its condition:** a `reroll_condition` of "natural 1" (also "1" or "a 1") is only offered
  when the kept die shows a 1. Any other condition is offered with its text ("Indomitable:
  failed save").
- **Checks and saves rolled from the card or the targeted panel:** the result notification
  SHALL have a **Reroll (<effect>)** button. It rolls the d20 again with the same modifiers,
  plus `reroll_bonus`, and with Advantage when `with_advantage` is set. It keeps the new
  roll, the higher or the lower one, as `keep` says (new by default), and shows the result.
- **Rolls in the roll dialog (attacks, target saves):** the roll SHALL show a note naming the
  effect and its condition, and a **Reroll (<effect>)** button that rerolls the d20 by the
  same rules as the card's button.
  - **To-hit:** the kept roll SHALL replace the to-hit: its total, its natural die, hit or
    miss against the target's AC, and whether it is a critical hit (a natural 20, or a
    natural roll in the attacker's crit range; a hit on a target that makes every hit
    critical stays critical). When the reroll changes whether the attack is a critical hit,
    that action's damage SHALL be rolled again with the new critical state. Otherwise the
    damage SHALL stay as rolled. A hit or miss the DM set by hand is replaced by the new
    result.
  - **Target save:** the kept roll SHALL replace the save's total, and its result against the
    DC.
  - The button SHALL be offered once per roll. After it is used it is gone, and a note SHALL
    say "<effect>: rerolled <old> → <new> (<kept>)".

A reroll with `consume` is used up when the Reroll button is used.

#### Scenario: Luck on a natural 1
- **WHEN** a halfling with Luck rolls a Dexterity save from its card and the die shows a 1
- **THEN** the result has a Reroll (Luck) button, and the new roll is the one kept

#### Scenario: Not offered without a 1
- **WHEN** that halfling's die shows a 2
- **THEN** no reroll is offered

#### Scenario: Attack in the roll dialog
- **WHEN** a halfling NPC with Luck rolls a natural 1 on an attack
- **THEN** the to-hit shows a note "Luck: reroll the 1" and a Reroll (Luck) button

#### Scenario: Reroll turns a miss into a hit
- **WHEN** that NPC, with +4 to hit against AC 13, uses Reroll (Luck) and the new die shows 12
- **THEN** the to-hit is 16, the attack hits, the damage stays as rolled, the button is gone, and the note says "Luck: rerolled 5 → 16 (new roll kept)"

#### Scenario: Reroll turns into a critical hit
- **WHEN** that NPC uses Reroll (Luck) and the new die shows 20
- **THEN** the attack is a critical hit, and its damage is rolled again as critical damage under the critical hit setting

#### Scenario: Target save in the roll dialog
- **WHEN** a halfling with Luck is the target of a Dexterity save in the roll dialog and its die shows a 1
- **THEN** the save has a Reroll (Luck) button, and using it replaces the save's total and its result against the DC

#### Scenario: Single-use reroll in the roll dialog
- **WHEN** an attacker's reroll has `consume: { on: "roll" }` and the DM uses its button in the roll dialog
- **THEN** the effect that gave it ends as used
