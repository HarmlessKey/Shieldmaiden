<template>
	<div>
		<q-btn-toggle
			v-if="custom_content && custom_content.length && content.length === 2"
			class="mb-3"
			:value="copy_resource"
			spread
			no-caps
			toggle-color="primary"
			@input="changeCopyResource($event)"
			:options="options"
		/>
		<hk-input
			:label="
				copy_resource === 'custom'
					? `Search ${type === 'monster' ? 'NPCs' : type}`
					: `Search ${type}`
			"
			@keydown.enter.prevent.stop="search"
			type="text"
			autocomplete="off"
			v-model="query"
			@change="search"
			class="mb-3"
			:error="!!noResult"
			:error-message="noResult"
		>
			<button
				v-if="copy_resource === 'srd' && type !== 'effect'"
				slot="before"
				class="btn btn"
				@click="show_filter = !show_filter"
			>
				<q-icon name="fas fa-filter" size="xs" />
			</button>
			<button slot="append" class="btn btn-sm btn-clear" @click="search()">
				<q-icon name="fas fa-search" size="xs" />
			</button>
		</hk-input>

		<q-btn-toggle
			v-if="showEditionSelect"
			class="mb-3"
			v-model="edition"
			spread
			no-caps
			toggle-color="primary"
			:options="editionOptions"
		/>

		<q-slide-transition v-if="copy_resource === 'srd' && type !== 'effect'">
			<div v-show="show_filter" class="filter">
				<h3>Filter {{ type }}s</h3>
				<hk-filter v-model="filter" :type="type" @change="search()" />
			</div>
		</q-slide-transition>

		<q-list :dark="$store.getters.theme === 'dark'">
			<q-item
				v-for="(result, index) in searchResults"
				:key="index"
				class="bg-neutral-8"
				:disabled="
					copy_resource === 'custom'
						? disabledCustom.includes(result.key)
						: disabledSrd.includes(srdId(result))
				"
			>
				<q-item-section>
					{{ result.name.capitalizeEach() }}
				</q-item-section>
				<q-item-section avatar>
					<div class="d-flex gap-2 items-center">
						<!-- SRD effects: the lists are per edition, conditions are marked (effects 12b) -->
						<span v-if="type === 'effect' && result.isCondition" class="neutral-2">Condition</span>
						<span v-else-if="showEditionSelect && type !== 'effect'" class="neutral-2">
							{{ result.edition || "5e" }}
						</span>
						<slot
							name="action"
							:result="result"
							:disabled="disabledCustom.includes(result.key)"
							:resolving="resolving_id === resultId(result)"
							:copy="(extra) => copy(resultId(result), extra)"
						>
							<a
								v-if="!disabledCustom.includes(result.key)"
								class="btn btn-sm bg-neutral-5"
								:class="{ disabled: !!resolving_id }"
								@click="copy(resultId(result))"
							>
								<i
									aria-hidden="true"
									class="fas"
									:class="resolving_id === resultId(result) ? 'fa-spinner fa-spin' : `fa-${button}`"
								/>
							</a>
						</slot>
					</div>
				</q-item-section>
			</q-item>
		</q-list>
		<q-pagination
			v-if="copy_resource === 'srd' && totalPages > 1"
			v-model="page"
			:max="totalPages"
			:max-pages="5"
			flat
			direction-links
			class="mt-3"
			@input="fetchApiContent()"
		/>
	</div>
</template>

<script>
import { mapGetters, mapActions } from "vuex";
import { editions, default_edition } from "src/utils/generalConstants";
import { removeVersionKeys } from "src/utils/generalFunctions";
import { copyableEffect, getSrdDefinitions, matchesName } from "src/utils/effectFunctions";
import { notifyUnresolvedNpc } from "src/utils/errors";

