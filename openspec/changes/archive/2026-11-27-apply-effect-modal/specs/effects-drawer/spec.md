## MODIFIED Requirements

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
