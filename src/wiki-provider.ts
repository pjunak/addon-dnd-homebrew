import { classLevels } from "./carrying.js";
import type { Translator } from "./catalogs.js";
import type { WikiPreview } from "./codex/browser-sdk.js";
import { describeEffects } from "./effects.js";
import { describeFocus } from "./focus.js";
import { fold, plainText, revealed, served } from "./gallery-model.js";
import { describeGrants } from "./grants.js";
import { describeGear } from "./magic-gear.js";
import {
  abilities,
  flattenCreature,
  idPrefix,
  isRecord,
  type Creature,
  type MonsterRecord,
  type Published,
  type Rarity,
} from "./model.js";
import { abilityModifier } from "./creature-editor.js";
import type { HomebrewRepository, PublishedState } from "./repository.js";

/** Stored homebrew shared by every wiki request until the data changes. */
export class Cached<T> {
  readonly #load: () => Promise<T>;
  #pending: Promise<T> | undefined;
  constructor(load: () => Promise<T>) {
    this.#load = load;
  }
  get(): Promise<T> {
    this.#pending ??= this.#load().catch((error: unknown) => {
      this.#pending = undefined;
      throw error;
    });
    return this.#pending;
  }
  invalidate(): void {
    this.#pending = undefined;
  }
}
export class PublishedCache extends Cached<PublishedState> {
  constructor(repository: Pick<HomebrewRepository, "published">, signal: AbortSignal) {
    super(() => repository.published(signal));
  }
}

interface Match {
  readonly index: number;
  readonly label: string;
  readonly description: string;
  /** Search only: the exact reference, so a writer links other words to this item. */
  readonly hint?: string;
  readonly target: {
    readonly route: string;
    readonly query: readonly (readonly [string, string])[];
  };
}
const target = (record: Published): Match["target"] => ({
  route: "gallery.route",
  query: [["id", record.id]],
});

/**
 * Resolves `magic-item:hb.*` hints from character sheets and wiki links. An
 * exact id resolves while the record is served, revealed or not, because the
 * sheet asking already holds it; label lookups and search see revealed items
 * only. Anything else is left to other providers, such as the compendium.
 */
export async function provideReferences(
  cache: Pick<PublishedCache, "get">,
  raw: unknown,
  signal: AbortSignal,
  t: () => Translator,
): Promise<unknown> {
  return answer(raw, signal, async () => {
    const state = await cache.get();
    const visible = revealed(state);
    return {
      find: (label, hint) => resolve(state, visible, label, hint),
      preview: (record) => itemPreview(record, t()),
      describe: (record) => plainText(record.record.text, 500),
      search: (needle) => visible.filter((record) => fold(record.record.name).includes(needle)),
      match: (record) => ({
        label: record.record.name,
        description: [record.setName, record.record.rarity].filter(Boolean).join(" · "),
        hint: `magic-item:${record.id}`,
      }),
      target,
    };
  });
}

/** What one provider answers with: how it finds, searches and shows its records. */
interface Source<R> {
  readonly find: (label: string, hint: string) => R | undefined;
  readonly search: (needle: string) => readonly R[];
  readonly preview: (record: R) => WikiPreview;
  readonly describe: (record: R) => string;
  readonly match: (record: R) => Pick<Match, "label" | "description" | "hint">;
  readonly target: (record: R) => Match["target"];
}
/** One wiki-links.v1 request against a source, loaded only when it is needed. */
async function answer<R>(
  raw: unknown,
  signal: AbortSignal,
  load: () => Promise<Source<R>>,
): Promise<unknown> {
  signal.throwIfAborted();
  if (!isRecord(raw) || raw["contractVersion"] !== "wiki-links.v1")
    throw new TypeError("Invalid wiki request");
  if (raw["operation"] === "preview") {
    const reference = raw["reference"];
    if (!validReference(reference)) throw new TypeError("Invalid reference");
    const source = await load();
    signal.throwIfAborted();
    const record = source.find(reference.label, reference.hint);
    return {
      contractVersion: "wiki-links.v1",
      ...(record ? { preview: source.preview(record) } : {}),
    };
  }
  if (raw["operation"] === "search") {
    const query = raw["query"],
      limit = raw["limit"];
    if (
      typeof query !== "string" ||
      query.length > 200 ||
      typeof limit !== "number" ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 20
    )
      throw new TypeError("Invalid reference search");
    const needle = fold(query.trim());
    if (!needle) return { contractVersion: "wiki-links.v1", matches: [] };
    const source = await load();
    signal.throwIfAborted();
    return {
      contractVersion: "wiki-links.v1",
      matches: source
        .search(needle)
        .slice(0, limit)
        .map((record, index): Match => ({
          index,
          ...source.match(record),
          target: source.target(record),
        })),
    };
  }
  const references = raw["references"];
  if (raw["operation"] !== "resolve" || !Array.isArray(references) || references.length > 100)
    throw new TypeError("Invalid reference batch");
  for (const reference of references)
    if (!validReference(reference)) throw new TypeError("Invalid reference");
  if (references.length === 0) return { contractVersion: "wiki-links.v1", matches: [] };
  const source = await load();
  signal.throwIfAborted();
  return {
    contractVersion: "wiki-links.v1",
    matches: (references as { label: string; hint: string }[]).flatMap(
      (reference, index): Match[] => {
        const record = source.find(reference.label, reference.hint);
        return record
          ? [
              {
                index,
                label: source.match(record).label,
                description: source.describe(record),
                target: source.target(record),
              },
            ]
          : [];
      },
    ),
  };
}

