// Stored shapes and rules for item sets, items, subclasses, feats, spells,
// species, backgrounds, creatures and their published records.
// internal/homebrew (Go) enforces the same rules for imports and serving; the
// shared fixtures in tests/fixtures keep the two in step.

import { grantsSchema } from "./grants-schema.js";
import { schemaProblem, type SchemaNode } from "./schema.js";

export const abilities = ["STR", "DEX", "CON", "INT", "WIS", "CHA"] as const;
export const skills = [
  "acrobatics",
  "animalHandling",
  "arcana",
  "athletics",
  "deception",
  "history",
  "insight",
  "intimidation",
  "investigation",
  "medicine",
  "nature",
  "perception",
  "performance",
  "persuasion",
  "religion",
  "sleightOfHand",
  "stealth",
  "survival",
] as const;
export const rarities = [
  "Common",
  "Uncommon",
  "Rare",
  "Very Rare",
  "Legendary",
  "Artifact",
  "Rarity Varies",
] as const;
export const bodyPlacements = [
  "head",
  "body",
  "wrists",
  "legs",
  "feet",
  "face",
  "neck",
  "shoulders",
  "waist",
  "gloves",
  "other",
] as const;
export const modes = ["set", "add", "minimum", "maximum"] as const;
export const abilityTargets = ["abilityScore", "abilityCap", "savingThrow"] as const;
const plainTargets = [
  "armorClass",
  "initiative",
  "speed",
  "maxHp",
  "attunementLimit",
  "proficiencyBonus",
] as const;
export const keyedTargets = ["sense", "resourceMax"] as const;
/** Spellcasting targets: key is one class's id, or absent for every class. */
export const classTargets = ["spellAttack", "spellSaveDC"] as const;
export const effectTargets = [
  ...abilityTargets,
  ...plainTargets,
  "proficiency",
  ...keyedTargets,
  ...classTargets,
] as const;

export const advantageRolls = [
  "save",
  "check",
  "attack",
  "initiative",
  "concentration",
  "deathSave",
] as const;
export const damageTypes = [
  "acid",
  "bludgeoning",
  "cold",
  "fire",
  "force",
  "lightning",
  "necrotic",
  "piercing",
  "poison",
  "psychic",
  "radiant",
  "slashing",
  "thunder",
] as const;
export const conditionIds = [
  "blinded",
  "charmed",
  "deafened",
  "exhaustion",
  "frightened",
  "grappled",
  "incapacitated",
  "invisible",
  "paralyzed",
  "petrified",
  "poisoned",
  "prone",
  "restrained",
  "stunned",
  "unconscious",
] as const;
export const spellSchools = [
  "abjuration",
  "conjuration",
  "divination",
  "enchantment",
  "evocation",
  "illusion",
  "necromancy",
  "transmutation",
] as const;
export const modifierTargets = [
  "advantage",
  "sense",
  "senseBonus",
  "resistance",
  "conditionImmunity",
  "damageImmunity",
  "flySpeed",
  "swimSpeed",
  "climbSpeed",
  "burrowSpeed",
] as const;
/** The movement an item may give besides walking. */
export const speedModes = ["fly", "swim", "climb", "burrow"] as const;
/** Every grants field, in the order a published record lists them. */
export const grantFields = [
  "advantages",
  "castingAbility",
  "resources",
  "spells",
  "activations",
  "resistances",
  "damageImmunities",
  "conditionImmunities",
  "speeds",
  "conditions",
] as const;

export type EffectTarget = (typeof effectTargets)[number];
export type EffectMode = (typeof modes)[number];
export type Ability = (typeof abilities)[number];
export type Skill = (typeof skills)[number];
export type AdvantageRoll = (typeof advantageRolls)[number];
export type DamageType = (typeof damageTypes)[number];
export type ConditionId = (typeof conditionIds)[number];
export type SpellSchool = (typeof spellSchools)[number];
export type Rarity = (typeof rarities)[number];
export type SpeedMode = (typeof speedModes)[number];
/** Feet, or "speed" for the character's walking speed. */
export type Speed = number | "speed";
export type BodyPlacement = (typeof bodyPlacements)[number];
export type Mechanics = "complete" | "narrative";

export const collections = {
  sets: "homebrew_sets",
  items: "homebrew_items",
  published: "homebrew_published",
  meta: "homebrew_meta",
  subclasses: "homebrew_subclasses",
  publishedSubclasses: "homebrew_published_subclasses",
  feats: "homebrew_feats",
  publishedFeats: "homebrew_published_feats",
  spells: "homebrew_spells",
  publishedSpells: "homebrew_published_spells",
  species: "homebrew_species",
  publishedSpecies: "homebrew_published_species",
  backgrounds: "homebrew_backgrounds",
  publishedBackgrounds: "homebrew_published_backgrounds",
  creatures: "homebrew_creatures",
  publishedCreatures: "homebrew_published_creatures",
} as const;
export const metaKey = "publish";
export const idPrefix = "hb.";
export const maxMarkdown = 20000;
const maxEffects = 40;
export const maxConditionSummary = 2000;
export const maxWeight = 100000;
const baseItemKinds = ["weapon", "armor"] as const;
export const weaponCategories = ["simple", "martial"] as const;
export const weaponRanges = ["melee", "ranged"] as const;
export const armorTypes = ["light", "medium", "heavy", "shield"] as const;
/** The weapon properties the rules data uses; a base filter may also name others. */
export const weaponProperties = [
  "ammunition",
  "finesse",
  "heavy",
  "light",
  "loading",
  "reach",
  "thrown",
  "two-handed",
  "versatile",
] as const;
const maxBaseIds = 20;
export const maxBonus = 5;
export const maxFeet = 1000;
const maxExtraDamage = 10;
/** What a spellcasting focus's bonus may raise: the Engine's spell effect targets. */
export const focusTargets = ["spellAttack", "spellSaveDC"] as const;
export const importFormat = "dnd-homebrew";

export interface Effect {
  readonly target: EffectTarget;
  readonly key?: string;
  readonly mode: EffectMode;
  readonly value: number;
}
export interface Advantage {
  readonly on: AdvantageRoll;
  readonly mode?: "advantage" | "disadvantage";
  readonly abilities?: readonly Ability[];
  readonly skills?: readonly Skill[];
  /** A situation; the sheet lists the entry without marking rolls. */
  readonly when?: string;
}
export type CastingAbility =
  { readonly fixed: Ability } | { readonly id: string; readonly choose: readonly Ability[] };
/** A limited use the item owns; its spent count belongs to the item. */
export interface GrantResource {
  readonly key: string;
  readonly name: string;
  readonly fixed: number;
  readonly recharge: "short" | "long" | DawnRecharge;
}
/** What dawn gives back: everything, a number, or a roll such as "1d6+1". */
export type DawnAmount = "full" | number | { readonly roll: string };
export type DawnRecharge = readonly [{ readonly on: "dawn"; readonly amount: DawnAmount }];
type SpellResource = string | { readonly key: string; readonly cost?: number };
export interface SpellFilter {
  readonly class?: readonly string[];
  readonly school?: readonly SpellSchool[];
  readonly ids?: readonly string[];
  readonly ritual?: true;
}
/** Named spells (`ids`) or a player's pick (`id` + `choose`); never a spell slot. */
export interface SpellGrant {
  readonly ids?: readonly string[];
  readonly id?: string;
  readonly choose?: number;
  readonly spellLevel?: number;
  readonly maxSpellLevel?: number;
  readonly from?: SpellFilter;
  readonly resource?: SpellResource;
  readonly atWill?: true;
  /** With `ids`: the level the item casts it at and the save DC the item sets. */
  readonly castAtLevel?: number;
  readonly saveDC?: number;
}
export type Modifier =
  | ({ readonly target: "advantage" } & Advantage)
  | { readonly target: "sense"; readonly key: string; readonly value: number }
  | { readonly target: "senseBonus"; readonly key: string; readonly add: number }
  | { readonly target: "resistance" | "damageImmunity"; readonly value: DamageType }
  | { readonly target: "conditionImmunity"; readonly value: ConditionId }
  | { readonly target: `${SpeedMode}Speed`; readonly value: Speed };
/** A toggle the player switches on the sheet. */
export interface Activation {
  readonly id: string;
  readonly name: string;
  readonly condition?: string;
  readonly modifiers: readonly Modifier[];
}
/** A level-counted condition: one level per item in effect that gives it. */
export interface GrantedCondition {
  readonly id: string;
  readonly name: string;
  readonly summary: string;
}
/** The Engine's item grants allowlist; drafts never declare `conditions`. */
export interface Grants {
  readonly advantages?: readonly Advantage[];
  readonly castingAbility?: CastingAbility;
  readonly resources?: readonly GrantResource[];
  readonly spells?: readonly SpellGrant[];
  readonly activations?: readonly Activation[];
  readonly resistances?: readonly DamageType[];
  readonly damageImmunities?: readonly DamageType[];
  readonly conditionImmunities?: readonly ConditionId[];
  readonly speeds?: Readonly<Partial<Record<SpeedMode, Speed>>>;
  readonly conditions?: readonly GrantedCondition[];
}
export interface ItemSet {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly name: string;
  readonly description: string;
  readonly curse: string;
  readonly itemType: string;
  readonly rarity: Rarity;
  readonly attunement: boolean;
  readonly bodyPlacements: readonly BodyPlacement[];
  readonly tags: readonly string[];
  readonly namePrefix: string;
  readonly playerVisible: boolean;
  readonly updatedAt: number;
  /** Given by every item of the set. */
  readonly condition?: GrantedCondition;
  /** Each item's weight in pounds unless the item overrides it. */
  readonly weightLb?: number;
}
export interface Overrides {
  readonly itemType?: string;
  readonly rarity?: Rarity;
  readonly attunement?: boolean;
  readonly bodyPlacements?: readonly BodyPlacement[];
  readonly weightLb?: number;
}
/** What an item holds: a capacity in pounds and/or contents that weigh nothing. */
export interface Container {
  readonly capacityLb?: number;
  readonly weightless?: true;
}
/** One class at a minimum level, as the Engine's prerequisites name it. */
type ClassLevel = Readonly<Record<string, number>>;
/** Who may attune: the subset of the Engine's prerequisites the Compendium uses. */
export type AttunementRequirement =
  | { readonly spellcaster: true }
  | { readonly classes: ClassLevel }
  | { readonly any: readonly { readonly classes: ClassLevel }[] }
  | { readonly text: string };
/**
 * The weapon or armor a magic item is: fixed base record ids, or filters over
 * every record of its kind, and a bonus (a list lets the player pick). A
 * weapon may also differ from its base and add damage to its hits.
 */
export interface BaseItem {
  readonly kind: (typeof baseItemKinds)[number];
  readonly ids?: readonly string[];
  readonly categories?: readonly (typeof weaponCategories)[number][];
  readonly ranges?: readonly (typeof weaponRanges)[number][];
  readonly properties?: readonly string[];
  readonly armorTypes?: readonly (typeof armorTypes)[number][];
  readonly except?: readonly string[];
  readonly bonus?: number | readonly number[];
  readonly changes?: WeaponChanges;
  readonly extraDamage?: readonly ExtraDamage[];
}
/** What a magic weapon has instead of, or beside, its base's fields. */
export interface WeaponChanges {
  readonly damageType?: DamageType;
  readonly addProperties?: readonly string[];
  readonly thrownRange?: { readonly normal: number; readonly long: number };
}
/** Damage a hit adds; without a damage type it is the weapon's. */
export interface ExtraDamage {
  /** Dice such as "1d6", or a whole number. */
  readonly damage: string;
  readonly damageType?: DamageType;
  /** On which hits it counts. */
  readonly when?: string;
}
/**
 * A spellcasting focus: its magic bonus also raises spell attack rolls, spell
 * save DCs or both, for the listed classes or every class. A weapon or armor
 * focus shares its base item's bonus; any other focus has its own `bonus`.
 */
export interface SpellcastingFocus {
  readonly appliesTo: readonly (typeof focusTargets)[number][];
  readonly classes?: readonly string[];
  readonly bonus?: number | readonly number[];
}
export interface Item {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly setId: string;
  readonly name: string;
  readonly text: string;
  readonly overrides: Overrides;
  readonly tags: readonly string[];
  readonly characterMechanics: Mechanics;
  readonly characterEffects: readonly Effect[];
  readonly playerVisible: boolean;
  readonly retired: boolean;
  readonly updatedAt: number;
  readonly grants?: Grants;
  readonly attunementPrerequisites?: AttunementRequirement;
  readonly container?: Container;
  readonly baseItem?: BaseItem;
  readonly spellcastingFocus?: SpellcastingFocus;
}
/** The magic-item record served to the D&D Engine. */
export interface ServedRecord {
  readonly kind: "magic-item";
  readonly id: string;
  readonly name: string;
  readonly edition: "2024";
  readonly book: "homebrew";
  readonly itemType: string;
  readonly rarity: Rarity;
  readonly attunement: boolean;
  readonly tags: readonly string[];
  readonly text: string;
  readonly characterMechanics: Mechanics;
  readonly characterEffects: readonly Effect[];
  readonly bodyPlacements?: readonly BodyPlacement[];
  readonly grants?: Grants;
  readonly weightLb?: number;
  readonly attunementPrerequisites?: AttunementRequirement;
  readonly container?: Container;
  readonly baseItem?: BaseItem;
  readonly spellcastingFocus?: SpellcastingFocus;
}
/**
 * A removed item is withdrawn, never deleted: the browser cannot learn a
 * deleted key's tombstone revision, so it could not publish that id again.
 */
export interface Published {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly itemId: string;
  readonly setId: string;
  readonly setName: string;
  readonly playerVisible: boolean;
  readonly retired: boolean;
  readonly withdrawn: boolean;
  readonly record: ServedRecord;
}
export interface PublishMeta {
  readonly schemaVersion: 1;
  readonly revision: number;
  readonly publishedAt: number;
  readonly recordCount: number;
}

/** An English message template with {placeholders}; catalogs translate it. */
export interface Problem {
  readonly text: string;
  readonly params?: Readonly<Record<string, string | number>>;
}
export class HomebrewError extends Error {
  readonly problem: Problem;
  constructor(text: string, params?: Readonly<Record<string, string | number>>) {
    super(fill(text, params));
    this.name = "HomebrewError";
    this.problem = params ? { text, params } : { text };
  }
}
export function fill(text: string, params: Readonly<Record<string, string | number>> = {}): string {
  return text.replace(/\{(\w+)\}/gu, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}
function problem(text: string, params?: Readonly<Record<string, string | number>>): Problem {
  return params ? { text, params } : { text };
}

// --- Primitive checks ------------------------------------------------------

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
/** Unicode code points, the unit JSON Schema maxLength counts. */
const length = (value: string): number =>
  value.length - (value.match(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g)?.length ?? 0);
function validId(value: unknown): value is string {
  return (
    typeof value === "string" && value.length <= 64 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(value)
  );
}
function validName(value: unknown, limit = 120): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    length(value) <= limit &&
    !/[\n\r\u2028\u2029]/u.test(value) &&
    value.trim() === value
  );
}
const validMarkdown = (value: unknown): value is string =>
  typeof value === "string" && length(value) <= maxMarkdown;
const oneOf = <T extends string>(values: readonly T[], value: unknown): value is T =>
  typeof value === "string" && (values as readonly string[]).includes(value);
const validEffectKey = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length <= 60 &&
  /^[a-z][A-Za-z0-9]*(?:[-_][A-Za-z0-9]+)*$/u.test(value);
function distinct(values: readonly unknown[]): boolean {
  return new Set(values).size === values.length;
}
function placementsProblem(value: unknown): Problem | undefined {
  if (!Array.isArray(value) || value.length > bodyPlacements.length || !distinct(value))
    return problem("Body placements must be distinct.");
  const unknown = value.find((entry) => !oneOf(bodyPlacements, entry));
  return unknown === undefined
    ? undefined
    : problem("Body placement {value} is not supported.", { value: String(unknown) });
}
function tagsProblem(value: unknown): Problem | undefined {
  if (!Array.isArray(value) || value.length > 20 || !distinct(value))
    return problem("Tags must be at most 20 distinct values.");
  const bad = value.find((tag) => !validId(tag) || (tag as string).length > 60);
  return bad === undefined
    ? undefined
    : problem("Tag {value} must be lowercase words joined by hyphens.", { value: String(bad) });
}

// --- Effects ---------------------------------------------------------------

/** The D&D Engine's validCharacterEffect plus its proficiency rule. */
export function effectProblem(effect: Effect): Problem | undefined {
  if (!oneOf(modes, effect.mode)) return problem("Choose set, add, minimum or maximum.");
  if (!Number.isInteger(effect.value) || effect.value < -100000 || effect.value > 100000)
    return problem("The value must be a whole number between -100000 and 100000.");
  const target: string = effect.target;
  if (oneOf(abilityTargets, target)) {
    if (!oneOf(abilities, effect.key)) return problem("Choose an ability.");
  } else if (oneOf(plainTargets, target)) {
    if (effect.key !== undefined && effect.key !== "") return problem("This effect takes no key.");
  } else if (target === "proficiency") {
    if (!oneOf(skills, effect.key) && !oneOf(abilities, effect.key))
      return problem("Choose a skill or a saving throw.");
    if (effect.mode !== "set" || effect.value !== 1)
      return problem("A proficiency uses mode set with value 1.");
  } else if (oneOf(keyedTargets, target)) {
    if (!validEffectKey(effect.key))
      return problem("Name the sense or resource, such as darkvision.");
  } else if (oneOf(classTargets, target)) {
    if (effect.key !== undefined && effect.key !== "" && !validId(effect.key))
      return problem("Name a class id such as wizard, or leave it empty for every class.");
  } else {
    return problem("Effect {target} is not supported.", { target });
  }
  return undefined;
}

/**
 * "complete" needs at least one supported effect, grants, a weapon or armor
 * bonus or a spellcasting focus; "narrative" declares none of them, though it
 * may name its base weapon or armor. Absent grants, base items and foci are
 * `undefined`.
 */
export function mechanicsProblem(
  mechanics: unknown,
  effects: readonly Effect[],
  grants?: unknown,
  baseItem?: BaseItem,
  focus?: SpellcastingFocus,
): Problem | undefined {
  const bonus = mechanicalBase(baseItem) || focus !== undefined;
  if (mechanics === "narrative")
    return effects.length > 0 || grants !== undefined || bonus
      ? problem("A text-only item cannot have effects, properties or a bonus.")
      : undefined;
  if (mechanics !== "complete") return problem("Choose automated or text-only mechanics.");
  if (effects.length === 0 && grants === undefined && !bonus)
    return problem("An automated item needs at least one effect, property or bonus.");
  if (grants !== undefined) {
    const failure = grantsProblem(grants);
    if (failure) return failure;
  }
  if (effects.length > maxEffects)
    return problem("An item has at most {count} effects.", { count: maxEffects });
  const seen = new Set<string>(),
    sets = new Set<string>(),
    bounds = new Map<string, [number, number]>();
  for (const [index, effect] of effects.entries()) {
    const failure = effectProblem(effect);
    const position = index + 1;
    if (failure)
      return problem("Effect {position}: {problem}", {
        position,
        problem: fill(failure.text, failure.params),
      });
    const identity = canonical(effect);
    if (seen.has(identity))
      return problem("Effect {position} repeats an earlier effect.", { position });
    seen.add(identity);
    if (effect.target === "proficiency") continue;
    const slot = `${effect.target}:${effect.key ?? ""}`;
    if (effect.mode === "set") {
      if (sets.has(slot))
        return problem("Effect {position} sets the same value twice.", { position });
      sets.add(slot);
    } else if (effect.mode === "minimum" || effect.mode === "maximum") {
      const limits = bounds.get(slot) ?? [-1_000_000, 1_000_000];
      if (effect.mode === "minimum") limits[0] = Math.max(limits[0], effect.value);
      else limits[1] = Math.min(limits[1], effect.value);
      if (limits[0] > limits[1])
        return problem("Effect {position} makes a minimum exceed its maximum.", { position });
      bounds.set(slot, limits);
    }
  }
  return undefined;
}

// --- Grants ----------------------------------------------------------------

// internal/homebrew/grants.go enforces the same allowlist; the shared fixture
// tests/fixtures/effects.json keeps the two in step.

