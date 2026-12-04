import numeral from "numeral";
import { character_sync_stores } from "./generalConstants";
import _ from "lodash";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

/**
 * Calculate the average value of given dice
 *
 * @param {number} value
 * @param {number} amount
 * @returns {number}
 */
export function calc_dice_average(value, amount = 1) {
	return Math.ceil(((value + 1) / 2) * amount);
}

/**
 * Calculates the modifier from an ability score
 *
 * @param {number} value
 * @returns {number}
 */
export function calc_mod(value) {
	return value ? Math.floor((value - 10) / 2) : 0;
}

/**
 * Returns the modifier for a given skill
 *
 * @param {number} ability_mod
 * @param {number} proficiency
 * @param {number} bonus
 * @param {boolean} proficient
 * @param {boolean} expertise
 * @returns {number}
 */
export function calc_skill_mod(
	ability_mod,
	proficiency,
	bonus = 0,
	proficient = false,
	expertise = false,
	jack_of_all_trades = false
) {
	let mod = ability_mod;
	if (proficient) {
		mod = expertise ? mod + proficiency * 2 : mod + proficiency;
	} else if (jack_of_all_trades) {
		mod += Math.floor(proficiency / 2);
	}
	return parseInt(mod) + parseInt(bonus);
}

/**
 * Returns the label and path to view the current compendium page in the other edition (5e <-> 5.5e)
 *
 * @param {import("vue-router").Route} route
 * @returns {{ label: string, to: string }}
 */
export function otherEdition(route) {
	const isCurrently55 = route.params.edition === "5.5e";
	const base = route.path.replace(/\/5\.5e(?=\/|$)/, "");

	let to;
	if (isCurrently55) {
		to = base;
	} else if (route.params.id) {
		const idIndex = base.lastIndexOf(`/${route.params.id}`);
		to = `${base.slice(0, idIndex)}/5.5e${base.slice(idIndex)}`;
	} else {
		to = `${base}/5.5e`;
	}

	return {
		label: isCurrently55 ? "5e" : "5.5e",
		to,
	};
}

/**
 * Whether an NPC ability (or monster action) has something to roll: any entry of its
 * action_list that isn't of type other and has rolls, not only the first
 *
 * @param {object} ability { action_list: [{ type, rolls }] }
 * @returns {boolean}
 */
export function hasRolls(ability) {
	return (ability?.action_list || []).some((action) => action?.type !== "other" && action?.rolls?.length > 0);
}

/**
 * Shows the notices of the campaign's effect and hit point actions (effects 8): what the
 * tracker would prompt for, like a roll for temporary hit points or a Concentration save
 *
 * @param {object} $q Quasar ($q of a component)
 * @param {string[]} notices
 */
export function showNotices($q, notices = []) {
	for (const message of notices || []) {
		$q.notify({ message, type: "warning", position: "top", timeout: 6000 });
	}
}

/**
 * The action-list entries of an ability to show in its caption (the tracker's action list and
 * the entity card): every entry, except entries of type other without rolls
 *
 * @param {object} ability NPC ability with `action_list`
 * @returns {object[]} The entries, in order
 */
export function captionEntries(ability) {
	const entries = Array.isArray(ability?.action_list) ? ability.action_list : Object.values(ability?.action_list || {});
	return entries.filter((entry) => entry && (entry.type !== "other" || entry.rolls?.length));
}

/**
 * How many rolls and linked effects an action-list entry (NPC) or spell action has, in words,
 * for its collapsed header: "1 roll, 2 effects". Type other has no rolls.
 *
 * @param {object} action { type, rolls, effects: { on_hit: [], … } }
 * @returns {string} Empty without rolls and effects
 */
export function actionCounts(action) {
	const counts = [];
	const rolls = action?.type === "other" ? 0 : (action?.rolls || []).length;
	if (rolls) counts.push(`${rolls} ${rolls === 1 ? "roll" : "rolls"}`);
	const effects = Object.values(action?.effects || {}).reduce(
		(count, links) => count + (Array.isArray(links) ? links.length : 0),
		0
	);
	if (effects) counts.push(`${effects} ${effects === 1 ? "effect" : "effects"}`);
	return counts.join(", ");
}