interface HiddenCreature {
  readonly creature: Creature;
  readonly record: MonsterRecord;
}
/**
 * Answers the DM's links to stat blocks players cannot see yet, by their
 * exact `monster:hb.*` id; players have no such provider, so for them the
 * reference is not there. Once published, the Compendium answers the same
 * link for everyone, so this leaves it alone.
 */
export async function provideHiddenCreatures(
  drafts: Pick<Cached<readonly Creature[]>, "get">,
  published: Pick<PublishedCache, "get">,
  raw: unknown,
  signal: AbortSignal,
  t: () => Translator,
): Promise<unknown> {
  return answer(raw, signal, async (): Promise<Source<HiddenCreature>> => {
    const [creatures, state] = await Promise.all([drafts.get(), published.get()]);
    const live = new Set(
      [...state.creatures.values()].flatMap(({ value }) => value.records.map(({ id }) => id)),
    );
    const hidden = creatures.flatMap((creature) =>
      flattenCreature(creature)
        .records.filter((record) => !live.has(record.id))
        .map((record): HiddenCreature => ({ creature, record })),
    );
    return {
      find: (_label, hint) => hidden.find(({ record }) => hint.trim() === `monster:${record.id}`),
      search: (needle) => hidden.filter(({ record }) => fold(record.name).includes(needle)),
      preview: ({ record }) => creaturePreview(record, t()),
      describe: ({ record }) => `${record.type}, ${record.alignment}`,
      match: ({ record }) => ({
        label: record.name,
        description: [t()("Hidden"), record.type].join(" · "),
        hint: `monster:${record.id}`,
      }),
      target: ({ creature }) => ({ route: "homebrew.route", query: [["creature", creature.id]] }),
    };
  });
}
/** The stat block as the Compendium's own card shows it, marked as hidden. */
function creaturePreview(record: MonsterRecord, t: Translator): WikiPreview {
  // "21 (6d6)" and "1 (XP 200; PB +2)" show the bracket as a note.
  const split = (label: string, value: string) => {
    const match = /^(\S+)\s+\((.*)\)$/u.exec(value);
    return {
      label: line(label, 60),
      value: line(match?.[1] ?? value, 1_000),
      ...(match?.[2] ? { note: line(match[2], 120) } : {}),
    };
  };
  const { body, cut } = paragraphs(record.text, 8_000);
  return {
    title: line(record.name, 200),
    kind: line(t("Creature"), 80),
    subtitle: line(`${record.type}, ${record.alignment}`, 300),
    badges: [{ label: line(t("Hidden"), 60), tone: "neutral" }],
    tiles: [
      { label: line(t("Armor Class"), 60), value: String(record.ac) },
      split(t("Hit Points"), record.hp),
      { label: line(t("Speed"), 60), value: line(record.speed, 1_000) },
      split(t("Challenge Rating"), record.cr),
    ],
    scores: abilities.map((ability) => ({
      label: line(t(ability), 60),
      value: abilityModifier(record.stats[ability]),
      note: String(record.stats[ability]),
    })),
    ...(record.traits.length
      ? {
          pairs: record.traits.map((trait) => ({
            label: line(t(trait.name), 60),
            value: line(trait.text, 1_000),
          })),
        }
      : {}),
    ...(body ? { body: body.replace(/[^\P{Cc}\n\t]/gu, " ").slice(0, 12_000) } : {}),
    more: cut,
  };
}

function validReference(value: unknown): value is { label: string; hint: string } {
  return (
    isRecord(value) &&
    typeof value["label"] === "string" &&
    value["label"].length <= 200 &&
    typeof value["hint"] === "string" &&
    value["hint"].length <= 300
  );
}

