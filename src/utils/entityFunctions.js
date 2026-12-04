/**
 * Return display stats of an entity.
 * Pass the effective entity (store getter effective_entity): its AC already holds the
 * effect modifiers and manual bonuses.
 *
 * @param {object} entity
 */
export function displayStats(entity) {
	if (!entity) return {};

	const initiative = entity.initiative_modifier;

	const stats = {
		speed: speedList(entity)[0]?.value,
		initiative_modifier: initiative > 0 ? `+${initiative}` : initiative,
	};
	if (entity.transformed) {
		stats.ac = entity.transformedAc;
		stats.maxHpMod = entity.transformedMaxHpMod;
		stats.maxHp = entity.transformedMaxHp;
		stats.curHp = entity.transformedCurHp;
	} else {
		stats.ac = entity.ac || entity.armor_class || 0;
		stats.maxHp = entity.maxHp || entity.hit_points;
		stats.curHp = entity.curHp;
	}
	return stats;
}

import { abilities, skills, SPEED_TYPES } from "src/utils/generalConstants.js";

/**
 * Speeds of an entity in stat block order (walk, swim, fly, burrow, climb), each
 * { type, field, bonus, label, icon, value }.
 * Players and old-format NPCs have a single `speed` (a number or text), listed as walk speed.
 * A Speed counts when it has a value before effects (entity.stored), so a Grappled entity
 * keeps its Speeds at 0.
 *
 * @param {object} entity Effective entity (store getter effective_entity)
 * @returns {object[]}
 */
export function speedList(entity) {
	if (!entity) return [];
	const stored = entity.stored || {};
	const has = (field) => !!entity[field] || !!stored[field];

	if (entity.speed !== undefined && entity.speed !== null && entity.speed !== "") {
		if (!has("speed")) return [];
		return [{ ...SPEED_TYPES[0], field: "speed", value: entity.speed }];
	}
	return SPEED_TYPES.filter(({ field }) => has(field)).map((speed) => ({
		...speed,
		value: entity[speed.field],
	}));
}

/**
 * Manual bonus key of a skill: "skill_" + the skill in lower case with spaces as underscores
 *
 * @param {string} skill Skill value, e.g. "animal Handling"
 * @returns {string} e.g. "skill_animal_handling"
 */
export function skillBonusKey(skill) {
	return `skill_${String(skill).toLowerCase().replace(/ /g, "_")}`;
}

const upperFirst = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// Manual roll bonuses: per skill, checks and saves per ability and all, death and Concentration
// saves, and attacks (to hit) and their damage
const ROLL_BONUS_LABELS = {
	attack: "Attacks",
	damage: "Damage",
	...Object.fromEntries(Object.values(skills).map(({ value, skill }) => [skillBonusKey(value), skill])),
	...Object.fromEntries(abilities.map((ability) => [`check_${ability}`, `${upperFirst(ability)} checks`])),
	check_all: "All ability checks",
	...Object.fromEntries(abilities.map((ability) => [`save_${ability}`, `${upperFirst(ability)} saves`])),
	save_all: "All saving throws",
	death_save: "Death saves",
	concentration_save: "Concentration saves",
};

/**
 * Values that can have manual bonuses, keyed like effect sub-types (ability scores by
 * ability name), with their names
 */
export const BONUS_LABELS = Object.freeze({
	ac: "Armor Class",
	max_hp: "Hit Point Maximum",
	speed: "Speed",
	fly_speed: "Fly Speed",
	swim_speed: "Swim Speed",
	climb_speed: "Climb Speed",
	burrow_speed: "Burrow Speed",
	initiative: "Initiative",
	passive_perception: "Passive Perception",
	spell_save_dc: "Spell Save DC",
	spell_attack: "Spell Attack",
	strength: "Strength",
	dexterity: "Dexterity",
	constitution: "Constitution",
	intelligence: "Intelligence",
	wisdom: "Wisdom",
	charisma: "Charisma",
	...ROLL_BONUS_LABELS,
});
export const BONUS_VALUES = Object.freeze(Object.keys(BONUS_LABELS));

// Id of the bonus labelled "Manual": old single-value bonuses and single-value inputs
export const MANUAL_BONUS_ID = "manual";

/**
 * Manual bonuses of saved entity data: its `bonuses`, and for values without them the old
 * single-value `ac_bonus` / `maxHpMod` as a bonus labelled "Manual"
 *
 * @param {object} data Entity data (encounter entity, or campaign player / companion)
 * @returns {object} { <value>: { <id>: { value, label } } }, only values with bonuses
 */
