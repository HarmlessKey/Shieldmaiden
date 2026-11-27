<template>
	<div
		class="single-roll"
		tabindex="0"
		ref="roll"
		@keydown.enter="shortkeyApply"
		@keydown.backspace="removeRoll(index)"
	>
		<hk-card>
			<div slot="header" class="card-header">
				<div class="truncate">{{ roll.name }}</div>
				<button class="btn btn-sm btn-clear" tabindex="-1" @click="removeRoll(index)">
					<i aria-hidden="true" class="fas fa-times" />
				</button>
			</div>

			<div class="card-body">
				<!-- TARGET -->
				<BasicEntity :entity="roll.target" class="mb-2" />

				<!-- ALL ROLLED ACTIONS -->
				<div
					v-for="(action, action_index) in roll.actions"
					:key="`action-${index}-${action_index}`"
					class="rolled-action"
				>
					<div>
						<!-- TO HIT ROLL -->
						<template v-if="action.toHit">
							<div class="toHit">
								<div class="toHit__roll">
									<span class="toHit__base">
										To hit:
										<span class="advantage" v-if="action.toHit.ignored">
											<span v-html="advantage(action.toHit.advantage_disadvantage)" />
											<span class="ignored neutral-4">
												{{ action.toHit.ignored }}
											</span> </span
										>{{ action.toHit.throwsTotal }}
										<template v-if="parseInt(action.toHit.mod) !== 0">
											{{
												parseInt(action.toHit.mod) > 0
													? `+ ${parseInt(action.toHit.mod)}`
													: `- ${Math.abs(action.toHit.mod)}`
											}}
										</template>
									</span>
									<!-- Bonus dice of effects (Bless +1d4, Bane −1d4): one value, each effect's dice in the tooltip -->
									<span v-if="action.toHit.bonus_rolls?.length" class="bonus-roll effect-value">
										{{ bonusRollText({ total: bonusRollsTotal(action.toHit.bonus_rolls) }) }}
										<q-tooltip anchor="top middle" self="bottom middle">
											<div v-for="(bonus, b) in groupedBonusRolls(action.toHit.bonus_rolls)" :key="`bonus-${b}`">
												{{ bonusRollDetail(bonus) }}
											</div>
										</q-tooltip>
									</span>
								</div>
								<transition
									v-if="naturalOf(action.toHit) == 1"
									:name="`${roll.key}`"
									enter-active-class="animated animate__hinge"
									appear
								>
									<div class="total crit red">
										Crit
										<b><hk-animated-integer :value="1" onMount /></b>
									</div>
								</transition>
								<transition
									v-else-if="isCrit(action, action_index)"
									name="heartBeat"
									enter-active-class="animated animate__heartBeat"
									appear
								>
									<div class="total crit green">
										Crit
										<b><hk-animated-integer :value="action.toHit.total" onMount /></b>
									</div>
								</transition>
								<div v-else class="total">
									<hk-animated-integer :value="action.toHit.total" onMount />
								</div>
							</div>
							<!-- Effects on the attack: crit reason, bonus dice, Advantage sources, reminders -->
							<div v-if="toHitNotes(action, action_index).length" class="save-notes neutral-2 mb-2">
								<div v-for="(note, n) in toHitNotes(action, action_index)" :key="`hit-note-${n}`">
									{{ note }}
								</div>
							</div>
							<q-btn-toggle
								v-model="hitOrMiss[action_index]"
								class="mb-3 neutral-1"
								spread
								no-caps
								:dark="$store.getters.theme === 'dark'"
								dense
								toggle-color="primary"
								color="neutral-9"
								:options="[
									{ label: 'Hit', value: 'hit' },
									{ label: 'Miss', value: 'miss' },
								]"
								:class="{
									'step-highlight': demo && follow_tutorial && get_step('run', 'to-hit', 'monster'),
								}"
								@keydown.enter="shortkeyApply"
								@keydown.backspace="removeRoll(index)"
								@click="
									get_step('run', 'to-hit', 'monster') ? completeStep({ tutorial: 'run' }) : null
								"
							/>
							<!-- The target's duplicates (Mirror Image): the check, its dice and outcome -->
							<div v-if="duplicates[action_index]" class="duplicates-check mb-3">
								<template v-if="duplicates[action_index].skipped">
									<div class="neutral-2">
										{{ duplicates[action_index].name }} doesn't work:
										{{ duplicates[action_index].reason }}
									</div>
									<button
										class="btn btn-sm btn-clear mt-1"
										@click="checkDuplicatesAnyway(action_index)"
									>
										Check anyway
									</button>
								</template>
								<template v-else>
									<div class="mb-1">
										<b>{{ duplicates[action_index].name }}</b>
										<span class="neutral-2">
											· {{ duplicates[action_index].left }}
											{{ duplicates[action_index].left === 1 ? "duplicate" : "duplicates" }} left
										</span>
									</div>
									<div class="d-flex gap-1 items-center">
										<hk-select
											:value="duplicates[action_index].outcome"
											:options="duplicateOptions(duplicates[action_index])"
											:display-value="duplicates[action_index].outcome ? undefined : 'Roll or choose'"
											class="full-width"
											dense
											emit-value
											map-options
											@input="setDuplicateOutcome(action_index, $event)"
										>
											<!-- 2014: the duplicate's own AC -->
											<template v-if="duplicates[action_index].ac !== undefined" #append>
												<div class="duplicates-check__ac">
													<i aria-hidden="true" class="fas fa-shield" />
													<span class="ac">{{ duplicates[action_index].ac }}</span>
													<q-tooltip anchor="top middle" self="bottom middle">
														Duplicate AC
													</q-tooltip>
												</div>
											</template>
										</hk-select>
										<!-- The rolled check in place of the roll button -->
										<div
											v-if="duplicates[action_index].dice?.length"
											class="duplicates-check__result"
											:class="duplicateRollSucceeded(duplicates[action_index]) ? 'green' : 'red'"
										>
											<i
												v-if="duplicates[action_index].when === 'hit'"
												aria-hidden="true"
												:class="
													duplicateRollSucceeded(duplicates[action_index])
														? 'fas fa-check'
														: 'fas fa-times'
												"
											/>
											<template v-else>{{ duplicates[action_index].dice[0] }}</template>
											<q-tooltip anchor="top middle" self="bottom middle">
												<template v-if="duplicates[action_index].when === 'hit'">
													{{ duplicateRollTooltip(duplicates[action_index]) }}
												</template>
												<template v-else>
													Needed {{ duplicates[action_index].min ?? "–" }} on the d{{
														duplicates[action_index].sides
													}}
												</template>
											</q-tooltip>
										</div>
										<hk-roll
											v-else
											:tooltip="`Roll for ${duplicates[action_index].name}`"
											@roll="rollDuplicates(action_index)"
										/>
									</div>
								</template>
							</div>
						</template>

						<!-- SAVING THROW -->
						<template v-if="action.type === 'save'">
							<div class="toHit" v-if="action.save_ability || action.save_dc">
								<div v-if="action.save_ability">{{ action.save_ability.capitalize() }} save</div>
								<div v-if="action.save_dc">
									<span class="neutral-2">DC</span>
									<span
										class="total"
										:class="{
											green: savingThrowResult[action_index] === 'fail',
											red: savingThrowResult[action_index] === 'save',
										}"
									>
										{{ action.save_dc }}
									</span>
								</div>
							</div>
							<div class="d-flex gap-1 items-center mb-3">
								<q-btn-toggle
									v-model="savingThrowResult[action_index]"
									class="neutral-1 full-width"
									spread
									no-caps
									:dark="$store.getters.theme === 'dark'"
									dense
									square
									toggle-color="primary"
									color="neutral-9"
									:options="[
										{ label: 'Fail', value: 'fail' },
										{ label: 'Save', value: 'save' },
									]"
									:class="{
										'step-highlight':
											demo && follow_tutorial && get_step('run', 'to-hit', 'monster'),
									}"
									@keydown.enter="shortkeyApply"
									@keydown.backspace="removeRoll(index)"
									@click="
										get_step('run', 'to-hit', 'monster') ? completeStep({ tutorial: 'run' }) : null
									"
								/>
								<hk-roll
									:tooltip="`Roll ${action.save_ability} save`"
									@roll="rollSave($event, action_index, action)"
								>
									<template v-if="rolledSaves[action_index] !== undefined">{{
										rolledSaves[action_index]
									}}</template>
								</hk-roll>
							</div>
							<!-- Roll modifiers of the save: bonus dice, Advantage, reminders -->
							<div v-if="saveNotes[action_index]?.length" class="save-notes neutral-2 mb-3">
								<div v-for="(note, n) in saveNotes[action_index]" :key="`note-${n}`">{{ note }}</div>
							</div>
						</template>

						<TutorialPopover
							v-if="demo && index === 0"
							tutorial="run"
							step="to-hit"
							position="right"
							:offset="[15, 0]"
						/>
					</div>

					<!-- DAMAGE / HEALING ROLLS -->
					<q-list :dark="$store.getters.theme === 'dark'" square :class="`accordion`">
						<!-- A damage penalty has no line of its own: it's shown on the damage it lowers -->
						<template v-for="(rolled, rolled_index) in action.rolls">
						<q-expansion-item
							v-if="!penaltyPart(action_index, rolled_index)"
							:key="`rolled-${rolled_index}`"
							:dark="$store.getters.theme === 'dark'"
							switch-toggle-side
							:group="`rolled-${index}`"
							:class="{
								'step-highlight': demo && follow_tutorial && get_step('run', 'details'),
							}"
							@click="get_step('run', 'details') ? completeStep({ tutorial: 'run' }) : null"
						>
							<template #header>
								<q-item-section v-if="action.type === 'healing'">
									<span class="type truncate green">
										<i aria-hidden="true" class="fas fa-heart" />
										Healing
									</span>
								</q-item-section>
								<q-item-section v-else>
									<div
										class="defenses"
										:class="{
											'step-highlight': demo && follow_tutorial && get_step('run', 'defenses'),
										}"
									>
										<div
											v-for="({ name }, key) in defenses"
											:key="key"
											class="option"
											@click.stop="setDefense(rolled.damage_type, key, roll.key)"
											:class="[
												{ active: checkDefenses(rolled.damage_type, rolled.magical, key) },
												key,
											]"
										>
											<i aria-hidden="true" class="fas fa-shield"></i>
											<span>{{ key.capitalize() }}</span>
											<q-tooltip anchor="top middle" self="center middle">
												{{ name }}
											</q-tooltip>
										</div>
										<span class="type truncate" :class="rolled.damage_type">
											<span class="type__icon-wrapper">
												<i
													:class="[damage_type_icons[rolled.damage_type], rolled.damage_type]"
													aria-hidden="true"
												/>
												<i v-if="rolled.magical" class="fas fa-sparkles magical" aria-hidden="true">
													<q-tooltip anchor="top middle" self="center middle">Magical</q-tooltip>
												</i>
											</span>
											<template v-if="rolled.name">{{ rolled.name }}: </template>{{ rolled.damage_type }}
										</span>
										<TutorialPopover
											v-if="demo && index === 0"
											tutorial="run"
											step="defenses"
											position="left"
											:offset="[15, 0]"
										/>
									</div>
								</q-item-section>
								<q-item-section
									avatar
									:class="[
										action.type === 'healing' ? 'green' : 'red',
										{ 'duplicate-struck': goesToDuplicate(action_index) },
									]"
								>
									<q-item-label>
										<strong
											><hk-animated-integer :value="totalRollValue(action, action_index, rolled)"
										/></strong>
									</q-item-label>
									<q-tooltip anchor="top middle" self="center middle">
										{{ rolled.rollResult.roll }}
									</q-tooltip>
								</q-item-section>
								<TutorialPopover
									v-if="demo && index === 0"
									tutorial="run"
									step="details"
									position="right"
									:offset="[10, 0]"
								/>
							</template>
							<div class="accordion-body">
								<div>
									<b>Rolls: </b>
									<template v-if="action.toHit && isCrit(action, action_index)">
										<b class="green">Crit!</b>
										{{ crit_description[critSettings] }} </template
									><br />
									{{ rolled.rollResult.roll }}
									<div class="d-flex justify-content-between">
										<div class="throws">
											<div
												v-for="(Throw, throw_index) in rolled.rollResult.throws"
												:key="`throw-${Throw}-${throw_index}`"
												class="throw"
												:class="{
													red: Throw === 1,
													green: Throw == rolled.rollResult.d,
													rotate: animateRoll === roll.key + rolled_index + throw_index,
												}"
												@click="
													((animateRoll = roll.key + rolled_index + throw_index),
													reroll(
														$event,
														rolled.rollResult,
														throw_index,
														action.toHit && isCrit(action, action_index)
													))
												"
												@animationend="animateRoll = undefined"
											>
												<hk-animated-integer :value="Throw" onMount />
												<q-tooltip anchor="top middle" self="bottom middle">
													Reroll {{ Throw }}
												</q-tooltip>
											</div>
										</div>
										<div class="d-flex justify-content-end">
											<template v-if="parseInt(rolled.rollResult.mod)">
												<q-separator vertical :dark="$store.getters.theme === 'dark'" />
												<div class="throws-modifier">
													{{ rolled.rollResult.mod }}
												</div>
											</template>
											<q-separator vertical :dark="$store.getters.theme === 'dark'" />
											<div class="throws-total">
												<hk-animated-integer :value="rolled.rollResult.total" />
											</div>
										</div>
									</div>
								</div>
								<div v-if="savingThrowResult[action_index] === 'save'" class="mt-3">
									Successful saving throw: <b>{{ missSaveEffect(rolled.missSave, "text") }}</b>
								</div>
								<div v-if="goesToDuplicate(action_index)" class="mt-3">
									{{ duplicateOutcomeText(action_index) }}: <b>no damage to the creature</b>
								</div>
								<div v-else-if="hitOrMiss[action_index] === 'miss'" class="mt-3">
									Missed attack: <b>{{ missSaveEffect(rolled.missSave, "text") }}</b>
								</div>
								<template v-for="({ name, modifier }, key) in defenses">
									<div
										v-if="checkDefenses(rolled.damage_type, rolled.magical, key)"
										class="mt-3"
										:key="`defense-${name}`"
									>
										{{ name }} to {{ rolled.damage_type }}: <b>{{ modifier }} damage</b>
									</div>
								</template>
								<hr />
								<div>
									<b>Final result</b><br />
									(<hk-animated-integer :value="rolled.rollResult.total" /><template
										v-if="damagePart(action_index, rolled_index)?.penalties?.length"
										><!-- Effects' penalties: one value, each effect's dice in the tooltip -->
										<span class="effect-value"
											>− {{ penaltiesTotal(damagePart(action_index, rolled_index).penalties) }}
											<q-tooltip anchor="top middle" self="bottom middle">
												<div
													v-for="(penalty, penalty_index) in groupedPenalties(
														damagePart(action_index, rolled_index).penalties
													)"
													:key="`penalty-${penalty_index}`"
												>
													{{ penaltyDetail(penalty) }}
												</div>
											</q-tooltip></span
										></template
									>)
									<span v-if="goesToDuplicate(action_index)"> {{ duplicateOutcomeText(action_index) }}</span>
									<span
										v-else-if="
											savingThrowResult[action_index] === 'save' ||
											hitOrMiss[action_index] === 'miss'
										"
									>
										{{ missSaveEffect(rolled.missSave, "calc") }}
									</span>
									<!-- What the switched-on damage modifier toggles did, before defenses -->
									<template v-if="damagePart(action_index, rolled_index)">
										<span v-if="damagePart(action_index, rolled_index).reduced">
											− {{ damagePart(action_index, rolled_index).reduced }}</span
										>
										<span v-if="damagePart(action_index, rolled_index).halved"> / 2</span>
										<span v-if="damagePart(action_index, rolled_index).negated"> no effect</span>
										<span v-if="damagePart(action_index, rolled_index).absorbed"> absorbed</span>
									</template>
									<template v-if="resistances">
										<span v-if="checkDefenses(rolled.damage_type, rolled.magical, 'v')"> * 2</span>
										<span v-if="checkDefenses(rolled.damage_type, rolled.magical, 'r')"> / 2</span>
										<span v-if="checkDefenses(rolled.damage_type, rolled.magical, 'i')">
											no effect</span
										>
									</template>
									<span>
										=
										<b :class="action.type === 'healing' ? 'green' : rolled.damage_type">
											<hk-animated-integer :value="totalRollValue(action, action_index, rolled)" />
										</b>
										{{ action.type === "healing" ? "healing" : rolled.damage_type }}
									</span>
								</div>

								<!-- Special events -->
								<div
									v-if="
										rolled.special?.length &&
										(savingThrowResult[action_index] === 'fail' ||
											creatureHitOrMiss[action_index] === 'hit')
									"
									class="mt-3"
								>
									<b>Events on {{ action.toHit ? "hit" : "failed save" }}</b
									><br />
									<div v-for="(event, event_index) in rolled.special" :key="`event-${event_index}`">
										{{ eventValues(event, totalRollValue(action, action_index, rolled)).name }}
										<b :class="event === 'drain' ? 'red' : 'green'">
											{{ eventValues(event, totalRollValue(action, action_index, rolled)).value }}
										</b>
										<q-tooltip anchor="center left" self="center right">
											{{ event === "drain" ? "Reduces targets max HP" : "Heals caster" }}
										</q-tooltip>
									</div>
								</div>
							</div>
						</q-expansion-item>
						</template>
					</q-list>

					<!-- EFFECTS LINKED TO THE ACTION: whether they apply with the chosen result, and
					applied with the roll when checked (effects 7) -->
					<div v-if="linkedEffects(action, action_index).length" class="linked-effects">
						<div v-for="linked in linkedEffects(action, action_index)" :key="`linked-${linked.key}`">
							<div class="linked-effects__effect" :class="{ 'neutral-3': linked.applies === false }">
								<span class="truncate">
									<q-checkbox
										v-if="canApplyLinks && linked.applies === true"
										:value="linkForm(linked.key).checked"
										:dark="$store.getters.theme === 'dark'"
										size="xs"
										class="mr-1"
										@input="setLinkForm(linked.key, 'checked', $event)"
									>
										<q-tooltip anchor="top middle" self="center middle">
											Applied with the roll when checked
										</q-tooltip>
									</q-checkbox>
									<i v-else aria-hidden="true" class="fas fa-sparkles mr-1" />
									<b>{{ linked.name }}</b>
									<span class="neutral-2"> · {{ linked.when }}</span>
								</span>
								<span v-if="linked.applies === true" class="green">Applies</span>
								<span v-else-if="linked.applies === false">{{ linked.label || "Doesn't apply" }}</span>
								<span v-else class="neutral-2">{{ linked.pending }}</span>
							</div>

							<!-- What the link leaves open: its choices and duration -->
							<div
								v-if="canApplyLinks && linked.applies === true && linkForm(linked.key).checked"
								class="linked-effects__fields"
							>
								<template v-for="choice in openChoices(linked)">
									<ChosenRollInput
										v-if="choice.kind === 'roll'"
										:key="`${linked.key}-${choice.kind}`"
										:value="linkAnswer(linked, choice)"
										required
										class="mb-1"
										@input="setLinkChoice(linked.key, choice.kind, $event === undefined ? null : $event)"
									/>
									<hk-select
										v-else-if="choiceField(choice).options"
										:key="`${linked.key}-${choice.kind}`"
										:value="linkForm(linked.key).choices[choice.kind]"
										:options="choiceField(choice).options"
										:label="`${choiceField(choice).label} *`"
										emit-value
										map-options
										class="mb-1"
										@input="setLinkChoice(linked.key, choice.kind, $event)"
									/>
									<hk-input
										v-else
										:key="`${linked.key}-${choice.kind}`"
										:value="linkAnswer(linked, choice)"
										:label="`${choiceField(choice).label} *`"
										:type="choice.kind === 'value' ? 'number' : 'text'"
										class="mb-1"
										@input="setLinkChoice(linked.key, choice.kind, $event)"
									/>
								</template>
								<ApplicationDuration
									v-if="!linked.link.duration"
									:conditions="srdConditions"
									dense
									@input="setLinkForm(linked.key, 'duration', $event)"
									@valid="setLinkForm(linked.key, 'durationValid', $event)"
								/>
								<div v-if="linkMissing(linked)" class="red">
									<i aria-hidden="true" class="fas fa-exclamation-triangle mr-1" />
									{{ linkMissing(linked) }}, or uncheck it to apply the roll
								</div>
							</div>
						</div>
					</div>

					<!-- TOTAL OF THE ACTION -->
					<div v-if="roll.actions.length > 1 && action.rolls.length" class="total-action-damage">
						<div>Total {{ action.type === "healing" ? "healing" : "damage" }}</div>
						<div class="total" :class="action.type === 'healing' ? 'green' : 'red'">
							<hk-animated-integer :value="totalActionValue(action, action_index)" onMount />
						</div>
					</div>
				</div>

				<!-- The target's damage modifiers: reductions to switch on (off by default), and what's
				applied by itself (Evasion, Absorb) or only reminded of -->
				<div
					v-if="damageModifierToggles.length || damageModifierNotes().length"
					class="damage-modifiers"
				>
					<q-checkbox
						v-for="toggle in damageModifierToggles"
						:key="toggle.id"
						:value="damageToggles[toggle.id] !== undefined"
						:label="damageToggleLabel(toggle)"
						:dark="$store.getters.theme === 'dark'"
						dense
						@input="setDamageToggle(toggle, $event)"
					>
						<q-tooltip v-if="toggle.notes.length" anchor="top middle" self="bottom middle">
							{{ toggle.notes.join(", ") }}
						</q-tooltip>
					</q-checkbox>
					<div v-for="(note, n) in damageModifierNotes()" :key="`damage-note-${n}`" class="neutral-2">
						{{ note }}
					</div>
				</div>

				<!-- TOTALS OF ALL ACTIONS -->
				<div v-for="dmg_type in ['damage', 'healing']" :key="dmg_type">
					<template v-if="totalValue(dmg_type) !== undefined">
						<div
							class="total-damage cursor-pointer"
							v-if="!edit_total[dmg_type]"
							@click="toggleOverride(dmg_type)"
						>
							<div>
								<span class="mr-2">Total {{ dmg_type }}</span>
								<i
									aria-hidden="true"
									class="fas fa-pencil-alt neutral-3"
									style="font-size: 14px"
									tabindex="0"
									@focus="toggleOverride(dmg_type)"
								>
									<q-tooltip anchor="top middle" self="center middle">
										Override rolled value.
									</q-tooltip>
								</i>
							</div>
							<div class="total" :class="dmg_type === 'healing' ? 'green' : 'red'">
								<hk-animated-integer :value="totalValue(dmg_type)" onMount />
							</div>
						</div>
						<template v-else>
							<q-input
								v-if="dmg_type === 'damage'"
								:dark="$store.getters.theme === 'dark'"
								filled
								square
								clearable
								autofocus
								@clear="toggleOverride(dmg_type)"
								:label="`Total ${dmg_type}`"
								v-model="overrideDamage"
								type="number"
								autocomplete="off"
								name="duration"
								class="my-2 full-width"
								title="Override"
								min="0"
								@keydown.backspace.stop
							>
								<strong slot="append" class="pl-3 red">{{ overrideDamage }}</strong>
							</q-input>
							<q-input
								v-else
								:dark="$store.getters.theme === 'dark'"
								filled
								square
								clearable
								autofocus
								@clear="toggleOverride(dmg_type)"
								:label="`Total ${dmg_type}`"
								v-model="overrideHealing"
								type="number"
								autocomplete="off"
								name="duration"
								class="my-2 full-width"
								title="Override"
								min="0"
								@keydown.backspace.stop
							>
								<strong slot="append" class="pl-3 red">{{ overrideHealing }}</strong>
							</q-input>
						</template>
					</template>
				</div>
			</div>

			<div
				v-if="roll.target"
				slot="footer"
				class="card-footer"
				:class="{
					'step-highlight': demo && follow_tutorial && get_step('run', 'apply'),
				}"
			>
				<template v-if="allMiss">
					<q-btn
						color="neutral-9"
						class="full-width neutral-1"
						label="Missed"
						no-caps
						:disable="linksBlocked"
						@click="apply(1)"
					/>
				</template>
				<!-- Nothing to roll for damage or healing (Hold Person): apply its effects -->
				<template v-else-if="!hasValueRolls">
					<q-btn
						color="neutral-9"
						class="full-width neutral-1"
						label="Apply"
						no-caps
						:disable="linksBlocked"
						@click="apply(1)"
					/>
				</template>
				<template v-else>
					<q-btn
						color="neutral-9"
						class="full-width neutral-1"
						label="Full"
						no-caps
						:disable="linksBlocked"
						@click="apply(1)"
					/>
					<q-btn
						color="neutral-9"
						class="full-width neutral-1"
						label="Half"
						no-caps
						:disable="linksBlocked"
						@click="apply(0.5)"
					/>
					<q-btn
						color="neutral-9"
						class="full-width neutral-1"
						label="Double"
						no-caps
						:disable="linksBlocked"
						@click="apply(2)"
					/>
				</template>
				<q-btn color="neutral-9" class="full-width neutral-1" no-caps @click="removeRoll(index)">
					<i aria-hidden="true" class="fas fa-times" />
				</q-btn>

				<TutorialPopover
					v-if="demo && index === 0"
					tutorial="run"
					step="apply"
					position="right"
					:offset="[10, 0]"
				/>
			</div>
		</hk-card>
	</div>