const rarityTones: Readonly<
  Record<Rarity, NonNullable<NonNullable<WikiPreview["badges"]>[number]["tone"]>>
> = {
  Common: "neutral",
  Uncommon: "positive",
  Rare: "info",
  "Very Rare": "special",
  Legendary: "accent",
  Artifact: "danger",
  "Rarity Varies": "neutral",
};
/** One line within the card's limits; empty when there is nothing. */
function line(value: string, max: number): string {
  const text = value.replace(/[\p{Cc}\s]+/gu, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}
const isTable = (block: string): boolean =>
  block.split("\n").every((row) => row.trimStart().startsWith("|"));
/**
 * Whole paragraphs up to `max` characters; `cut` when something was left out.
 * Tables stay on the page, since a card is read at a glance.
 */
function paragraphs(markdown: string, max: number): { body: string; cut: boolean } {
  const kept: string[] = [];
  let length = 0,
    tables = false;
  for (const block of markdown.replace(/\r\n/gu, "\n").split(/\n{2,}/u)) {
    const text = block.trim();
    if (!text) continue;
    if (isTable(text)) {
      tables = true;
      continue;
    }
    if (length + text.length > max)
      return { body: kept.length ? kept.join("\n\n") : `${text.slice(0, max)} …`, cut: true };
    kept.push(text);
    length += text.length + 2;
  }
  return { body: kept.join("\n\n"), cut: tables };
}

/**
 * The hover card for a published item: rarity and attunement, then its
 * description and what it does on a sheet, as the gallery shows them.
 */
function itemPreview(published: Published, t: Translator): WikiPreview {
  const record = published.record;
  const requirement = record.attunementPrerequisites;
  const who = !requirement
    ? ""
    : "spellcaster" in requirement
      ? t("A spellcaster")
      : "text" in requirement
        ? requirement.text
        : [...classLevels(requirement)]
            .map(([id, level]) => {
              const name = id.charAt(0).toUpperCase() + id.slice(1);
              return level > 1 ? `${name} ${level}` : name;
            })
            .join(" / ");
  const effects = [
    ...describeGear(record.baseItem, t),
    ...describeFocus(record.spellcastingFocus, t),
    ...describeEffects(record.characterEffects, t),
    ...describeGrants(record.grants, t),
  ];
  // flatten opens the text with a type line the subtitle and badges already show.
  const text = record.text.trimStart(),
    typeLine = `*${record.itemType}, ${record.rarity}`;
  const { body, cut } = paragraphs(
    text.startsWith(typeLine) ? text.replace(/^[^\n]*/u, "") : text,
    3_000,
  );
  const markdown = [
    body,
    effects.length
      ? `**${t("Effects:")}**\n\n${effects.map((item) => `- ${item}`).join("\n")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");
  const subtitle = line(record.itemType, 300),
    whoLine = line(who, 1_000),
    weight = record.weightLb === undefined ? "" : String(record.weightLb);
  return {
    title: line(record.name, 200) || record.id,
    kind: line(t("Magic item"), 80),
    ...(subtitle ? { subtitle } : {}),
    badges: [
      { label: line(t(record.rarity), 60), tone: rarityTones[record.rarity] },
      ...(record.attunement
        ? [{ label: line(t("Requires attunement"), 60), tone: "accent" as const }]
        : []),
    ],
    ...(record.attunement && whoLine
      ? { pairs: [{ label: line(t("Who can attune"), 60), value: whoLine }] }
      : {}),
    ...(weight ? { tiles: [{ label: line(t("Weight (lb)"), 60), value: weight }] } : {}),
    ...(markdown ? { body: markdown.replace(/[^\P{Cc}\n\t]/gu, " ").slice(0, 12_000) } : {}),
    more: cut,
  };
}

function resolve(
  state: PublishedState,
  visible: readonly Published[],
  label: string,
  hint: string,
): Published | undefined {
  hint = hint.trim();
  const colon = hint.indexOf(":"),
    kind = colon < 0 ? hint : hint.slice(0, colon),
    id = colon < 0 ? "" : hint.slice(colon + 1);
  if (kind && kind !== "magic-item") return undefined;
  if (id) return id.startsWith(idPrefix) ? served(state, id) : undefined;
  const wanted = fold(label.trim());
  if (!wanted) return undefined;
  const matches = visible.filter((record) => fold(record.record.name) === wanted);
  return matches.length === 1 ? matches[0] : undefined;
}
