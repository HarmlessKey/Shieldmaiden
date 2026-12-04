# Proposal

## Why

The apply form opens in a 300px popover next to the apply button. The form has grown: caster,
Exhaustion level, choices (rolls, values, abilities, skills), duration, repeat save, escape and
Concentration. In a popover it is cramped, can run off the screen, and closes as soon as the DM
clicks outside it, which throws away what they filled in. A persistent modal has room for the
form and only closes when the DM says so.

## What Changes

- **The apply button opens the application form in a persistent modal** instead of a popover.
  This applies to every effect list (the Effects and Conditions drawers and the bonus drawers),
  since they all use the same list.
- **Header**: the name of the effect being applied, and a close button.
- **Body**: the application form. It scrolls on its own when it is taller than the screen, so
  the header and footer always stay in view.
- **Footer**: Cancel and Apply. Apply keeps its current label ("Replace and apply" when it
  replaces a Concentration) and stays disabled while the form is invalid.
- **Caster avatars**: the Caster select shows each caster's avatar in its options, and the
  selected caster's avatar at the start of the field. The form's inputs use the app's regular size instead of dense.
- **Closing**: only the close button, Cancel or Apply close the modal. Clicking outside it or pressing Escape does
  nothing.
- Shift+click is unchanged: it applies until removed, and opens the modal (instead of the
  popover) when the effect needs a choice that isn't preset.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `effects-drawer`: the apply button opens the form in a persistent modal with the effect's
  name in the header and Cancel/Apply in the footer; clicking outside no longer cancels.
- `effects-stat-modifiers`: the bonus drawers' lists open the apply form in the same modal.

## Impact

- `src/components/drawers/encounter/effects/EffectList.vue`: the `q-menu` inside the apply
  button is replaced by one modal for the list.
- `src/components/drawers/encounter/effects/ApplyEffect.vue`: its Cancel/Apply button row moves
  to the modal's footer; the form reports whether it is valid and the Apply label, and applies
  on request.
- No data, store or service changes. Applied instances are the same as before.