export function displayCR(cr) {
	return cr == 0.125 ? "1/8" : cr == 0.25 ? "1/4" : cr == 0.5 ? "1/2" : cr;
}

/**
 * Downloads a JSON file
 *
 * @param {data} data
 */
export function downloadJSON(data) {
	let filename;
	if (data instanceof Array) {
		filename = "shieldmaiden_npcs.json";
	} else {
		filename = data.name.trim() + ".json";
	}

	var dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
	var downloadAnchorNode = document.createElement("a");
	downloadAnchorNode.setAttribute("href", dataStr);
	downloadAnchorNode.setAttribute("download", filename);
	document.body.appendChild(downloadAnchorNode); // required for firefox
	downloadAnchorNode.click();
	downloadAnchorNode.remove();
}

/**
 * Removes the MongoDB version key (__v) from an object and everything nested in it.
 * The content API should strip it from its responses, but doesn't always,
 * and our content schemas don't allow the property.
 *
 * @param {*} data object or array, mutated in place
 * @returns {*} the same data
 */
export function removeVersionKeys(data) {
	if (Array.isArray(data)) {
		data.forEach((value) => removeVersionKeys(value));
	} else if (data && typeof data === "object") {
		delete data.__v;
		Object.values(data).forEach((value) => removeVersionKeys(value));
	}
	return data;
}

/**
 * Generates a UUID
 *
 * @param {data} data
 */
export function uuid(mask = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx") {
	return `${mask}`.replace(/[xy]/g, function (c) {
		var r = (Math.random() * 16) | 0,
			v = c == "x" ? r : (r & 0x3) | 0x8;
		return v.toString(16);
	});
}

/**
 * Get the value of a CSS variable
 */
