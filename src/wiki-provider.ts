import { classLevels } from "./carrying.js";
import type { Translator } from "./catalogs.js";
import type { WikiPreview } from "./codex/browser-sdk.js";
import { describeEffects } from "./effects.js";
import { describeFocus } from "./focus.js";
import { fold, plainText, revealed, served } from "./gallery-model.js";
import { describeGrants } from "./grants.js";
import { describeGear } from "./magic-gear.js";
import { idPrefix, isRecord, type Published, type Rarity } from "./model.js";
import type { HomebrewRepository, PublishedState } from "./repository.js";

/** Published records shared by every wiki request until the data changes. */
export class PublishedCache {
  readonly #repository: Pick<HomebrewRepository, "published">;
  readonly #signal: AbortSignal;
  #pending: Promise<PublishedState> | undefined;
  constructor(repository: Pick<HomebrewRepository, "published">, signal: AbortSignal) {
    this.#repository = repository;
    this.#signal = signal;
  }
  get(): Promise<PublishedState> {
    this.#pending ??= this.#repository.published(this.#signal).catch((error: unknown) => {
      this.#pending = undefined;
      throw error;
    });
    return this.#pending;
  }
  invalidate(): void {
    this.#pending = undefined;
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
  signal.throwIfAborted();
  if (!isRecord(raw) || raw["contractVersion"] !== "wiki-links.v1")
    throw new TypeError("Invalid wiki request");
  if (raw["operation"] === "preview") {
    const reference = raw["reference"];
    if (!validReference(reference)) throw new TypeError("Invalid reference");
    const state = await cache.get();
    signal.throwIfAborted();
    const record = resolve(state, revealed(state), reference.label, reference.hint);
    return {
      contractVersion: "wiki-links.v1",
      ...(record ? { preview: itemPreview(record, t()) } : {}),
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
    const state = await cache.get();
    signal.throwIfAborted();
    return {
      contractVersion: "wiki-links.v1",
      matches: revealed(state)
        .filter((record) => fold(record.record.name).includes(needle))
        .slice(0, limit)
        .map((record, index): Match => ({
          index,
          label: record.record.name,
          description: [record.setName, record.record.rarity].filter(Boolean).join(" · "),
          hint: `magic-item:${record.id}`,
          target: target(record),
        })),
    };
  }
  const references = raw["references"];
  if (raw["operation"] !== "resolve" || !Array.isArray(references) || references.length > 100)
    throw new TypeError("Invalid reference batch");
  for (const reference of references)
    if (!validReference(reference)) throw new TypeError("Invalid reference");
  if (references.length === 0) return { contractVersion: "wiki-links.v1", matches: [] };
  const state = await cache.get();
  signal.throwIfAborted();
  const visible = revealed(state);
  return {
    contractVersion: "wiki-links.v1",
    matches: (references as { label: string; hint: string }[]).flatMap(
      (reference, index): Match[] => {
        const record = resolve(state, visible, reference.label, reference.hint);
        return record
          ? [
              {
                index,
                label: record.record.name,
                description: plainText(record.record.text, 500),
                target: target(record),
              },
            ]
          : [];
      },
    ),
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
export function itemPreview(published: Published, t: Translator): WikiPreview {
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
    source: line(
      published.setName ? `${t("Homebrew")} · ${published.setName}` : t("Homebrew"),
      120,
    ),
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