</template>

<script>
import { mapActions, mapGetters } from "vuex";
import { damage_types, damage_type_icons } from "src/utils/generalConstants";
import { dice } from "src/mixins/dice";
import { setHP } from "src/mixins/HpManipulations";
import { experience } from "src/mixins/experience.js";
import TutorialPopover from "src/components/demo/TutorialPopover.vue";
import BasicEntity from "src/components/combat/entities/BasicEntity.vue";
import ApplicationDuration from "src/components/hk-components/hk-effects-form/ApplicationDuration.vue";
import ChosenRollInput from "src/components/hk-components/hk-effects-form/ChosenRollInput.vue";
import { choiceField } from "src/components/hk-components/hk-effects-form/fieldControls";
import { calc_mod } from "src/utils/generalFunctions";
import { displayStats } from "src/utils/entityFunctions";
import {
	rollPlan,
	applyDamageModifiers,
	damageTypeMatches,
	linkOutcomeState,
	linkApplication,
	findSrdDefinition,
	getRequiredChoices,
	choiceFixed,
	storedChoice,
	validChoice,
	getSrdDefinitions,
	targetDuplicates,
	duplicateCheck,
	duplicatesMinRoll,
	duplicatesWorkAgainst,
	formulaVars,
	resolveAmount,
} from "src/utils/effectFunctions";
import { action_outcomes, outcomesFor } from "src/utils/effectsConstants";