export function getCssVariable(name) {
	return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`);
}

/**
 * Make readable Date
 */

export function makeDate(input, showTime = false, short = false) {
	let monthNames = [
		"January",
		"February",
		"March",
		"April",
		"May",
		"June",
		"July",
		"August",
		"September",
		"October",
		"November",
		"December",
	];

	let d = new Date(input);
	let hours = d.getHours() < 10 ? "0" + d.getHours() : d.getHours();
	let minutes = d.getMinutes() < 10 ? "0" + d.getMinutes() : d.getMinutes();

	let time = hours + ":" + minutes;
	let date = short
		? d.getDate() + "-" + parseInt(d.getMonth() + 1) + "-" + d.getFullYear()
		: monthNames[d.getMonth()] + " " + numeral(d.getDate()).format("0o") + " " + d.getFullYear();

	if (showTime) {
		return date + " at " + time;
	}
	return date;
}

/**
 * Turns a character object from D&D Character Sync into a HK player object
 *
 * @param {object} character
 * @returns {object} player
 */
export function characterToPlayer(character) {
	const player = {};

	if (character.avatar != undefined && character.avatar !== "")
		player.avatar =
			character.avatar.length <= 2000 ? character.avatar : character.avatar.subString(0, 2000);
	if (character.name != undefined && character.name !== "")
		player.character_name =
			character.name.length <= 100 ? character.name : character.name.subString(0, 100);

	if (character.xp != undefined && character.xp !== "")
		player.experience = parseInt(character.xp.between(0, 355000));
	else if (character.level != undefined && character.level !== "")
		player.level = parseInt(character.level.between(1, 20));

	if (character.armor_class != undefined && character.armor_class !== "")
		player.ac = parseInt(character.armor_class.between(1, 99));
	if (character.max_hit_points != undefined && character.max_hit_points !== "")
		player.maxHp = parseInt(character.max_hit_points.between(1, 999));

	if (character.strength != undefined && character.strength !== "")
		player.strength = parseInt(character.strength.between(1, 99));
	if (character.dexterity != undefined && character.dexterity !== "")
		player.dexterity = parseInt(character.dexterity.between(1, 99));
	if (character.constitution != undefined && character.constitution !== "")
		player.constitution = parseInt(character.constitution.between(1, 99));
	if (character.intelligence != undefined && character.intelligence !== "")
		player.intelligence = parseInt(character.intelligence.between(1, 99));
	if (character.wisdom != undefined && character.wisdom !== "")
		player.wisdom = parseInt(character.wisdom.between(1, 99));
	if (character.charisma != undefined && character.charisma !== "")
		player.charisma = parseInt(character.charisma.between(1, 99));

	if (character.walking_speed != undefined && character.walking_speed !== "")
		player.speed = parseInt(character.walking_speed.between(0, 999));
	if (character.initiative != undefined && character.initiative !== "")
		player.initiative = parseInt(character.initiative.between(-10, 99));

	return player;
}

/**
 * Compares player with linked character
 *
 * @param {object} player
 * @returns {boolean}
 */
export function comparePlayerToCharacter(sync_character, player) {
	const character = sync_character ? characterToPlayer(sync_character) : {};
	const compare_player = {};

	for (const key of Object.keys(character)) {
		compare_player[key] = player[key];
	}
	return _.isEqual(compare_player, character);
}

/**
 * Returns the browser type
 * @return {string} browser: Opera, Firefox, Safari, IE, Edge, Chrome
 */
/* eslint-disable */
export function browserDetect() {
	if (process.browser) {
		// Opera 8.0+
		const isOpera =
			(!!window.opr && !!opr.addons) || !!window.opera || navigator.userAgent.indexOf(" OPR/") >= 0;

		// Firefox 1.0+
		const isFirefox = typeof InstallTrigger !== "undefined";

		// Safari 3.0+ "[object HTMLElementConstructor]"
		const isSafari =
			/constructor/i.test(window.HTMLElement) ||
			(function (p) {
				return p.toString() === "[object SafariRemoteNotification]";
			})(!window["safari"] || (typeof safari !== "undefined" && window["safari"].pushNotification));

		// Internet Explorer 6-11
		const isIE = /*@cc_on!@*/ false || !!document.documentMode;

		// Edge 20+
		const isEdge = !isIE && !!window.StyleMedia;

		// Chrome 1 - 79
		const isChrome = !!window.chrome && (!!window.chrome.webstore || !!window.chrome.runtime);

		// Edge (based on chromium) detection
		const isEdgeChromium = isChrome && navigator.userAgent.indexOf("Edg") != -1;

		return isOpera
			? "Opera"
			: isFirefox
			? "Firefox"
			: isSafari
			? "Safari"
			: isEdgeChromium
			? "Edge"
			: isChrome
			? "Chrome"
			: isIE
			? "IE"
			: isEdge
			? "Edge"
			: "Don't know";
	}
	return "Not a browser";
}

/**
 * Compares two semantic version strings (e.g., "1.2.3")
 * @param {string} v1 - First version string
 * @param {string} v2 - Second version string
 * @returns {number} -1 if v1 < v2, 0 if v1 === v2, 1 if v1 > v2
 */
export function compareVersions(v1, v2) {
	const parts1 = (v1 || "").split(".").map(Number);
	const parts2 = (v2 || "").split(".").map(Number);

	const maxLength = Math.max(parts1.length, parts2.length);
	for (let i = 0; i < maxLength; i++) {
		const num1 = parts1[i] || 0;
		const num2 = parts2[i] || 0;
		if (num1 < num2) return -1;
		if (num1 > num2) return 1;
	}
	return 0;
}

/**
 * Get the extension store URL for the current browser
 * @returns {string} store URL
 */
export function getStoreUrl() {
	const browser = browserDetect();
	return character_sync_stores[browser]?.url || character_sync_stores.Chrome.url;
}

/**
 * Send a message to the D&D Character Sync extension via the injected bridge content script.
 * The bridge relays window.postMessage to the extension background and posts back a response.
 *
 * @param {object} payload
 * @param {number} timeoutMs
 * @returns {Promise<object|null>} response data, or null on timeout
 */
function sendBridgeMessage(payload, timeoutMs = 2000) {
	if (typeof window === "undefined") return Promise.resolve(null);
	return new Promise((resolve) => {
		const requestId = crypto.randomUUID();
		let settled = false;
		const handler = (event) => {
			if (event.source !== window) return;
			if (!event.data?.CS_BRIDGE_RESPONSE) return;
			if (event.data.requestId !== requestId) return;
			if (settled) return;
			settled = true;
			window.removeEventListener("message", handler);
			resolve(event.data);
		};
		window.addEventListener("message", handler);
		window.postMessage({ CS_BRIDGE: true, requestId, ...payload }, "*");
		setTimeout(() => {
			if (!settled) {
				settled = true;
				window.removeEventListener("message", handler);
				resolve(null);
			}
		}, timeoutMs);
	});
}

/**
 * Check if the "D&D Character Sync" extension is installed
 * @returns {Promise<string|undefined>} extension version, or undefined if not installed
 */
export async function extensionInstalled() {
	const response = await sendBridgeMessage({ request_content: ["version"] });
	return response?.version;
}

/**
 * Gets all characters from the "D&D Character Sync" extension
 * @returns {Promise<object>}
 */
export async function getCharacterSyncStorage() {
	const response = await sendBridgeMessage({ request_content: ["characters"] });
	return response?.characters ?? {};
}

/**
 * Get a single character from the "D&D Character Sync" extension
 *
 * @param {string} url
 * @returns {Promise<object>}
 */
export async function getCharacterSyncCharacter(url) {
	const response = await sendBridgeMessage({ request_content: ["characters"] });
	if (response?.characters && url in response.characters) {
		return response.characters[url];
	}
	throw "Character not found in D&D Character Sync Extension";
}

/**
 * Check if a url is spotify or youtube
 */
export function urlType(url) {
	switch (true) {
		case !!url?.match(/^https?:\/\/(www.)?((youtube.)|(youtu.be))/):
			return "youtube";
		case !!url?.match(/^(https?:\/\/(www.)?|(open.))spotify\./):
			return "spotify";
		default:
			return "other";
	}
}

export function generateYoutubeEmbedUrl(url) {
	const regex = /(v=|embed\/|\.be\/|v\/)(?<id>[^&|/?]{11})/i;
	const { id } = regex.exec(url).groups;

	return `https://www.youtube-nocookie.com/embed/${id}`;
}