type Json = Readonly<Record<string, unknown>>;
const isInteger = (value: unknown, low: number, high: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= low && value <= high;
function positioned(position: number, failure: Problem): Record<string, string | number> {
  return { position, problem: fill(failure.text, failure.params) };
}
function entries(value: unknown, field: string, limit: number): unknown[] | Problem {
  return Array.isArray(value) && value.length > 0 && value.length <= limit
    ? value
    : problem("{field} must list 1 to {count} entries.", { field, count: limit });
}
function choices(value: unknown, vocabulary: readonly string[]): boolean {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= vocabulary.length &&
    distinct(value) &&
    value.every((entry) => oneOf(vocabulary, entry))
  );
}
/** A spell from the rules data, or this campaign's own as `hb.<id>`. */
function validSpellRef(value: unknown): value is string {
  return (
    validId(value) ||
    (typeof value === "string" &&
      value.startsWith(idPrefix) &&
      validId(value.slice(idPrefix.length)))
  );
}
function spellIds(value: unknown, limit: number): boolean {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= limit &&
    distinct(value) &&
    value.every(validSpellRef)
  );
}

function advantageProblem(value: unknown, modifier: boolean): Problem | undefined {
  const shape = exactFields(
    value,
    ["on"],
    modifier
      ? ["target", "mode", "abilities", "skills", "when"]
      : ["mode", "abilities", "skills", "when"],
  );
  if (shape) return shape;
  const entry = value as Json;
  if (!oneOf(advantageRolls, entry["on"])) return problem("Choose a roll.");
  if (
    entry["mode"] !== undefined &&
    entry["mode"] !== "advantage" &&
    entry["mode"] !== "disadvantage"
  )
    return problem("Choose advantage or disadvantage.");
  if (entry["abilities"] !== undefined) {
    if (entry["on"] !== "save" && entry["on"] !== "check")
      return problem("Abilities narrow only saving throws and ability checks.");
    if (!choices(entry["abilities"], abilities)) return problem("Choose distinct abilities.");
  }
  if (entry["skills"] !== undefined) {
    if (entry["on"] !== "check") return problem("Skills narrow only ability checks.");
    if (!choices(entry["skills"], skills)) return problem("Choose distinct skills.");
  }
  if (entry["when"] !== undefined && !validName(entry["when"], 200))
    return problem("The situation is one line of at most 200 characters.");
  return undefined;
}

function castingAbilityProblem(value: unknown): Problem | undefined {
  const fixed = isRecord(value) && value["fixed"] !== undefined;
  const shape = fixed ? exactFields(value, ["fixed"]) : exactFields(value, ["id", "choose"]);
  if (shape) return problem("The spellcasting ability is either fixed or chosen from abilities.");
  const entry = value as Json;
  if (
    fixed
      ? !oneOf(abilities, entry["fixed"])
      : !validId(entry["id"]) || !choices(entry["choose"], abilities)
  )
    return problem("The spellcasting ability is either fixed or chosen from abilities.");
  return undefined;
}

function resourceProblem(value: unknown): Problem | undefined {
  const shape = exactFields(value, ["key", "name", "fixed", "recharge"]);
  if (shape) return shape;
  const entry = value as Json;
  if (!validId(entry["key"])) return problem("The key must be lowercase words joined by hyphens.");
  if (!validName(entry["name"]))
    return problem("Give the use a one-line name of at most 120 characters.");
  if (!isInteger(entry["fixed"], 1, 100))
    return problem("The count is a whole number from 1 to 100.");
  if (Array.isArray(entry["recharge"])) return dawnProblem(entry["recharge"]);
  if (entry["recharge"] !== "short" && entry["recharge"] !== "long")
    return problem("Uses come back on a Short Rest, a Long Rest or at dawn.");
  return undefined;
}

/** The Engine's dice for returning uses, such as "1d6+1". */
const rechargeRoll = /^[1-9]\d?d(?:3|4|6|8|10|12|20)(?:\+[1-9]\d?)?$/u;
function dawnProblem(steps: readonly unknown[]): Problem | undefined {
  const step = steps[0];
  const shape = steps.length === 1 ? exactFields(step, ["on", "amount"]) : undefined;
  if (shape) return shape;
  if (steps.length !== 1 || (step as Json)["on"] !== "dawn")
    return problem("Uses come back on a Short Rest, a Long Rest or at dawn.");
  const amount = (step as Json)["amount"];
  const valid =
    amount === "full" ||
    isInteger(amount, 1, 100) ||
    (isRecord(amount) &&
      !exactFields(amount, ["roll"]) &&
      typeof amount["roll"] === "string" &&
      rechargeRoll.test(amount["roll"]));
  return valid
    ? undefined
    : problem("Dawn gives back a number or dice such as 1d6+1; leave it empty for all uses.");
}

function spellFilterProblem(value: unknown): Problem | undefined {
  if (
    exactFields(value, [], ["class", "school", "ids", "ritual"]) ||
    Object.keys(value as Json).length === 0
  )
    return problem("The spell filter needs a class, a school, spell ids or ritual.");
  const entry = value as Json;
  const valid =
    (entry["class"] === undefined || spellIds(entry["class"], 20)) &&
    (entry["school"] === undefined || choices(entry["school"], spellSchools)) &&
    (entry["ids"] === undefined || spellIds(entry["ids"], 20)) &&
    (entry["ritual"] === undefined || entry["ritual"] === true);
  return valid
    ? undefined
    : problem("The spell filter needs a class, a school, spell ids or ritual.");
}

function itemSpellProblem(
  value: unknown,
  resources: ReadonlyMap<string, number>,
): Problem | undefined {
  if (!isRecord(value)) return problem("The value must be an object.");
  if (value["ids"] !== undefined) {
    const shape = exactFields(value, ["ids"], ["resource", "atWill", "castAtLevel", "saveDC"]);
    if (shape) return shape;
    if (!spellIds(value["ids"], 20))
      return problem("Enter spell ids such as bless, without repeats.");
    if (value["castAtLevel"] !== undefined && !isInteger(value["castAtLevel"], 1, 9))
      return problem("The casting level is a whole number from 1 to 9.");
    if (value["saveDC"] !== undefined && !isInteger(value["saveDC"], 1, 30))
      return problem("The save DC is a whole number from 1 to 30.");
  } else {
    const shape = exactFields(
      value,
      ["id", "choose"],
      ["spellLevel", "maxSpellLevel", "from", "resource", "atWill"],
    );
    if (shape) return shape;
    if (!validId(value["id"]))
      return problem("Give the spell choice an id of lowercase words joined by hyphens.");
    if (!isInteger(value["choose"], 1, 10)) return problem("Choose 1 to 10 spells.");
    const exact = value["spellLevel"] !== undefined,
      highest = value["maxSpellLevel"] !== undefined;
    if (exact === highest)
      return problem("Set either an exact spell level or a highest spell level.");
    const level = exact ? value["spellLevel"] : value["maxSpellLevel"];
    if (!isInteger(level, 0, 9)) return problem("The spell level is a whole number from 0 to 9.");
    if (value["from"] !== undefined) {
      const failure = spellFilterProblem(value["from"]);
      if (failure) return failure;
    }
    if (level > 0 && value["resource"] === undefined && value["atWill"] === undefined)
      return problem("A leveled spell choice needs a use or must be at will.");
  }
  const resource = value["resource"];
  if (resource !== undefined) {
    let key: unknown = resource,
      cost: unknown = 1;
    if (typeof resource !== "string") {
      const shape = exactFields(resource, ["key"], ["cost"]);
      if (shape) return shape;
      key = (resource as Json)["key"];
      cost = (resource as Json)["cost"] ?? 1;
    }
    const fixed = typeof key === "string" ? resources.get(key) : undefined;
    if (fixed === undefined) return problem("The spell spends a use this item does not have.");
    if (!isInteger(cost, 1, fixed))
      return problem("A use cost is a whole number up to that use's count.");
    if (value["atWill"] !== undefined) return problem("Cast it with a use or at will, not both.");
  }
  if (value["atWill"] !== undefined && value["atWill"] !== true)
    return problem("At will is either set or left out.");
  return undefined;
}

function modifierProblem(value: unknown): Problem | undefined {
  if (!isRecord(value)) return problem("The value must be an object.");
  const target = value["target"];
  if (target === "advantage") return advantageProblem(value, true);
  if (target === "sense" || target === "senseBonus") {
    const amount = target === "sense" ? "value" : "add";
    const shape = exactFields(value, ["target", "key", amount]);
    if (shape) return shape;
    // The Engine reads a granted sense key as an id, stricter than an effect key.
    if (!validId(value["key"])) return problem("Name a sense such as darkvision.");
    if (!isInteger(value[amount], 1, 1000))
      return problem("The range is a whole number of feet from 1 to 1000.");
    return undefined;
  }
  if (target === "resistance" || target === "damageImmunity" || target === "conditionImmunity") {
    const shape = exactFields(value, ["target", "value"]);
    if (shape) return shape;
    if (target === "conditionImmunity")
      return oneOf(conditionIds, value["value"]) ? undefined : problem("Choose a condition.");
    return oneOf(damageTypes, value["value"]) ? undefined : problem("Choose a damage type.");
  }
  if (speedModes.some((mode) => target === `${mode}Speed`))
    return exactFields(value, ["target", "value"]) ?? speedProblem(value["value"]);
  return problem("Choose a supported change.");
}

function speedProblem(value: unknown): Problem | undefined {
  return value === "speed" || isInteger(value, 1, maxFeet)
    ? undefined
    : problem("A speed is a whole number of feet from 1 to {count}, or the walking speed.", {
        count: maxFeet,
      });
}

function activationProblem(value: unknown): Problem | undefined {
  const shape = exactFields(value, ["id", "name", "modifiers"], ["condition"]);
  if (shape) return shape;
  const entry = value as Json;
  if (!validId(entry["id"])) return problem("The id must be lowercase words joined by hyphens.");
  if (!validName(entry["name"]))
    return problem("Give the toggle a one-line name of at most 120 characters.");
  if (entry["condition"] !== undefined && !validName(entry["condition"], 200))
    return problem("The situation is one line of at most 200 characters.");
  const modifiers = entry["modifiers"];
  return Array.isArray(modifiers) && modifiers.length > 0 && modifiers.length <= 20
    ? undefined
    : problem("Give the toggle 1 to 20 changes.");
}

/** A granted condition: the set condition, or a published grants.conditions entry. */
function conditionProblem(value: unknown): Problem | undefined {
  const shape = exactFields(value, ["id", "name", "summary"]);
  if (shape) return shape;
  const entry = value as Json;
  if (!validId(entry["id"])) return problem("The id must be lowercase words joined by hyphens.");
  if (oneOf(conditionIds, entry["id"]))
    return problem("Choose an id that is not a standard condition.");
  if (!validName(entry["name"]))
    return problem("Give the condition a one-line name of at most 120 characters.");
  if (typeof entry["summary"] !== "string" || length(entry["summary"]) > maxConditionSummary)
    return problem("The summary is limited to {count} characters.", { count: maxConditionSummary });
  return undefined;
}

/** The D&D Engine's item grants allowlist, for a published record. */
export function grantsProblem(value: unknown): Problem | undefined {
  if (!isRecord(value)) return problem("The value must be an object.");
  const fields = Object.keys(value);
  if (fields.length === 0)
    return problem("The properties must declare something; leave them out instead.");
  const unknown = fields.find((field) => !oneOf(grantFields, field));
  if (unknown !== undefined) return problem("Unknown property {field}.", { field: unknown });
  const resources = new Map<string, number>();
  if (value["resources"] !== undefined) {
    const list = entries(value["resources"], "resources", 10);
    if (!Array.isArray(list)) return list;
    for (const [index, entry] of list.entries()) {
      const failure = resourceProblem(entry);
      if (failure) return problem("Use {position}: {problem}", positioned(index + 1, failure));
      const { key, fixed } = entry as GrantResource;
      if (resources.has(key))
        return problem("Use {position} repeats the key {key}.", { position: index + 1, key });
      resources.set(key, fixed);
    }
  }
  if (value["advantages"] !== undefined) {
    const list = entries(value["advantages"], "advantages", 20);
    if (!Array.isArray(list)) return list;
    for (const [index, entry] of list.entries()) {
      const failure = advantageProblem(entry, false);
      if (failure)
        return problem("Advantage {position}: {problem}", positioned(index + 1, failure));
    }
  }
  if (value["castingAbility"] !== undefined) {
    const failure = castingAbilityProblem(value["castingAbility"]);
    if (failure) return failure;
    if (value["spells"] === undefined) return problem("A spellcasting ability needs a spell.");
  }
  if (value["spells"] !== undefined) {
    const list = entries(value["spells"], "spells", 20);
    if (!Array.isArray(list)) return list;
    const ids = new Set<string>();
    for (const [index, entry] of list.entries()) {
      const failure = itemSpellProblem(entry, resources);
      if (failure) return problem("Spell {position}: {problem}", positioned(index + 1, failure));
      const id = (entry as SpellGrant).id;
      if (id === undefined) continue;
      if (ids.has(id))
        return problem("Spell {position} repeats the choice id {id}.", { position: index + 1, id });
      ids.add(id);
    }
  }
  if (value["activations"] !== undefined) {
    const list = entries(value["activations"], "activations", 10);
    if (!Array.isArray(list)) return list;
    const ids = new Set<string>();
    for (const [index, entry] of list.entries()) {
      const failure = activationProblem(entry);
      if (failure) return problem("Toggle {position}: {problem}", positioned(index + 1, failure));
      const activation = entry as Activation;
      for (const [change, modifier] of activation.modifiers.entries()) {
        const invalid = modifierProblem(modifier);
        if (invalid)
          return problem("Toggle {position}, change {change}: {problem}", {
            position: index + 1,
            change: change + 1,
            problem: fill(invalid.text, invalid.params),
          });
      }
      if (ids.has(activation.id))
        return problem("Toggle {position} repeats the id {id}.", {
          position: index + 1,
          id: activation.id,
        });
      ids.add(activation.id);
    }
  }
  for (const field of ["resistances", "damageImmunities"] as const)
    if (value[field] !== undefined && !choices(value[field], damageTypes))
      return problem("Choose distinct damage types.");
  if (
    value["conditionImmunities"] !== undefined &&
    !choices(value["conditionImmunities"], conditionIds)
  )
    return problem("Choose distinct conditions.");
  if (value["speeds"] !== undefined) {
    const speeds = value["speeds"];
    if (!isRecord(speeds) || Object.keys(speeds).length === 0)
      return problem("Name a fly, swim, climb or burrow speed.");
    for (const [mode, speed] of Object.entries(speeds)) {
      const failure = oneOf(speedModes, mode)
        ? speedProblem(speed)
        : problem("Name a fly, swim, climb or burrow speed.");
      if (failure) return failure;
    }
  }
  if (value["conditions"] !== undefined) {
    const list = entries(value["conditions"], "conditions", 10);
    if (!Array.isArray(list)) return list;
    const ids = new Set<string>();
    for (const [index, entry] of list.entries()) {
      const failure = conditionProblem(entry);
      if (failure)
        return problem("Condition {position}: {problem}", positioned(index + 1, failure));
      const id = (entry as GrantedCondition).id;
      if (ids.has(id))
        return problem("Condition {position} repeats the id {id}.", { position: index + 1, id });
      ids.add(id);
    }
  }
  return undefined;
}

// --- Carrying and attunement ------------------------------------------------

// internal/homebrew/carrying.go enforces the same rules; the shared fixture
// tests/fixtures/effects.json ("carrying") keeps the two in step.

export function weightProblem(value: unknown): Problem | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= maxWeight
    ? undefined
    : problem("A weight is a number of pounds from 0 to {count}.", { count: maxWeight });
}

export function containerProblem(value: unknown): Problem | undefined {
  const shape = exactFields(value, [], ["capacityLb", "weightless"]);
  if (shape) return shape;
  const entry = value as Json,
    capacity = entry["capacityLb"];
  if (capacity === undefined && entry["weightless"] === undefined)
    return problem("A container has a capacity, weightless contents or both.");
  if (
    capacity !== undefined &&
    (typeof capacity !== "number" ||
      !Number.isFinite(capacity) ||
      capacity <= 0 ||
      capacity > maxWeight)
  )
    return problem("A container's capacity is more than 0 and at most {count} pounds.", {
      count: maxWeight,
    });
  if (entry["weightless"] !== undefined && entry["weightless"] !== true)
    return problem("Weightless contents are either set or left out.");
  return undefined;
}

/** The class of `{"<class id>": <minimum level>}`, or undefined when malformed. */
function classOfLevel(value: unknown): string | undefined {
  if (!isRecord(value)) return undefined;
  const entries = Object.entries(value);
  if (entries.length !== 1) return undefined;
  const [id, level] = entries[0]!;
  return validId(id) && isInteger(level, 1, 20) ? id : undefined;
}

/** Who may attune: a spellcaster, one class, any of several classes, or words. */
export function requirementProblem(value: unknown): Problem | undefined {
  if (!isRecord(value) || Object.keys(value).length !== 1)
    return problem("Choose a spellcaster, classes or a requirement in words.");
  const classProblem = problem("Name each class by its id, with a minimum level from 1 to 20.");
  if ("spellcaster" in value)
    return value["spellcaster"] === true
      ? undefined
      : problem("Choose a spellcaster, classes or a requirement in words.");
  if ("classes" in value) return classOfLevel(value["classes"]) ? undefined : classProblem;
  if ("any" in value) {
    const list = value["any"];
    if (!Array.isArray(list) || list.length < 2 || list.length > 13)
      return problem("List 2 to 13 classes.");
    const ids = list.map((entry) =>
      exactFields(entry, ["classes"]) === undefined
        ? classOfLevel((entry as Json)["classes"])
        : undefined,
    );
    if (ids.some((id) => id === undefined)) return classProblem;
    return distinct(ids) ? undefined : problem("List each class once.");
  }
  if ("text" in value)
    return validName(value["text"], 300)
      ? undefined
      : problem("Describe the requirement in one line of at most 300 characters.");
  return problem("Choose a spellcaster, classes or a requirement in words.");
}