export default {
	name: "hk-single-roll",
	components: {
		TutorialPopover,
		BasicEntity,
		ApplicationDuration,
		ChosenRollInput,
	},
	props: {
		value: {
			type: Object,
			required: true,
		},
		index: {
			type: Number,
			required: true,
		},
	},
	mixins: [dice, setHP, experience],
	data() {
		return {
			// The target's effective defense lists when the dialog opened (resistances)
			targetDefenses: this.targetDefenseLists(),
			edit_total: {
				damage: false,
				healing: false,
			},
			override: {
				damage: undefined,
				healing: undefined,
			},

			damage_types: damage_types,
			damage_type_icons: damage_type_icons,
			defenses: {
				v: { name: "Vulnerable", value: "damage_vulnerabilities", modifier: "double" },
				r: { name: "Resistant", value: "damage_resistances", modifier: "half" },
				i: { name: "Immune", value: "damage_immunities", modifier: "no" },
			},
			crit_description: {
				undefined: "Rolled dice twice",
				double: "Doubled rolled values",
				max: "Added max damage to roll",
				disabled: "Auto crits are disabled",
			},
			savingThrowResult: {},
			rolledSaves: {},
			saveNotes: {},
			hitOrMiss: {},
			// The duplicate check per attack against a target with duplicates (Mirror Image):
			// { name, effectKey, left, when, dice, min, ac, outcome, rolled, manual, forced, skipped, reason }
			duplicates: {},
			// Per linked effect (key "<action>:<outcome>:<link>"): { checked, choices, duration, durationValid }
			linkForms: {},
			// Custom effect definitions of the links, by key; false when not found
			customLinkDefinitions: {},
			// Switched-on damage modifier toggles of the target: { [id]: rolled amount | true }
			damageToggles: {},
			animateRoll: undefined,
			resultColumns: {
				total: {
					maxContent: true,
				},
				type: {
					truncate: true,
				},
			},
		};
	},
	computed: {
		...mapGetters("tutorial", ["follow_tutorial", "get_step"]),
		roll() {
			return this.value;
		},
		overrideDamage: {
			get() {
				if (this.override.damage === undefined) {
					return this.totalValue("damage");
				}
				return this.override.damage;
			},
			set(value) {
				this.override.damage = value;
			},
		},
		overrideHealing: {
			get() {
				if (this.override.healing === undefined) {
					return this.totalValue("healing");
				}
				return this.override.healing;
			},
			set(value) {
				this.override.healing = value;
			},
		},
		resistances() {
			if (this.roll.target) {
				const resistances = {};
				// The target's defenses with its effects' (Petrified, Stoneskin), as when the
				// dialog opened: a snapshot, so the DM's overrides (setDefense) aren't recomputed away
				const target = this.targetDefenses || this.roll.target;

				// Resistances
				for (const [key, defense] of Object.entries(this.defenses)) {
					if (target[defense.value]) {
						for (const damage_type of target[defense.value]) {
							resistances[damage_type] = key;
						}
					}
				}
				return resistances;
			}
			return {};
		},
		critSettings() {
			if (this.$store.getters.userSettings && this.$store.getters.userSettings.encounter) {
				return this.$store.getters.userSettings.encounter.critical; // Double rolled values
			}
			return undefined; // Default = undefined = roll twice
		},
		allMiss() {
			if (Object.values(this.creatureHitOrMiss).length === 0) return false;
			return Object.values(this.creatureHitOrMiss).every((value) => value === "miss");
		},
		/**
		 * Hit or miss per attack for the creature itself: an attack that goes to a duplicate
		 * (Mirror Image) doesn't hit it
		 */
		creatureHitOrMiss() {
			const result = { ...this.hitOrMiss };
			for (const index of Object.keys(result)) {
				if (this.goesToDuplicate(index)) result[index] = "miss";
			}
			return result;
		},
		/**
		 * The target's damage modifiers, with the attacker as the other party (Uncanny Dodge)
		 */
		targetDamageModifiers() {
			const key = this.roll.target?.key;
			if (!key || !this.$store.getters.entities?.[key]) return undefined;
			return this.$store.getters.damage_modifiers(key, this.roll.current?.key);
		},
		/**
		 * Reduce / halve / negate toggles that apply to a damage type the roll deals; a roll
		 * without a damage type offers every toggle
		 */
		damageModifierToggles() {
			const damageTypes = this.roll.actions
				.filter((action) => action.type !== "healing")
				.flatMap((action) => action.rolls.map((rolled) => rolled.damage_type));
			if (!damageTypes.length) return [];
			return (this.targetDamageModifiers?.toggles || []).filter((toggle) =>
				damageTypes.some((damageType) => !damageType || damageTypeMatches(toggle, damageType))
			);
		},
		/**
		 * Linked effects can be applied: the roll has a target in the encounter (effects 7)
		 */
		canApplyLinks() {
			return !!this.roll.target?.key && !!this.$store.getters.entities?.[this.roll.target.key];
		},
		// The roll deals damage or healing; without (Hold Person) the card has one Apply button
		hasValueRolls() {
			return this.roll.actions.some((action) => action.rolls?.length);
		},
		srdConditions() {
			return getSrdDefinitions(this.$store.getters.edition).conditions || [];
		},
		/**
		 * The checked linked effects that apply, with the choices and duration they leave open
		 * and the card's answers merged in: what applying the roll applies
		 */
		linksToApply() {
			if (!this.canApplyLinks) return [];
			return this.roll.actions.flatMap((action, action_index) =>
				this.linkedEffects(action, action_index)
					.filter((linked) => linked.applies === true && this.linkForm(linked.key).checked)
					.map((linked) => {
						const form = this.linkForm(linked.key);
						const definition = this.linkDefinition(linked.link);
						const item = linkApplication(linked.link, { cast: this.roll.cast, definition });
						const choices = { ...item.application.choices };
						for (const choice of this.openChoices(linked)) {
							const answer = this.linkAnswer(linked, choice);
							if (validChoice(choice.kind, answer)) choices[choice.kind] = storedChoice(choice.kind, answer);
						}
						const application = { ...item.application, choices };
						if (!linked.link.duration) application.duration = form.duration || { type: "cancelled" };
						return { linked, item: { ...item, application, definition: definition || undefined } };
					})
			);
		},
		// A checked linked effect misses a choice or has an invalid duration: Apply waits
		linksBlocked() {
			return this.linksToApply.some(({ linked }) => !!this.linkMissing(linked));
		},
	},
	watch: {
		// A hit decides the 2024 check, and the count left for the following attacks
		hitOrMiss: {
			deep: true,
			handler() {
				this.checkDuplicates();
			},
		},
	},
	mounted() {
		this.checkHitOrMiss();
		this.checkDuplicates();
		this.loadLinkDefinitions();
	},
	methods: {
		...mapActions(["removeActionRoll", "fire_trigger", "set_bonus"]),
		...mapActions("tutorial", ["completeStep"]),
		/**
		 * Fires on_hit / on_hit_taken, on_crit / on_crit_taken (natural 20 hit)
		 * and on_save_success / on_save_fail for every action of the applied roll
		 */
		fireRollTriggers() {
			const attackerKey = this.roll.current?.key;
			const targetKey = this.roll.target?.key;
			if (!targetKey) return;

			this.roll.actions.forEach((action, index) => {
				const naturalRoll = this.naturalOf(action.toHit);
				const attackTypes = {
					melee_weapon: ["melee_weapon", "melee", "weapon"],
					ranged_weapon: ["ranged_weapon", "ranged", "weapon"],
					spell_attack: ["spell", "melee_spell", "ranged_spell"],
				}[action.type];
				const fire = (trigger, entityKey, sourceKey, extra = {}) => {
					if (!entityKey) return;
					this.fire_trigger({
						trigger,
						entityKey,
						event: { sourceKey, attackTypes, naturalRoll, ...extra },
					});
				};

				// A hit on a duplicate doesn't hit the creature: no hit triggers
				if (action.toHit && this.creatureHitOrMiss[index] === "hit") {
					fire("on_hit", attackerKey, targetKey);
					// Its hit-taken damage (Hex) was rolled with the attack: no prompt for it
					fire("on_hit_taken", targetKey, attackerKey, { fromAttackRoll: true });
					if (this.isCrit(action, index)) {
						fire("on_crit", attackerKey, targetKey);
						fire("on_crit_taken", targetKey, attackerKey);
					}
				}
				if (action.type === "save" && this.savingThrowResult[index]) {
					fire(
						this.savingThrowResult[index] === "save" ? "on_save_success" : "on_save_fail",
						targetKey,
						attackerKey
					);
				}
			});
		},
		checkHitOrMiss() {
			this.roll.actions.forEach((action, index) => {
				if (action.toHit) {
					// A critical hit hits: a natural 20, or a natural roll in an effect's crit range
					if (action.crit || this.naturalOf(action.toHit) === 20) this.$set(this.hitOrMiss, index, "hit");
					else if (this.naturalOf(action.toHit) === 1) this.$set(this.hitOrMiss, index, "miss");
					else if (this.roll.target) {
						if (displayStats(this.effectiveTarget()).ac <= action.toHit.total)
							this.$set(this.hitOrMiss, index, "hit");
						else this.$set(this.hitOrMiss, index, "miss");
					}
				}
			});
		},
		/**
		 * Makes the duplicate check of every attack against a target with duplicates (Mirror
		 * Image), in action order, each with the duplicates left after the earlier ones. Dice
		 * already rolled for an attack are kept; the DM's outcome (manual) and "Check anyway"
		 * (forced) stay. Saving throws and damage without an attack roll aren't checked.
		 */
		checkDuplicates() {
			const targetKey = this.roll.target?.key;
			const entities = this.$store.getters.entities || {};
			const definitionOf = (instance) => this.$store.getters.effect_definition?.(instance);
			const found = targetKey && entities[targetKey] ? targetDuplicates(entities[targetKey], targetKey, definitionOf) : null;
			if (!found) {
				this.duplicates = {};
				return;
			}
			const { effectKey, instance, definition, sub_effect } = found;
			const name = (definition.name || instance.name || "Duplicates").capitalize();
			const target = this.effectiveTarget();
			const ac = sub_effect.ac ? resolveAmount(sub_effect.ac, formulaVars(target)).value : undefined;
			const works = duplicatesWorkAgainst({
				sub_effect,
				holderKey: targetKey,
				instance,
				attackerKey: this.roll.current?.key,
				entities,
				definitionOf,
			});

			let left = found.left;
			const result = {};
			this.roll.actions.forEach((action, index) => {
				if (!action.toHit) return;
				const previous = this.duplicates[index] || {};
				const base = { name, effectKey, left, manual: previous.manual, forced: previous.forced };
				// No duplicates left after the earlier attacks: no check
				if (left < 1) return;
				if (!works.works && !previous.forced) {
					result[index] = { ...base, skipped: true, reason: works.reason, outcome: "creature" };
					return;
				}
				// 2024: only a hit on the creature is checked
				if (sub_effect.check?.when === "hit" && this.hitOrMiss[index] !== "hit") return;

				// The check is rolled with the roll button; before that only the DM's choice counts
				const attack = { total: action.toHit.total, natural: this.naturalOf(action.toHit) };
				const acValue = Number.isFinite(ac) ? ac : undefined;
				let check = {
					when: sub_effect.check?.when === "hit" ? "hit" : "targeted",
					sides: parseInt(sub_effect.check?.dice_type) || 20,
					min: duplicatesMinRoll(sub_effect.check, left),
					ac: acValue,
					dice: [],
				};
				if (previous.dice?.length) {
					const stored = [...previous.dice];
					check = duplicateCheck({
						sub_effect,
						left,
						attack,
						ac: acValue,
						random: (sides) => (stored.length ? stored.shift() : Math.floor(Math.random() * sides) + 1),
					});
				}
				const outcome = previous.manual || (check.dice.length ? check.outcome : undefined);
				result[index] = { ...base, ...check, outcome };
				if (outcome === "duplicate_hit") left--;
			});
			this.duplicates = result;
		},
		/**
		 * Rolls an attack's duplicate check (the roll button): the outcome follows the dice, the
		 * DM's earlier choice is dropped
		 */
		rollDuplicates(index) {
			const check = this.duplicates[index];
			if (!check) return;
			const count = check.when === "hit" ? check.left : 1;
			const dice = Array.from({ length: count }, () => Math.floor(Math.random() * check.sides) + 1);
			this.$set(this.duplicates, index, { ...check, dice, manual: undefined });
			this.checkDuplicates();
		},
		/**
		 * Tooltip of a rolled 2024 check: the dice, the minimum and what it means
		 */
		duplicateRollTooltip({ dice = [], sides, min, outcome }) {
			const rolled = `Rolled ${dice.join(", ")} on ${dice.length} d${sides}, needed ${min ?? "–"}`;
			return outcome === "duplicate_hit"
				? `${rolled}: a duplicate is hit instead`
				: `${rolled}: no die is high enough, the creature is hit`;
		},
		/**
		 * Whether a rolled check reached its minimum (any die)
		 */
		duplicateRollSucceeded({ dice = [], min }) {
			return min !== undefined && dice.some((die) => die >= min);
		},
		/**
		 * The DM changes the outcome of an attack's duplicate check; the following attacks are
		 * checked again with the duplicates left
		 */
		setDuplicateOutcome(index, outcome) {
			this.$set(this.duplicates, index, { ...this.duplicates[index], manual: outcome, outcome });
			this.checkDuplicates();
		},
		/**
		 * The check was skipped (Blindsight, Truesight, Blinded): make it anyway
		 */
		checkDuplicatesAnyway(index) {
			this.$set(this.duplicates, index, { ...this.duplicates[index], forced: true, skipped: false });
			this.checkDuplicates();
		},
		/**
		 * Whether an attack goes to a duplicate instead of the creature (hit or missed)
		 */
		goesToDuplicate(index) {
			const check = this.duplicates[index];
			return !!check && !check.skipped && !!check.outcome && check.outcome !== "creature";
		},
		duplicateOptions({ when, ac }) {
			const options = [{ label: "Hits a duplicate", value: "duplicate_hit" }];
			if (when === "targeted" && ac !== undefined) {
				options.push({ label: "Misses a duplicate", value: "duplicate_miss" });
			}
			options.push({ label: "Goes to the creature", value: "creature" });
			return options;
		},
		duplicateOutcomeText(index) {
			return this.duplicates[index]?.outcome === "duplicate_miss" ? "Misses a duplicate" : "Hits a duplicate";
		},
		/**
		 * Whether an attack is a critical hit: a natural 20 or a natural roll in an effect's crit
		 * range (action.crit), or a hit against a target whose effects make hits critical
		 * (action.critOnHit, Paralyzed within 5 ft)
		 */
		isCrit(action, index) {
			if (!action?.toHit) return false;
			if (action.crit || this.naturalOf(action.toHit) === 20) return true;
			return !!action.critOnHit?.length && this.hitOrMiss[index] === "hit";
		},
		/**
		 * The d20 as rolled: a floor (Reliable Talent) can raise throwsTotal, not the natural roll
		 */
		naturalOf(toHit) {
			if (!toHit) return undefined;
			return toHit.natural ?? toHit.throwsTotal;
		},
		/**
		 * The effects linked to a rolled action that fit its type, and whether each applies with
		 * the chosen hit or miss and failed or successful save: true, false (with `label`, e.g.
		 * "Attack missed"), or undefined while the result isn't chosen (with a hint in `pending`).
		 * A save after an attack in the same roll waits for the hit.
		 *
		 * @returns {{ key: string, link: object, outcome: string, name: string, when: string, applies: boolean|undefined, label?: string, pending?: string }[]}
		 */
		/**
		 * The card's answers for a linked effect; checked by default
		 */
		linkForm(key) {
			return this.linkForms[key] || { checked: true, choices: {}, duration: undefined, durationValid: true };
		},
		setLinkForm(key, field, value) {
			this.$set(this.linkForms, key, { ...this.linkForm(key), [field]: value });
		},
		/**
		 * The card's answer to a linked effect's open choice; a roll choice starts at the
		 * defined dice until it's changed (null: cleared)
		 */
		linkAnswer(linked, choice) {
			const answer = this.linkForm(linked.key).choices[choice.kind];
			return answer === undefined ? choice.default : answer || undefined;
		},
		setLinkChoice(key, kind, value) {
			const form = this.linkForm(key);
			this.$set(this.linkForms, key, { ...form, choices: { ...form.choices, [kind]: value } });
		},
		choiceField(choice) {
			return choiceField(choice, { conditions: this.srdConditions });
		},
		/**
		 * The definition of a linked effect: SRD in the campaign's edition (or the other), or the
		 * user's custom effect once loaded
		 */
		linkDefinition(link) {
			const effect = link?.effect || {};
			if (effect.source === "srd") {
				const edition = this.$store.getters.edition || "5.5e";
				return (
					findSrdDefinition(edition, effect.source_key) ||
					findSrdDefinition(edition === "5e" ? "5.5e" : "5e", effect.source_key)
				);
			}
			return this.customLinkDefinitions[effect.source_key] || undefined;
		},
		/**
		 * Loads the custom effects the rolled actions link to, for their choices
		 */
		async loadLinkDefinitions() {
			const uid = this.$store.getters.user?.uid;
			if (!uid) return;
			const keys = new Set();
			for (const action of this.roll.actions) {
				for (const links of Object.values(action.effects || {})) {
					for (const link of Array.isArray(links) ? links : []) {
						if (link.effect?.source === "custom") keys.add(link.effect.source_key);
					}
				}
			}
			for (const id of keys) {
				try {
					const definition = await this.$store.dispatch("effects/get_effect", { uid, id });
					this.$set(this.customLinkDefinitions, id, definition || false);
				} catch (error) {
					this.$set(this.customLinkDefinitions, id, false);
				}
			}
		},
		/**
		 * The choices a linked effect's definition asks for that its link leaves open
		 */
		openChoices(linked) {
			const definition = this.linkDefinition(linked.link);
			if (!definition) return [];
			const fixed = linked.link.choices || {};
			return getRequiredChoices(definition).filter(({ kind }) => !choiceFixed(kind, fixed));
		},
		/**
		 * What a checked linked effect still needs before the roll can be applied, in words
		 */
		linkMissing(linked) {
			const form = this.linkForm(linked.key);
			const missing = this.openChoices(linked).find(
				(choice) => !validChoice(choice.kind, this.linkAnswer(linked, choice))
			);
			if (missing?.kind === "roll") return `Enter a roll for ${linked.name}: dice with a die, a fixed value, or both`;
			if (missing) return `Choose a ${this.choiceField(missing).label.toLowerCase()} for ${linked.name}`;
			if (!linked.link.duration && form.durationValid === false) return `Complete the duration of ${linked.name}`;
			return undefined;
		},
		/**
		 * Applies the checked linked effects that apply to the roll's target, with the creature
		 * that rolled as the caster (effects 7)
		 */
		async applyLinkedEffects() {
			const items = this.linksToApply.map(({ item }) => item);
			if (!items.length) return;
			await this.$store.dispatch("apply_linked_effects", {
				targetKey: this.roll.target.key,
				casterKey: this.roll.current?.key,
				items,
				cast: this.roll.cast,
			});
		},
		linkedEffects(action, action_index) {
			const effects = action.effects || {};
			return outcomesFor(action.type).flatMap((outcome) =>
				(Array.isArray(effects[outcome]) ? effects[outcome] : []).map((link, link_index) => ({
					key: `${action_index}:${outcome}:${link_index}`,
					link,
					outcome,
					name: link.effect?.name || link.effect?.source_key || "Effect",
					when: action_outcomes[outcome].label,
					...linkOutcomeState({
						actions: this.roll.actions,
						index: action_index,
						outcome,
						hitOrMiss: this.creatureHitOrMiss,
						saves: this.savingThrowResult,
					}),
					// An attack that goes to a duplicate didn't target the creature: no hit or miss effects
					...(this.goesToDuplicate(action_index)
						? { applies: false, label: this.duplicateOutcomeText(action_index) }
						: {}),
				}))
			);
		},
		/**
		 * A bonus die of an effect in the to-hit line: "+ 3", "- 2"
		 */
		bonusRollText({ total }) {
			return total < 0 ? `- ${Math.abs(total)}` : `+ ${total}`;
		},
		/**
		 * Its tooltip: "Bless +1d4: 3"
		 */
		bonusRollDetail({ name, dice: bonusDice, sign, throws = [] }) {
			return `${name} ${sign < 0 ? "−" : "+"}${bonusDice}: ${throws.join(", ")}`;
		},
		/**
		 * All effects' bonus dice of a roll added up
		 */
		bonusRollsTotal(bonusRolls = []) {
			return bonusRolls.reduce((total, bonus) => total + (bonus.total || 0), 0);
		},
		/**
		 * Bonus dice of the same effect and sign taken together (two stacked copies), so the line
		 * shows one "− 5 (Shaky Aim)" with "Shaky Aim −2d4: 3, 2" in its tooltip
		 */
		groupedBonusRolls(bonusRolls = []) {
			const groups = [];
			for (const bonus of bonusRolls) {
				const group = groups.find((entry) => entry.name === bonus.name && entry.sign === bonus.sign);
				if (!group) {
					groups.push({ ...bonus, throws: [...(bonus.throws || [])], all: [bonus] });
					continue;
				}
				group.all.push(bonus);
				group.total += bonus.total;
				group.throws.push(...(bonus.throws || []));
			}
			return groups.map(({ all, ...group }) => {
				if (all.length === 1) return group;
				const sizes = new Set(all.map(({ dice }) => /^\d+d(\d+)$/.exec(dice || "")?.[1]));
				const [size] = sizes;
				const dice =
					sizes.size === 1 && size
						? `${all.reduce((count, { dice }) => count + parseInt(dice), 0)}d${size}`
						: all.map(({ dice }) => dice).join(" + ");
				return { ...group, dice };
			});
		},
		/**
		 * The notes of an attack's to-hit: why it's critical and the roll modifiers' notes
		 * (Advantage sources, flat bonuses, reminders, assumed distance)
		 */
		toHitNotes(action, index) {
			const toHit = action?.toHit;
			if (!toHit) return [];
			const notes = [];
			if (action.critNames?.length) notes.push(`Critical on ${this.naturalOf(toHit)}: ${action.critNames.join(", ")}`);
			if (action.critOnHit?.length) {
				notes.push(
					this.hitOrMiss[index] === "hit"
						? `Critical hit: ${action.critOnHit.join(", ")}`
						: `A hit is critical: ${action.critOnHit.join(", ")}`
				);
			}
			// The bonus dice are shown in the to-hit line itself
			return [...notes, ...(toHit.notes || [])];
		},
		/**
		 * The target's damage defense lists with its effects' (Petrified, Stoneskin), or
		 * undefined without a target
		 */
		targetDefenseLists() {
			// Called from data(): computeds such as roll don't exist yet, so read the prop
			const rollTarget = this.value?.target;
			if (!rollTarget) return undefined;
			const target =
				(rollTarget.key && this.$store.getters.effective_entity?.(rollTarget.key)) || rollTarget;
			return {
				damage_vulnerabilities: target.damage_vulnerabilities,
				damage_resistances: target.damage_resistances,
				damage_immunities: target.damage_immunities,
			};
		},
		/**
		 * The target now, with the values its active effects give it (AC, ability scores);
		 * roll.target is a snapshot from when the roll was made
		 */
		effectiveTarget() {
			const key = this.roll.target?.key;
			return (key && this.$store.getters.effective_entity?.(key)) || this.roll.target;
		},
		rollSave(e, action_index, action) {
			const entity = this.effectiveTarget();
			const ability = action.save_ability;

			let proficiency;
			if (entity.entityType === "player") {
				proficiency = this.returnProficiency(
					entity.level ? entity.level : this.calculatedLevel(entity.experience)
				);
			} else {
				proficiency = entity.proficiency;
			}
			const modifier = entity.saving_throws?.includes(ability)
				? parseInt(calc_mod(entity[ability])) + proficiency
				: parseInt(calc_mod(entity[ability]));

			// The target's roll modifiers; a spell is magical, other sources are unknown
			const key = this.roll.target?.key;
			const modifiers =
				key && this.$store.getters.entities?.[key]
					? this.$store.getters.roll_modifiers(key, { kind: "save", ability, source: this.roll.source })
					: undefined;
			// hk-roll emits { e, advantage_disadvantage }: the DM's own choice
			const plan = rollPlan(modifiers, {
				modifier,
				advantage: { ...(e?.advantage_disadvantage || {}) },
			});

			// Automatic failure or success: no roll
			if (plan.auto) {
				const failed = plan.auto.result === "fail";
				this.$set(this.rolledSaves, action_index, failed ? "Auto fail" : "Auto save");
				this.$set(this.savingThrowResult, action_index, failed ? "fail" : "save");
				this.$set(this.saveNotes, action_index, plan.roll_notes);
				return;
			}

			const roll = this.rollD(
				e?.e || {},
				20,
				1,
				plan.m,
				`${entity.name?.capitalizeEach()}: ${ability} saving throw`,
				undefined,
				false,
				plan.advantage,
				null,
				{ bonus_dice: plan.bonus_dice, notes: plan.roll_notes, floor: plan.floor, rerolls: plan.rerolls }
			);
			// The total counts against the DC, not only the dice
			this.$set(this.rolledSaves, action_index, roll.total);
			if (action.save_dc !== undefined) {
				this.$set(this.savingThrowResult, action_index, roll.total >= action.save_dc ? "save" : "fail");
			}
			// The roll's notes: the plan's, plus a floor that raised the die and reroll offers
			this.$set(this.saveNotes, action_index, [
				...(roll.bonus_rolls || []).map(
					({ name, dice: bonusDice, sign, total }) =>
						`${name} ${sign < 0 ? "−" : "+"}${bonusDice}: ${Math.abs(total)}`
				),
				...(roll.notes || plan.roll_notes),
			]);
			if (plan.consume.length) this.$store.dispatch("consume_roll_modifiers", plan.consume);
		},
		removeRoll(index) {
			this.removeActionRoll(index);
			this.$emit("remove", index);
		},
		advantage(input) {
			const type = Object.keys(input)[0].charAt(0).capitalize();
			const color = type === "A" ? "green" : "red";
			return `<b class="${color}">${type}</b>`;
		},
		/**
		 * Check if the target is resistant do the damage type of a roll
		 * @param {string} damage_type
		 * @param {boolean} magical
		 * @param {string} defense_key v/r/i
		 *
		 * @returns {boolean}
		 */
		checkDefenses(damage_type, magical, defense_key) {
			if (damage_type) {
				if (!magical && ["slashing", "piercing", "bludgeoning"].includes(damage_type)) {
					const non_magical_damage_type = `non_magical_${damage_type}`;
					return (
						this.resistances &&
						(this.resistances[non_magical_damage_type] === defense_key ||
							this.resistances[damage_type] === defense_key)
					);
				}
				return this.resistances && this.resistances[damage_type] === defense_key;
			}
			return false;
		},
		shortkeyApply(e) {
			if (e.shiftKey) {
				this.apply(2);
			} else if (e.ctrlKey) {
				this.apply(0.5);
			} else {
				this.apply(1);
			}
		},
		async apply(multiplier) {
			// Create the info object for the log
			let config = {
				log: true,
				ability: this.roll.name,
				defenses: this.resistances,
				multiplier,
			};
			let actions = [];
			let specials = [];

			this.roll.actions.forEach((action, index) => {
				let new_action = {
					type: action.type,
				};
				if (action.toHit) {
					new_action.hitOrMiss = this.creatureHitOrMiss[index];
					if (this.isCrit(action, index) && !this.goesToDuplicate(index)) new_action.crit = true;
				}
				if (action.type === "save") new_action.savingThrowResult = this.savingThrowResult[index];

				new_action.rolls = [];
				for (const rolled of action.rolls) {
					let roll = {};
					if (action.type !== "healing") roll.damage_type = rolled.damage_type;
					roll.value = Math.floor(this.totalRollValue(action, index, rolled) * multiplier);

					// Special events | only on a hit or failed save
					if (
						rolled.special &&
						(this.savingThrowResult[index] === "fail" || this.creatureHitOrMiss[index] === "hit")
					) {
						for (const event of rolled.special) {
							const special = {};
							special[event] = this.eventValues(event, roll.value).value;
							specials.push(special);
						}
					}

					new_action.rolls.push(roll);
				}
				actions.push(new_action);
			});
			config.actions = actions;

			// Set the total value object
			const totalDamage = this.override.damage ? this.override.damage : this.totalValue("damage");
			const totalHealing = this.override.healing
				? this.override.healing
				: this.totalValue("healing");
			let totalValue = {};

			if (totalDamage !== undefined)
				totalValue.damage = Math.floor(totalDamage * multiplier).min(0);
			if (totalHealing !== undefined)
				totalValue.healing = Math.floor(totalHealing * multiplier).min(0);

			// Apply the rolled damage/healing
			await this.setHP(totalValue, this.roll.target, this.roll.current, config);

			// Effect triggers for hits, crits and saves
			this.fireRollTriggers();

			// The checked linked effects that apply (effects 7)
			await this.applyLinkedEffects();

			// Each hit on a duplicate destroys one (Mirror Image)
			const duplicateHits = Object.values(this.duplicates).filter(
				(check) => !check.skipped && check.outcome === "duplicate_hit"
			);
			if (duplicateHits.length) {
				await this.$store.dispatch("use_duplicates", {
					key: this.roll.target.key,
					effectKey: duplicateHits[0].effectKey,
					count: duplicateHits.length,
				});
			}

			// Apply the special events
			for (const special of specials) {
				const event = Object.entries(special)[0];
				if (event[0].includes("siphon")) {
					const event_config = {
						log: true,
						ability: `${this.roll.name}: Siphon`,
						actions: [
							{
								type: "healing",
								rolls: [{ value: event[1] }],
							},
						],
					};
					await this.setHP(
						{ healing: event[1] },
						this.roll.current,
						this.roll.current,
						event_config
					);
				} else if (event[0] === "drain") {
					// A maximum hit point reduction, labelled with the ability that drained it
					if (event[1] > 0) {
						this.set_bonus({
							key: this.roll.target.key,
							stat: "max_hp",
							amount: -event[1],
							label: this.roll.name,
						});
					}
				}
			}
			if (this.get_step("run", "apply", "monster")) {
				this.completeStep({ tutorial: "run" });
			}
			// Remove the roll
			this.removeRoll(this.index);
		},
		/**
		 * The share of a roll a failed attack or successful save leaves: its missSave
		 */
		missSaveFactor(action, action_index, roll) {
			// An attack that goes to a duplicate deals the creature nothing, not even on a miss
			if (action.toHit && this.goesToDuplicate(action_index)) return 0;
			let factor = 1;
			if (action.type === "save" && this.savingThrowResult[action_index] === "save") {
				factor = factor * (roll.missSave || 0);
			}
			if (action.toHit && this.hitOrMiss[action_index] === "miss") {
				factor = factor * roll.missSave;
			}
			return factor;
		},
		/**
		 * Multiplier of the target's defenses for a damage type: vulnerable ×2, resistant ×½,
		 * immune 0 (the DM's overrides included)
		 */
		defenseMultiplier(damage_type, magical) {
			if (this.checkDefenses(damage_type, magical, "i")) return 0;
			let multiplier = 1;
			if (this.checkDefenses(damage_type, magical, "v")) multiplier *= 2;
			if (this.checkDefenses(damage_type, magical, "r")) multiplier /= 2;
			return multiplier;
		},
		/**
		 * The damage of every damage roll after the target's damage modifiers and defenses
		 * (applyDamageModifiers): the parts by "action:roll", the damage, absorbed healing and
		 * notes. A method, not a computed: setDefense changes a non-reactive object.
		 */
		damageResult() {
			const parts = [];
			this.roll.actions.forEach((action, action_index) => {
				if (action.type === "healing") return;
				const result = this.savingThrowResult[action_index];
				const save =
					action.type === "save" && result && action.save_ability
						? { ability: action.save_ability, result }
						: undefined;
				action.rolls.forEach((rolled, rolled_index) => {
					parts.push({
						key: `${action_index}:${rolled_index}`,
						group: action_index,
						name: rolled.name,
						dice: rolled.rollResult.throws?.length
							? String(rolled.rollResult.roll).replace(/^[−-]\s*/, "").trim()
							: undefined,
						// Each die, for a penalty's note ("2d4: 1 + 3")
						throws: rolled.rollResult.throws?.length ? [...rolled.rollResult.throws] : undefined,
						damageType: rolled.damage_type,
						magical: rolled.magical,
						amount: parseInt(rolled.rollResult.total) || 0,
						factor: this.missSaveFactor(action, action_index, rolled),
						saveHalf: action.type === "save" && rolled.missSave === 0.5,
						save,
					});
				});
			});
			return applyDamageModifiers({
				parts,
				modifiers: this.targetDamageModifiers || {},
				active: this.damageToggles,
				defenseOf: (damage_type, part) => this.defenseMultiplier(damage_type, part.magical),
			});
		},
		/**
		 * What the target's damage modifiers did or only remind of (Evasion, Absorb, transfer);
		 * the toggles show their own amounts
		 */
		damageModifierNotes() {
			if (!this.roll.actions.some((action) => action.type !== "healing")) return [];
			const toggleNames = this.damageModifierToggles.map((toggle) => `${toggle.name}:`);
			return [
				...this.damageResult().notes.filter((note) => !toggleNames.some((name) => note.startsWith(name))),
				...(this.targetDamageModifiers?.reminders || []),
			];
		},
		damageToggleLabel(toggle) {
			const rolled = this.damageToggles[toggle.id];
			return toggle.kind === "reduce" && typeof rolled === "number" ? `${toggle.text} (rolled ${rolled})` : toggle.text;
		},
		/**
		 * Switches a damage modifier on or off; a reduction rolls its amount when switched on
		 */
		setDamageToggle(toggle, on) {
			if (!on) return this.$delete(this.damageToggles, toggle.id);
			if (toggle.kind !== "reduce") return this.$set(this.damageToggles, toggle.id, true);
			const amount = toggle.roll
				? this.rollD({}, toggle.roll.dice_type, toggle.roll.dice_count, toggle.roll.fixed_val || 0, toggle.name).total
				: toggle.value || 0;
			this.$set(this.damageToggles, toggle.id, amount);
		},
		/**
		 * A damage roll after the target's damage modifiers and defenses (damageResult)
		 */
		damagePart(action_index, rolled_index) {
			if (this.roll.actions[action_index]?.type === "healing") return undefined;
			return this.damageResult().parts.find(({ key }) => key === `${action_index}:${rolled_index}`);
		},
		/**
		 * The damage part of a penalty roll (subtracted from the damage of its type), if it is one
		 */
		penaltyPart(action_index, rolled_index) {
			const part = this.damagePart(action_index, rolled_index);
			return part?.subtracted !== undefined ? part : undefined;
		},
		/**
		 * What a penalty on a damage line rolled: its dice and total, and whether it was limited
		 * to the damage of its type, e.g. "1d4: 4, limited"
		 */
		penaltyNote({ dice, rolled, limited }) {
			const roll = dice ? `${dice}: ${rolled}` : limited ? `${rolled}` : "";
			return [roll, limited ? "limited" : ""].filter(Boolean).join(", ");
		},
		/**
		 * All penalties on a damage line added up
		 */
		penaltiesTotal(penalties = []) {
			return penalties.reduce((total, penalty) => total + (penalty.amount || 0), 0);
		},
		/**
		 * A penalty in the tooltip: "Weak Grip −5 (2d4: 2 + 3)"
		 */
		penaltyDetail(penalty) {
			const note = this.penaltyNote(penalty);
			return `${penalty.name || "Penalty"} −${penalty.amount}${note ? ` (${note})` : ""}`;
		},
		/**
		 * Penalties from the same effect taken together (two stacked copies): their amounts
		 * added up, dice of one size counted together and the rolls listed, e.g.
		 * "− 5 Weak Grip (2d4: 3 + 2)"
		 */
		groupedPenalties(penalties = []) {
			const groups = [];
			for (const penalty of penalties) {
				const group = groups.find((entry) => entry.name === penalty.name);
				if (!group) {
					groups.push({ ...penalty, all: [penalty] });
					continue;
				}
				group.all.push(penalty);
				group.amount += penalty.amount;
				group.limited = group.limited || penalty.limited;
			}
			return groups.map(({ all, ...group }) => {
				if (all.length === 1) return group;
				const sizes = new Set(all.map(({ dice }) => /^\d+d(\d+)$/.exec(dice || "")?.[1]));
				const [size] = sizes;
				const dice =
					sizes.size === 1 && size
						? `${all.reduce((count, { dice }) => count + parseInt(dice), 0)}d${size}`
						: all.every(({ dice }) => dice)
						? all.map(({ dice }) => dice).join(" + ")
						: undefined;
				// Each die when every copy has them, so "2d4: 1 + 3" never shows a total above a die
				const rolled = all.every(({ throws }) => throws?.length)
					? all.flatMap(({ throws }) => throws).join(" + ")
					: all.map(({ rolled }) => rolled).join(" + ");
				return { ...group, dice, rolled };
			});
		},
		totalRollValue(action, action_index, roll) {
			// Damage: after the target's damage modifiers and defenses
			if (action.type !== "healing") {
				const part = this.damagePart(action_index, action.rolls.indexOf(roll));
				if (part) return part.amount;
			}
			let total = parseInt(roll.rollResult.total) * this.missSaveFactor(action, action_index, roll);
			total = total * this.defenseMultiplier(roll.damage_type, roll.magical);
			return Math.floor(total);
		},
		totalActionValue(action, action_index) {
			let total = 0;
			action.rolls.forEach((roll) => {
				total = total + this.totalRollValue(action, action_index, roll);
			});
			return total;
		},
		totalValue(type) {
			let total = undefined;
			let actions = [];

			if (type === "healing") {
				// Separate damage and healing
				actions = this.roll.actions.filter((action, index) => {
					action.index = index;
					return action.type === "healing";
				});
			} else {
				actions = this.roll.actions.filter((action, index) => {
					action.index = index;
					return action.type !== "healing";
				});
			}

			if (type === "damage") {
				return actions.length > 0 ? this.damageResult().damage : undefined;
			}
			// Healing, plus damage the target absorbs (Acid Absorption)
			const absorbed = this.roll.actions.some((action) => action.type !== "healing")
				? this.damageResult().healing
				: 0;
			if (actions.length > 0) {
				total = absorbed;
				for (const action of actions) {
					total = total + this.totalActionValue(action, action.index);
				}
			} else if (absorbed) {
				total = absorbed;
			}
			return total;
		},
		setDefense(type, resistance, key) {
			if (!this.resistances) this.$set(this.resistances, key, {});
			if (this.resistances[type] === resistance) {
				this.$delete(this.resistances, type);
			} else {
				this.$set(this.resistances, type, resistance);
			}
			if (this.get_step("run", "defenses", "monster")) {
				this.completeStep({ tutorial: "run" });
			}
			this.$forceUpdate();
		},
		reroll(e, roll, throw_index, crit) {
			const add = (a, b) => a + b;
			const newRoll = this.rollD(e, roll.d, 1, 0, `Reroll 1d${roll.d}`);

			this.$set(roll.throws, throw_index, newRoll.total);
			this.$set(roll, "throwsTotal", roll.throws.reduce(add));
			let new_total = roll.throwsTotal + roll.m;
			// Add total thrown to total when crit
			if (crit && this.critSettings === "double") {
				new_total = new_total + roll.throwsTotal;
			}
			// Add the max damage output of the roll to the total when crit and setting is max
			if (crit && this.critSettings === "max") {
				new_total = new_total + roll.n * roll.d;
			}

			this.$set(roll, "total", new_total);
		},
		missSaveEffect(effect, type) {
			if (type === "text") {
				if (effect === 1) return "full damage";
				if (effect === 0.5) return "half damage";
				if (effect === 0) return "no damage";
			} else {
				if (effect === 1) return "";
				if (effect === 0.5) return "/ 2";
				if (effect === 0) return "no effect";
			}
		},
		eventValues(event, value) {
			let returnObj = {
				name: "",
				value,
			};

			if (event) {
				// Drain = reduce Max HP
				if (event === "drain") {
					returnObj.name = "Drain";
				}
				// Siphon = caster heals for damage done
				if (event.includes("siphon")) {
					returnObj.name = "Siphon";
					returnObj.value = event === "siphon_half" ? Math.floor(value / 2) : value;
				}
			}
			return returnObj;
		},
		toggleOverride(dmg_type) {
			this.override[dmg_type] = undefined;
			this.edit_total[dmg_type] = !this.edit_total[dmg_type];
		},
	},
};
</script>