export default {
	name: "CopyContent",
	props: {
		type: {
			type: String,
			required: true,
			default: "monster",
		},
		// Only show custom options
		content: {
			type: Array,
			default: () => {
				return ["custom", "srd"];
			},
		},
		button: {
			type: String,
			default: "copy",
		},
		// Custom results that should be disabled
		disabledCustom: {
			type: Array,
			default: () => {
				return [];
			},
		},
		// Custom results that should be disabled
		disabledSrd: {
			type: Array,
			default: () => {
				return [];
			},
		},
		// Don't fetch the full object, but return ID only
		returnId: {
			type: Boolean,
			default: false,
		},
		// Initial edition ("5e" | "5.5e") for the SRD tab; seeded from a campaign/NPC's
		// own edition by the caller when one exists. User can still change it.
		initialEdition: {
			type: String,
			default: default_edition,
		},
	},
	data() {
		return {
			userId: this.$store.getters.user ? this.$store.getters.user.uid : undefined,
			query: "",
			searchResults: [],
			noResult: "",
			copy_resource_setter: undefined,
			show_filter: false,
			filter: {},
			pageSize: 5,
			page: 1,
			totalPages: 0,
			edition: this.initialEdition,
			resolving_id: null, // id of the result that is being fetched after it was picked
		};
	},
	computed: {
		...mapGetters("npcs", ["npcs"]),
		...mapGetters("items", ["items"]),
		...mapGetters("spells", ["spells"]),
		...mapGetters("effects", ["effects"]),
		options() {
			const values = [
				{ label: `Custom`, value: "custom" },
				{ label: `SRD`, value: "srd" },
			];
			return this.type === "monster"
				? values.concat({ label: `Homebrew`, value: "homebrew" })
				: values;
		},
		showEditionSelect() {
			return ["monster", "spell", "effect"].includes(this.type) && this.copy_resource === "srd";
		},
		editionOptions() {
			return editions.map((e) => ({ label: e.label.replace("D&D ", ""), value: e.value }));
		},
		// The API expects no edition for 5e content; only pass it for 5.5e
		apiEdition() {
			return this.edition === "5.5e" ? "5.5e" : undefined;
		},
		custom_content() {
			let content = [];
			if (this.type === "monster") {
				content = this.npcs;
			} else if (this.type === "item") {
				content = this.items;
			} else if (this.type === "spell") {
				content = this.spells;
			} else if (this.type === "effect") {
				content = this.effects;
			}
			return content;
		},
		copy_resource: {
			get() {
				const resource =
					this.custom_content && this.custom_content.length && this.content.includes("custom")
						? "custom"
						: "srd";
				return this.copy_resource_setter ? this.copy_resource_setter : resource;
			},
			async set(newVal) {
				this.copy_resource_setter = newVal;
				if (newVal !== "custom") {
					await this.fetchApiContent();
				}
			},
		},
	},
	watch: {
		edition() {
			if (this.copy_resource === "srd") {
				this.resetSearchResults();
				this.fetchApiContent();
			}
		},
	},
	async mounted() {
		// Get custom content
		if (this.content.includes("custom") && this.userId) {
			if (this.type === "monster") {
				await this.get_npcs();
			}
			if (this.type === "item") {
				await this.get_items();
			}
			if (this.type === "spell") {
				await this.get_spells();
			}
			if (this.type === "effect") {
				await this.get_effects();
			}
		}
	},
	methods: {
		...mapActions("api_monsters", ["fetch_monsters", "fetch_monster"]),
		...mapActions("npcs", ["get_npcs", "resolve_npc"]),
		...mapActions("api_items", ["fetch_api_items", "fetch_api_item"]),
		...mapActions("items", ["get_items", "get_item"]),
		...mapActions("api_spells", ["fetch_api_spells", "fetch_api_spell"]),
		...mapActions("spells", ["get_spells", "get_spell"]),
		...mapActions("effects", ["get_effects", "get_effect"]),
		/**
		 * Id of an SRD result: the API's _id, or the url for SRD effects, which have none
		 */
		srdId(result) {
			return result._id || result.url;
		},
		changeCopyResource(value) {
			this.query = "";
			this.resetSearchResults();
			this.copy_resource = value;
		},
		resultId(result) {
			return this.copy_resource === "custom" ? result.key : this.srdId(result);
		},
		resetSearchResults() {
			this.searchResults = [];
			this.noResult = "";
			this.page = 1;
			this.totalPages = 0;
		},
		async search() {
			// CUSTOM
			if (this.copy_resource === "custom") {
				if (this.query) {
					const results = this.custom_content.filter((result) => {
						// Effects match as the other effect lists: case and accents (effects 12b)
						if (this.type === "effect") return matchesName(result.name, this.query);
						return result.name.toLowerCase().includes(this.query.toLowerCase());
					});

					if (results && results.length) {
						this.noResult = "";
						this.searchResults = results;
					} else {
						this.searchResults = [];
						this.noResult = 'Nothing found for "' + this.query + '"';
					}
				} else {
					this.noResult = "";
					this.searchResults = [];
				}
			}
			// API
			else {
				// SRD effects are paged in the browser: a new search starts at the first page
				if (this.type === "effect") this.page = 1;
				await this.fetchApiContent();
				this.page = 1;
			}
		},

		async fetchApiContent() {
			if (this.type === "effect") return this.searchSrdEffects();
			let data;

			if (this.type === "monster") {
				data = this.fetch_monsters;
			} else if (this.type === "item") {
				data = this.fetch_api_items;
			} else if (this.type === "spell") {
				data = this.fetch_api_spells;
			}

			await data({
				edition: this.apiEdition,
				pageNumber: this.page,
				pageSize: this.pageSize,
				query: {
					search: this.query,
					source: this.copy_resource === "homebrew" ? "homebrew" : null,
					...this.filter,
				},
			}).then((result) => {
				if (result.meta.count === 0) {
					// Clear the earlier results, or they stay listed under "Nothing found"
					this.searchResults = [];
					this.noResult = 'Nothing found for "' + this.query + '"';
					this.totalPages = 0;
				} else {
					this.noResult = "";
					this.searchResults = result.results;
					this.totalPages = Math.ceil(result.meta.count / this.pageSize);
				}
			});
		},

		/**
		 * SRD effects and conditions of the edition (effects 12b): searched and paged in the
		 * browser over the lists fetched from the API, without a request per search
		 */
		async searchSrdEffects() {
			await this.$store.dispatch("api_effects/fetch_srd_definitions", { edition: this.edition });
			if (this.$store.getters["api_effects/srd_failed"](this.edition)) {
				this.searchResults = [];
				this.totalPages = 0;
				this.noResult = "The SRD effects couldn't be loaded.";
				return;
			}
			const { effects, conditions } = getSrdDefinitions(this.edition);
			const results = [
				...effects.map(({ url, name }) => ({ url, name, isCondition: false })),
				...conditions.map(({ url, name }) => ({ url, name, isCondition: true })),
			]
				.filter(({ name }) => matchesName(name, this.query))
				.sort((a, b) => a.name.localeCompare(b.name));

			this.totalPages = Math.ceil(results.length / this.pageSize);
			if (!results.length) {
				this.searchResults = [];
				this.noResult = 'Nothing found for "' + this.query + '"';
				return;
			}
			this.noResult = "";
			this.searchResults = results.slice((this.page - 1) * this.pageSize, this.page * this.pageSize);
		},

		/**
		 * Emit the selected result
		 *
		 * @param {string} id
		 * @param {object} extra additional properties merged into the emitted payload
		 * @emits {object} result, id, recource (custom or SRD)
		 */
		async copy(id, extra = {}) {
			if (this.returnId) {
				this.$emit("copy", { id, resource: this.copy_resource, ...extra });
				return;
			}
			// Only one result can be fetched at a time
			if (this.resolving_id) {
				return;
			}
			this.resolving_id = id;
			try {
				let result;

				if (this.type === "monster") {
					if (this.copy_resource === "custom") {
						const { status, npc } = await this.resolve_npc({ uid: this.userId, id });
						if (status !== "exists") {
							notifyUnresolvedNpc(this.$snotify, status);
							if (status === "ghost") {
								this.searchResults = this.searchResults.filter((r) => r.key !== id);
							}
							return;
						}
						result = npc;
					} else {
						result = await this.fetch_monster({ id, edition: this.apiEdition });
					}
				}
				if (this.type === "item") {
					result =
						this.copy_resource === "custom"
							? await this.get_item({ uid: this.userId, id })
							: await this.fetch_api_item({ id, edition: this.apiEdition });
				}
				if (this.type === "spell") {
					result =
						this.copy_resource === "custom"
							? await this.get_spell({ uid: this.userId, id })
							: await this.fetch_api_spell({ id, edition: this.apiEdition });
				}
				// A copy of the definition, so the SRD lists and the cached effect aren't changed
				if (this.type === "effect") {
					const definition =
						this.copy_resource === "custom"
							? await this.get_effect({ uid: this.userId, id })
							: [
									...getSrdDefinitions(this.edition).effects,
									...getSrdDefinitions(this.edition).conditions,
							  ].find(({ url }) => url === id);
					result = copyableEffect(definition);
				}

				// Remove properties not needed for custom monsters
				delete result._id;
				delete result.key;
				delete result.url;
				delete result.meta;
				delete result.release_date;
				removeVersionKeys(result);

				this.$emit("copy", { result, id, resource: this.copy_resource, ...extra });
			} finally {
				this.resolving_id = null;
			}
		},
	},
};
</script>

<style lang="scss" scoped>
.q-item {
	margin-bottom: 1px;
}
.filter {
	padding: 20px;
	margin-bottom: 15px;
	background-color: $neutral-7;
	border-radius: $border-radius;
}
</style>
