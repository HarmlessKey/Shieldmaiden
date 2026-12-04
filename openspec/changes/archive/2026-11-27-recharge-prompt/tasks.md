# Tasks

Verification is static (lint, throwaway scripts in the scratchpad); running the app is left to
the user.

## 1. Parsing

- [x] 1.1 Add `parseRecharge(recharge)` to `src/utils/generalFunctions.js`: `"5-6"` → `{ low: 5, die: 6 }`, `"6"` → `{ low: 6, die: 6 }`, `"rest"`/empty/invalid → `undefined`; verify with a throwaway script over those inputs

## 2. Turn start

- [x] 2.1 In the `turn` watcher of `src/components/combat/top/index.vue`, replace the recharge roll and `$snotify` warning with an `ADD_EFFECT_PROMPTS` commit of a `recharge` prompt (shape in design D1) for each spent ability where `parseRecharge` returns a range; keep `limit_type: "turn"` removals and the `legendaries_used` reset; leave `"rest"` recharges spent; drop the leftover `console.log`. Verify by reading the watcher against the spec scenarios and `npm run lint`

## 3. Prompt

- [x] 3.1 Add `case "recharge"` and `showRecharge(prompt)` to `src/components/combat/EffectTriggerNotifier.vue`: title "<creature>: Recharge <ability>", body from the spec, buttons Roll (bold) / Succeeded / Failed; Roll uses `rollD` (design D3) and resolves on `total >= low`; recharged calls `remove_limitedUses`; a missing creature only closes the toast. Update the kinds list in the component's doc comment. Verify `npm run lint`
- [x] 3.2 Keep open recharge toasts by prompt id (non-reactive map set in `beforeCreate`, like `openReactionPrompts`) and remove an open toast with the same id before showing a new one; clear the entry when resolved. Verify by reading `showRecharge` against "One open prompt per ability"

## 4. Specs

- [x] 4.1 Re-read the delta spec against the implementation and adjust the wording where the texts differ