export function manualBonuses(data = {}) {
	const bonuses = {};
	for (const [key, list] of Object.entries(data?.bonuses || {})) {
		if (!BONUS_VALUES.includes(key) || !list || typeof list !== "object") continue;
		const entries = {};
		for (const [id, bonus] of Object.entries(list)) {
			const value = parseInt(bonus?.value);
			if (Number.isFinite(value)) entries[id] = { value, label: bonus.label || "Manual" };
		}
		if (Object.keys(entries).length) bonuses[key] = entries;
	}
	for (const [key, field] of [
		["ac", "ac_bonus"],
		["max_hp", "maxHpMod"],
	]) {
		const value = parseInt(data?.[field]);
		if (!bonuses[key] && value) bonuses[key] = { [MANUAL_BONUS_ID]: { value, label: "Manual" } };
	}
	return bonuses;
}

/**
 * Total of the manual bonuses of one value
 *
 * @param {object} data Entity data, see manualBonuses
 * @param {string} key Value key, e.g. "ac" or "max_hp"
 * @returns {number}
 */
export function manualBonusTotal(data, key) {
	return Object.values(manualBonuses(data)[key] || {}).reduce((total, bonus) => total + bonus.value, 0);
}

/**
 * Manual bonuses of saved entity data with one bonus added or changed. Old single-value
 * bonuses are converted. The tracker's set_bonus and the campaign's drawers use it.
 *
 * @param {object} data Entity data, see manualBonuses
 * @param {string} stat Value key (BONUS_VALUES), e.g. "ac"
 * @param {string} id Bonus id; a new one is generated when left out
 * @param {number} amount
 * @param {string} label Defaults to "Manual", at most 50 characters
 * @returns {object} New bonuses object, for saving as `bonuses`
 */
export function withBonus(data, stat, { id, amount, label } = {}) {
	const bonuses = JSON.parse(JSON.stringify(manualBonuses(data)));
	const list = bonuses[stat] || {};
	let bonusId = id;
	if (!bonusId) {
		// The same format as the effects' keys (generateEffectKey, not imported: it imports this file)
		const existing = Object.values(bonuses).flatMap((entries) => Object.keys(entries));
		do {
			bonusId = `eff_${Math.random().toString(36).slice(2, 6).padEnd(4, "0")}`;
		} while (existing.includes(bonusId));
	}
	list[bonusId] = {
		value: parseInt(amount) || 0,
		label: (label || "").trim().slice(0, 50) || "Manual",
	};
	bonuses[stat] = list;
	return bonuses;
}

/**
 * Manual bonuses of saved entity data with one bonus removed. Old single-value bonuses are
 * converted. Values without bonuses are left out.
 *
 * @param {object} data Entity data, see manualBonuses
 * @param {string} stat Value key
 * @param {string} id Bonus id
 * @returns {object} New bonuses object, for saving as `bonuses` (empty: save null)
 */
export function withoutBonus(data, stat, id) {
	const bonuses = JSON.parse(JSON.stringify(manualBonuses(data)));
	if (bonuses[stat]) {
		delete bonuses[stat][id];
		if (!Object.keys(bonuses[stat]).length) delete bonuses[stat];
	}
	return bonuses;
}

/**
 * The campaign's players as creatures for effect calculations (effects 8): each player's own
 * data with its campaign data (curHp, bonuses, effects) on top
 *
 * @param {object} players The campaign's players { [id]: campaign data }
 * @param {object} basePlayers The players' own data { [id]: player }
 * @returns {object} { [id]: creature }, only players with their own data
 */
export function campaignEntities(players = {}, basePlayers = {}) {
	return Object.fromEntries(
		Object.entries(players || {})
			.filter(([id]) => basePlayers[id])
			.map(([id, player]) => [
				id,
				{ ...basePlayers[id], ...player, key: id, name: basePlayers[id].character_name },
			])
	);
}

/**
 * Current hit points after the maximum changed: a higher maximum raises them by the same
 * amount, a lower one only lowers them to the new maximum
 *
 * @param {number} curHp
 * @param {number} oldMax
 * @param {number} newMax
 * @returns {number}
 */
export function hpAfterMaxHpChange(curHp, oldMax, newMax) {
	curHp = parseInt(curHp) || 0;
	newMax = Math.max(0, parseInt(newMax) || 0);
	const delta = newMax - (parseInt(oldMax) || 0);
	return delta > 0 ? Math.min(curHp + delta, newMax) : Math.min(curHp, newMax);
}

/**
 * Proficiency bonus of a challenge rating (as monsterMixin's monster_challenge_rating table)
 *
 * @param {number|string} challenge_rating
 * @returns {number|undefined}
 */
export function proficiencyOfChallengeRating(challenge_rating) {
	const cr = parseFloat(challenge_rating);
	if (!Number.isFinite(cr)) return undefined;
	return 2 + Math.floor((Math.max(cr, 1) - 1) / 4);
}