export class DefaultDict {
	constructor(defaultVal) {
		return new Proxy(
			{},
			{
				get: (target, name) => (name in target ? target[name] : defaultVal),
			}
		);
	}
}

export async function downloadMonsterFile(element, filetype = "png", options = {}) {
	const {
		filename = "shieldmaiden-monster",
		margin = 5,
		footerText = "https://shieldmaiden.app",
		layout = "columned",
		width = 1080,
	} = options;

	const clone = element.cloneNode(true);

	clone.style.pointerEvents = "none";
	clone.style.width = `${width}px`;
	clone.classList.add("download-mode", layout);

	// Download the PNG
	if (filetype === "png") {
		const wrapper = document.createElement("div");
		wrapper.style.display = "inline-block";
		wrapper.style.padding = "1em";
		wrapper.style.background = "#f5f3ee";
		document.body.appendChild(wrapper);

		const footer = document.createElement("div");
		footer.textContent = footerText;
		footer.style.width = "100%";
		footer.style.marginTop = "1.5em";
		footer.style.color = "#68747b";

		wrapper.appendChild(clone);
		wrapper.appendChild(footer);
		
		const canvas = await html2canvas(wrapper, {
			scale: 2,
			useCORS: true
		});
		canvas.toBlob(blob => {
			const link = document.createElement("a");
			link.href = URL.createObjectURL(blob);
			link.download = filename;
			link.click();
			URL.revokeObjectURL(link.href);
		});
		document.body.removeChild(wrapper);
	}
	// Download a PDF
	else {
		document.body.appendChild(clone);
		const canvas = await html2canvas(clone, {
			scale: 2,
			useCORS: true
		});
		const imgData = canvas.toDataURL("image/png");
		const pdf = new jsPDF("p", "mm", "a4");
		let pageWidth = pdf.internal.pageSize.getWidth();
		const pageHeight = pdf.internal.pageSize.getHeight();
	
		if (layout === "single-column") {
			pageWidth = pageWidth / 2;
		}
	
		const contentWidth = pageWidth - margin * 2;
		const contentHeight = (canvas.height * contentWidth) / canvas.width;
	
		pdf.addImage(imgData, "PNG", margin, margin, contentWidth, contentHeight);
	
		const pageCount = pdf.internal.getNumberOfPages();
		for (let i = 1; i <= pageCount; i++) {
			pdf.setPage(i);
			pdf.setFontSize(10);
			pdf.setTextColor(100);
			pdf.text(footerText, margin, pageHeight - margin, { align: 'left' });
		}
	
		pdf.save(`${filename}.pdf`);
		document.body.removeChild(clone);
	}
}

