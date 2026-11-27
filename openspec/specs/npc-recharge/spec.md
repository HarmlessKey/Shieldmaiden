# npc-recharge Specification

## Purpose

How the DM's combat tracker handles NPC abilities with a recharge: at the start of the
creature's turn the DM is prompted to roll for each spent ability, or to mark it recharged or
not, instead of the tracker rolling by itself.

## Requirements

### Requirement: A spent recharge ability prompts at the start of its creature's turn

When it becomes a creature's turn, the combat tracker SHALL show a recharge prompt for each of
its abilities (special abilities, actions, bonus actions, legendary actions, reactions) that has
a dice `recharge` (`"<low>-<die>"` such as `"5-6"`, or `"<die>"` such as `"6"`) and is spent
(has an entry in the creature's `limited_uses` for its group and index). The tracker SHALL NOT
roll the recharge by itself.

The prompt's title SHALL read "<creature>: Recharge <ability>" and its body "Recharge <range>:
roll a d<die>, recharged on <low> or higher." (for `"6"`: "recharged on a 6."). It stays open
until the DM picks a button.

Abilities that are not spent, and abilities with `recharge: "rest"`, SHALL get no prompt.

#### Scenario: Spent Breath Weapon
- **WHEN** a Young Red Dragon used Fire Breath (`recharge: "5-6"`) and its next turn starts
- **THEN** a prompt "Young Red Dragon: Recharge Fire Breath" appears with Roll, Succeeded and Failed, and nothing is rolled yet

#### Scenario: Not spent
- **WHEN** the dragon's turn starts and Fire Breath wasn't used
- **THEN** no recharge prompt appears

#### Scenario: Recharge after a rest
- **WHEN** a spent ability has `recharge: "rest"` and the creature's turn starts
- **THEN** no prompt appears and the ability stays spent

### Requirement: The DM resolves the recharge from the prompt

The recharge prompt SHALL offer:
- **Roll**: rolls one die of the recharge's size, shows the roll titled "Recharge <ability>",
  and resolves the prompt: recharged when the roll is at least the low end of the range,
  otherwise not recharged
- **Succeeded**: resolves the prompt as recharged
- **Failed**: resolves the prompt as not recharged

Recharged SHALL remove the ability's limited use (`remove_limitedUses`), making it available
again. Not recharged SHALL leave it spent. Either way the prompt closes. When the creature has
left the encounter, any button only closes the prompt.

#### Scenario: Roll recharges
- **WHEN** the DM clicks Roll on the Fire Breath prompt (`"5-6"`) and a 5 is rolled
- **THEN** the roll is shown, Fire Breath is available again, and the prompt closes

#### Scenario: Roll fails
- **WHEN** the DM clicks Roll on the Fire Breath prompt and a 3 is rolled
- **THEN** the roll is shown, Fire Breath stays spent, and the prompt closes

#### Scenario: Physical dice
- **WHEN** the DM rolls at the table and clicks Succeeded
- **THEN** Fire Breath is available again without a roll in the tracker

### Requirement: One open prompt per ability

When a recharge prompt is shown for an ability that still has an open recharge prompt (from an
earlier turn), the open one SHALL close and the new one take its place.

#### Scenario: Prompt ignored for a round
- **WHEN** the DM leaves the Fire Breath prompt open and the dragon's next turn starts with Fire Breath still spent
- **THEN** one Fire Breath recharge prompt is open, the new one

### Requirement: Turn limits and legendary actions reset by themselves

At the start of a creature's turn, abilities with `limit_type: "turn"` SHALL become available
again and its used legendary actions SHALL reset, without a prompt, as before.

#### Scenario: Legendary actions
- **WHEN** a dragon used two legendary actions and its turn starts
- **THEN** its used legendary actions reset with no prompt