// Fields of the transformed state, from campaign or encounter data
function transformedFields(transformed) {
	if (!transformed) return { transformed: false };
	const maxHpMod = transformed.maxHpMod || 0;
	return {
		transformed: true,
		transformedCurHp: transformed.curHp,
		transformedAc: transformed.ac,
		transformedMaxHpMod: maxHpMod,
		transformedMaxHp: transformed.maxHp + maxHpMod,
	};
}

// Stats of an NPC or companion from its NPC data or SRD monster
function npcStats(data_npc) {
	const stats = {
		edition: data_npc.edition,
		challenge_rating: data_npc.challenge_rating,
		initiative_modifier: data_npc.initiative_modifier,
		proficiency: proficiencyOfChallengeRating(data_npc.challenge_rating),
		caster_ability: data_npc.caster_ability,
		caster_save_dc: data_npc.caster_save_dc,
		caster_spell_attack: data_npc.caster_spell_attack,
		innate_ability: data_npc.innate_ability,
		innate_save_dc: data_npc.innate_save_dc,
		innate_spell_attack: data_npc.innate_spell_attack,
		// Their trait effects (effects 6b) count for the effective values, not for the effects list
		special_abilities: data_npc.special_abilities,
	};
	for (const ability of abilities) stats[ability] = data_npc[ability];
	if (data_npc.old) {
		stats.speed = data_npc.speed;
	} else {
		stats.saving_throws = data_npc.saving_throws;
		stats.skills = data_npc.skills;
		stats.skills_expertise = data_npc.skills_expertise;
		for (const speed of ["walk_speed", "fly_speed", "swim_speed", "burrow_speed", "climb_speed"]) {
			if (data_npc[speed]) stats[speed] = data_npc[speed];
		}
	}
	return stats;
}

/**
 * An entity with the fields effects read (effectiveStats), for views without the tracker's
 * store (the player live view). Built from the same sources as the tracker's add_entity
 * (store/modules/runEncounter.js); keep the two in line.
 *
 * @param {object} entity The encounter's entity
 * @param {object} campaignEntry The campaign's player or companion (players and companions)
 * @param {object} player The DM's player (players)
 * @param {object} npc The DM's NPC (companions and custom NPCs) or the SRD monster (SRD NPCs)
 * @returns {object}
 */
export function effectSubject({ entity = {}, campaignEntry, player, npc } = {}) {
	const subject = {
		name: entity.name,
		entityType: entity.entityType,
		initiative: entity.initiative,
		ac: parseInt(entity.ac),
		maxHp: parseInt(entity.maxHp),
		curHp: entity.curHp,
		tempHp: entity.tempHp,
		effects: {},
	};

	if (entity.entityType === "player") {
		const camp = campaignEntry || {};
		Object.assign(subject, transformedFields(camp.transformed), {
			curHp: camp.curHp,
			tempHp: camp.tempHp,
			bonuses: manualBonuses(camp),
			effects: { ...(camp.effects || {}) },
		});
		if (player) {
			subject.name = player.character_name;
			subject.speed = player.speed || 0;
			subject.initiative_modifier = player.initiative || 0;
			subject.spell_save_dc = player.spell_save_dc;
			subject.ac = parseInt(player.ac);
			subject.maxHp = parseInt(player.maxHp);
			subject.saving_throws = [];
			for (const ability of abilities) {
				subject[ability] = player[ability];
				if (player[`${ability}-save-profficient`]) subject.saving_throws.push(ability);
			}
			subject.skills = player.skills;
			subject.skills_expertise = player.skills_expertise;
			subject.skills_jack_of_all_trades = player.skills_jack_of_all_trades;
			subject.experience = player.experience;
			subject.level = player.level;
		}
		return subject;
	}

	if (entity.entityType === "companion") {
		const camp = campaignEntry || {};
		Object.assign(subject, transformedFields(camp.transformed), {
			curHp: camp.curHp,
			tempHp: camp.tempHp,
			bonuses: manualBonuses(camp),
			effects: { ...(camp.effects || {}) },
		});
		if (npc) {
			Object.assign(subject, npcStats(npc));
			subject.maxHp = parseInt(npc.hit_points);
			subject.ac = parseInt(npc.old ? npc.ac : npc.armor_class);
		}
		return subject;
	}

	// NPC: values from the encounter, stats from its NPC or monster
	Object.assign(subject, transformedFields(entity.transformed), {
		bonuses: manualBonuses(entity),
		effects: { ...(entity.effects || {}) },
		// Spent limited traits switch their trait effects off
		limited_uses: entity.limited_uses,
		friendly: !!entity.friendly,
		settings: entity.settings,
		curHp: parseInt(entity.curHp),
	});
	if (npc) Object.assign(subject, npcStats(npc));
	return subject;
}