export async function downloadSpellFile(element, options = {}) {
	const { filename = "shieldmaiden-spell" } = options;

	// Captured at the card's own defined size (no wrapper/padding/forced width) - the
	// card already renders its own footer, so no extra framing is added here.
	const canvas = await html2canvas(element, {
		scale: 2,
		useCORS: true,
	});
	canvas.toBlob(blob => {
		const link = document.createElement("a");
		link.href = URL.createObjectURL(blob);
		link.download = filename;
		link.click();
		URL.revokeObjectURL(link.href);
	});
}

/**
 * Captures an element as-is (no wrapper/padding/footer) and returns a PNG data URL.
 * Used to grab raw card images for placement in a grid, e.g. downloadCardsPdf().
 */
export async function captureElementAsDataUrl(element, options = {}) {
	const canvas = await html2canvas(element, { scale: 2, useCORS: true, ...options });
	return canvas.toDataURL("image/png");
}

/**
 * Lays out pre-rendered card images (e.g. from captureElementAsDataUrl) on A4 pages in a
 * fixed grid and downloads the result as a PDF. `pageGroups` is an array of arrays of PNG
 * data URLs, one inner array per PDF page, in the order they should appear on that page.
 */
export async function downloadCardsPdf(pageGroups, options = {}) {
	const {
		filename = "shieldmaiden-cards",
		cardWidthMM = 63.5, // 2.5in
		cardHeightMM = 88.9, // 3.5in
		columns = 3,
		rows = 3,
		gapMM = 2,
	} = options;

	const pdf = new jsPDF("p", "mm", "a4");
	const pageWidth = pdf.internal.pageSize.getWidth();
	const pageHeight = pdf.internal.pageSize.getHeight();
	const gridWidth = columns * cardWidthMM + (columns - 1) * gapMM;
	const gridHeight = rows * cardHeightMM + (rows - 1) * gapMM;
	const marginX = (pageWidth - gridWidth) / 2;
	const marginY = (pageHeight - gridHeight) / 2;

	pageGroups.forEach((images, pageIndex) => {
		if (pageIndex > 0) pdf.addPage();
		images.forEach((dataUrl, i) => {
			const col = i % columns;
			const row = Math.floor(i / columns);
			const x = marginX + col * (cardWidthMM + gapMM);
			const y = marginY + row * (cardHeightMM + gapMM);
			pdf.addImage(dataUrl, "PNG", x, y, cardWidthMM, cardHeightMM);
		});
	});

	pdf.save(`${filename}.pdf`);
}

export function campaignGroupKey(campaignId) {
	return `campaign__${campaignId}`;
}

/**
 * The range of an ability's dice recharge
 * @param {string} recharge "5-6", "6" or "rest"
 * @returns {{ low: number, die: number } | undefined} undefined for "rest" or an invalid recharge
 */
export function parseRecharge(recharge) {
	const match = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(String(recharge ?? ""));
	if (!match) return undefined;
	const low = parseInt(match[1]);
	const die = parseInt(match[2] ?? match[1]);
	if (!low || !die || low > die) return undefined;
	return { low, die };
}