/** A class or spell id as words: cure-wounds reads "Cure Wounds". */
/** A skill as printed: "Sleight of Hand". */
export function skillName(skill: string): string {
  if (skill === "sleightOfHand") return "Sleight of Hand";
  if (skill === "animalHandling") return "Animal Handling";
  return skill.charAt(0).toUpperCase() + skill.slice(1);
}
export function titleOf(id: string): string {
  return id
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** Who may attune, as published text says it after "Requires Attunement by". */
function requirementWords(requirement: AttunementRequirement): string {
  if ("spellcaster" in requirement) return "a Spellcaster";
  if ("text" in requirement) return requirement.text;
  const names = (
    "classes" in requirement ? [requirement.classes] : requirement.any.map((entry) => entry.classes)
  ).map((entry) => {
    const [id, level] = Object.entries(entry)[0]!;
    return level > 1 ? `${titleOf(id)} of level ${level} or higher` : titleOf(id);
  });
  const list =
    names.length <= 2 ? names.join(" or ") : `${names.slice(0, -1).join(", ")}, or ${names.at(-1)}`;
  return `${/^[AEIOU]/u.test(list) ? "an" : "a"} ${list}`;
}

// --- Weapons and armor -----------------------------------------------------

// internal/homebrew/gear.go enforces the same rules, a stricter subset of the
// Engine's baseItem (internal/rules/magic_gear.go); the shared fixture
// tests/fixtures/effects.json ("baseItems") keeps the two in step.

/** A list field of a base item: present lists hold 1 to `limit` distinct entries. */
function baseList(value: unknown, limit: number, valid: (entry: unknown) => boolean): boolean {
  return (
    value === undefined ||
    (Array.isArray(value) &&
      value.length > 0 &&
      value.length <= limit &&
      value.every(valid) &&
      distinct(value))
  );
}

export function baseItemProblem(value: unknown): Problem | undefined {
  const shape = exactFields(
    value,
    ["kind"],
    [
      "ids",
      "categories",
      "ranges",
      "properties",
      "armorTypes",
      "except",
      "bonus",
      "changes",
      "extraDamage",
    ],
  );
  if (shape) return shape;
  const base = value as Json,
    kind = base["kind"];
  if (!oneOf(baseItemKinds, kind)) return problem("Choose a weapon or armor as the base.");
  if (!baseList(base["ids"], maxBaseIds, validId) || !baseList(base["except"], maxBaseIds, validId))
    return problem("Name at most {count} base records by id, each once.", { count: maxBaseIds });
  const weapon = kind === "weapon";
  if (
    !baseList(base["categories"], weaponCategories.length, (entry) =>
      oneOf(weaponCategories, entry),
    ) ||
    !baseList(base["ranges"], weaponRanges.length, (entry) => oneOf(weaponRanges, entry)) ||
    !baseList(base["properties"], 20, validId) ||
    !baseList(base["armorTypes"], armorTypes.length, (entry) => oneOf(armorTypes, entry))
  )
    return problem("Choose each base filter from its options, once.");
  if (
    weapon
      ? base["armorTypes"] !== undefined
      : ["categories", "ranges", "properties"].some((field) => base[field] !== undefined)
  )
    return problem("Filter a weapon by category, range and property, and armor by armor type.");
  if (
    base["ids"] !== undefined &&
    ["categories", "ranges", "properties", "armorTypes", "except"].some(
      (field) => base[field] !== undefined,
    )
  )
    return problem("Name the base records or filter them, not both.");
  if (!weapon && (base["changes"] !== undefined || base["extraDamage"] !== undefined))
    return problem("Only a weapon differs from its base or adds damage.");
  return (
    (base["changes"] === undefined ? undefined : weaponChangesProblem(base["changes"])) ??
    (base["extraDamage"] === undefined ? undefined : extraDamageProblem(base["extraDamage"])) ??
    (base["bonus"] === undefined ? undefined : bonusProblem(base["bonus"]))
  );
}

/** Whether a base declares something to automate; a text-only item may still name its base. */
function mechanicalBase(base: unknown): boolean {
  return (
    isRecord(base) && ["bonus", "changes", "extraDamage"].some((field) => base[field] !== undefined)
  );
}

function weaponChangesProblem(value: unknown): Problem | undefined {
  const shape = exactFields(value, [], ["damageType", "addProperties", "thrownRange"]);
  if (shape) return shape;
  const changes = value as Json,
    thrown = changes["thrownRange"];
  if (Object.keys(changes).length === 0)
    return problem("Say how the weapon differs from its base, or leave it out.");
  if (changes["damageType"] !== undefined && !oneOf(damageTypes, changes["damageType"]))
    return problem("Choose a damage type.");
  if (!baseList(changes["addProperties"], 20, validId))
    return problem("Name added weapon properties by id, each once.");
  if (thrown === undefined) return undefined;
  const range = exactFields(thrown, ["normal", "long"]);
  if (range) return range;
  const { normal, long } = thrown as Json;
  return isInteger(normal, 1, maxFeet) && isInteger(long, normal as number, maxFeet)
    ? undefined
    : problem("Give a thrown range in feet, up to {count}; the long range is not shorter.", {
        count: maxFeet,
      });
}

const damagePattern = /^[1-9][0-9]?(?:d(?:4|6|8|10|12))?$/u;

function extraDamageProblem(value: unknown): Problem | undefined {
  if (!Array.isArray(value) || value.length === 0 || value.length > maxExtraDamage)
    return problem("A weapon has 1 to {count} extra damage entries.", { count: maxExtraDamage });
  for (const [index, entry] of value.entries()) {
    const failure =
      exactFields(entry, ["damage"], ["damageType", "when"]) ??
      extraDamageEntryProblem(entry as Json);
    if (failure)
      return problem("Extra damage {position}: {problem}", positioned(index + 1, failure));
  }
  return undefined;
}
function extraDamageEntryProblem(entry: Json): Problem | undefined {
  const damage = entry["damage"];
  if (typeof damage !== "string" || !damagePattern.test(damage))
    return problem("Give dice such as 1d6, or a whole number.");
  if (entry["damageType"] !== undefined && !oneOf(damageTypes, entry["damageType"]))
    return problem("Choose a damage type.");
  return entry["when"] === undefined || validName(entry["when"], 200)
    ? undefined
    : problem("The situation is one line of at most 200 characters.");
}

/** A magic bonus: one whole number from 1 to maxBonus, or a list of distinct ones to pick from. */
function bonusProblem(bonus: unknown): Problem | undefined {
  const valid = (entry: unknown): boolean => isInteger(entry, 1, maxBonus);
  return (Array.isArray(bonus) ? baseList(bonus, maxBonus, valid) : valid(bonus))
    ? undefined
    : problem("A bonus is a whole number from 1 to {count}, or a list of them.", {
        count: maxBonus,
      });
}

/**
 * A spellcasting focus, checked with its item's base: the bonus comes from
 * exactly one of them. Mirrors the Engine's spellcastingFocus
 * (internal/rules/spellcasting_focus.go) with Homebrew's limits.
 */
export function spellcastingFocusProblem(value: unknown, baseItem: unknown): Problem | undefined {
  const shape = exactFields(value, ["appliesTo"], ["classes", "bonus"]);
  if (shape) return shape;
  const focus = value as Json;
  if (!baseList(focus["appliesTo"], focusTargets.length, (entry) => oneOf(focusTargets, entry)))
    return problem("A spellcasting focus raises spell attack rolls, spell save DCs or both.");
  if (!baseList(focus["classes"], maxBaseIds, validId))
    return problem("Name at most {count} classes by id, each once.", { count: maxBaseIds });
  if (isRecord(baseItem)) {
    if (focus["bonus"] !== undefined)
      return problem("A weapon or armor focus uses the weapon's or armor's bonus.");
    if (baseItem["bonus"] === undefined)
      return problem("Give the weapon or armor a bonus for the focus to add.");
    return undefined;
  }
  if (focus["bonus"] === undefined) return problem("Give the spellcasting focus a bonus.");
  return bonusProblem(focus["bonus"]);
}

/** Rules that span a flattened record: a requirement needs attunement. */
export function recordProblem(record: ServedRecord): Problem | undefined {
  return record.attunementPrerequisites !== undefined && !record.attunement
    ? problem("Only an item that requires attunement can have an attunement requirement.")
    : undefined;
}

// --- Drafts ----------------------------------------------------------------

export function setProblem(value: ItemSet): Problem | undefined {
  if (value.schemaVersion !== 1) return problem("Unsupported set version.");
  if (!validId(value.id)) return problem("The id must be lowercase words joined by hyphens.");
  if (!validName(value.name))
    return problem("Give the set a one-line name of at most 120 characters.");
  if (value.namePrefix !== "" && !validName(value.namePrefix, 60))
    return problem("The name prefix is one line of at most 60 characters.");
  if (!validMarkdown(value.description) || !validMarkdown(value.curse))
    return problem("Descriptions are limited to {count} characters.", { count: maxMarkdown });
  if (!validName(value.itemType))
    return problem("Give the set an item type, such as Wondrous Item.");
  if (!oneOf(rarities, value.rarity)) return problem("Choose a rarity.");
  if (typeof value.attunement !== "boolean" || typeof value.playerVisible !== "boolean")
    return problem("The set is malformed.");
  if (!Number.isSafeInteger(value.updatedAt) || value.updatedAt < 0)
    return problem("The set is malformed.");
  return (
    placementsProblem(value.bodyPlacements) ??
    tagsProblem(value.tags) ??
    (value.condition === undefined ? undefined : conditionProblem(value.condition)) ??
    (value.weightLb === undefined ? undefined : weightProblem(value.weightLb))
  );
}

export function itemProblem(value: Item): Problem | undefined {
  if (value.schemaVersion !== 1) return problem("Unsupported item version.");
  if (!validId(value.id)) return problem("The id must be lowercase words joined by hyphens.");
  if (value.setId !== "" && !validId(value.setId)) return problem("The set reference is invalid.");
  if (!validName(value.name))
    return problem("Give the item a one-line name of at most 120 characters.");
  if (!validMarkdown(value.text))
    return problem("Descriptions are limited to {count} characters.", { count: maxMarkdown });
  if (typeof value.playerVisible !== "boolean" || typeof value.retired !== "boolean")
    return problem("The item is malformed.");
  if (!Number.isSafeInteger(value.updatedAt) || value.updatedAt < 0)
    return problem("The item is malformed.");
  const overrides = value.overrides;
  if (overrides.itemType !== undefined && !validName(overrides.itemType))
    return problem("The item type override is invalid.");
  if (overrides.rarity !== undefined && !oneOf(rarities, overrides.rarity))
    return problem("Choose a rarity.");
  if (overrides.attunement !== undefined && typeof overrides.attunement !== "boolean")
    return problem("The item is malformed.");
  if (overrides.bodyPlacements !== undefined) {
    const failure = placementsProblem(overrides.bodyPlacements);
    if (failure) return failure;
  }
  if (isRecord(value.grants) && value.grants["conditions"] !== undefined)
    return problem("Conditions come from the item's set.");
  return (
    tagsProblem(value.tags) ??
    (overrides.weightLb === undefined ? undefined : weightProblem(overrides.weightLb)) ??
    (value.attunementPrerequisites === undefined
      ? undefined
      : requirementProblem(value.attunementPrerequisites)) ??
    (value.container === undefined ? undefined : containerProblem(value.container)) ??
    (value.baseItem === undefined ? undefined : baseItemProblem(value.baseItem)) ??
    (value.spellcastingFocus === undefined
      ? undefined
      : spellcastingFocusProblem(value.spellcastingFocus, value.baseItem)) ??
    mechanicsProblem(
      value.characterMechanics,
      value.characterEffects,
      value.grants,
      value.baseItem,
      value.spellcastingFocus,
    )
  );
}

const setFields = [
  "id",
  "schemaVersion",
  "name",
  "description",
  "curse",
  "itemType",
  "rarity",
  "attunement",
  "bodyPlacements",
  "tags",
  "namePrefix",
  "playerVisible",
  "updatedAt",
] as const;
const itemFields = [
  "id",
  "schemaVersion",
  "setId",
  "name",
  "text",
  "overrides",
  "tags",
  "characterMechanics",
  "characterEffects",
  "playerVisible",
  "retired",
  "updatedAt",
] as const;
const overrideFields = ["itemType", "rarity", "attunement", "bodyPlacements", "weightLb"] as const;

function exactFields(
  value: unknown,
  required: readonly string[],
  optional: readonly string[] = [],
): Problem | undefined {
  if (!isRecord(value)) return problem("The value must be an object.");
  const allowed = new Set([...required, ...optional]);
  const unknown = Object.keys(value).find((key) => !allowed.has(key));
  if (unknown !== undefined) return problem("Unknown field {field}.", { field: unknown });
  const missing = required.find((key) => value[key] === undefined || value[key] === null);
  return missing === undefined ? undefined : problem("Missing field {field}.", { field: missing });
}
function effectsShapeProblem(value: unknown): Problem | undefined {
  if (!Array.isArray(value)) return problem("characterEffects must be a list.");
  for (const [index, effect] of value.entries()) {
    const failure = exactFields(effect, ["target", "mode", "value"], ["key"]);
    if (failure)
      return problem("Effect {position}: {problem}", {
        position: index + 1,
        problem: fill(failure.text, failure.params),
      });
  }
  return undefined;
}

/** Checks an untrusted value as a stored set and returns it. */
export function parseSet(value: unknown): ItemSet {
  const failure =
    exactFields(value, setFields, ["condition", "weightLb"]) ??
    setProblem(value as unknown as ItemSet);
  if (failure) throw new HomebrewError(failure.text, failure.params);
  return value as unknown as ItemSet;
}
/** Checks an untrusted value as a stored item draft and returns it. */
export function parseItem(value: unknown): Item {
  const failure =
    exactFields(value, itemFields, [
      "grants",
      "attunementPrerequisites",
      "container",
      "baseItem",
      "spellcastingFocus",
    ]) ??
    exactFields((value as Record<string, unknown>)["overrides"], [], overrideFields) ??
    effectsShapeProblem((value as Record<string, unknown>)["characterEffects"]) ??
    itemProblem(value as unknown as Item);
  if (failure) throw new HomebrewError(failure.text, failure.params);
  return value as unknown as Item;
}
/** Checks an untrusted value as a published record and returns it. */
export function parsePublished(value: unknown): Published {
  const top = exactFields(value, [
    "id",
    "schemaVersion",
    "itemId",
    "setId",
    "setName",
    "playerVisible",
    "retired",
    "withdrawn",
    "record",
  ]);
  if (top) throw new HomebrewError(top.text, top.params);
  const published = value as unknown as Published,
    record = published.record as unknown;
  const shape = exactFields(
    record,
    [
      "kind",
      "id",
      "name",
      "edition",
      "book",
      "itemType",
      "rarity",
      "attunement",
      "tags",
      "text",
      "characterMechanics",
      "characterEffects",
    ],
    [
      "bodyPlacements",
      "grants",
      "weightLb",
      "attunementPrerequisites",
      "container",
      "baseItem",
      "spellcastingFocus",
    ],
  );
  if (shape) throw new HomebrewError(shape.text, shape.params);
  const served = published.record;
  const valid =
    published.schemaVersion === 1 &&
    validId(published.itemId) &&
    published.id === idPrefix + published.itemId &&
    served.id === published.id &&
    (published.setId === "" || validId(published.setId)) &&
    (published.setId === "") === (published.setName === "") &&
    (published.setName === "" || validName(published.setName)) &&
    typeof published.playerVisible === "boolean" &&
    typeof published.retired === "boolean" &&
    typeof published.withdrawn === "boolean" &&
    served.kind === "magic-item" &&
    served.edition === "2024" &&
    served.book === "homebrew" &&
    validName(served.name, 243) &&
    validName(served.itemType) &&
    oneOf(rarities, served.rarity) &&
    typeof served.attunement === "boolean" &&
    typeof served.text === "string" &&
    Array.isArray(served.tags) &&
    served.tags.every((tag) => typeof tag === "string" && tag.length > 0) &&
    (served.bodyPlacements === undefined ||
      (served.bodyPlacements.length > 0 &&
        placementsProblem(served.bodyPlacements) === undefined)) &&
    effectsShapeProblem(served.characterEffects) === undefined &&
    (served.weightLb === undefined || weightProblem(served.weightLb) === undefined) &&
    (served.attunementPrerequisites === undefined ||
      requirementProblem(served.attunementPrerequisites) === undefined) &&
    (served.container === undefined || containerProblem(served.container) === undefined) &&
    (served.baseItem === undefined || baseItemProblem(served.baseItem) === undefined) &&
    (served.spellcastingFocus === undefined ||
      spellcastingFocusProblem(served.spellcastingFocus, served.baseItem) === undefined) &&
    recordProblem(served) === undefined &&
    mechanicsProblem(
      served.characterMechanics,
      served.characterEffects,
      served.grants,
      served.baseItem,
      served.spellcastingFocus,
    ) === undefined;
  if (!valid) throw new HomebrewError("A published record is invalid.");
  return published;
}
export function parseMeta(value: unknown): PublishMeta {
  const failure = exactFields(value, ["schemaVersion", "revision", "publishedAt", "recordCount"]);
  const meta = value as PublishMeta;
  if (
    failure ||
    meta.schemaVersion !== 1 ||
    !Number.isSafeInteger(meta.revision) ||
    meta.revision < 1 ||
    !Number.isSafeInteger(meta.publishedAt) ||
    !Number.isSafeInteger(meta.recordCount)
  )
    throw new HomebrewError("The publish record is invalid.");
  return meta;
}

// --- New drafts ------------------------------------------------------------

export function slug(name: string): string {
  return (
    name
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/gu, "-")
      .replace(/^-+|-+$/gu, "")
      .slice(0, 64)
      .replace(/-+$/u, "") || "item"
  );
}
/** An id from the name that no listed draft uses yet. */
export function freeId(name: string, taken: ReadonlySet<string>): string {
  const base = slug(name);
  if (!taken.has(base)) return base;
  for (let index = 2; ; index++) {
    const suffix = `-${index}`,
      candidate = `${base.slice(0, 64 - suffix.length).replace(/-+$/u, "")}${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }
}
export function newSet(name: string, id: string, now: number): ItemSet {
  return {
    id,
    schemaVersion: 1,
    name,
    description: "",
    curse: "",
    itemType: "Wondrous Item",
    rarity: "Uncommon",
    attunement: false,
    bodyPlacements: [],
    tags: [],
    namePrefix: "",
    playerVisible: false,
    updatedAt: now,
  };
}
/** An item is automated exactly when it declares something to automate. */
export function mechanicsOf(
  effects: readonly unknown[],
  grants: unknown,
  baseItem: unknown,
  focus?: unknown,
): Mechanics {
  return effects.length > 0 ||
    grants !== undefined ||
    mechanicalBase(baseItem) ||
    focus !== undefined
    ? "complete"
    : "narrative";
}

/** What an item without a set is, unless its overrides say otherwise. */
export const noSetDefaults = {
  itemType: "Wondrous Item",
  rarity: "Common",
  attunement: false,
} as const satisfies Pick<ItemSet, "itemType" | "rarity" | "attunement">;

/**
 * The overrides that keep an item looking the same when it moves from one set
 * (or none) to another: values it set itself stay, values it took from its
 * old set stay when it leaves for no set, and a value equal to what the new
 * set or the no-set default gives is dropped so the item follows it.
 */
export function moveOverrides(
  overrides: Overrides,
  from: ItemSet | undefined,
  to: ItemSet | undefined,
): Overrides {
  const basics = (itemSet: ItemSet | undefined): Readonly<Record<keyof Overrides, unknown>> => ({
    itemType: itemSet?.itemType ?? noSetDefaults.itemType,
    rarity: itemSet?.rarity ?? noSetDefaults.rarity,
    attunement: itemSet?.attunement ?? noSetDefaults.attunement,
    bodyPlacements: itemSet?.bodyPlacements ?? [],
    weightLb: itemSet?.weightLb,
  });
  const before = basics(from),
    after = basics(to);
  const moved: Record<string, unknown> = {};
  for (const field of overrideFields) {
    const value = overrides[field] ?? (to === undefined ? before[field] : undefined);
    if (value !== undefined && canonical(value) !== canonical(after[field]))
      moved[field] = Array.isArray(value) ? [...(value as readonly unknown[])] : value;
  }
  return moved as Overrides;
}

export function newItem(name: string, id: string, setId: string, now: number): Item {
  return {
    id,
    schemaVersion: 1,
    setId,
    name,
    text: "",
    overrides: {},
    tags: [],
    characterMechanics: "narrative",
    characterEffects: [],
    playerVisible: false,
    retired: false,
    updatedAt: now,
  };
}

// --- Subclasses --------------------------------------------------------------

// internal/homebrew/subclass.go enforces the same rules through the contracts;
// the shared fixture tests/fixtures/subclasses.json keeps the two in step.
// Mechanics are the Engine's grants vocabulary, checked against its schema.

/** JSON in the Engine's grants vocabulary; src/schema.ts checks it. */
export type VocabularyValue = Readonly<Record<string, unknown>>;
export interface SubclassFeature {
  readonly id: string;
  readonly level: number;
  readonly name: string;
  readonly text: string;
  /** A one-line summary the sheet shows on the feature, or "". */
  readonly excerpt: string;
  readonly grants?: VocabularyValue;
}
/** A printed per-level value, such as a die that grows. */
export interface TableColumn {
  readonly key: string;
  readonly name: string;
  readonly progression: readonly { readonly level: number; readonly value: number | string }[];
}
/** A third caster's own spellcasting, with its per-level table. */
export interface SubclassSpellcasting {
  readonly ability: Ability;
  readonly type: "third";
  readonly startLevel: number;
  readonly prepares: "list" | "spellbook";
  readonly spellListClassId: string;
  readonly levelReplacements?: number;
  readonly ritual?: boolean;
}
export interface CastingRow {
  readonly level: number;
  readonly cantripsKnown: number;
  readonly preparedSpells: number;
  readonly spellSlots: readonly number[];
}
export interface Subclass {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly name: string;
  /** The D&D class it belongs to, such as fighter. */
  readonly classId: string;
  readonly subclassLevel: number;
  readonly text: string;
  readonly excerpt: string;
  /** Subclass spells (SpellGrantDecl with a level), such as domain spells. */
  readonly spells: readonly VocabularyValue[];
  readonly grants?: VocabularyValue;
  /** Pools such as superiority dice (ResourceGrant). */
  readonly classResources: readonly VocabularyValue[];
  readonly tableColumns: readonly TableColumn[];
  readonly spellcasting?: SubclassSpellcasting;
  readonly progression?: readonly CastingRow[];
  readonly features: readonly SubclassFeature[];
  readonly updatedAt: number;
}
/** One served subclass: its subclass record first, then its feature records. */
export interface PublishedSubclass {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly subclassId: string;
  readonly classId: string;
  readonly withdrawn: boolean;
  readonly records: readonly VocabularyValue[];
}

export const maxFeatures = 40;
const subclassFields = [
  "id",
  "schemaVersion",
  "name",
  "classId",
  "subclassLevel",
  "text",
  "excerpt",
  "spells",
  "classResources",
  "tableColumns",
  "features",
  "updatedAt",
] as const;
const featureFields = ["id", "level", "name", "text", "excerpt"] as const;
const vocabulary = (name: string): SchemaNode => ({ $ref: `#/$defs/grants/$defs/${name}` });
export const spellGrantSchema = vocabulary("SpellGrantDecl");
export const resourceGrantSchema = vocabulary("ResourceGrant");

const isLevel = (value: unknown): value is number => isInteger(value, 1, 20);
/** A summary line: empty, or one line of at most 300 characters. */
function excerptProblem(value: unknown): Problem | undefined {
  return value === "" ||
    (typeof value === "string" && length(value) <= 300 && /^\S[^\n\r]*$/u.test(value))
    ? undefined
    : problem("A summary is one line of at most 300 characters.");
}
function vocabularyProblem(node: SchemaNode, value: unknown, path: string): Problem | undefined {
  const failure = schemaProblem(node, value, path);
  return failure ? problem(failure.text, failure.params) : undefined;
}
function listProblem(
  value: unknown,
  limit: number,
  path: string,
  check: (entry: unknown, path: string) => Problem | undefined,
): Problem | undefined {
  if (!Array.isArray(value) || value.length > limit)
    return problem("{path} lists at most {count} entries.", { path, count: limit });
  for (const [index, entry] of value.entries()) {
    const failure = check(entry, `${path}[${index}]`);
    if (failure) return failure;
  }
  return undefined;
}
function tableColumnProblem(value: unknown, path: string): Problem | undefined {
  const shape = exactFields(value, ["key", "name", "progression"]);
  if (shape) return shape;
  const column = value as Json;
  if (!validId(column["key"]))
    return problem("{path}: the key must be lowercase words joined by hyphens.", { path });
  if (!validName(column["name"]))
    return problem("{path}: give the column a one-line name.", { path });
  const rows = column["progression"];
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 20)
    return problem("{path}: list 1 to 20 levels.", { path });
  for (const row of rows) {
    const rowShape = exactFields(row, ["level", "value"]);
    if (rowShape) return rowShape;
    const entry = row as Json;
    const value = entry["value"];
    if (
      !isLevel(entry["level"]) ||
      !(
        isInteger(value, -100, 100) ||
        (typeof value === "string" && /^[1-9][0-9]?d[1-9][0-9]?$/u.test(value))
      )
    )
      return problem("{path}: each level gives a whole number or a die such as 1d8.", { path });
  }
  return undefined;
}
function spellcastingProblem(value: unknown): Problem | undefined {
  const shape = exactFields(
    value,
    ["ability", "type", "startLevel", "prepares", "spellListClassId"],
    ["levelReplacements", "ritual"],
  );
  if (shape) return shape;
  const casting = value as Json;
  const valid =
    oneOf(abilities, casting["ability"]) &&
    casting["type"] === "third" &&
    isLevel(casting["startLevel"]) &&
    (casting["prepares"] === "list" || casting["prepares"] === "spellbook") &&
    validId(casting["spellListClassId"]) &&
    (casting["levelReplacements"] === undefined || isInteger(casting["levelReplacements"], 0, 1)) &&
    (casting["ritual"] === undefined || typeof casting["ritual"] === "boolean");
  return valid
    ? undefined
    : problem(
        "Spellcasting needs an ability, a start level, how spells are prepared and a class spell list.",
      );
}
function castingRowProblem(value: unknown, path: string): Problem | undefined {
  const shape = exactFields(value, ["level", "cantripsKnown", "preparedSpells", "spellSlots"]);
  if (shape) return shape;
  const row = value as Json;
  const slots = row["spellSlots"];
  return isLevel(row["level"]) &&
    isInteger(row["cantripsKnown"], 0, 20) &&
    isInteger(row["preparedSpells"], 0, 40) &&
    Array.isArray(slots) &&
    slots.length <= 9 &&
    slots.every((count) => isInteger(count, 0, 9))
    ? undefined
    : problem("{path}: give the level, cantrips, prepared spells and slots per spell level.", {
        path,
      });
}
function featureProblem(value: unknown, path: string): Problem | undefined {
  const shape = exactFields(value, featureFields, ["grants"]);
  if (shape) return problem("{path}: {problem}", { path, problem: fill(shape.text, shape.params) });
  const feature = value as SubclassFeature;
  if (!validId(feature.id))
    return problem("{path}: the id must be lowercase words joined by hyphens.", { path });
  if (!isLevel(feature.level))
    return problem("{path}: the level is a whole number from 1 to 20.", { path });
  if (!validName(feature.name))
    return problem("{path}: give the feature a one-line name of at most 120 characters.", {
      path,
    });
  if (!validMarkdown(feature.text))
    return problem("Descriptions are limited to {count} characters.", { count: maxMarkdown });
  return (
    excerptProblem(feature.excerpt) ??
    (feature.grants === undefined
      ? undefined
      : vocabularyProblem(grantsSchema, feature.grants, `${path}.grants`))
  );
}

export function subclassProblem(value: Subclass): Problem | undefined {
  if (value.schemaVersion !== 1) return problem("Unsupported subclass version.");
  if (!validId(value.id)) return problem("The id must be lowercase words joined by hyphens.");
  if (!validName(value.name))
    return problem("Give the subclass a one-line name of at most 120 characters.");
  if (!validId(value.classId)) return problem("Choose the class this subclass belongs to.");
  if (!isLevel(value.subclassLevel))
    return problem("The subclass level is a whole number from 1 to 20.");
  if (!validMarkdown(value.text))
    return problem("Descriptions are limited to {count} characters.", { count: maxMarkdown });
  if (!Number.isSafeInteger(value.updatedAt) || value.updatedAt < 0)
    return problem("The subclass is malformed.");
  if ((value.spellcasting === undefined) !== (value.progression === undefined))
    return problem("Spellcasting and its table go together.");
  const features = value.features;
  if (
    Array.isArray(features) &&
    !distinct(features.map((feature) => (isRecord(feature) ? feature["id"] : undefined)))
  )
    return problem("Each feature needs its own id.");
  return (
    excerptProblem(value.excerpt) ??
    listProblem(value.spells, 30, "spells", (entry, path) =>
      vocabularyProblem(spellGrantSchema, entry, path),
    ) ??
    (value.grants === undefined
      ? undefined
      : vocabularyProblem(grantsSchema, value.grants, "grants")) ??
    listProblem(value.classResources, 10, "classResources", (entry, path) =>
      vocabularyProblem(resourceGrantSchema, entry, path),
    ) ??
    listProblem(value.tableColumns, 10, "tableColumns", tableColumnProblem) ??
    (value.spellcasting === undefined ? undefined : spellcastingProblem(value.spellcasting)) ??
    (value.progression === undefined
      ? undefined
      : value.progression.length < 1
        ? problem("Spellcasting and its table go together.")
        : listProblem(value.progression, 20, "progression", castingRowProblem)) ??
    listProblem(features, maxFeatures, "features", featureProblem)
  );
}

/** Checks an untrusted value as a stored subclass draft and returns it. */
export function parseSubclass(value: unknown): Subclass {
  const failure =
    exactFields(value, subclassFields, ["grants", "spellcasting", "progression"]) ??
    subclassProblem(value as unknown as Subclass);
  if (failure) throw new HomebrewError(failure.text, failure.params);
  return value as unknown as Subclass;
}

export function newSubclass(name: string, id: string, classId: string, now: number): Subclass {
  return {
    id,
    schemaVersion: 1,
    name,
    classId,
    subclassLevel: 3,
    text: "",
    excerpt: "",
    spells: [],
    classResources: [],
    tableColumns: [],
    features: [],
    updatedAt: now,
  };
}

/** A feature's record id: ids hold no dot, so two subclasses never collide. */
function featureRecordId(subclassRecordId: string, featureId: string): string {
  return `${subclassRecordId}.${featureId}`;
}
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** The subclass and feature records the Engine reads, features by level. */
export function flattenSubclass(subclass: Subclass): PublishedSubclass {
  const id = idPrefix + subclass.id;
  const features = [...subclass.features].sort((left, right) => left.level - right.level);
  const record: Record<string, unknown> = {
    kind: "subclass",
    id,
    name: subclass.name,
    edition: "2024",
    book: "homebrew",
    classId: subclass.classId,
    subclassLevel: subclass.subclassLevel,
    features: features.map((feature) => ({
      level: feature.level,
      id: feature.id,
      name: feature.name,
    })),
    spells: copy(subclass.spells),
    ...(subclass.grants ? { grants: copy(subclass.grants) } : {}),
    ...(subclass.classResources.length > 0
      ? { classResources: copy(subclass.classResources) }
      : {}),
    ...(subclass.tableColumns.length > 0 ? { tableColumns: copy(subclass.tableColumns) } : {}),
    ...(subclass.spellcasting && subclass.progression
      ? { spellcasting: copy(subclass.spellcasting), progression: copy(subclass.progression) }
      : {}),
    ...(subclass.excerpt ? { excerpt: subclass.excerpt } : {}),
    text: subclass.text,
  };
  return {
    id,
    schemaVersion: 1,
    subclassId: subclass.id,
    classId: subclass.classId,
    withdrawn: false,
    records: [
      record,
      ...features.map((feature) => ({
        kind: "feature",
        id: featureRecordId(id, feature.id),
        name: feature.name,
        edition: "2024",
        book: "homebrew",
        classId: subclass.classId,
        subclassId: id,
        level: feature.level,
        localId: feature.id,
        ...(feature.grants ? { grants: copy(feature.grants) } : {}),
        ...(feature.excerpt ? { excerpt: feature.excerpt } : {}),
        text: feature.text,
      })),
    ],
  };
}

/** Checks an untrusted value as a published subclass and returns it. */
export function parsePublishedSubclass(value: unknown): PublishedSubclass {
  const shape = exactFields(value, [
    "id",
    "schemaVersion",
    "subclassId",
    "classId",
    "withdrawn",
    "records",
  ]);
  if (shape) throw new HomebrewError(shape.text, shape.params);
  const published = value as PublishedSubclass;
  const records = published.records;
  const valid =
    published.schemaVersion === 1 &&
    validId(published.subclassId) &&
    published.id === idPrefix + published.subclassId &&
    validId(published.classId) &&
    typeof published.withdrawn === "boolean" &&
    Array.isArray(records) &&
    records.length >= 1 &&
    records.length <= maxFeatures + 1 &&
    records.every(
      (record, index) =>
        isRecord(record) &&
        record["classId"] === published.classId &&
        validName(record["name"]) &&
        typeof record["text"] === "string" &&
        (index === 0
          ? record["kind"] === "subclass" && record["id"] === published.id
          : record["kind"] === "feature" &&
            record["subclassId"] === published.id &&
            typeof record["localId"] === "string" &&
            record["id"] === featureRecordId(published.id, record["localId"])) &&
        (record["grants"] === undefined ||
          schemaProblem(grantsSchema, record["grants"], "grants") === undefined),
    ) &&
    distinct(records.map((record) => record["id"]));
  if (!valid) throw new HomebrewError("A published subclass is invalid.");
  return published;
}

// --- Feats -------------------------------------------------------------------

// internal/homebrew/feat.go enforces the same rules through the contracts; the
// shared fixture tests/fixtures/feats.json keeps the two in step. Grants are
// the Engine's vocabulary, as for subclasses.

export const featCategories = ["origin", "general", "fightingStyle", "epicBoon"] as const;
export type FeatCategory = (typeof featCategories)[number];
/** The Engine's structured prerequisite (prerequisiteMatches); {} is none. */
export type Prerequisite = Readonly<Record<string, unknown>>;
/** Once, any number of times, or once per value of one of its own choices. */
export type Repeatable = boolean | { readonly by: "choice"; readonly choice: string };
export interface Feat {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly name: string;
  readonly category: FeatCategory;
  readonly prerequisites: Prerequisite;
  readonly repeatable: Repeatable;
  readonly text: string;
  /** A one-line summary the sheet shows on the feat, or "". */
  readonly excerpt: string;
  readonly grants?: VocabularyValue;
  readonly updatedAt: number;
}
/** One served feat; withdrawn like an item when its draft is deleted. */
export interface PublishedFeat {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly featId: string;
  readonly withdrawn: boolean;
  readonly record: VocabularyValue;
}
const featFields = [
  "id",
  "schemaVersion",
  "name",
  "category",
  "prerequisites",
  "repeatable",
  "text",
  "excerpt",
  "updatedAt",
] as const;
/** The Fighting Style features the printed fighting style feats require. */
export const fightingStyleFeatures = [
  "fighter-fighting-style",
  "paladin-fighting-style",
  "ranger-fighting-style",
] as const;
export const weaponTrainings = ["simple", "martial"] as const;
export const armorTrainings = ["light", "medium", "heavy", "shield"] as const;
/** How deep any and all may nest. */
const maxPrerequisiteDepth = 3;
/** A record id another prerequisite names: a feat or feature, possibly homebrew. */
const validRecordRef = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 132 && /^[a-z0-9]+(?:[-.][a-z0-9]+)*$/u.test(value);
/** A feat category, as records spell it: origin, fightingStyle. */
const validCategory = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 40 && /^[a-z][A-Za-z0-9]*$/u.test(value);

/**
 * The predicates the Engine evaluates. Anything else needs the DM to waive it
 * on each character there, so drafts may not declare it.
 */
function prerequisiteProblem(
  value: unknown,
  path = "prerequisites",
  depth = 0,
): Problem | undefined {
  if (!isRecord(value)) return problem("{path} must be a group of fields.", { path });
  if (depth > 0 && Object.keys(value).length === 0)
    return problem("{path} needs at least one requirement.", { path });
  for (const [key, entry] of Object.entries(value)) {
    const at = `${path}.${key}`;
    let valid: boolean;
    switch (key) {
      case "level":
        valid = isLevel(entry);
        break;
      case "abilities":
        valid =
          isRecord(entry) &&
          Object.keys(entry).length > 0 &&
          Object.entries(entry).every(
            ([ability, score]) => oneOf(abilities, ability) && isInteger(score, 1, 30),
          );
        break;
      case "classes":
        valid =
          isRecord(entry) &&
          Object.keys(entry).length > 0 &&
          Object.entries(entry).every(([classId, level]) => validId(classId) && isLevel(level));
        break;
      case "all":
      case "any": {
        if (depth >= maxPrerequisiteDepth || !Array.isArray(entry) || entry.length === 0)
          return problem("{path} lists 1 to 20 requirements, nested at most {count} deep.", {
            path: at,
            count: maxPrerequisiteDepth,
          });
        valid = entry.length <= 20;
        for (const [index, child] of entry.entries()) {
          const failure = prerequisiteProblem(child, `${at}[${index}]`, depth + 1);
          if (failure) return failure;
        }
        break;
      }
      case "spellcaster":
      case "spellcastingFeature":
        valid = entry === true;
        break;
      case "feat":
      case "feature":
        valid = validRecordRef(entry);
        break;
      case "featCategory":
      case "withoutFeatCategory":
        valid = validCategory(entry);
        break;
      case "weaponTraining":
        valid = oneOf(weaponTrainings, entry);
        break;
      case "armorTraining":
        valid = oneOf(armorTrainings, entry);
        break;
      default:
        return problem("{path} does not take {field}.", { path, field: key });
    }
    if (!valid) return problem("{path} is not a requirement that can be checked.", { path: at });
  }
  return undefined;
}

const abilityWords: Readonly<Record<string, string>> = {
  STR: "Strength",
  DEX: "Dexterity",
  CON: "Constitution",
  INT: "Intelligence",
  WIS: "Wisdom",
  CHA: "Charisma",
};
const featCategoryNames: Readonly<Record<FeatCategory, string>> = {
  origin: "Origin Feat",
  general: "General Feat",
  fightingStyle: "Fighting Style Feat",
  epicBoon: "Epic Boon Feat",
};
const listWords = (parts: readonly string[], joiner: string): string =>
  parts.length <= 2
    ? parts.join(` ${joiner} `)
    : `${parts.slice(0, -1).join(", ")}, ${joiner} ${parts.at(-1)}`;
/** "Strength or Dexterity 13+" for branches that differ only in their ability. */
function anyWords(branches: readonly Prerequisite[]): string {
  const single = branches.map((branch) =>
    isRecord(branch["abilities"]) && Object.keys(branch["abilities"]).length === 1
      ? Object.entries(branch["abilities"])[0]!
      : undefined,
  );
  const first = branches[0]?.["level"],
    level = typeof first === "number" ? first : undefined;
  if (
    single.every((entry) => entry !== undefined) &&
    single.every((entry) => entry[1] === single[0]![1]) &&
    branches.every(
      (branch) =>
        branch["level"] === level && Object.keys(branch).length === (level === undefined ? 1 : 2),
    )
  ) {
    const names = listWords(
      single.map((entry) => abilityWords[entry![0]] ?? entry![0]),
      "or",
    );
    const scores = `${names} ${String(single[0]![1])}+`;
    return level === undefined ? scores : `Level ${level}+, ${scores}`;
  }
  if (
    branches.every(
      (branch) =>
        Object.keys(branch).length === 1 &&
        typeof branch["feature"] === "string" &&
        branch["feature"].endsWith("-fighting-style"),
    )
  )
    return "Fighting Style Feature";
  return listWords(branches.map(prerequisiteWords), "or");
}
const recordName = (id: string): string => titleOf(id.replace(/^hb\./u, "").replaceAll(".", "-"));
/** A prerequisite as printed after "Prerequisite:", such as "Level 4+, Strength 13+". */
export function prerequisiteWords(value: Prerequisite): string {
  const parts: string[] = [];
  for (const [key, entry] of Object.entries(value)) {
    switch (key) {
      case "level":
        parts.push(`Level ${String(entry)}+`);
        break;
      case "abilities":
        if (isRecord(entry))
          parts.push(
            ...Object.entries(entry).map(
              ([ability, score]) => `${abilityWords[ability] ?? ability} ${String(score)}+`,
            ),
          );
        break;
      case "classes":
        if (isRecord(entry))
          parts.push(
            ...Object.entries(entry).map(
              ([classId, level]) => `${titleOf(classId)} Level ${String(level)}+`,
            ),
          );
        break;
      case "any":
        if (Array.isArray(entry)) parts.push(anyWords(entry.filter(isRecord)));
        break;
      case "all":
        if (Array.isArray(entry)) parts.push(...entry.filter(isRecord).map(prerequisiteWords));
        break;
      case "spellcaster":
        parts.push("The ability to cast at least one spell");
        break;
      case "spellcastingFeature":
        parts.push("Spellcasting or Pact Magic Feature");
        break;
      case "feat":
        parts.push(`${recordName(String(entry))} Feat`);
        break;
      case "feature":
        parts.push(`${recordName(String(entry))} Feature`);
        break;
      case "featCategory":
      case "withoutFeatCategory": {
        const name = featCategoryNames[entry as FeatCategory] ?? `${titleOf(String(entry))} Feat`;
        parts.push(key === "featCategory" ? `Any ${name}` : `No ${name}`);
        break;
      }
      case "weaponTraining":
        parts.push(`${titleOf(String(entry))} Weapon Training`);
        break;
      case "armorTraining":
        parts.push(
          entry === "shield" ? "Shield Training" : `${titleOf(String(entry))} Armor Training`,
        );
        break;
    }
  }
  return parts.join(", ");
}

function repeatableProblem(value: unknown, grants: unknown): Problem | undefined {
  if (typeof value === "boolean") return undefined;
  const shape = exactFields(value, ["by", "choice"]);
  if (shape || (value as Json)["by"] !== "choice")
    return problem("A feat is taken once, any number of times, or once per choice.");
  // The Engine needs one enumerated choice of the feat itself, picked once.
  const choice = (value as Json)["choice"];
  const declared =
    isRecord(grants) && Array.isArray(grants["choices"])
      ? grants["choices"].find((entry) => isRecord(entry) && entry["id"] === choice)
      : undefined;
  return isRecord(declared) &&
    declared["type"] === "enumerated" &&
    declared["count"] === 1 &&
    Array.isArray(declared["from"]) &&
    declared["from"].length > 0
    ? undefined
    : problem("Repeating once per choice needs one of the feat's choices, of one listed value.");
}

export function featProblem(value: Feat): Problem | undefined {
  if (value.schemaVersion !== 1) return problem("Unsupported feat version.");
  if (!validId(value.id)) return problem("The id must be lowercase words joined by hyphens.");
  if (!validName(value.name))
    return problem("Give the feat a one-line name of at most 120 characters.");
  if (!oneOf(featCategories, value.category)) return problem("Choose the feat's category.");
  if (!validMarkdown(value.text))
    return problem("Descriptions are limited to {count} characters.", { count: maxMarkdown });
  if (!Number.isSafeInteger(value.updatedAt) || value.updatedAt < 0)
    return problem("The feat is malformed.");
  return (
    excerptProblem(value.excerpt) ??
    prerequisiteProblem(value.prerequisites) ??
    (value.grants === undefined
      ? undefined
      : vocabularyProblem(grantsSchema, value.grants, "grants")) ??
    repeatableProblem(value.repeatable, value.grants)
  );
}

/** Checks an untrusted value as a stored feat draft and returns it. */
export function parseFeat(value: unknown): Feat {
  const failure =
    exactFields(value, featFields, ["grants"]) ?? featProblem(value as unknown as Feat);
  if (failure) throw new HomebrewError(failure.text, failure.params);
  return value as unknown as Feat;
}

export function newFeat(name: string, id: string, now: number): Feat {
  return {
    id,
    schemaVersion: 1,
    name,
    category: "general",
    prerequisites: { level: 4 },
    repeatable: false,
    text: "",
    excerpt: "",
    grants: { abilityScoreIncrease: { choose: 1, amount: 1, from: [...abilities] } },
    updatedAt: now,
  };
}

/** The feat record the Engine reads, its text opening with category and prerequisite. */
export function flattenFeat(feat: Feat): PublishedFeat {
  const id = idPrefix + feat.id;
  const requirement = prerequisiteWords(feat.prerequisites);
  const header = `*${featCategoryNames[feat.category]}${requirement ? ` (Prerequisite: ${requirement})` : ""}*`;
  return {
    id,
    schemaVersion: 1,
    featId: feat.id,
    withdrawn: false,
    record: {
      kind: "feat",
      id,
      name: feat.name,
      edition: "2024",
      book: "homebrew",
      category: feat.category,
      prerequisites: copy(feat.prerequisites),
      repeatable: copy(feat.repeatable),
      ...(feat.grants ? { grants: copy(feat.grants) } : {}),
      ...(feat.excerpt ? { excerpt: feat.excerpt } : {}),
      text: [header, feat.text.trim()].filter((part) => part !== "").join("\n\n"),
    },
  };
}

/** Checks an untrusted value as a published feat and returns it. */
export function parsePublishedFeat(value: unknown): PublishedFeat {
  const shape = exactFields(value, ["id", "schemaVersion", "featId", "withdrawn", "record"]);
  if (shape) throw new HomebrewError(shape.text, shape.params);
  const published = value as PublishedFeat;
  const record = published.record as unknown;
  const recordShape = exactFields(
    record,
    ["kind", "id", "name", "edition", "book", "category", "prerequisites", "repeatable", "text"],
    ["grants", "excerpt"],
  );
  const served = record as Json;
  const valid =
    recordShape === undefined &&
    published.schemaVersion === 1 &&
    validId(published.featId) &&
    published.id === idPrefix + published.featId &&
    typeof published.withdrawn === "boolean" &&
    served["kind"] === "feat" &&
    served["id"] === published.id &&
    validName(served["name"]) &&
    served["edition"] === "2024" &&
    served["book"] === "homebrew" &&
    oneOf(featCategories, served["category"]) &&
    typeof served["text"] === "string" &&
    prerequisiteProblem(served["prerequisites"]) === undefined &&
    repeatableProblem(served["repeatable"], served["grants"]) === undefined &&
    (served["excerpt"] === undefined || excerptProblem(served["excerpt"]) === undefined) &&
    (served["grants"] === undefined ||
      schemaProblem(grantsSchema, served["grants"], "grants") === undefined);
  if (!valid) throw new HomebrewError("A published feat is invalid.");
  return published;
}

// --- Spells ------------------------------------------------------------------

// internal/homebrew/spell.go enforces the same rules through the contracts; the
// shared fixture tests/fixtures/spells.json keeps the two in step. A spell is
// the Compendium's spell record, and its classes put it on their spell lists.

export type SpellSchoolName = Capitalize<SpellSchool>;
/** Schools as spell records name them: Evocation. */
export const spellSchoolNames = spellSchools.map((school) =>
  titleOf(school),
) as readonly SpellSchoolName[];
export const spellComponents = ["V", "S", "M"] as const;
export type SpellComponent = (typeof spellComponents)[number];
/** How a concentration spell's duration starts, as printed. */
export const concentrationPrefix = "Concentration, up to ";
/** Casting time, range, material and duration are one line of at most this. */
export const maxSpellLine = 300;
export interface Spell {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly name: string;
  /** 0 for a cantrip, up to 9. */
  readonly level: number;
  readonly school: SpellSchoolName;
  /** The class ids whose spell lists include it. */
  readonly classes: readonly string[];
  readonly ritual: boolean;
  readonly concentration: boolean;
  readonly castingTime: string;
  readonly range: string;
  readonly components: readonly SpellComponent[];
  /** The material component's material, or "" without one. */
  readonly material: string;
  /** "Concentration, up to 1 minute" for a concentration spell. */
  readonly duration: string;
  readonly text: string;
  readonly updatedAt: number;
}
/** The Compendium's spell record with an `hb.` id; material only with an M component. */
interface SpellRecord {
  readonly kind: "spell";
  readonly id: string;
  readonly name: string;
  readonly edition: "2024";
  readonly book: "homebrew";
  readonly level: number;
  readonly school: SpellSchoolName;
  readonly classes: readonly string[];
  readonly ritual: boolean;
  readonly concentration: boolean;
  readonly castingTime: string;
  readonly range: string;
  readonly components: readonly SpellComponent[];
  readonly material?: string;
  readonly duration: string;
  readonly text: string;
}
/** One served spell; withdrawn like an item when its draft is deleted. */
export interface PublishedSpell {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly spellId: string;
  readonly withdrawn: boolean;
  readonly record: SpellRecord;
}
const spellFields = [
  "id",
  "schemaVersion",
  "name",
  "level",
  "school",
  "classes",
  "ritual",
  "concentration",
  "castingTime",
  "range",
  "components",
  "material",
  "duration",
  "text",
  "updatedAt",
] as const;
const spellLines: readonly (readonly [string, Problem])[] = [
  [
    "castingTime",
    problem("Give the spell's casting time on one line of at most {count} characters.", {
      count: maxSpellLine,
    }),
  ],
  [
    "range",
    problem("Give the spell's range on one line of at most {count} characters.", {
      count: maxSpellLine,
    }),
  ],
  [
    "duration",
    problem("Give the spell's duration on one line of at most {count} characters.", {
      count: maxSpellLine,
    }),
  ],
];

/** The rules a draft and its record share; `material` is "" for none. */
function spellRulesProblem(value: Json, material: string): Problem | undefined {
  if (!isInteger(value["level"], 0, 9))
    return problem("Choose the spell's level: 0 for a cantrip, up to 9.");
  if (!oneOf(spellSchoolNames, value["school"])) return problem("Choose the spell's school.");
  const classes = value["classes"];
  if (
    !Array.isArray(classes) ||
    classes.length > 20 ||
    !classes.every(validId) ||
    !distinct(classes)
  )
    return problem("List each class at most once, by its id.");
  if (typeof value["ritual"] !== "boolean" || typeof value["concentration"] !== "boolean")
    return problem("The spell is malformed.");
  for (const [field, failure] of spellLines)
    if (!validName(value[field], maxSpellLine)) return failure;
  const components = value["components"];
  if (
    !Array.isArray(components) ||
    components.length === 0 ||
    !components.every((entry) => oneOf(spellComponents, entry)) ||
    !distinct(components)
  )
    return problem("Choose the spell's components: V, S or M, each at most once.");
  if (components.includes("M") && !validName(material, maxSpellLine))
    return problem("Name the material of the material (M) component on one line.");
  if (!components.includes("M") && material !== "")
    return problem("Only a spell with a material (M) component names a material.");
  const duration = value["duration"] as string;
  if (value["concentration"] === true && !/^Concentration, up to \S/u.test(duration))
    return problem('A concentration spell\'s duration reads "Concentration, up to 1 minute".');
  if (value["concentration"] === false && duration.startsWith("Concentration"))
    return problem('Only a concentration spell\'s duration starts with "Concentration".');
  return undefined;
}

export function spellProblem(value: Spell): Problem | undefined {
  if (value.schemaVersion !== 1) return problem("Unsupported spell version.");
  if (!validId(value.id)) return problem("The id must be lowercase words joined by hyphens.");
  if (!validName(value.name))
    return problem("Give the spell a one-line name of at most 120 characters.");
  if (!validMarkdown(value.text))
    return problem("Descriptions are limited to {count} characters.", { count: maxMarkdown });
  if (
    !Number.isSafeInteger(value.updatedAt) ||
    value.updatedAt < 0 ||
    typeof value.material !== "string"
  )
    return problem("The spell is malformed.");
  return spellRulesProblem(value as unknown as Json, value.material);
}

/** Checks an untrusted value as a stored spell draft and returns it. */
export function parseSpell(value: unknown): Spell {
  const failure = exactFields(value, spellFields) ?? spellProblem(value as unknown as Spell);
  if (failure) throw new HomebrewError(failure.text, failure.params);
  return value as unknown as Spell;
}

export function newSpell(name: string, id: string, now: number): Spell {
  return {
    id,
    schemaVersion: 1,
    name,
    level: 1,
    school: "Evocation",
    classes: [],
    ritual: false,
    concentration: false,
    castingTime: "Action",
    range: "60 feet",
    components: ["V", "S"],
    material: "",
    duration: "Instantaneous",
    text: "",
    updatedAt: now,
  };
}

/** The line under a spell's name, as printed: "Level 3 Evocation (Sorcerer, Wizard)", classes by id. */
export function spellHeader(spell: Pick<Spell, "level" | "school" | "classes">): string {
  const kind =
    spell.level === 0 ? `${spell.school} Cantrip` : `Level ${spell.level} ${spell.school}`;
  const classes = [...spell.classes].sort(compare).map((id) => titleOf(id));
  return classes.length > 0 ? `${kind} (${classes.join(", ")})` : kind;
}

/**
 * The spell record the Engine reads, its text opening with the printed stat
 * block. Classes and components take a fixed order, so the order a form or a
 * file lists them in never changes the record.
 */
export function flattenSpell(spell: Spell): PublishedSpell {
  const id = idPrefix + spell.id;
  const components = spellComponents.filter((component) => spell.components.includes(component));
  const material = components.includes("M");
  // Two trailing spaces break the line without starting a paragraph.
  const block = [
    `*${spellHeader(spell)}*`,
    `**Casting Time:** ${spell.castingTime}${spell.ritual ? " or Ritual" : ""}`,
    `**Range:** ${spell.range}`,
    `**Components:** ${components.join(", ")}${material ? ` (${spell.material})` : ""}`,
    `**Duration:** ${spell.duration}`,
  ].join("  \n");
  return {
    id,
    schemaVersion: 1,
    spellId: spell.id,
    withdrawn: false,
    record: {
      kind: "spell",
      id,
      name: spell.name,
      edition: "2024",
      book: "homebrew",
      level: spell.level,
      school: spell.school,
      classes: [...spell.classes].sort(compare),
      ritual: spell.ritual,
      concentration: spell.concentration,
      castingTime: spell.castingTime,
      range: spell.range,
      components,
      ...(material ? { material: spell.material } : {}),
      duration: spell.duration,
      text: [block, spell.text.trim()].filter((part) => part !== "").join("\n\n"),
    },
  };
}

/** Checks an untrusted value as a published spell and returns it. */
export function parsePublishedSpell(value: unknown): PublishedSpell {
  const shape = exactFields(value, ["id", "schemaVersion", "spellId", "withdrawn", "record"]);
  if (shape) throw new HomebrewError(shape.text, shape.params);
  const published = value as PublishedSpell;
  const record = published.record as unknown;
  const recordShape = exactFields(
    record,
    [
      "kind",
      "id",
      "name",
      "edition",
      "book",
      "level",
      "school",
      "classes",
      "ritual",
      "concentration",
      "castingTime",
      "range",
      "components",
      "duration",
      "text",
    ],
    ["material"],
  );
  const served = record as Json;
  const material = served["material"];
  const valid =
    recordShape === undefined &&
    published.schemaVersion === 1 &&
    validId(published.spellId) &&
    published.id === idPrefix + published.spellId &&
    typeof published.withdrawn === "boolean" &&
    served["kind"] === "spell" &&
    served["id"] === published.id &&
    validName(served["name"]) &&
    served["edition"] === "2024" &&
    served["book"] === "homebrew" &&
    typeof served["text"] === "string" &&
    (material === undefined || (typeof material === "string" && material !== "")) &&
    spellRulesProblem(served, typeof material === "string" ? material : "") === undefined;
  if (!valid) throw new HomebrewError("A published spell is invalid.");
  return published;
}

// --- Species -----------------------------------------------------------------

// internal/homebrew/species.go enforces the same rules through the contracts;
// the shared fixture tests/fixtures/species.json keeps the two in step. A
// species is the Compendium's species record: size, speeds, darkvision and
// resistances are fields of their own, everything else the Engine's grants,
// and lineages the variants a player picks one of.

export const creatureTypes = [
  "Aberration",
  "Beast",
  "Celestial",
  "Construct",
  "Dragon",
  "Elemental",
  "Fey",
  "Fiend",
  "Giant",
  "Humanoid",
  "Monstrosity",
  "Ooze",
  "Plant",
  "Undead",
] as const;
export type CreatureType = (typeof creatureTypes)[number];
export const creatureSizes = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"] as const;
export type CreatureSize = (typeof creatureSizes)[number];
export const movementModes = ["fly", "swim", "climb", "burrow"] as const;
export type MovementMode = (typeof movementModes)[number];
/** Feet, or "speed" for equal to the walking speed. */
export type Movement = number | "speed";
export const maxTraits = 20;
export const maxTraitText = 2000;
export const maxLineages = 10;
export const maxLineageText = 4000;
export interface SpeciesTrait {
  readonly name: string;
  readonly text: string;
}
export interface Lineage {
  readonly id: string;
  readonly name: string;
  readonly text: string;
  /** Added to the species' grants; the Engine reads no choices or acBonus here. */
  readonly grants?: VocabularyValue;
}
export interface Species {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly name: string;
  readonly creatureType: CreatureType;
  /** One fixed size, or two or more the player picks from. */
  readonly sizes: readonly CreatureSize[];
  /** Walking speed in feet. */
  readonly speed: number;
  readonly speeds: Readonly<Partial<Record<MovementMode, Movement>>>;
  /** Feet, or 0 for none. */
  readonly darkvision: number;
  readonly resistances: readonly DamageType[];
  readonly traits: readonly SpeciesTrait[];
  readonly lineages: readonly Lineage[];
  readonly grants?: VocabularyValue;
  readonly text: string;
  readonly updatedAt: number;
}
/** One served species; withdrawn like an item when its draft is deleted. */
export interface PublishedSpecies {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly speciesId: string;
  readonly withdrawn: boolean;
  readonly record: VocabularyValue;
}
const speciesFields = [
  "id",
  "schemaVersion",
  "name",
  "creatureType",
  "sizes",
  "speed",
  "speeds",
  "darkvision",
  "resistances",
  "traits",
  "lineages",
  "text",
  "updatedAt",
] as const;
const isDistance = (value: unknown): value is number => isInteger(value, 5, 300);

/** Species grants: the Engine's vocabulary, without a choice named like its size choice. */
function speciesGrantsProblem(value: unknown, path: string): Problem | undefined {
  const failure = vocabularyProblem(grantsSchema, value, path);
  if (failure) return failure;
  const choices = (value as Json)["choices"];
  return Array.isArray(choices) &&
    choices.some((choice) => isRecord(choice) && choice["id"] === "size")
    ? problem("{path}: the choice id size is reserved for the species size choice.", { path })
    : undefined;
}
/** Lineage grants add to the species'; the Engine reads choices and acBonus only from the species. */
function lineageGrantsProblem(value: unknown, path: string): Problem | undefined {
  const failure = vocabularyProblem(grantsSchema, value, path);
  if (failure) return failure;
  return "choices" in (value as Json) || "acBonus" in (value as Json)
    ? problem("{path}: a lineage cannot offer choices or an AC bonus; give them to the species.", {
        path,
      })
    : undefined;
}
function traitProblem(value: unknown, path: string): Problem | undefined {
  const shape = exactFields(value, ["name", "text"]);
  if (shape) return problem("{path}: {problem}", { path, problem: fill(shape.text, shape.params) });
  const trait = value as Json;
  if (!validName(trait["name"]))
    return problem("{path}: give the trait a one-line name of at most 120 characters.", { path });
  return typeof trait["text"] === "string" && length(trait["text"]) <= maxTraitText
    ? undefined
    : problem("{path}: a trait's text is limited to {count} characters.", {
        path,
        count: maxTraitText,
      });
}
function speedsProblem(value: unknown): Problem | undefined {
  return isRecord(value) &&
    Object.entries(value).every(
      ([mode, movement]) =>
        oneOf(movementModes, mode) && (isDistance(movement) || movement === "speed"),
    )
    ? undefined
    : problem("Each special speed is 5 to 300 feet, or equal to the walking speed.");
}
const resistancesValid = (value: unknown): boolean =>
  Array.isArray(value) && value.every((entry) => oneOf(damageTypes, entry)) && distinct(value);
const lineageIdsDistinct = (lineages: readonly unknown[]): boolean =>
  distinct(lineages.map((lineage) => (isRecord(lineage) ? lineage["id"] : undefined)));
/** A drafted lineage has its text; a served one leaves it to the species' text. */
function lineageProblem(value: unknown, path: string, drafted = true): Problem | undefined {
  const shape = exactFields(value, drafted ? ["id", "name", "text"] : ["id", "name"], ["grants"]);
  if (shape) return problem("{path}: {problem}", { path, problem: fill(shape.text, shape.params) });
  const lineage = value as Json;
  if (!validId(lineage["id"]))
    return problem("{path}: the id must be lowercase words joined by hyphens.", { path });
  if (!validName(lineage["name"]))
    return problem("{path}: give the lineage a one-line name of at most 120 characters.", {
      path,
    });
  if (drafted && (typeof lineage["text"] !== "string" || length(lineage["text"]) > maxLineageText))
    return problem("{path}: a lineage's text is limited to {count} characters.", {
      path,
      count: maxLineageText,
    });
  return lineage["grants"] === undefined
    ? undefined
    : lineageGrantsProblem(lineage["grants"], `${path}.grants`);
}

export function speciesProblem(value: Species): Problem | undefined {
  if (value.schemaVersion !== 1) return problem("Unsupported species version.");
  if (!validId(value.id)) return problem("The id must be lowercase words joined by hyphens.");
  if (!validName(value.name))
    return problem("Give the species a one-line name of at most 120 characters.");
  if (!oneOf(creatureTypes, value.creatureType)) return problem("Choose the creature type.");
  const sizes: unknown = value.sizes;
  if (
    !Array.isArray(sizes) ||
    sizes.length === 0 ||
    !sizes.every((size) => oneOf(creatureSizes, size)) ||
    !distinct(sizes)
  )
    return problem("Choose one size, or several for the player to pick from.");
  if (!isDistance(value.speed)) return problem("The walking speed is 5 to 300 feet.");
  if (value.darkvision !== 0 && !isDistance(value.darkvision))
    return problem("Darkvision is 5 to 300 feet, or 0 for none.");
  if (!resistancesValid(value.resistances))
    return problem("List each damage resistance at most once.");
  if (!validMarkdown(value.text))
    return problem("Descriptions are limited to {count} characters.", { count: maxMarkdown });
  if (!Number.isSafeInteger(value.updatedAt) || value.updatedAt < 0)
    return problem("The species is malformed.");
  const lineages: unknown = value.lineages;
  if (Array.isArray(lineages) && !lineageIdsDistinct(lineages))
    return problem("Each lineage needs its own id.");
  return (
    speedsProblem(value.speeds) ??
    listProblem(value.traits, maxTraits, "traits", traitProblem) ??
    listProblem(lineages, maxLineages, "lineages", (entry, path) => lineageProblem(entry, path)) ??
    (value.grants === undefined ? undefined : speciesGrantsProblem(value.grants, "grants"))
  );
}

/** Checks an untrusted value as a stored species draft and returns it. */
export function parseSpecies(value: unknown): Species {
  const failure =
    exactFields(value, speciesFields, ["grants"]) ?? speciesProblem(value as unknown as Species);
  if (failure) throw new HomebrewError(failure.text, failure.params);
  return value as unknown as Species;
}

export function newSpecies(name: string, id: string, now: number): Species {
  return {
    id,
    schemaVersion: 1,
    name,
    creatureType: "Humanoid",
    sizes: ["Medium"],
    speed: 30,
    speeds: {},
    darkvision: 0,
    resistances: [],
    traits: [],
    lineages: [],
    text: "",
    updatedAt: now,
  };
}

/** A speed as printed: "30 feet", or "equal to your Speed". */
const movementWords = (movement: Movement): string =>
  movement === "speed" ? "equal to your Speed" : `${movement} feet`;
/** The record's size: one fixed size, or the sizes a player picks from, "Small or Medium". */
const speciesSize = (sizes: readonly string[]): string => sizes.join(" or ");

/**
 * The lines under a species' name, as printed: creature type, size and speed,
 * then darkvision and resistances when it has them.
 */
function speciesBlock(
  species: Pick<
    Species,
    "creatureType" | "sizes" | "speed" | "speeds" | "darkvision" | "resistances"
  >,
): string {
  const movement = movementModes
    .filter((mode) => species.speeds[mode] !== undefined)
    .map((mode) => `${mode} ${movementWords(species.speeds[mode]!)}`);
  return [
    `**Creature Type:** ${species.creatureType}`,
    `**Size:** ${speciesSize(species.sizes)}`,
    `**Speed:** ${[`${species.speed} feet`, ...movement].join(", ")}`,
    ...(species.darkvision > 0 ? [`**Darkvision:** ${species.darkvision} feet`] : []),
    ...(species.resistances.length > 0
      ? [`**Resistances:** ${species.resistances.map((type) => titleOf(type)).join(", ")}`]
      : []),
  ].join("  \n");
}

/**
 * The species record the Engine reads. Its text is the stat block, the
 * description, each trait and each lineage, as the books print them; special
 * speeds, sizes and resistances take a fixed order, so a form's order never changes
 * the record.
 */
export function flattenSpecies(species: Species): PublishedSpecies {
  const id = idPrefix + species.id;
  const speeds: Record<string, Movement> = { walk: species.speed };
  for (const mode of movementModes) {
    const movement = species.speeds[mode];
    if (movement !== undefined) speeds[mode] = movement;
  }
  const resistances = damageTypes.filter((type) => species.resistances.includes(type));
  const sizes = creatureSizes.filter((size) => species.sizes.includes(size));
  const entry = (name: string, text: string): string =>
    `**${name}.**${text.trim() === "" ? "" : ` ${text.trim()}`}`;
  const text = [
    speciesBlock({ ...species, sizes, resistances }),
    species.text.trim(),
    ...species.traits.map((trait) => entry(trait.name, trait.text)),
    ...(species.lineages.length > 0
      ? ["#### Lineages", ...species.lineages.map((lineage) => entry(lineage.name, lineage.text))]
      : []),
  ].filter((part) => part !== "");
  return {
    id,
    schemaVersion: 1,
    speciesId: species.id,
    withdrawn: false,
    record: {
      kind: "species",
      id,
      name: species.name,
      edition: "2024",
      book: "homebrew",
      creatureType: species.creatureType,
      size: speciesSize(sizes),
      ...(sizes.length > 1 ? { sizeOptions: sizes } : {}),
      speeds,
      ...(species.darkvision > 0 ? { senses: { darkvision: species.darkvision } } : {}),
      resistances,
      traits: copy(species.traits),
      ...(species.lineages.length > 0
        ? {
            lineages: species.lineages.map((lineage) => ({
              id: lineage.id,
              name: lineage.name,
              ...(lineage.grants ? { grants: copy(lineage.grants) } : {}),
            })),
          }
        : {}),
      ...(species.grants ? { grants: copy(species.grants) } : {}),
      text: text.join("\n\n"),
    },
  };
}

/** Checks an untrusted value as a published species and returns it. */
export function parsePublishedSpecies(value: unknown): PublishedSpecies {
  const shape = exactFields(value, ["id", "schemaVersion", "speciesId", "withdrawn", "record"]);
  if (shape) throw new HomebrewError(shape.text, shape.params);
  const published = value as PublishedSpecies;
  const record = published.record as unknown;
  const recordShape = exactFields(
    record,
    [
      "kind",
      "id",
      "name",
      "edition",
      "book",
      "creatureType",
      "size",
      "speeds",
      "resistances",
      "traits",
      "text",
    ],
    ["sizeOptions", "senses", "lineages", "grants"],
  );
  const served = record as Json;
  const options = served["sizeOptions"],
    speeds = served["speeds"],
    senses = served["senses"],
    lineages = served["lineages"];
  // The Engine reads size only without options: alone it is one size label.
  const sizeValid =
    options === undefined
      ? oneOf(creatureSizes, served["size"])
      : Array.isArray(options) &&
        options.length >= 2 &&
        options.every((size) => oneOf(creatureSizes, size)) &&
        distinct(options) &&
        served["size"] === speciesSize(options as string[]);
  const valid =
    recordShape === undefined &&
    published.schemaVersion === 1 &&
    validId(published.speciesId) &&
    published.id === idPrefix + published.speciesId &&
    typeof published.withdrawn === "boolean" &&
    served["kind"] === "species" &&
    served["id"] === published.id &&
    validName(served["name"]) &&
    served["edition"] === "2024" &&
    served["book"] === "homebrew" &&
    oneOf(creatureTypes, served["creatureType"]) &&
    sizeValid &&
    isRecord(speeds) &&
    isDistance(speeds["walk"]) &&
    speedsProblem(
      Object.fromEntries(Object.entries(speeds).filter(([mode]) => mode !== "walk")),
    ) === undefined &&
    (senses === undefined ||
      (exactFields(senses, ["darkvision"]) === undefined &&
        isDistance((senses as Json)["darkvision"]))) &&
    resistancesValid(served["resistances"]) &&
    listProblem(served["traits"], maxTraits, "traits", traitProblem) === undefined &&
    (lineages === undefined ||
      (Array.isArray(lineages) &&
        lineages.length > 0 &&
        lineageIdsDistinct(lineages) &&
        listProblem(lineages, maxLineages, "lineages", (entry, path) =>
          lineageProblem(entry, path, false),
        ) === undefined)) &&
    (served["grants"] === undefined ||
      speciesGrantsProblem(served["grants"], "grants") === undefined) &&
    typeof served["text"] === "string";
  if (!valid) throw new HomebrewError("A published species is invalid.");
  return published;
}

// --- Backgrounds ---------------------------------------------------------------

// internal/homebrew/background.go enforces the same rules through the
// contracts; the shared fixture tests/fixtures/backgrounds.json keeps the two in
// step. A background is the Compendium's background record: three abilities to
// raise, an origin feat, skill and tool proficiencies, and the Engine's grants.

const maxBackgroundSkills = 4;
const maxBackgroundTools = 40;
export const maxEquipmentLine = 1000;
export interface Background {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly name: string;
  /** The three abilities the player raises by +2/+1 or +1/+1/+1. */
  readonly abilityScores: readonly Ability[];
  /** A feat id, `hb.<id>` for this campaign's own, or "" for none. */
  readonly originFeat: string;
  /** Choices of the origin feat the background makes, such as `{ "spell-list": "wizard" }`. */
  readonly originFeatChoices?: Readonly<Record<string, string>>;
  readonly skillProficiencies: readonly Skill[];
  /** One tool given outright, or two or more the player picks `toolPicks` of. */
  readonly tools: readonly string[];
  readonly toolPicks: number;
  /** The printed equipment line, or "". */
  readonly equipment: string;
  readonly grants?: VocabularyValue;
  readonly text: string;
  readonly updatedAt: number;
}
/** One served background; withdrawn like an item when its draft is deleted. */
export interface PublishedBackground {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly backgroundId: string;
  readonly withdrawn: boolean;
  readonly record: VocabularyValue;
}
const backgroundFields = [
  "id",
  "schemaVersion",
  "name",
  "abilityScores",
  "originFeat",
  "skillProficiencies",
  "tools",
  "toolPicks",
  "equipment",
  "text",
  "updatedAt",
] as const;
/** A feat from the rules data, or this campaign's own as hb.<id>: the shape of a spell's id. */
const validFeatRef = (value: unknown): value is string => validSpellRef(value);
const validFeatChoiceKey = (value: string): boolean =>
  value.length <= 100 && /^[a-z0-9]+(?:[-_.][a-z0-9]+)*$/u.test(value);

function featChoicesProblem(value: unknown): Problem | undefined {
  return isRecord(value) &&
    Object.keys(value).length >= 1 &&
    Object.keys(value).length <= 10 &&
    Object.entries(value).every(
      ([key, choice]) => validFeatChoiceKey(key) && validName(choice, 100),
    )
    ? undefined
    : problem("Preset at most 10 of the feat's choices, each a choice id and its value.");
}
/** Background grants: the Engine's vocabulary, without acBonus or a choice named like the tool choice. */
function backgroundGrantsProblem(value: unknown, path: string): Problem | undefined {
  const failure = vocabularyProblem(grantsSchema, value, path);
  if (failure) return failure;
  const grants = value as Json;
  if ("acBonus" in grants)
    return problem("{path}: a background cannot give an AC bonus; only a species can.", {
      path,
    });
  const choices = grants["choices"];
  return Array.isArray(choices) &&
    choices.some((choice) => isRecord(choice) && choice["id"] === "tool")
    ? problem("{path}: the choice id tool is the background's own tool choice.", { path })
    : undefined;
}
/** Abilities, skills and tools, as a draft and its record share them. */
function backgroundRulesProblem(value: Json): Problem | undefined {
  const scores = value["abilityScores"];
  if (
    !Array.isArray(scores) ||
    scores.length !== 3 ||
    !scores.every((ability) => oneOf(abilities, ability)) ||
    !distinct(scores)
  )
    return problem("Choose three different abilities for the player to raise.");
  const skillList = value["skillProficiencies"];
  if (
    !Array.isArray(skillList) ||
    skillList.length > maxBackgroundSkills ||
    !skillList.every((skill) => oneOf(skills, skill)) ||
    !distinct(skillList)
  )
    return problem("List at most {count} different skills.", { count: maxBackgroundSkills });
  if (value["originFeatChoices"] !== undefined) {
    const failure = featChoicesProblem(value["originFeatChoices"]);
    if (failure) return failure;
    if (!validFeatRef(value["originFeat"]))
      return problem("Preset feat choices need an origin feat.");
  }
  return value["grants"] === undefined
    ? undefined
    : backgroundGrantsProblem(value["grants"], "grants");
}

export function backgroundProblem(value: Background): Problem | undefined {
  if (value.schemaVersion !== 1) return problem("Unsupported background version.");
  if (!validId(value.id)) return problem("The id must be lowercase words joined by hyphens.");
  if (!validName(value.name))
    return problem("Give the background a one-line name of at most 120 characters.");
  if (value.originFeat !== "" && !validFeatRef(value.originFeat))
    return problem("Choose the origin feat by its id.");
  const tools: unknown = value.tools;
  if (
    !Array.isArray(tools) ||
    tools.length > maxBackgroundTools ||
    !tools.every(validId) ||
    !distinct(tools)
  )
    return problem("List each tool at most once, by its id.");
  if (
    !isInteger(value.toolPicks, 1, 3) ||
    (tools.length < 2 ? value.toolPicks !== 1 : value.toolPicks >= tools.length)
  )
    return problem("The player picks fewer tools than the background lists.");
  if (value.equipment !== "" && !validName(value.equipment, maxEquipmentLine))
    return problem("Give the equipment on one line of at most {count} characters.", {
      count: maxEquipmentLine,
    });
  if (!validMarkdown(value.text))
    return problem("Descriptions are limited to {count} characters.", { count: maxMarkdown });
  if (!Number.isSafeInteger(value.updatedAt) || value.updatedAt < 0)
    return problem("The background is malformed.");
  return backgroundRulesProblem(value as unknown as Json);
}

/** Checks an untrusted value as a stored background draft and returns it. */
export function parseBackground(value: unknown): Background {
  const failure =
    exactFields(value, backgroundFields, ["originFeatChoices", "grants"]) ??
    backgroundProblem(value as unknown as Background);
  if (failure) throw new HomebrewError(failure.text, failure.params);
  return value as unknown as Background;
}

export function newBackground(name: string, id: string, now: number): Background {
  return {
    id,
    schemaVersion: 1,
    name,
    abilityScores: ["STR", "DEX", "CON"],
    originFeat: "",
    skillProficiencies: [],
    tools: [],
    toolPicks: 1,
    equipment: "",
    text: "",
    updatedAt: now,
  };
}

/** A tool id as printed: smiths-tools reads "Smith's Tools", thieves-tools "Thieves' Tools". */
export function toolWords(id: string): string {
  return titleOf(id)
    .replace(/^Thieves /u, "Thieves' ")
    .replace(/^(\S+?)s (Tools|Supplies|Utensils|Kit)$/u, "$1's $2");
}
const countWords = ["", "one", "two", "three"] as const;

/**
 * The lines under a background's name, as printed: ability scores, feat,
 * skills, tools and equipment, each when it has them.
 */
function backgroundBlock(
  background: Pick<
    Background,
    | "abilityScores"
    | "originFeat"
    | "originFeatChoices"
    | "skillProficiencies"
    | "tools"
    | "toolPicks"
    | "equipment"
  >,
): string {
  const choices = Object.values(background.originFeatChoices ?? {}).map((value) => titleOf(value));
  const tools = background.tools.map(toolWords);
  return [
    `**Ability Scores:** ${background.abilityScores.map((ability) => abilityWords[ability] ?? ability).join(", ")}`,
    ...(background.originFeat
      ? [
          `**Feat:** ${recordName(background.originFeat)}${choices.length > 0 ? ` (${choices.join(", ")})` : ""}`,
        ]
      : []),
    ...(background.skillProficiencies.length > 0
      ? [
          `**Skill Proficiencies:** ${listWords(background.skillProficiencies.map(skillName), "and")}`,
        ]
      : []),
    ...(tools.length === 1 ? [`**Tool Proficiency:** ${tools[0]}`] : []),
    ...(tools.length > 1
      ? [
          `**Tool Proficiency:** Choose ${countWords[background.toolPicks] ?? background.toolPicks} of ${listWords(tools, "or")}`,
        ]
      : []),
    ...(background.equipment ? [`**Equipment:** ${background.equipment}`] : []),
  ].join("  \n");
}

/**
 * The background record the Engine reads, its text opening with the printed
 * block. Abilities, skills and tools take a fixed order, so a form's order
 * never changes the record.
 */
export function flattenBackground(background: Background): PublishedBackground {
  const id = idPrefix + background.id;
  const ordered = {
    ...background,
    abilityScores: abilities.filter((ability) => background.abilityScores.includes(ability)),
    skillProficiencies: skills.filter((skill) => background.skillProficiencies.includes(skill)),
    tools: [...background.tools].sort(compare),
  };
  return {
    id,
    schemaVersion: 1,
    backgroundId: background.id,
    withdrawn: false,
    record: {
      kind: "background",
      id,
      name: background.name,
      edition: "2024",
      book: "homebrew",
      abilityScores: ordered.abilityScores,
      ...(background.originFeat ? { originFeat: background.originFeat } : {}),
      ...(background.originFeatChoices
        ? { originFeatChoices: copy(background.originFeatChoices) }
        : {}),
      skillProficiencies: ordered.skillProficiencies,
      ...(ordered.tools.length === 1 ? { toolProficiency: ordered.tools[0] } : {}),
      ...(ordered.tools.length > 1
        ? { toolProficiencyChoice: { count: background.toolPicks, from: ordered.tools } }
        : {}),
      ...(background.grants ? { grants: copy(background.grants) } : {}),
      text: [backgroundBlock(ordered), background.text.trim()]
        .filter((part) => part !== "")
        .join("\n\n"),
    },
  };
}

/** Checks an untrusted value as a published background and returns it. */
export function parsePublishedBackground(value: unknown): PublishedBackground {
  const shape = exactFields(value, ["id", "schemaVersion", "backgroundId", "withdrawn", "record"]);
  if (shape) throw new HomebrewError(shape.text, shape.params);
  const published = value as PublishedBackground;
  const record = published.record as unknown;
  const recordShape = exactFields(
    record,
    ["kind", "id", "name", "edition", "book", "abilityScores", "skillProficiencies", "text"],
    ["originFeat", "originFeatChoices", "toolProficiency", "toolProficiencyChoice", "grants"],
  );
  const served = record as Json;
  const tool = served["toolProficiency"],
    choice = served["toolProficiencyChoice"];
  const picked = isRecord(choice) ? choice : {},
    from = picked["from"];
  const toolsValid =
    tool === undefined
      ? choice === undefined ||
        (exactFields(choice, ["count", "from"]) === undefined &&
          Array.isArray(from) &&
          from.length >= 2 &&
          from.length <= maxBackgroundTools &&
          from.every(validId) &&
          distinct(from) &&
          isInteger(picked["count"], 1, Math.min(3, from.length - 1)))
      : validId(tool) && choice === undefined;
  const valid =
    recordShape === undefined &&
    published.schemaVersion === 1 &&
    validId(published.backgroundId) &&
    published.id === idPrefix + published.backgroundId &&
    typeof published.withdrawn === "boolean" &&
    served["kind"] === "background" &&
    served["id"] === published.id &&
    validName(served["name"]) &&
    served["edition"] === "2024" &&
    served["book"] === "homebrew" &&
    (served["originFeat"] === undefined || validFeatRef(served["originFeat"])) &&
    toolsValid &&
    typeof served["text"] === "string" &&
    backgroundRulesProblem(served) === undefined;
  if (!valid) throw new HomebrewError("A published background is invalid.");
  return published;
}

// --- Creatures ---------------------------------------------------------------

// internal/homebrew/creature.go enforces the same rules through the contracts;
// the shared fixture tests/fixtures/creatures.json keeps the two in step. A
// creature holds one or more complete stat blocks, as the SRD prints Goblins
// with a minion, a warrior and a boss, and each block publishes as the
// Compendium's monster record. Players can read what is published, so a
// creature stays a draft until the DM shows it to them.

/** A stat block's size; people come in two, as the SRD prints them. */
export const statBlockSizes = [...creatureSizes, "Medium or Small"] as const;
export type StatBlockSize = (typeof statBlockSizes)[number];
/** Experience points by challenge rating, in rating order. */
const experience = {
  "0": 10,
  "1/8": 25,
  "1/4": 50,
  "1/2": 100,
  "1": 200,
  "2": 450,
  "3": 700,
  "4": 1100,
  "5": 1800,
  "6": 2300,
  "7": 2900,
  "8": 3900,
  "9": 5000,
  "10": 5900,
  "11": 7200,
  "12": 8400,
  "13": 10000,
  "14": 11500,
  "15": 13000,
  "16": 15000,
  "17": 18000,
  "18": 20000,
  "19": 22000,
  "20": 25000,
  "21": 33000,
  "22": 41000,
  "23": 50000,
  "24": 62000,
  "25": 75000,
  "26": 90000,
  "27": 105000,
  "28": 120000,
  "29": 135000,
  "30": 155000,
} as const;
export type ChallengeRating = keyof typeof experience;
export const challengeValue = (cr: ChallengeRating): number => {
  const [whole, part] = cr.split("/");
  return part === undefined ? Number(whole) : Number(whole) / Number(part);
};
export const challengeRatings = (Object.keys(experience) as ChallengeRating[]).sort(
  (left, right) => challengeValue(left) - challengeValue(right),
);
/** The optional lines of a stat block, as printed and in that order. */
export const statBlockLines = [
  ["savingThrows", "Saving Throws"],
  ["skills", "Skills"],
  ["vulnerabilities", "Vulnerabilities"],
  ["resistances", "Resistances"],
  ["immunities", "Immunities"],
  ["gear", "Gear"],
  ["senses", "Senses"],
  ["languages", "Languages"],
] as const;
export type StatBlockLine = (typeof statBlockLines)[number][0];
export const maxStatBlockLine = 300;
export const maxStatBlocks = 20;
export type StatBlock = {
  readonly id: string;
  readonly name: string;
  readonly size: StatBlockSize;
  /** As printed after the size: "Fey (Goblinoid)". */
  readonly creatureType: string;
  readonly alignment: string;
  readonly ac: number;
  /** "10 (3d6)". */
  readonly hp: string;
  /** "30 ft., Fly 60 ft. (hover)". */
  readonly speed: string;
  readonly cr: ChallengeRating;
  readonly stats: Readonly<Record<Ability, number>>;
  /** Traits and actions, each kind under its own heading. */
  readonly text: string;
} & { readonly [Line in StatBlockLine]?: string };
export interface Creature {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly name: string;
  readonly playerVisible: boolean;
  readonly blocks: readonly StatBlock[];
  readonly updatedAt: number;
}
const movements = ["walk", "burrow", "climb", "fly", "swim"] as const;
export interface MonsterRecord {
  readonly kind: "monster";
  readonly id: string;
  readonly name: string;
  /** The creature's name, which the Compendium lists its stat blocks under. */
  readonly group?: string;
  readonly edition: "2024";
  readonly book: "homebrew";
  readonly size: StatBlockSize;
  readonly creatureType: string;
  readonly type: string;
  readonly alignment: string;
  readonly ac: number;
  readonly hp: string;
  readonly speed: string;
  readonly speeds?: Readonly<Partial<Record<(typeof movements)[number], number>>>;
  readonly stats: Readonly<Record<Ability, number>>;
  readonly cr: string;
  readonly crValue: number;
  readonly traits: readonly { readonly name: string; readonly text: string }[];
  readonly text: string;
}
/** One served creature; withdrawn without its records when hidden again or deleted. */
export interface PublishedCreature {
  readonly id: string;
  readonly schemaVersion: 1;
  readonly creatureId: string;
  readonly withdrawn: boolean;
  readonly records: readonly MonsterRecord[];
}

const blockLines = ["creatureType", "alignment", "hp", "speed"] as const;
const lineProblem = problem(
  "Give the type, alignment, hit points and speed, each on one line of at most {count} characters.",
  { count: maxStatBlockLine },
);
/** The rules a draft's block and a served record share. */
function statsProblem(value: Json): Problem | undefined {
  if (!oneOf(statBlockSizes, value["size"])) return problem("Choose a size.");
  if (!blockLines.every((field) => validName(value[field], maxStatBlockLine))) return lineProblem;
  if (!isInteger(value["ac"], 1, 40))
    return problem("The Armor Class is a whole number from 1 to 40.");
  const stats = value["stats"];
  if (
    exactFields(stats, abilities) ||
    !abilities.every((ability) => isInteger((stats as Json)[ability], 1, 30))
  )
    return problem("Each ability score is a whole number from 1 to 30.");
  return validMarkdown(value["text"])
    ? undefined
    : problem("Descriptions are limited to {count} characters.", { count: maxMarkdown });
}
function statBlockProblem(value: unknown): Problem | undefined {
  const shape = exactFields(
    value,
    ["id", "name", "size", "creatureType", "alignment", "ac", "hp", "speed", "cr", "stats", "text"],
    statBlockLines.map(([field]) => field),
  );
  if (shape) return shape;
  const block = value as Json;
  if (!validId(block["id"])) return problem("The id must be lowercase words joined by hyphens.");
  if (!validName(block["name"]))
    return problem("Give the stat block a one-line name of at most 120 characters.");
  if (!oneOf(challengeRatings, block["cr"])) return problem("Choose a challenge rating.");
  for (const [field, label] of statBlockLines)
    if (block[field] !== undefined && !validName(block[field], maxStatBlockLine))
      return problem("{field} is one line of at most {count} characters.", {
        field: label,
        count: maxStatBlockLine,
      });
  return statsProblem(block);
}
export function creatureProblem(value: Creature): Problem | undefined {
  if (value.schemaVersion !== 1) return problem("Unsupported creature version.");
  if (!validId(value.id)) return problem("The id must be lowercase words joined by hyphens.");
  if (!validName(value.name))
    return problem("Give the creature a one-line name of at most 120 characters.");
  if (
    typeof value.playerVisible !== "boolean" ||
    !Number.isSafeInteger(value.updatedAt) ||
    value.updatedAt < 0
  )
    return problem("The creature is malformed.");
  const blocks = value.blocks as unknown;
  if (!Array.isArray(blocks) || blocks.length === 0 || blocks.length > maxStatBlocks)
    return problem("A creature has 1 to {count} stat blocks.", { count: maxStatBlocks });
  for (const [index, block] of blocks.entries()) {
    const failure = statBlockProblem(block);
    if (failure) return problem("Stat block {position}: {problem}", positioned(index + 1, failure));
  }
  if (!distinct((blocks as StatBlock[]).map((block) => block.id)))
    return problem("Each stat block needs its own id.");
  return undefined;
}
/** Checks an untrusted value as a stored creature draft and returns it. */
export function parseCreature(value: unknown): Creature {
  const failure =
    exactFields(value, ["id", "schemaVersion", "name", "playerVisible", "blocks", "updatedAt"]) ??
    creatureProblem(value as unknown as Creature);
  if (failure) throw new HomebrewError(failure.text, failure.params);
  return value as unknown as Creature;
}
export function newStatBlock(name: string, id: string): StatBlock {
  return {
    id,
    name,
    size: "Medium",
    creatureType: "Humanoid",
    alignment: "Neutral",
    ac: 12,
    hp: "11 (2d8 + 2)",
    speed: "30 ft.",
    cr: "1/4",
    stats: { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 },
    senses: "Passive Perception 10",
    languages: "Common",
    text: "",
  };
}
export function newCreature(name: string, id: string, now: number): Creature {
  return {
    id,
    schemaVersion: 1,
    name,
    playerVisible: false,
    blocks: [newStatBlock(name, id)],
    updatedAt: now,
  };
}

/** A challenge rating as a stat block prints it: "1/4 (XP 50; PB +2)". */
export function printedChallenge(cr: ChallengeRating): string {
  const bonus = 2 + Math.floor(Math.max(0, challengeValue(cr) - 1) / 4);
  return `${cr} (XP ${experience[cr].toLocaleString("en-US")}; PB +${bonus})`;
}
/** The distances of a speed line, "30 ft., Fly 60 ft. (hover)", in feet. */
export function speedsOf(line: string): MonsterRecord["speeds"] {
  const speeds: Partial<Record<(typeof movements)[number], number>> = {};
  for (const part of line.split(/[,;]/u)) {
    const match = /^\s*(?:(walk|burrow|climb|fly|swim)\s+)?(\d{1,4})\s*(?:ft|feet)/iu.exec(part);
    const movement = (match?.[1]?.toLowerCase() ?? "walk") as (typeof movements)[number];
    if (match && speeds[movement] === undefined && Number(match[2]) <= 1000)
      speeds[movement] = Number(match[2]);
  }
  return Object.keys(speeds).length > 0 ? speeds : undefined;
}
/** The monster records the Compendium lists, one for each stat block. */
export function flattenCreature(creature: Creature): PublishedCreature {
  const id = idPrefix + creature.id;
  // A single block under the creature's own name needs no group, as in the SRD.
  const grouped = creature.blocks.length > 1 || creature.blocks[0]?.name !== creature.name;
  return {
    id,
    schemaVersion: 1,
    creatureId: creature.id,
    withdrawn: false,
    records: creature.blocks.map((block): MonsterRecord => {
      const speeds = speedsOf(block.speed);
      return {
        kind: "monster",
        id: `${id}.${block.id}`,
        name: block.name,
        ...(grouped ? { group: creature.name } : {}),
        edition: "2024",
        book: "homebrew",
        size: block.size,
        creatureType: block.creatureType,
        type: `${block.size} ${block.creatureType}`,
        alignment: block.alignment,
        ac: block.ac,
        hp: block.hp,
        speed: block.speed,
        ...(speeds ? { speeds } : {}),
        stats: { ...block.stats },
        cr: printedChallenge(block.cr),
        crValue: challengeValue(block.cr),
        traits: statBlockLines.flatMap(([field, name]) => {
          const text = block[field];
          return text ? [{ name, text }] : [];
        }),
        text: block.text.trim(),
      };
    }),
  };
}
/** Players read this collection, so a hidden creature leaves nothing in it but its id. */
export function withdrawnCreature(published: PublishedCreature): PublishedCreature {
  return { ...published, withdrawn: true, records: [] };
}
/** Checks an untrusted value as a published creature and returns it. */
export function parsePublishedCreature(value: unknown): PublishedCreature {
  const shape = exactFields(value, ["id", "schemaVersion", "creatureId", "withdrawn", "records"]);
  if (shape) throw new HomebrewError(shape.text, shape.params);
  const published = value as PublishedCreature;
  const records = published.records as unknown;
  const validRecord = (record: unknown): boolean => {
    if (
      exactFields(
        record,
        [
          "kind",
          "id",
          "name",
          "edition",
          "book",
          "size",
          "creatureType",
          "type",
          "alignment",
          "ac",
          "hp",
          "speed",
          "stats",
          "cr",
          "crValue",
          "traits",
          "text",
        ],
        ["group", "speeds"],
      )
    )
      return false;
    const served = record as Json;
    const traits = served["traits"];
    return (
      served["kind"] === "monster" &&
      served["edition"] === "2024" &&
      served["book"] === "homebrew" &&
      typeof served["id"] === "string" &&
      served["id"].startsWith(`${published.id}.`) &&
      validId(served["id"].slice(published.id.length + 1)) &&
      validName(served["name"]) &&
      (served["group"] === undefined || validName(served["group"])) &&
      validName(served["type"], 320) &&
      validName(served["cr"], maxStatBlockLine) &&
      typeof served["crValue"] === "number" &&
      Array.isArray(traits) &&
      traits.every(
        (trait) =>
          exactFields(trait, ["name", "text"]) === undefined &&
          validName((trait as Json)["name"]) &&
          validName((trait as Json)["text"], maxStatBlockLine),
      ) &&
      statsProblem(served) === undefined
    );
  };
  const valid =
    published.schemaVersion === 1 &&
    validId(published.creatureId) &&
    published.id === idPrefix + published.creatureId &&
    typeof published.withdrawn === "boolean" &&
    Array.isArray(records) &&
    records.length <= maxStatBlocks &&
    (records.length === 0) === published.withdrawn &&
    records.every(validRecord) &&
    distinct(records.map((record: MonsterRecord) => record.id));
  if (!valid) throw new HomebrewError("A published creature is invalid.");
  return published;
}

// --- Publishing ------------------------------------------------------------

/** Set defaults, per-item overrides and the item's own text, as one record. */
export function flatten(itemSet: ItemSet | undefined, item: Item): Published {
  const overrides = item.overrides;
  const itemType = overrides.itemType ?? itemSet?.itemType ?? noSetDefaults.itemType,
    rarity = overrides.rarity ?? itemSet?.rarity ?? noSetDefaults.rarity,
    attunement = overrides.attunement ?? itemSet?.attunement ?? noSetDefaults.attunement,
    placements = overrides.bodyPlacements ?? itemSet?.bodyPlacements ?? [],
    prefix = itemSet?.namePrefix ?? "";
  const requirement = item.attunementPrerequisites,
    weight = overrides.weightLb ?? itemSet?.weightLb;
  const by = requirement ? ` by ${requirementWords(requirement)}` : "";
  const header = `*${itemType}, ${rarity}${attunement ? ` (Requires Attunement${by})` : ""}*`;
  const curse = itemSet?.curse.trim() ?? "";
  const grants = publishedGrants(item.grants, itemSet?.condition);
  const text = [
    header,
    item.text.trim(),
    itemSet?.description.trim() ?? "",
    curse ? `**Curse.** ${curse}` : "",
  ]
    .filter((part) => part !== "")
    .join("\n\n");
  const record: ServedRecord = {
    kind: "magic-item",
    id: idPrefix + item.id,
    name: prefix ? `${prefix}: ${item.name}` : item.name,
    edition: "2024",
    book: "homebrew",
    itemType,
    rarity,
    attunement,
    tags: [
      ...new Set([
        "homebrew",
        ...(itemSet ? [itemSet.id] : []),
        ...(itemSet?.tags ?? []),
        ...item.tags,
      ]),
    ],
    text,
    // The set condition makes even a text-only item a grant source.
    characterMechanics: grants ? "complete" : item.characterMechanics,
    characterEffects: item.characterEffects.map((effect) => ({
      target: effect.target,
      ...(effect.key ? { key: effect.key } : {}),
      mode: effect.mode,
      value: effect.value,
    })),
    ...(placements.length > 0 ? { bodyPlacements: [...placements] } : {}),
    ...(grants ? { grants } : {}),
    ...(weight !== undefined ? { weightLb: weight } : {}),
    ...(requirement
      ? {
          attunementPrerequisites: JSON.parse(JSON.stringify(requirement)) as AttunementRequirement,
        }
      : {}),
    ...(item.container ? { container: { ...item.container } } : {}),
    ...(item.baseItem ? { baseItem: JSON.parse(JSON.stringify(item.baseItem)) as BaseItem } : {}),
    ...(item.spellcastingFocus
      ? {
          spellcastingFocus: JSON.parse(
            JSON.stringify(item.spellcastingFocus),
          ) as SpellcastingFocus,
        }
      : {}),
  };
  return {
    id: record.id,
    schemaVersion: 1,
    itemId: item.id,
    setId: item.setId,
    setName: itemSet?.name ?? "",
    playerVisible: item.playerVisible && (itemSet ? itemSet.playerVisible : true),
    retired: item.retired,
    withdrawn: false,
    record,
  };
}

/** The item's grants plus its set condition, in record field order. */
function publishedGrants(
  grants: Grants | undefined,
  condition: GrantedCondition | undefined,
): Grants | undefined {
  const source: Record<string, unknown> = {
    ...(grants ? (JSON.parse(JSON.stringify(grants)) as Grants) : {}),
    ...(condition
      ? { conditions: [{ id: condition.id, name: condition.name, summary: condition.summary }] }
      : {}),
  };
  const fields = grantFields.filter((field) => source[field] !== undefined);
  return fields.length > 0
    ? (Object.fromEntries(fields.map((field) => [field, source[field]])) as Grants)
    : undefined;
}

export interface Stored<T> {
  readonly value: T;
  readonly revision: number;
}
interface PublishChange {
  readonly id: string;
  readonly name: string;
  readonly operation: "add" | "update" | "withdraw";
}
export type CollectionMutation =
  | {
      readonly operation: "put";
      readonly kind: "collection";
      readonly dataId: string;
      readonly key: string;
      readonly expectedRevision: number;
      readonly value: unknown;
    }
  | {
      readonly operation: "delete";
      readonly kind: "collection";
      readonly dataId: string;
      readonly key: string;
      readonly expectedRevision: number;
    };
/**
 * A guarded put for each draft `change` alters, stamped `now`; an unchanged
 * draft writes nothing. Several drafts then change in one transaction.
 */
export function draftPuts<T extends { readonly id: string; readonly updatedAt: number }>(
  collection: string,
  drafts: readonly Stored<T>[],
  change: (draft: T) => T,
  now: number,
): CollectionMutation[] {
  return drafts.flatMap((stored): CollectionMutation[] => {
    const next = change(stored.value);
    if (canonical(next) === canonical(stored.value)) return [];
    return [
      {
        operation: "put",
        kind: "collection",
        dataId: collection,
        key: stored.value.id,
        expectedRevision: stored.revision,
        value: { ...next, updatedAt: now },
      },
    ];
  });
}
/** A guarded delete for each draft. */
export function draftDeletes(
  collection: string,
  drafts: readonly Stored<{ readonly id: string }>[],
): CollectionMutation[] {
  return drafts.map((stored) => ({
    operation: "delete",
    kind: "collection",
    dataId: collection,
    key: stored.value.id,
    expectedRevision: stored.revision,
  }));
}

export interface PublishPlan {
  /** `itemId` names the draft: an item, a subclass, a feat, a spell, a species, a background or a creature. */
  readonly problems: readonly { readonly itemId: string; readonly problem: Problem }[];
  readonly changes: readonly PublishChange[];
  readonly mutations: readonly CollectionMutation[];
  readonly recordCount: number;
}

/**
 * The guarded writes that make the published records match the drafts. The
 * metadata revision moves with every publish, which is the Engine's signal
 * that rules data changed; an unchanged publish writes nothing.
 */
export function planPublish(
  sets: readonly ItemSet[],
  items: readonly Item[],
  published: ReadonlyMap<string, Stored<Published>>,
  meta: Stored<PublishMeta> | undefined,
  now: number,
  subclasses: readonly Subclass[] = [],
  publishedSubclasses: ReadonlyMap<string, Stored<PublishedSubclass>> = new Map(),
  feats: readonly Feat[] = [],
  publishedFeats: ReadonlyMap<string, Stored<PublishedFeat>> = new Map(),
  spells: readonly Spell[] = [],
  publishedSpells: ReadonlyMap<string, Stored<PublishedSpell>> = new Map(),
  species: readonly Species[] = [],
  publishedSpecies: ReadonlyMap<string, Stored<PublishedSpecies>> = new Map(),
  backgrounds: readonly Background[] = [],
  publishedBackgrounds: ReadonlyMap<string, Stored<PublishedBackground>> = new Map(),
  creatures: readonly Creature[] = [],
  publishedCreatures: ReadonlyMap<string, Stored<PublishedCreature>> = new Map(),
): PublishPlan {
  const bySet = new Map(sets.map((entry) => [entry.id, entry]));
  const problems: { itemId: string; problem: Problem }[] = [];
  const desired = new Map<string, Published>();
  for (const itemSet of sets) {
    const failure = setProblem(itemSet);
    if (failure)
      for (const item of items.filter((entry) => entry.setId === itemSet.id))
        problems.push({ itemId: item.id, problem: failure });
  }
  for (const item of items) {
    const failure =
      itemProblem(item) ??
      (item.setId !== "" && !bySet.has(item.setId)
        ? problem("Its set {setId} no longer exists.", { setId: item.setId })
        : undefined);
    if (failure) {
      problems.push({ itemId: item.id, problem: failure });
      continue;
    }
    const published = flatten(bySet.get(item.setId), item);
    const crossing = recordProblem(published.record);
    if (crossing) problems.push({ itemId: item.id, problem: crossing });
    else desired.set(idPrefix + item.id, published);
  }
  const changes: PublishChange[] = [],
    mutations: CollectionMutation[] = [];
  const put = (key: string, value: unknown, expectedRevision: number): void => {
    mutations.push({
      operation: "put",
      kind: "collection",
      dataId: collections.published,
      key,
      expectedRevision,
      value,
    });
  };
  for (const [id, record] of [...desired].sort(([left], [right]) => compare(left, right))) {
    const current = published.get(id);
    if (current && canonical(current.value) === canonical(record)) continue;
    put(id, record, current?.revision ?? 0);
    changes.push({
      id,
      name: record.record.name,
      operation: current && !current.value.withdrawn ? "update" : "add",
    });
  }
  for (const [id, current] of [...published].sort(([left], [right]) => compare(left, right))) {
    if (desired.has(id) || current.value.withdrawn) continue;
    put(id, { ...current.value, withdrawn: true }, current.revision);
    changes.push({ id, name: current.value.record.name, operation: "withdraw" });
  }
  /** Puts and withdrawals for one kind of draft; returns how many records it serves. */
  const planKind = <D extends { readonly id: string }, P extends { readonly withdrawn: boolean }>(
    drafts: readonly D[],
    current: ReadonlyMap<string, Stored<P>>,
    collection: string,
    check: (draft: D) => Problem | undefined,
    publish: (draft: D) => P,
    nameOf: (published: P) => string,
    /** The served form of a deleted or hidden draft. */
    withdraw: (published: P) => P = (value) => ({ ...value, withdrawn: true }),
  ): Map<string, P> => {
    const wanted = new Map<string, P>();
    for (const draft of drafts) {
      const failure = check(draft);
      if (failure) problems.push({ itemId: draft.id, problem: failure });
      else wanted.set(idPrefix + draft.id, publish(draft));
    }
    const putRecord = (key: string, value: unknown, expectedRevision: number): void => {
      mutations.push({
        operation: "put",
        kind: "collection",
        dataId: collection,
        key,
        expectedRevision,
        value,
      });
    };
    for (const [id, value] of [...wanted].sort(([left], [right]) => compare(left, right))) {
      const stored = current.get(id);
      if (stored && canonical(stored.value) === canonical(value)) continue;
      putRecord(id, value, stored?.revision ?? 0);
      changes.push({
        id,
        name: nameOf(value),
        operation: stored && !stored.value.withdrawn ? "update" : "add",
      });
    }
    for (const [id, stored] of [...current].sort(([left], [right]) => compare(left, right))) {
      if (wanted.has(id) || stored.value.withdrawn) continue;
      putRecord(id, withdraw(stored.value), stored.revision);
      changes.push({ id, name: nameOf(stored.value), operation: "withdraw" });
    }
    return wanted;
  };
  const planRecords = <
    D extends { readonly id: string },
    P extends { readonly withdrawn: boolean; readonly record: { readonly name?: unknown } },
  >(
    drafts: readonly D[],
    current: ReadonlyMap<string, Stored<P>>,
    collection: string,
    check: (draft: D) => Problem | undefined,
    publish: (draft: D) => P,
  ): number =>
    planKind(drafts, current, collection, check, publish, (value) => String(value.record.name))
      .size;
  const recordsIn = (
    wanted: ReadonlyMap<string, { readonly records: readonly unknown[] }>,
  ): number => [...wanted.values()].reduce((total, value) => total + value.records.length, 0);
  const recordCount =
    desired.size +
    recordsIn(
      planKind(
        subclasses,
        publishedSubclasses,
        collections.publishedSubclasses,
        subclassProblem,
        flattenSubclass,
        (value) => {
          const name = value.records[0]?.["name"];
          return typeof name === "string" ? name : value.id;
        },
      ),
    ) +
    planRecords(feats, publishedFeats, collections.publishedFeats, featProblem, flattenFeat) +
    planRecords(spells, publishedSpells, collections.publishedSpells, spellProblem, flattenSpell) +
    planRecords(
      species,
      publishedSpecies,
      collections.publishedSpecies,
      speciesProblem,
      flattenSpecies,
    ) +
    planRecords(
      backgrounds,
      publishedBackgrounds,
      collections.publishedBackgrounds,
      backgroundProblem,
      flattenBackground,
    ) +
    recordsIn(
      planKind(
        // A creature reaches the rules data only while players may see it.
        creatures.filter((creature) => creature.playerVisible),
        publishedCreatures,
        collections.publishedCreatures,
        creatureProblem,
        flattenCreature,
        (value) => value.records[0]?.group ?? value.records[0]?.name ?? value.id,
        withdrawnCreature,
      ),
    );
  if (mutations.length > 0)
    mutations.push({
      operation: "put",
      kind: "collection",
      dataId: collections.meta,
      key: metaKey,
      expectedRevision: meta?.revision ?? 0,
      value: {
        schemaVersion: 1,
        revision: (meta?.value.revision ?? 0) + 1,
        publishedAt: now,
        recordCount,
      } satisfies PublishMeta,
    });
  return { problems, changes, mutations, recordCount };
}

// --- Imports ---------------------------------------------------------------

export interface ImportSummary {
  readonly creates: number;
  readonly updates: number;
  readonly skips: number;
  readonly deletes: number;
}
export interface ImportChange {
  readonly collection: string;
  readonly id: string;
  readonly operation: "create" | "update" | "delete";
  readonly label: string;
}
export interface ImportPlan {
  readonly mode: "merge" | "replace";
  readonly summary: ImportSummary;
  readonly changes: readonly ImportChange[];
  readonly mutations: readonly CollectionMutation[];
}
const setDefaults: Record<string, unknown> = {
  description: "",
  curse: "",
  attunement: false,
  bodyPlacements: [],
  tags: [],
  namePrefix: "",
  playerVisible: false,
};
const itemDefaults: Record<string, unknown> = {
  setId: "",
  text: "",
  overrides: {},
  tags: [],
  characterEffects: [],
  playerVisible: false,
  retired: false,
};
const featDefaults: Record<string, unknown> = {
  prerequisites: {},
  repeatable: false,
  text: "",
  excerpt: "",
};
const spellDefaults: Record<string, unknown> = {
  classes: [],
  ritual: false,
  concentration: false,
  material: "",
  text: "",
};
const speciesDefaults: Record<string, unknown> = {
  creatureType: "Humanoid",
  sizes: ["Medium"],
  speed: 30,
  speeds: {},
  darkvision: 0,
  resistances: [],
  traits: [],
  lineages: [],
  text: "",
};
const backgroundDefaults: Record<string, unknown> = {
  originFeat: "",
  skillProficiencies: [],
  tools: [],
  toolPicks: 1,
  equipment: "",
  text: "",
};
const creatureDefaults: Record<string, unknown> = { playerVisible: false };
const subclassDefaults: Record<string, unknown> = {
  text: "",
  excerpt: "",
  spells: [],
  classResources: [],
  tableColumns: [],
  features: [],
};
type DraftKind =
  "set" | "item" | "subclass" | "feat" | "spell" | "species" | "background" | "creature";
/** Optional objects `{}` clears in an import; a cleared field takes its partner. */
const clearable: Readonly<Record<DraftKind, readonly string[]>> = {
  set: ["condition"],
  item: ["grants", "attunementPrerequisites", "container", "baseItem", "spellcastingFocus"],
  subclass: ["grants", "spellcasting"],
  feat: ["grants"],
  spell: [],
  species: ["grants"],
  background: ["grants", "originFeatChoices"],
  creature: [],
};
const partners: Readonly<Record<string, string>> = { spellcasting: "progression" };

/**
 * The import the worker would make, checked locally so the DM sees exactly
 * which entry is wrong. A field an entry omits keeps its stored value, or
 * takes its default for a new draft.
 */
export function planImport(
  document: unknown,
  storedSets: ReadonlyMap<string, Stored<unknown>>,
  storedItems: ReadonlyMap<string, Stored<unknown>>,
  now: number,
  storedSubclasses: ReadonlyMap<string, Stored<unknown>> = new Map(),
  storedFeats: ReadonlyMap<string, Stored<unknown>> = new Map(),
  storedSpells: ReadonlyMap<string, Stored<unknown>> = new Map(),
  storedSpecies: ReadonlyMap<string, Stored<unknown>> = new Map(),
  storedBackgrounds: ReadonlyMap<string, Stored<unknown>> = new Map(),
  storedCreatures: ReadonlyMap<string, Stored<unknown>> = new Map(),
): ImportPlan {
  const unknownField = exactFields(
    document,
    ["format", "schemaVersion", "sets", "items"],
    ["generatedAt", "mode", "subclasses", "feats", "spells", "species", "backgrounds", "creatures"],
  );
  if (unknownField)
    throw new HomebrewError("The document is invalid: {problem}", {
      problem: fill(unknownField.text, unknownField.params),
    });
  const source = document as Record<string, unknown>;
  if (source["format"] !== importFormat || source["schemaVersion"] !== 1)
    throw new HomebrewError('The format must be "{format}" with schemaVersion 1.', {
      format: importFormat,
    });
  const mode = source["mode"] ?? "merge";
  if (mode !== "merge" && mode !== "replace")
    throw new HomebrewError("The mode must be merge or replace.");
  const incomingSets = source["sets"],
    incomingItems = source["items"],
    incomingSubclasses = source["subclasses"] ?? [],
    incomingFeats = source["feats"] ?? [],
    incomingSpells = source["spells"] ?? [],
    incomingSpecies = source["species"] ?? [],
    incomingBackgrounds = source["backgrounds"] ?? [],
    incomingCreatures = source["creatures"] ?? [];
  if (
    !Array.isArray(incomingSets) ||
    !Array.isArray(incomingItems) ||
    !Array.isArray(incomingSubclasses) ||
    !Array.isArray(incomingFeats) ||
    !Array.isArray(incomingSpells) ||
    !Array.isArray(incomingSpecies) ||
    !Array.isArray(incomingBackgrounds) ||
    !Array.isArray(incomingCreatures)
  )
    throw new HomebrewError("The document needs sets and items lists.");
  if (
    incomingSets.length +
      incomingItems.length +
      incomingSubclasses.length +
      incomingFeats.length +
      incomingSpells.length +
      incomingSpecies.length +
      incomingBackgrounds.length +
      incomingCreatures.length >
    2000
  )
    throw new HomebrewError("An import holds at most 2000 entries.");
  let creates = 0,
    updates = 0,
    skips = 0,
    deletes = 0;
  const changes: ImportChange[] = [],
    mutations: CollectionMutation[] = [],
    seen = new Set<string>();
  const add = (
    collection: string,
    id: string,
    label: string,
    value: unknown,
    existing: Stored<unknown> | undefined,
  ): void => {
    if (existing && equivalent(existing.value, value)) {
      skips++;
      return;
    }
    if (existing) updates++;
    else creates++;
    mutations.push({
      operation: "put",
      kind: "collection",
      dataId: collection,
      key: id,
      expectedRevision: existing?.revision ?? 0,
      value,
    });
    changes.push({ collection, id, operation: existing ? "update" : "create", label });
  };
  const finalSets = new Set(mode === "merge" ? storedSets.keys() : []);
  for (const [index, raw] of incomingSets.entries()) {
    const at = `sets[${index}]`;
    const existing = storedSets.get(entryId(raw));
    const value = guarded(at, () => parseSet(normalize(raw, existing, setDefaults, "set", now)));
    if (seen.has(`set:${value.id}`))
      throw new HomebrewError("{at}: set {id} appears twice.", { at, id: value.id });
    seen.add(`set:${value.id}`);
    finalSets.add(value.id);
    add(collections.sets, value.id, value.name, value, existing);
  }
  const finalItems = new Map<string, Item>();
  if (mode === "merge")
    for (const [id, stored] of storedItems)
      finalItems.set(
        id,
        guarded(`stored item ${id}`, () => parseItem(stored.value)),
      );
  for (const [index, raw] of incomingItems.entries()) {
    const at = `items[${index}]`;
    const existing = storedItems.get(entryId(raw));
    const value = guarded(at, () => parseItem(normalize(raw, existing, itemDefaults, "item", now)));
    if (seen.has(`item:${value.id}`))
      throw new HomebrewError("{at}: item {id} appears twice.", { at, id: value.id });
    seen.add(`item:${value.id}`);
    finalItems.set(value.id, value);
    add(collections.items, value.id, value.name, value, existing);
  }
  for (const id of [...finalItems.keys()].sort(compare)) {
    const item = finalItems.get(id)!;
    if (item.setId !== "" && !finalSets.has(item.setId))
      throw new HomebrewError(
        "Item {id} belongs to set {setId}, which the import neither contains nor keeps.",
        { id, setId: item.setId },
      );
  }
  for (const [index, raw] of incomingSubclasses.entries()) {
    const at = `subclasses[${index}]`;
    const existing = storedSubclasses.get(entryId(raw));
    const value = guarded(at, () =>
      parseSubclass(normalize(raw, existing, subclassDefaults, "subclass", now)),
    );
    if (seen.has(`subclass:${value.id}`))
      throw new HomebrewError("{at}: subclass {id} appears twice.", { at, id: value.id });
    seen.add(`subclass:${value.id}`);
    add(collections.subclasses, value.id, value.name, value, existing);
  }
  for (const [index, raw] of incomingFeats.entries()) {
    const at = `feats[${index}]`;
    const existing = storedFeats.get(entryId(raw));
    const value = guarded(at, () => parseFeat(normalize(raw, existing, featDefaults, "feat", now)));
    if (seen.has(`feat:${value.id}`))
      throw new HomebrewError("{at}: feat {id} appears twice.", { at, id: value.id });
    seen.add(`feat:${value.id}`);
    add(collections.feats, value.id, value.name, value, existing);
  }
  for (const [index, raw] of incomingSpells.entries()) {
    const at = `spells[${index}]`;
    const existing = storedSpells.get(entryId(raw));
    const value = guarded(at, () =>
      parseSpell(normalize(raw, existing, spellDefaults, "spell", now)),
    );
    if (seen.has(`spell:${value.id}`))
      throw new HomebrewError("{at}: spell {id} appears twice.", { at, id: value.id });
    seen.add(`spell:${value.id}`);
    add(collections.spells, value.id, value.name, value, existing);
  }
  for (const [index, raw] of incomingSpecies.entries()) {
    const at = `species[${index}]`;
    const existing = storedSpecies.get(entryId(raw));
    const value = guarded(at, () =>
      parseSpecies(normalize(raw, existing, speciesDefaults, "species", now)),
    );
    if (seen.has(`species:${value.id}`))
      throw new HomebrewError("{at}: species {id} appears twice.", { at, id: value.id });
    seen.add(`species:${value.id}`);
    add(collections.species, value.id, value.name, value, existing);
  }
  for (const [index, raw] of incomingBackgrounds.entries()) {
    const at = `backgrounds[${index}]`;
    const existing = storedBackgrounds.get(entryId(raw));
    const value = guarded(at, () =>
      parseBackground(normalize(raw, existing, backgroundDefaults, "background", now)),
    );
    if (seen.has(`background:${value.id}`))
      throw new HomebrewError("{at}: background {id} appears twice.", { at, id: value.id });
    seen.add(`background:${value.id}`);
    add(collections.backgrounds, value.id, value.name, value, existing);
  }
  for (const [index, raw] of incomingCreatures.entries()) {
    const at = `creatures[${index}]`;
    const existing = storedCreatures.get(entryId(raw));
    const value = guarded(at, () =>
      parseCreature(normalize(raw, existing, creatureDefaults, "creature", now)),
    );
    if (seen.has(`creature:${value.id}`))
      throw new HomebrewError("{at}: creature {id} appears twice.", { at, id: value.id });
    seen.add(`creature:${value.id}`);
    add(collections.creatures, value.id, value.name, value, existing);
  }
  if (mode === "replace")
    for (const [collection, stored, prefix] of [
      [collections.sets, storedSets, "set:"],
      [collections.items, storedItems, "item:"],
      [collections.subclasses, storedSubclasses, "subclass:"],
      [collections.feats, storedFeats, "feat:"],
      [collections.spells, storedSpells, "spell:"],
      [collections.species, storedSpecies, "species:"],
      [collections.backgrounds, storedBackgrounds, "background:"],
      [collections.creatures, storedCreatures, "creature:"],
    ] as const)
      for (const id of [...stored.keys()].sort(compare)) {
        if (seen.has(prefix + id)) continue;
        const current = stored.get(id)!,
          name =
            isRecord(current.value) && typeof current.value["name"] === "string"
              ? current.value["name"]
              : id;
        mutations.push({
          operation: "delete",
          kind: "collection",
          dataId: collection,
          key: id,
          expectedRevision: current.revision,
        });
        changes.push({ collection, id, operation: "delete", label: name || id });
        deletes++;
      }
  if (mutations.length > 256)
    throw new HomebrewError(
      "The import changes {count} drafts; split it into files of at most 256 changes.",
      {
        count: mutations.length,
      },
    );
  // Sets, their items, subclasses, feats, spells, species, backgrounds, then creatures; each by id.
  const order: readonly string[] = [
    collections.sets,
    collections.items,
    collections.subclasses,
    collections.feats,
    collections.spells,
    collections.species,
    collections.backgrounds,
    collections.creatures,
  ];
  const rank = (change: ImportChange): number => order.indexOf(change.collection);
  changes.sort((left, right) => rank(left) - rank(right) || compare(left.id, right.id));
  return { mode, summary: { creates, updates, skips, deletes }, changes, mutations };
}

function guarded<T>(at: string, read: () => T): T {
  try {
    return read();
  } catch (error) {
    if (error instanceof HomebrewError)
      throw new HomebrewError("{at}: {problem}", { at, problem: error.message });
    throw error;
  }
}
function entryId(raw: unknown): string {
  return isRecord(raw) && typeof raw["id"] === "string" ? raw["id"] : "";
}
function normalize(
  raw: unknown,
  existing: Stored<unknown> | undefined,
  defaults: Record<string, unknown>,
  kind: DraftKind,
  now: number,
): Record<string, unknown> {
  if (!isRecord(raw)) throw new HomebrewError("The entry must be an object.");
  if (raw["schemaVersion"] !== undefined && raw["schemaVersion"] !== 1)
    throw new HomebrewError("schemaVersion must be 1.");
  const base = existing && isRecord(existing.value) ? existing.value : defaults;
  const fields: Record<string, unknown> = { ...base, ...raw };
  // An empty object clears an optional field, as [] clears a list.
  for (const optional of clearable[kind]) {
    const cleared = raw[optional];
    if (isRecord(cleared) && Object.keys(cleared).length === 0) {
      delete fields[optional];
      const partner = partners[optional];
      if (partner) delete fields[partner];
    }
  }
  if (kind === "item" && raw["characterMechanics"] === undefined)
    fields["characterMechanics"] = mechanicsOf(
      Array.isArray(fields["characterEffects"]) ? fields["characterEffects"] : [],
      fields["grants"],
      fields["baseItem"],
      fields["spellcastingFocus"],
    );
  fields["schemaVersion"] = 1;
  fields["updatedAt"] = now;
  return fields;
}

// --- Export ----------------------------------------------------------------

export function exportDocument(
  sets: readonly ItemSet[],
  items: readonly Item[],
  now: number,
  subclasses: readonly Subclass[] = [],
  feats: readonly Feat[] = [],
  spells: readonly Spell[] = [],
  species: readonly Species[] = [],
  backgrounds: readonly Background[] = [],
  creatures: readonly Creature[] = [],
): unknown {
  return {
    format: importFormat,
    schemaVersion: 1,
    generatedAt: now,
    mode: "merge",
    sets: [...sets].sort((left, right) => compare(left.id, right.id)),
    items: [...items].sort((left, right) => compare(left.id, right.id)),
    subclasses: [...subclasses].sort((left, right) => compare(left.id, right.id)),
    feats: [...feats].sort((left, right) => compare(left.id, right.id)),
    spells: [...spells].sort((left, right) => compare(left.id, right.id)),
    species: [...species].sort((left, right) => compare(left.id, right.id)),
    backgrounds: [...backgrounds].sort((left, right) => compare(left.id, right.id)),
    creatures: [...creatures].sort((left, right) => compare(left.id, right.id)),
  };
}

// --- Helpers ---------------------------------------------------------------

export function compare(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
/** JSON with sorted keys, so stored and planned values compare by content. */
export function canonical(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}
function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (!isRecord(value)) return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort(compare)
      .map((key) => [key, sortKeys(value[key])]),
  );
}
function equivalent(left: unknown, right: unknown): boolean {
  if (!isRecord(left) || !isRecord(right)) return false;
  const a = { ...left, updatedAt: 0 },
    b = { ...right, updatedAt: 0 };
  return canonical(a) === canonical(b);
}