<style lang="scss" scoped>
// Effects' values added up; hover for each effect's part
.effect-value {
	text-decoration: underline dotted;
	text-underline-offset: 3px;
	cursor: help;
}
.single-roll {
	outline: none;
	// Never wider than the rolls column (300px): long lines shrink
	// instead of stretching the card
	width: 100%;
	max-width: 300px;
	min-width: 0;

	.hk-card {
		min-width: 0;
		max-width: 100%;
	}

	&:focus {
		.hk-card {
			outline: $neutral-2 solid 1px;
		}
	}
}
.hk-card {
	pointer-events: auto;

	.card-body {
		h2 {
			text-transform: none !important;
			font-size: 20px;
		}
		h3 {
			font-size: 15px;
		}

		&::v-deep {
			.basic-entity__wrapper {
				margin-bottom: 15px;
				background-color: $neutral-8;
			}
		}

		.save {
			a {
				margin-left: 5px;
			}
		}
		.save-notes {
			font-size: 12px;
			line-height: 16px;
		}
		.duplicates-check {
			font-size: 12px;
			line-height: 16px;

			// The duplicate's AC in a shield, as the target's AC elsewhere
			&__ac {
				position: relative;
				width: 28px;
				height: 28px;
				color: $neutral-4;

				i,
				.ac {
					position: absolute;
					top: 50%;
					transform: translateY(-50%);
					width: 100%;
					text-align: center;
				}
				i {
					font-size: 28px;
				}
				.ac {
					font-size: 12px;
					font-weight: bold;
					color: $neutral-1;
				}
			}
			// The rolled check, in place of the roll button
			&__result {
				min-width: 30px;
				text-align: center;
				font-size: 18px;
				font-weight: bold;
				cursor: default;
			}
		}
		.duplicate-struck {
			text-decoration: line-through;
			opacity: 0.6;
		}
		.toHit {
			position: relative;
			display: flex;
			justify-content: space-between;
			gap: 10px;
			min-width: 0;
			font-size: 18px;
			margin-bottom: 10px;
			line-height: 30px;
			padding: 0 5px;
			z-index: 99;

			// The roll and its bonus dice on one line; bonus names shrink first (Bless → Ble…)
			&__roll {
				display: flex;
				align-items: baseline;
				gap: 5px;
				min-width: 0;
				white-space: nowrap;
			}
			&__base {
				flex-shrink: 0;
			}
			.bonus-roll {
				flex-shrink: 0;
			}

			.total {
				font-size: 25px;
				font-weight: bold;
			}
		}
		.total-damage,
		.total-action-damage {
			display: flex;
			justify-content: space-between;
			line-height: 30px;
			padding: 0 5px;

			.total {
				font-weight: bold;
			}
		}
		// Several actions in one roll (a bite, then a save against its poison): a divider between them
		.rolled-action + .rolled-action {
			margin-top: 20px;
			padding-top: 15px;
			border-top: solid 1px $neutral-5;
		}
		// The effects linked to an action, and whether they apply with the chosen result
		.linked-effects {
			margin-top: 10px;
			padding: 0 5px;
			font-size: 13px;
			line-height: 20px;

			&__effect {
				display: flex;
				justify-content: space-between;
				gap: 10px;
				min-width: 0;

				> span:last-child {
					flex-shrink: 0;
				}
			}
			// What a checked effect leaves open: its choices and duration
			&__fields {
				margin: 5px 0 10px 24px;
			}
		}
		// The target's damage modifiers: toggles and notes
		.damage-modifiers {
			display: flex;
			flex-direction: column;
			gap: 4px;
			margin-top: 10px;
			padding: 0 5px;
			font-size: 13px;
		}
		.total-damage {
			font-size: 20px;
			margin-top: 10px;

			.total {
				font-size: 28px;
			}
		}
		.defenses {
			display: grid;
			grid-template-columns: 18px 18px 18px auto;
			grid-column-gap: 5px;
			user-select: none;
			line-height: 28px;
			border-radius: $border-radius;

			.type {
				padding-left: 10px;

				&__icon-wrapper {
					position: relative;
					// Space between the damage type icon and its label
					margin-right: 8px;

					.magical {
						position: absolute;
						top: -3px;
						left: -5px;
						color: $blue-light;
						font-size: 12px;
					}
				}
			}

			.option {
				cursor: pointer;
				position: relative;
				width: 18px;
				font-size: 18px;
				text-align: center;
				line-height: 28px;
				color: $neutral-2;

				span {
					font-size: 12px;
					text-align: center;
					font-weight: bold;
					position: absolute;
					width: 18px;
					line-height: 28px;
					top: 0;
					left: 0;
					color: $neutral-9;
				}

				&.active {
					&.i,
					&.r {
						color: $green;
					}
					&.v {
						color: $red;
					}
					span {
						color: $white;
					}
				}
			}
		}
		.throws {
			display: flex;
			flex-wrap: wrap;
			margin-top: 5px;
			margin-right: 5px;

			.throw {
				border: solid 1px $neutral-4;
				padding: 1px 0;
				width: 23px;
				text-align: center;
				margin-right: 2px;
				cursor: pointer;
				user-select: none;
				border-radius: $border-radius-small;

				&:hover {
					border-color: $neutral-3;
				}
				&.rotate {
					animation: spin 0.2s linear;
				}
				&.green {
					font-weight: bold;
				}
			}
		}
		.throws-modifier,
		.throws-total {
			padding: 0 10px;
			align-self: center;
		}
		.throws-total {
			font-weight: bold;
			font-size: 18px;
			padding-right: 0;
		}
	}
	.card-footer {
		padding: 0;

		&.step-highlight {
			margin: 4px;
			border-radius: 2px;
		}

		.q-btn {
			border-radius: 0;
		}
	}
}
.animate__heartBeat {
	animation-delay: 0.2s;
}
.animate__hinge {
	animation-delay: 0.5s;
}
@keyframes spin {
	100% {
		transform: rotate(360deg);
	}
}
</style>
