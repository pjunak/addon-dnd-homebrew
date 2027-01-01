import { backgroundEditor } from "#web/background-editor";
import { creatureEditor } from "#web/creature-editor";
import { defineCatalogElement } from "#web/catalog-element";
import { defineGalleryElement } from "#web/gallery-element";
import { grantsEditor } from "#web/grants";
import { grantsSchema } from "#web/grants-schema";
import {
  canonical,
  flattenBackground,
  flattenCreature,
  flattenFeat,
  flattenSpecies,
  flattenSpell,
  flattenSubclass,
  type Background,
  type Creature,
  type Feat,
  type Grants,
  type Species,
  type Spell,
  type Subclass,
} from "#web/model";
import { deref, typesOf, type SchemaNode } from "#web/schema";
import { grantsNode, schemaEditor, type FormContext } from "#web/schema-form";
import { speciesEditor } from "#web/species-editor";
import { spellEditor } from "#web/spell-editor";
import { mechanicsEditor } from "#web/subclass-editor";
import { ReferenceLoader } from "#web/references";
import { HomebrewRepository } from "#web/repository";
import { registerRuntime } from "#web/runtime";
import { itemTemplates } from "#web/templates";
import type {
  AddonContext,
  AddonDocument,
  ContributionContext,
  ServiceHandle,
} from "../../src/sdk.js";
import type { RenderingCheck } from "./rendering-contract.js";

interface FixtureElement extends HTMLElement {
  codexContribution: ContributionContext;
}
interface PublishFixture {
  sets: { id: string }[];
  cases: { item: { id: string }; published: { id: string } }[];
}

customElements.define(
  "codex-addon-markdown",
  class extends HTMLElement {
    set source(value: string) {
      this.textContent = value;
    }
  },
);
// The host's writer: a named textarea that reports changes as the real one does.
customElements.define(
  "codex-addon-markdown-editor",
  class extends HTMLElement {
    readonly #area = document.createElement("textarea");
    label = "";
    maximumLength = 200_000;
    constructor() {
      super();
      this.#area.addEventListener("input", () =>
        this.dispatchEvent(
          new CustomEvent("markdown-change", { bubbles: true, detail: { value: this.value } }),
        ),
      );
    }
    connectedCallback(): void {
      this.#area.setAttribute("aria-label", this.label);
      this.append(this.#area);
    }
    get name(): string {
      return this.#area.name;
    }
    set name(value: string) {
      this.#area.name = value;
    }
    get value(): string {
      return this.#area.value;
    }
    set value(value: string) {
      this.#area.value = value;
    }
  },
);

const fixture = (await (await fetch("../fixtures/publish.json")).json()) as PublishFixture;
const subclasses = (
  (await (await fetch("../fixtures/subclasses.json")).json()) as { valid: Subclass[] }
).valid;
const feats = ((await (await fetch("../fixtures/feats.json")).json()) as { valid: Feat[] }).valid;
const spells = ((await (await fetch("../fixtures/spells.json")).json()) as { valid: Spell[] })
  .valid;
const species = ((await (await fetch("../fixtures/species.json")).json()) as { valid: Species[] })
  .valid;
const backgrounds = (
  (await (await fetch("../fixtures/backgrounds.json")).json()) as { valid: Background[] }
).valid;
const creatures = (
  (await (await fetch("../fixtures/creatures.json")).json()) as { valid: Creature[] }
).valid;
const documents = (values: readonly { id: string }[], key = (value: { id: string }) => value.id) =>
  values.map((value): AddonDocument<unknown> => ({ key: key(value), revision: 1, value }));
const stored: Record<string, readonly AddonDocument<unknown>[]> = {
  homebrew_sets: documents(fixture.sets),
  homebrew_items: documents(fixture.cases.map((testCase) => testCase.item)),
  homebrew_published: documents(fixture.cases.slice(0, 3).map((testCase) => testCase.published)),
  homebrew_subclasses: documents(subclasses),
  homebrew_published_subclasses: documents(subclasses.map(flattenSubclass)),
  homebrew_feats: documents(feats),
  homebrew_published_feats: documents(feats.slice(0, 1).map(flattenFeat)),
  homebrew_spells: documents(spells),
  homebrew_published_spells: documents(spells.slice(0, 1).map(flattenSpell)),
  homebrew_species: documents(species),
  homebrew_published_species: documents(species.slice(0, 1).map(flattenSpecies)),
  homebrew_backgrounds: documents(backgrounds),
  homebrew_published_backgrounds: documents(backgrounds.slice(0, 1).map(flattenBackground)),
  homebrew_creatures: documents(creatures),
  homebrew_published_creatures: documents(creatures.slice(0, 1).map(flattenCreature)),
  homebrew_meta: [
    {
      key: "publish",
      revision: 2,
      value: { schemaVersion: 1, revision: 1, publishedAt: 1, recordCount: 3 },
    },
  ],
};
const signal = new AbortController().signal;
const repository = new HomebrewRepository({
  signal,
  data: {
    collection(id) {
      return {
        async get() {
          throw new Error("unused");
        },
        async query() {
          return { documents: stored[id] ?? [], dataRevision: 1 };
        },
      };
    },
    async transact() {
      throw new Error("The rendering fixture does not allow mutations");
    },
  },
});
const importer: ServiceHandle = {
  contract: "codex.import-adapter",
  range: "2.0.0",
  cardinality: "one",
  available: false,
  providers: [],
  async call<T>(): Promise<T> {
    throw new Error("No worker in the rendering fixture");
  },
};
const declaration = {
  id: "homebrew.route",
  surface: "route",
  label: "Homebrew",
  roles: ["dm"],
  order: 0,
  requires: [],
  config: {},
} as const;
const ui: AddonContext["ui"] = {
  enhance() {
    return { refresh() {}, dispose() {} };
  },
  provideMenu() {},
  async showRuleDetails() {},
  navigate: () => false,
  declarations: () => [],
  bind() {
    return { descriptor: declaration, dispose() {} };
  },
};
const generation = "c".repeat(64);
// A Compendium answering the pickers' catalog and queries.
const rules: ServiceHandle = {
  contract: "dnd5e.rules-data",
  range: "^3.0.0",
  cardinality: "many",
  available: true,
  providers: [
    { addonId: "compendium", contractVersion: "3.0.0", generation: "g", bindingRevision: 1 },
  ],
  async call<T>(method: string, params: unknown): Promise<T> {
    if (method === "catalog")
      return { sets: [{ id: "rules", kinds: { spell: 2, class: 3, weapon: 1, armor: 1 } }] } as T;
    const record = (kind: string, id: string, name: string, level?: number) => ({
      kind,
      id,
      value: { id, kind, name, ...(level === undefined ? {} : { level, school: "Divination" }) },
    });
    const kind = (params as { kind: string }).kind;
    return {
      records:
        kind === "spell"
          ? [
              record("spell", "detect-magic", "Detect Magic", 1),
              record("spell", "bless", "Bless", 1),
            ]
          : kind === "weapon"
            ? [record("weapon", "longsword", "Longsword")]
            : kind === "armor"
              ? [record("armor", "shield", "Shield")]
              : [
                  record("class", "cleric", "Cleric"),
                  record("class", "sorcerer", "Sorcerer"),
                  record("class", "wizard", "Wizard"),
                ],
    } as T;
  },
};
const references = new ReferenceLoader(async () => rules, signal);
// English keys are the English texts, so the English fixture fills them as written.
const fill = (text: string, args: Readonly<Record<string, string | number>> = {}): string =>
  text.replace(/\{(\w+)\}/gu, (match, name: string) =>
    Object.hasOwn(args, name) ? String(args[name]) : match,
  );
const i18n: AddonContext["i18n"] = {
  locale: "en",
  t: fill,
  plural: (key, count, args = {}) => fill(key, { n: count, ...args }),
  message: ({ text, args = {} }) => fill(text, args),
  onChange: () => () => {},
};
registerRuntime(generation, { ui, repository, importer, references, signal, i18n });
const catalogTag = defineCatalogElement(generation),
  galleryTag = defineGalleryElement(generation);
const context = (query: [string, string][]): ContributionContext => ({
  addon: { id: "dnd-homebrew", generation },
  contribution: declaration,
  signal,
  edits: { set() {} },
  host: { contractVersion: "addon-route-context.v1", locale: "en", query },
});
const mount = (tag: string, query: [string, string][] = []): FixtureElement => {
  const node = document.createElement(tag) as FixtureElement;
  node.codexContribution = context(query);
  document.querySelector("#fixture")!.append(node);
  return node;
};
const catalog = mount(catalogTag),
  ringCatalog = mount(catalogTag),
  lanternCatalog = mount(catalogTag),
  subclassCatalog = mount(catalogTag),
  featCatalog = mount(catalogTag),
  importedFeatCatalog = mount(catalogTag),
  spellCatalog = mount(catalogTag),
  speciesCatalog = mount(catalogTag),
  backgroundCatalog = mount(catalogTag),
  // An article's link to a hidden stat block opens its draft.
  creatureCatalog = mount(catalogTag, [["creature", "mire-lanterns"]]),
  edgeCatalog = mount(catalogTag),
  staffCatalog = mount(catalogTag),
  newCatalog = mount(catalogTag),
  gallery = mount(galleryTag),
  linked = mount(galleryTag, [["id", "hb.ring-of-wit"]]);

const frame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()));
for (
  let attempt = 0;
  attempt < 60 && catalog.querySelectorAll(".hb-tree-item").length < 6;
  attempt++
)
  await frame();
const defense = [...catalog.querySelectorAll<HTMLButtonElement>(".hb-tree-item")].find((button) =>
  button.textContent?.startsWith("Defense"),
);
defense?.click();
for (let attempt = 0; attempt < 60 && !catalog.querySelector(".hb-effect-row"); attempt++)
  await frame();
for (
  let attempt = 0;
  attempt < 60 && ringCatalog.querySelectorAll(".hb-tree-item").length < 6;
  attempt++
)
  await frame();
[...ringCatalog.querySelectorAll<HTMLButtonElement>(".hb-tree-item")]
  .find((button) => button.textContent?.startsWith("Ring of Wit"))
  ?.click();
for (let attempt = 0; attempt < 60 && !ringCatalog.querySelector(".hb-grant-row"); attempt++)
  await frame();
for (
  let attempt = 0;
  attempt < 60 && lanternCatalog.querySelectorAll(".hb-tree-item").length < 6;
  attempt++
)
  await frame();
[...lanternCatalog.querySelectorAll<HTMLButtonElement>(".hb-tree-item")]
  .find((button) => button.textContent?.startsWith("Lantern"))
  ?.click();
for (
  let attempt = 0;
  attempt < 60 && !lanternCatalog.querySelector('select[name="requirementClasses"]');
  attempt++
)
  await frame();
for (
  let attempt = 0;
  attempt < 60 && edgeCatalog.querySelectorAll(".hb-tree-item").length < 6;
  attempt++
)
  await frame();
[...edgeCatalog.querySelectorAll<HTMLButtonElement>(".hb-tree-item")]
  .find((button) => button.textContent?.startsWith("Edge"))
  ?.click();
for (
  let attempt = 0;
  attempt < 60 && edgeCatalog.querySelector(".hb-preview-name")?.textContent !== "Edge";
  attempt++
)
  await frame();
for (
  let attempt = 0;
  attempt < 60 && staffCatalog.querySelectorAll(".hb-tree-item").length < 6;
  attempt++
)
  await frame();
[...staffCatalog.querySelectorAll<HTMLButtonElement>(".hb-tree-item")]
  .find((button) => button.textContent?.startsWith("Grove Staff"))
  ?.click();
for (
  let attempt = 0;
  attempt < 60 && staffCatalog.querySelector(".hb-preview-name")?.textContent !== "Grove Staff";
  attempt++
)
  await frame();
for (
  let attempt = 0;
  attempt < 60 && subclassCatalog.querySelectorAll(".hb-tree-item").length < 6;
  attempt++
)
  await frame();
[...subclassCatalog.querySelectorAll<HTMLButtonElement>(".hb-tree-item")]
  .find((button) => button.textContent?.startsWith("Path of the Storm Drum"))
  ?.click();
for (let attempt = 0; attempt < 60 && !subclassCatalog.querySelector(".hb-feature"); attempt++)
  await frame();
const openDraft = async (root: HTMLElement, name: string): Promise<void> => {
  for (
    let attempt = 0;
    attempt < 60 && root.querySelectorAll(".hb-tree-item").length < 6;
    attempt++
  )
    await frame();
  [...root.querySelectorAll<HTMLButtonElement>(".hb-tree-item")]
    .find((button) => button.textContent?.startsWith(name))
    ?.click();
  for (
    let attempt = 0;
    attempt < 60 && root.querySelector(".hb-preview-name")?.textContent !== name;
    attempt++
  )
    await frame();
};
await openDraft(featCatalog, "Storm Touched");
await openDraft(importedFeatCatalog, "Elemental Scholar");
await openDraft(spellCatalog, "Hearth Ward");
await openDraft(speciesCatalog, "Emberkin");
await openDraft(backgroundCatalog, "Hedge Scholar");
for (let attempt = 0; attempt < 60 && !creatureCatalog.querySelector(".hb-block-tabs"); attempt++)
  await frame();
for (
  let attempt = 0;
  attempt < 60 && newCatalog.querySelectorAll(".hb-tree-item").length < 6;
  attempt++
)
  await frame();
// The overview: each kind's card with its draft count and New action, and the publish state.
const startCards = [...newCatalog.querySelectorAll<HTMLElement>(".hb-kind-tile")].map((card) => [
  card.dataset["kind"],
  card.querySelector(".hb-kind-count")?.textContent,
  card.querySelector("button")?.textContent,
]);
const startStatus = newCatalog.querySelector<HTMLElement>(".hb-status")?.dataset["state"];
// A new item started from the magic weapon template.
[...newCatalog.querySelectorAll<HTMLButtonElement>(".hb-header button")]
  .find((button) => button.textContent === "New item")
  ?.click();
for (let attempt = 0; attempt < 60 && !newCatalog.querySelector(".hb-kind-cards"); attempt++)
  await frame();
const templateButtons = [...newCatalog.querySelectorAll<HTMLButtonElement>(".hb-kind-card")];
const chooserHeading = newCatalog.querySelector(".hb-start-item h2")?.textContent;
templateButtons
  .find((button) => button.querySelector("strong")?.textContent === "Magic weapon")
  ?.click();
for (
  let attempt = 0;
  attempt < 60 &&
  newCatalog.querySelector<HTMLInputElement>('input[name="baseKind"]:checked')?.value !== "weapon";
  attempt++
)
  await frame();

/** A value for every field the vocabulary allows, nested a few levels deep. */
function sample(node: SchemaNode, depth: number, index = 0): unknown {
  const schema = deref(node);
  if (schema.const !== undefined) return schema.const;
  // The last alternative is the richest: an object or a list.
  if (schema.oneOf) return sample(schema.oneOf[schema.oneOf.length - 1]!, depth, index);
  const types = typesOf(schema);
  if (types.length > 1) return 3;
  switch (types[0] ?? "string") {
    case "object": {
      if (!schema.properties) {
        const values = schema.additionalProperties;
        return { [`k${index}`]: typeof values === "object" ? sample(values, depth + 1) : 1 };
      }
      const required = schema.required ?? [];
      return Object.fromEntries(
        Object.entries(schema.properties)
          .filter(([field]) => depth < 6 || required.includes(field))
          .map(([field, child], position) => [field, sample(child, depth + 1, position)]),
      );
    }
    case "array": {
      const item = deref(schema.items ?? {});
      const kind = item.oneOf ? undefined : typesOf(item)[0];
      if (kind === "string") return ["v1", "v2"];
      if (kind === "integer" || kind === "number") return [1, 2];
      return [sample(schema.items ?? {}, depth + 1)];
    }
    case "boolean":
      return true;
    case "integer":
      return 2;
    case "number":
      return 1.5;
    default:
      // The vocabulary's one pattern is a roll.
      return schema.pattern === undefined ? `s${index}` : "1d6+1";
  }
}
const formContext: FormContext = {
  document,
  t: (english) => english,
  references: undefined,
  keys: () => [],
  changed() {},
  restructured() {},
  subject: "subclass",
};
const sandbox = document.createElement("form");
sandbox.hidden = true;
document.body.append(sandbox);
const everything = sample(grantsNode, 0);
const everythingEditor = schemaEditor(formContext, grantsNode, everything, {
  path: "grants",
  label: "Grants",
});
const emptyEditor = schemaEditor(formContext, grantsNode, undefined, {
  path: "empty",
  label: "Grants",
});
const mechanics = subclasses.map((subclass) =>
  mechanicsEditor(
    {
      document,
      t: (english) => english,
      references: undefined,
      subclassLevel: () => subclass.subclassLevel,
      changed() {},
      restructured() {},
    },
    subclass,
    new Set(subclass.features.map((feature) => feature.id)),
  ),
);
sandbox.append(everythingEditor.root, emptyEditor.root, ...mechanics.map((editor) => editor.root));
// A wand's charges return at dawn, all or some, and it casts at its own level and save DC.
const wand: Grants = {
  castingAbility: { id: "casting", choose: ["INT", "WIS", "CHA"] },
  resources: [
    {
      key: "charges",
      name: "Charges",
      fixed: 7,
      recharge: [{ on: "dawn", amount: { roll: "1d6+1" } }],
    },
    { key: "gust", name: "Gust", fixed: 1, recharge: [{ on: "dawn", amount: "full" }] },
    { key: "motes", name: "Motes", fixed: 3, recharge: [{ on: "dawn", amount: 1 }] },
    { key: "glow", name: "Glow", fixed: 1, recharge: "long" },
  ],
  spells: [
    { ids: ["fireball"], resource: "charges", saveDC: 15 },
    { ids: ["fireball"], resource: { key: "charges", cost: 2 }, castAtLevel: 4, saveDC: 15 },
  ],
};
const wandEditor = grantsEditor(
  document,
  wand,
  (english) => english,
  () => {},
  () => {},
  () => "Wand",
);
sandbox.append(wandEditor.root);
// Each fixture spell in its own form, read back as the editor would save it.
const spellsBack = spells.map((spell) => {
  const form = document.createElement("form"),
    main = document.createElement("div");
  form.hidden = true;
  form.append(main);
  document.body.append(form);
  const editor = spellEditor(
    { document, t: (english) => english, references: undefined, takenIds: () => new Set() },
    form,
    main,
    spell,
    true,
  );
  return canonical(flattenSpell(editor.read())) === canonical(flattenSpell(spell))
    ? "unchanged"
    : JSON.stringify(editor.read());
});
// Each fixture species in its own form, read back as the editor would save it.
const speciesBack = species.map((value) => {
  const form = document.createElement("form"),
    main = document.createElement("div");
  form.hidden = true;
  form.append(main);
  document.body.append(form);
  const editor = speciesEditor(
    {
      document,
      t: (english) => english,
      references: undefined,
      takenIds: () => new Set(),
      changed() {},
      restructured() {},
    },
    form,
    main,
    value,
    true,
  );
  return canonical(flattenSpecies(editor.read())) === canonical(flattenSpecies(value))
    ? "unchanged"
    : JSON.stringify(editor.read());
});
// Each fixture background in its own form, read back as the editor would save it.
const backgroundsBack = backgrounds.map((value) => {
  const form = document.createElement("form"),
    main = document.createElement("div");
  form.hidden = true;
  form.append(main);
  document.body.append(form);
  const editor = backgroundEditor(
    {
      document,
      t: (english) => english,
      references: undefined,
      takenIds: () => new Set(),
      changed() {},
      restructured() {},
    },
    form,
    main,
    value,
    true,
  );
  return canonical(flattenBackground(editor.read())) === canonical(flattenBackground(value))
    ? "unchanged"
    : JSON.stringify(editor.read());
});

// Each fixture creature in its own form; a variant is added to the first and removed again.
const creaturesBack = creatures.map((value) => {
  const form = document.createElement("form"),
    main = document.createElement("div");
  form.hidden = true;
  form.append(main);
  document.body.append(form);
  const editor = creatureEditor(
    {
      document,
      t: (english) => english,
      takenIds: () => new Set(),
      restructured() {},
    },
    form,
    main,
    value,
    true,
  );
  const before = editor.read();
  const press = (label: string): void =>
    [...main.querySelectorAll("button")].find((button) => button.textContent === label)?.click();
  press("Add a variant");
  const added = editor.read().blocks.at(-1);
  press("Remove this stat block");
  return {
    kept:
      canonical(flattenCreature(before)) === canonical(flattenCreature(value)) &&
      canonical(flattenCreature(editor.read())) === canonical(flattenCreature(value)),
    copied: added?.hp === value.blocks[0]!.hp && added.name === "",
  };
});

const lines = (root: Element, selector: string): string[] =>
  [...root.querySelectorAll(`${selector} li`)].map((node) => node.textContent ?? "");
const fateTouched = "Condition Fate-Touched: one level for each item in effect that gives it";

/** What the staff now is, whether its focus shows its own bonus, and the focus preview line. */
const focusState = (): [string, boolean, string | undefined] => [
  [...staffCatalog.querySelectorAll<HTMLInputElement>('input[name="baseKind"]:checked')]
    .map((input) => input.value)
    .join(", "),
  staffCatalog.querySelector('[name="focusBonus"]')?.closest("[hidden]") === null,
  lines(staffCatalog, ".hb-preview .hb-effect-summary").find((line) =>
    line.startsWith("Spellcasting focus"),
  ),
];
const kindChoice = (value: string): HTMLInputElement =>
  staffCatalog.querySelector<HTMLInputElement>(`input[name="baseKind"][value="${value}"]`)!;
// The weapon or armor choice: picking the picked one clears it, picking the other moves it.
const staffStates = [focusState()];
kindChoice("weapon").click();
staffStates.push(focusState());
kindChoice("armor").click();
kindChoice("weapon").click();
staffStates.push(focusState());
const ringLines = [
  "Advantage on Intelligence checks (to recall lore)",
  "Ring of Wit: 1 use per Long Rest",
  "Cast Detect Magic with a use of Ring of Wit",
  "Choose a cantrip",
  "Spellcasting ability: the player's choice of Intelligence, Wisdom, Charisma",
  "Toggle Keen mind (In dim light): Darkvision +30 ft; Darkvision at least 60 ft",
  "Resistance: Psychic",
];

globalThis.runRenderingContract = () => {
  const checks: RenderingCheck[] = [];
  const check = (name: string, pass: boolean, actual: unknown, expected: unknown): void => {
    checks.push({ name, pass, actual, expected });
  };
  const layout = catalog.querySelector<HTMLElement>(".hb-layout")!;
  const columns = getComputedStyle(layout).gridTemplateColumns.split(" ").length;
  check("catalog places the item tree beside the editor", columns === 2, columns, 2);
  const names = [...catalog.querySelectorAll(".hb-tree-name")].map((node) => node.textContent);
  const expectedNames = [
    "Cursed Cards",
    "Defense",
    "Omens",
    "Destiny",
    "Edge",
    "Grove Staff",
    "Lantern",
    "Ring of Wit",
    "Trinket",
    "War Wand",
    "Path of the Storm Drum",
    "Rune Scribe",
    "Elemental Scholar",
    "Lantern Bearer",
    "Storm Archer",
    "Storm Touched",
    "Ember Lance",
    "Hearth Ward",
    "Storm Ward",
    "Whispered Map",
    "Emberkin",
    "Stoneborn",
    "Hedge Scholar",
    "Lamplighter",
    "Wanderer",
    "Clockwork Heron",
    "Mire Lanterns",
  ];
  check(
    "tree lists sets and their items by name",
    JSON.stringify(names) === JSON.stringify(expectedNames),
    names,
    expectedNames,
  );
  const trinket = [...catalog.querySelectorAll(".hb-tree-item")].find((node) =>
    node.textContent?.startsWith("Trinket"),
  );
  check(
    "an item never published says so",
    Boolean(trinket?.textContent?.includes("Unpublished")),
    trinket?.textContent,
    "…Unpublished",
  );
  const status = catalog.querySelector(".hb-status")?.textContent ?? "";
  check(
    "status counts pending changes",
    status.includes("Unpublished changes: 14."),
    status,
    "…Unpublished changes: 14.",
  );
  const preview = catalog.querySelector(".hb-preview-name")?.textContent;
  check(
    "editor previews the published name",
    preview === "Cursed Card: Defense",
    preview,
    "Cursed Card: Defense",
  );
  const rows = catalog.querySelectorAll(".hb-effects .hb-effect-row").length;
  check("editor shows the item's effect rows", rows === 1, rows, 1);
  const summary = lines(catalog, ".hb-effect-summary");
  check(
    "effects and the set condition read as plain words",
    JSON.stringify(summary) === JSON.stringify(["Armor Class +1", fateTouched]),
    summary,
    ["Armor Class +1", fateTouched],
  );
  const sections = [...ringCatalog.querySelectorAll(".hb-grants > .hb-grants-section")].map(
    (node) => node.querySelectorAll(".hb-grant-row").length,
  );
  check(
    "editor shows one row per grant: advantage, use, two spells, toggle",
    JSON.stringify(sections) === JSON.stringify([1, 1, 2, 1]),
    sections,
    [1, 1, 2, 1],
  );
  const shown = (name: string): string | undefined => {
    const control = lanternCatalog.querySelector<HTMLInputElement | HTMLSelectElement>(
      `[name="${name}"]`,
    );
    if (!control || control.closest<HTMLElement>("[hidden]")) return undefined;
    return control instanceof HTMLSelectElement && control.multiple
      ? [...control.selectedOptions].map((entry) => entry.value).join(", ")
      : control.value;
  };
  const carrying = [
    shown("requirement"),
    shown("requirementClasses"),
    shown("requirementText"),
    shown("containerCapacity"),
    shown("overrideWeight"),
  ];
  const expectedCarrying = ["classes", "cleric, wizard", undefined, "1", "2"];
  check(
    "the editor shows who can attune, the container and the weight",
    JSON.stringify(carrying) === JSON.stringify(expectedCarrying),
    carrying,
    expectedCarrying,
  );
  const gearShown = (name: string): string | undefined => {
    const control = edgeCatalog.querySelector<HTMLInputElement | HTMLSelectElement>(
      `[name="${name}"]`,
    );
    if (!control || control.closest<HTMLElement>("[hidden]")) return undefined;
    // Button choices: the checked radio, or every checked box.
    if (
      control instanceof HTMLInputElement &&
      (control.type === "radio" || control.type === "checkbox")
    )
      return [...edgeCatalog.querySelectorAll<HTMLInputElement>(`[name="${name}"]:checked`)]
        .map((entry) => entry.value)
        .join(", ");
    return control instanceof HTMLSelectElement && control.multiple
      ? [...control.selectedOptions].map((entry) => entry.value).join(", ")
      : control.value;
  };
  const gear = [
    "baseKind",
    "baseMode",
    "baseWeapons",
    "baseCategories",
    "baseArmorTypes",
    "baseBonus",
  ].map(gearShown);
  const expectedGear = ["weapon", "filter", undefined, "martial", undefined, "1, 2"];
  check(
    "the editor shows a weapon base by filter and its bonuses",
    JSON.stringify(gear) === JSON.stringify(expectedGear),
    gear,
    expectedGear,
  );
  const focusShared =
    "Spellcasting focus for Druid, Ranger spells: the same bonus to spell attack rolls and spell save DCs";
  const expectedStaff = [
    ["weapon", false, focusShared],
    [
      "",
      true,
      "Spellcasting focus for Druid, Ranger spells: +2 to spell attack rolls and spell save DCs",
    ],
    ["weapon", false, focusShared],
  ];
  check(
    "a weapon focus shares the weapon's bonus, and clearing the weapon gives the focus its own",
    JSON.stringify(staffStates) === JSON.stringify(expectedStaff),
    staffStates,
    expectedStaff,
  );
  const gearLine = lines(edgeCatalog, ".hb-effect-summary")[0];
  check(
    "the preview names the base and the bonuses",
    gearLine === "Weapon (Martial, Melee), +1 / +2 to attack and damage rolls",
    gearLine,
    "Weapon (Martial, Melee), +1 / +2 to attack and damage rolls",
  );
  const header =
    lanternCatalog.querySelector(".hb-preview codex-addon-markdown")?.textContent ?? "";
  check(
    "the published text names who can attune",
    header.startsWith("*Wondrous Item, Common (Requires Attunement by a Cleric or Wizard)*"),
    header,
    "*Wondrous Item, Common (Requires Attunement by a Cleric or Wizard)*…",
  );
  const picked = [
    ...ringCatalog.querySelectorAll<HTMLSelectElement>('select[name="spell-ids"]'),
  ].map((select) => [...select.selectedOptions].map((entry) => entry.textContent));
  check(
    "named spells are picked from the rules data by name",
    JSON.stringify(picked) === JSON.stringify([["Detect Magic"]]),
    picked,
    [["Detect Magic"]],
  );
  const itemForm = catalog.querySelector<HTMLElement>(".hb-editor form")!;
  const formColumns = getComputedStyle(itemForm).gridTemplateColumns.split(" ").length;
  check("a wide editor shows the preview beside the fields", formColumns === 2, formColumns, 2);
  const inherited = [
    catalog.querySelector<HTMLSelectElement>('select[name="overrideRarity"]')?.selectedOptions[0]
      ?.textContent,
    catalog.querySelector<HTMLInputElement>('input[name="overrideAttunement"]:checked')?.value,
    catalog.querySelector<HTMLInputElement>('input[name="inheritPlacements"]')?.checked,
  ];
  check(
    "an item in a set shows the set's values as its defaults",
    JSON.stringify(inherited) === JSON.stringify(["From set (Rare)", "", true]),
    inherited,
    ["From set (Rare)", "", true],
  );
  const own = [
    ringCatalog.querySelector<HTMLSelectElement>('select[name="overrideRarity"]')?.value,
    ringCatalog.querySelector<HTMLInputElement>('input[name="overrideAttunement"]:checked')?.value,
    ringCatalog.querySelector('[name="inheritPlacements"]') === null,
  ];
  check(
    "an item without a set shows its own values",
    JSON.stringify(own) === JSON.stringify(["Uncommon", "yes", true]),
    own,
    ["Uncommon", "yes", true],
  );
  const settingsFields = [...catalog.querySelectorAll<HTMLElement>(".hb-settings [name]")].map(
    (field) => field.getAttribute("name"),
  );
  const expectedSettings = ["setId", "playerVisible", "retired", "tags", "id"];
  check(
    "an item's set, visibility, tags and id sit together in Settings",
    JSON.stringify(settingsFields) === JSON.stringify(expectedSettings),
    settingsFields,
    expectedSettings,
  );
  const sectionBar = [...catalog.querySelectorAll(".hb-section-nav button")].map(
    (button) => button.textContent,
  );
  const expectedSections = ["Basics", "Description", "What it does", "Carrying"];
  check(
    "the section bar links an item's sections",
    JSON.stringify(sectionBar) === JSON.stringify(expectedSections),
    sectionBar,
    expectedSections,
  );
  const writers = [
    ...document.querySelectorAll<HTMLElement & { name: string }>(
      ".hb-editor codex-addon-markdown-editor",
    ),
  ].map((writer) => writer.name);
  check(
    "descriptions use the host's writer",
    writers.includes("text") &&
      !document.querySelector(
        '.hb-editor textarea[name="text"]:not(codex-addon-markdown-editor textarea)',
      ),
    writers,
    "…text",
  );
  const formStatus = [...catalog.querySelectorAll(".hb-form-status .hb-badge")].map(
    (node) => node.textContent,
  );
  check(
    "the head says who sees the item",
    JSON.stringify(formStatus) === JSON.stringify(["Visible to players"]) ||
      JSON.stringify(formStatus) === JSON.stringify(["Hidden"]),
    formStatus,
    "Visible to players or Hidden",
  );
  const whoHidden = [catalog, lanternCatalog].map(
    (root) => root.querySelector('select[name="requirement"]')?.closest("[hidden]") !== null,
  );
  check(
    "who can attune shows only for an item that requires attunement",
    JSON.stringify(whoHidden) === JSON.stringify([true, false]),
    whoHidden,
    [true, false],
  );
  const expectedCards = [
    ["item", String(fixture.cases.length), "New item"],
    ["set", String(fixture.sets.length), "New set"],
    ["subclass", String(subclasses.length), "New subclass"],
    ["feat", String(feats.length), "New feat"],
    ["spell", String(spells.length), "New spell"],
    ["species", String(species.length), "New species"],
    ["background", String(backgrounds.length), "New background"],
    ["creature", String(creatures.length), "New creature"],
  ];
  check(
    "the overview shows each kind with its drafts and a New action",
    JSON.stringify(startCards) === JSON.stringify(expectedCards),
    startCards,
    expectedCards,
  );
  check(
    "the publish status says changes are waiting",
    startStatus === "pending",
    startStatus,
    "pending",
  );
  check(
    "a new item asks what you are making and offers every template",
    templateButtons.length === itemTemplates.length && chooserHeading === "What are you making?",
    [templateButtons.length, chooserHeading],
    [itemTemplates.length, "What are you making?"],
  );
  const started = [
    newCatalog.querySelector<HTMLSelectElement>('select[name="overrideItemTypeChoice"]')?.value,
    newCatalog.querySelector<HTMLSelectElement>('select[name="overrideRarity"]')?.value,
    lines(newCatalog, ".hb-effect-summary")[0],
  ];
  const expectedStart = ["Weapon", "Uncommon", "Weapon (any), +1 to attack and damage rolls"];
  check(
    "a template fills the item and its preview",
    JSON.stringify(started) === JSON.stringify(expectedStart),
    started,
    expectedStart,
  );
  const changes = ringCatalog.querySelectorAll(".hb-toggle-row .hb-toggle-change").length;
  check("the toggle lists each of its changes", changes === 2, changes, 2);
  const switches = document.querySelectorAll('[name="characterMechanics"]').length;
  check("automation follows the effects, with no switch", switches === 0, switches, 0);
  const casting = ringCatalog.querySelector<HTMLSelectElement>('select[name="casting-ability"]');
  check(
    "the spellcasting ability defaults to the player's pick",
    casting?.value === "choose" && !casting.closest<HTMLElement>(".hb-grants-casting")?.hidden,
    casting?.value,
    "choose",
  );
  const ringSummary = lines(ringCatalog, ".hb-effect-summary").slice(2);
  check(
    "the editor reads back every grant unchanged",
    JSON.stringify(ringSummary) === JSON.stringify(ringLines),
    ringSummary,
    ringLines,
  );
  const defenseCard = lines(gallery, ".hb-card-effects");
  check(
    "a gallery card lists the set condition",
    JSON.stringify(defenseCard) === JSON.stringify(["Armor Class +1", fateTouched]),
    defenseCard,
    ["Armor Class +1", fateTouched],
  );
  const ringCard = lines(linked, ".hb-card.focused .hb-card-effects").slice(2);
  check(
    "a gallery card lists an item's grants in plain words",
    JSON.stringify(ringCard) === JSON.stringify(ringLines),
    ringCard,
    ringLines,
  );
  const cards = [...gallery.querySelectorAll(".hb-card h2")].map((node) => node.textContent);
  check(
    "gallery lists only revealed, published items",
    JSON.stringify(cards) === JSON.stringify(["Cursed Card: Defense"]),
    cards,
    ["Cursed Card: Defense"],
  );
  const focused = linked.querySelector(".hb-card.focused h2")?.textContent;
  check(
    "a sheet link opens a held but unrevealed item",
    focused === "Ring of Wit",
    focused,
    "Ring of Wit",
  );
  const roundTrip = canonical(everythingEditor.read()) === canonical(everything);
  check(
    "the grants form reads back every field of the vocabulary unchanged",
    roundTrip,
    roundTrip ? "unchanged" : everythingEditor.read(),
    everything,
  );
  check(
    "an item's charges and spells read back unchanged",
    canonical(wandEditor.read()) === canonical(wand),
    wandEditor.read(),
    wand,
  );
  const glow = [...wandEditor.root.querySelectorAll<HTMLSelectElement>('[name="use-recharge"]')].at(
    -1,
  )!;
  const regained = (): number =>
    wandEditor.root.querySelectorAll('input[name="use-regained"]').length;
  const before = regained();
  glow.value = "dawn";
  glow.dispatchEvent(new Event("change"));
  check("only dawn asks how much comes back", before === 3 && regained() === 4, before, 3);
  const offered = emptyEditor.root.querySelectorAll(
    'select[name="empty#add"] option[value]:not([value=""])',
  ).length;
  const grantCount = Object.keys(grantsSchema.properties ?? {}).length;
  check("an empty grants form offers every grant", offered === grantCount, offered, grantCount);
  const mechanicsBack = mechanics.map((editor, index) => {
    const subclass = subclasses[index]!;
    const expected = {
      spells: subclass.spells,
      classResources: subclass.classResources,
      tableColumns: subclass.tableColumns,
      features: subclass.features,
      ...(subclass.grants ? { grants: subclass.grants } : {}),
      ...(subclass.spellcasting
        ? { spellcasting: subclass.spellcasting, progression: subclass.progression }
        : {}),
    };
    return canonical(editor.read()) === canonical(expected) ? "unchanged" : editor.read();
  });
  check(
    "the subclass editor reads back each fixture subclass unchanged",
    mechanicsBack.every((entry) => entry === "unchanged"),
    mechanicsBack,
    ["unchanged", "unchanged"],
  );
  const featForm = [
    featCatalog.querySelector<HTMLInputElement>('input[name="prereqLevel"]')?.value,
    [
      ...(featCatalog.querySelector<HTMLSelectElement>('select[name="prereqAbilities"]')
        ?.selectedOptions ?? []),
    ].map((entry) => entry.value),
    featCatalog.querySelector<HTMLSelectElement>('select[name="category"]')?.value,
  ];
  check(
    "a feat shows its category and its printed prerequisite in the form",
    JSON.stringify(featForm) === JSON.stringify(["4", ["INT", "WIS"], "general"]),
    featForm,
    ["4", ["INT", "WIS"], "general"],
  );
  const featHeader = featCatalog
    .querySelector(".hb-preview codex-addon-markdown")
    ?.textContent?.split("\n")[0];
  check(
    "a feat previews the header the sheet shows",
    featHeader === "*General Feat (Prerequisite: Level 4+, Intelligence or Wisdom 13+)*",
    featHeader,
    "*General Feat (Prerequisite: Level 4+, Intelligence or Wisdom 13+)*",
  );
  const firstGroup = featCatalog
    .querySelector<HTMLSelectElement>('select[name="grants#add"]')
    ?.querySelector("optgroup")?.label;
  check(
    "a feat's grants offer feat benefits first",
    firstGroup === "Feat benefits",
    firstGroup,
    "Feat benefits",
  );
  const kept =
    importedFeatCatalog.querySelector(".hb-effects-fieldset .hb-hint")?.textContent ?? "";
  check(
    "a prerequisite the form cannot show is kept and described",
    kept.startsWith("From a file, kept as it is: Level 8+") &&
      !importedFeatCatalog.querySelector('input[name="prereqLevel"]'),
    kept,
    "From a file, kept as it is: Level 8+…",
  );
  const featProblems = [featCatalog, importedFeatCatalog].map(
    (root) => root.querySelectorAll(".hb-preview .hb-message").length,
  );
  check(
    "valid feats preview without a problem",
    JSON.stringify(featProblems) === JSON.stringify([0, 0]),
    featProblems,
    [0, 0],
  );
  const spellForm = [
    spellCatalog.querySelector<HTMLSelectElement>('select[name="level"]')?.value,
    spellCatalog.querySelector<HTMLSelectElement>('select[name="school"]')?.value,
    spellCatalog.querySelector<HTMLInputElement>('input[name="duration"]')?.value,
    spellCatalog.querySelector<HTMLInputElement>('input[name="concentration"]')?.checked,
    [
      ...(spellCatalog.querySelector<HTMLSelectElement>('select[name="components"]')
        ?.selectedOptions ?? []),
    ].map((entry) => entry.value),
  ];
  check(
    "a concentration cantrip shows its duration without the printed start",
    JSON.stringify(spellForm) === JSON.stringify(["0", "Abjuration", "1 minute", true, ["V", "S"]]),
    spellForm,
    ["0", "Abjuration", "1 minute", true, ["V", "S"]],
  );
  const spellHeader = spellCatalog
    .querySelector(".hb-preview codex-addon-markdown")
    ?.textContent?.split("\n")
    .slice(0, 5)
    .join("|");
  const expectedHeader =
    "*Abjuration Cantrip (Cleric, Druid, Wizard)*  |**Casting Time:** Bonus Action  |**Range:** Touch  |**Components:** V, S  |**Duration:** Concentration, up to 1 minute";
  check(
    "a spell previews the stat block the sheet shows",
    spellHeader === expectedHeader,
    spellHeader,
    expectedHeader,
  );
  check(
    "a valid spell previews without a problem",
    spellCatalog.querySelectorAll(".hb-preview .hb-message").length === 0,
    spellCatalog.querySelectorAll(".hb-preview .hb-message").length,
    0,
  );
  const spellBadges = [...catalog.querySelectorAll(".hb-tree-item")]
    .filter((node) => /^(Ember Lance|Hearth Ward)/u.test(node.textContent ?? ""))
    .map((node) => node.textContent);
  check(
    "spells in the tree show their level and whether they are published",
    JSON.stringify(spellBadges) ===
      JSON.stringify(["Ember LanceLevel 1", "Hearth WardCantripUnpublished"]),
    spellBadges,
    ["Ember LanceLevel 1", "Hearth WardCantripUnpublished"],
  );
  check(
    "the spell editor publishes each fixture spell as it was",
    spellsBack.every((entry) => entry === "unchanged"),
    spellsBack,
    spells.map(() => "unchanged"),
  );
  check(
    "the species editor publishes each fixture species as it was",
    speciesBack.every((entry) => entry === "unchanged"),
    speciesBack,
    species.map(() => "unchanged"),
  );
  const speciesHeader = speciesCatalog
    .querySelector(".hb-preview codex-addon-markdown")
    ?.textContent?.split("\n")
    .slice(0, 5)
    .join("|");
  const expectedSpeciesHeader =
    "**Creature Type:** Humanoid  |**Size:** Small or Medium  |**Speed:** 30 feet, climb equal to your Speed  |**Darkvision:** 60 feet  |**Resistances:** Fire, Poison";
  check(
    "a species previews the lines the sheet shows, without a problem",
    speciesHeader === expectedSpeciesHeader &&
      speciesCatalog.querySelectorAll(".hb-preview .hb-message").length === 0,
    speciesHeader,
    expectedSpeciesHeader,
  );
  const addable = (name: string): string[] =>
    [
      ...(speciesCatalog.querySelector<HTMLSelectElement>(`select[name="${name}"]`)?.options ?? []),
    ].map((entry) => entry.value);
  const grantChoices = [
    addable("lineages[1].grants#add").some((field) => field === "choices" || field === "acBonus"),
    addable("grants#add").includes("acBonus"),
  ];
  check(
    "a lineage never offers choices or an AC bonus, and a species offers its AC bonus",
    JSON.stringify(grantChoices) === JSON.stringify([false, true]),
    grantChoices,
    [false, true],
  );
  const speciesBadges = [...catalog.querySelectorAll(".hb-tree-item")]
    .filter((node) => /^(Emberkin|Stoneborn)/u.test(node.textContent ?? ""))
    .map((node) => node.textContent);
  check(
    "species in the tree show their creature type and whether they are published",
    JSON.stringify(speciesBadges) ===
      JSON.stringify(["EmberkinHumanoid", "StonebornGiantUnpublished"]),
    speciesBadges,
    ["EmberkinHumanoid", "StonebornGiantUnpublished"],
  );
  check(
    "the background editor publishes each fixture background as it was",
    backgroundsBack.every((entry) => entry === "unchanged"),
    backgroundsBack,
    backgrounds.map(() => "unchanged"),
  );
  const backgroundHeader = backgroundCatalog
    .querySelector(".hb-preview codex-addon-markdown")
    ?.textContent?.split("\n")
    .slice(0, 4)
    .join("|");
  const expectedBackgroundHeader =
    "**Ability Scores:** Intelligence, Wisdom, Charisma  |**Feat:** Storm Touched  |**Skill Proficiencies:** Arcana and Sleight of Hand  |**Tool Proficiency:** Choose one of Calligrapher's Supplies, Cartographer's Tools, or Painter's Supplies";
  check(
    "a background previews the lines the sheet shows, without a problem",
    backgroundHeader === expectedBackgroundHeader &&
      backgroundCatalog.querySelectorAll(".hb-preview .hb-message").length === 0,
    backgroundHeader,
    expectedBackgroundHeader,
  );
  const originFeat = backgroundCatalog.querySelector<HTMLSelectElement>(
    'select[name="originFeat"]',
  );
  const featOptions = [...(originFeat?.options ?? [])].map((entry) => entry.value);
  check(
    "the origin feat is picked among origin feats, this campaign's included",
    originFeat?.value === "hb.storm-touched" &&
      featOptions.includes("hb.hearthborn") === false &&
      featOptions[0] === "",
    [originFeat?.value, featOptions],
    ["hb.storm-touched", "options start with None"],
  );
  const backgroundBadges = [...catalog.querySelectorAll(".hb-tree-item")]
    .filter((node) => /^(Lamplighter|Wanderer)/u.test(node.textContent ?? ""))
    .map((node) => node.textContent);
  check(
    "backgrounds in the tree show their origin feat and whether they are published",
    JSON.stringify(backgroundBadges) ===
      JSON.stringify(["LamplighterMagic Initiate", "WandererNo origin featUnpublished"]),
    backgroundBadges,
    ["LamplighterMagic Initiate", "WandererNo origin featUnpublished"],
  );
  check(
    "the creature editor publishes each fixture creature as it was, and a variant starts as a copy",
    creaturesBack.every((entry) => entry.kept && entry.copied),
    creaturesBack,
    creatures.map(() => ({ kept: true, copied: true })),
  );
  const creatureBadges = [...catalog.querySelectorAll(".hb-tree-item")]
    .filter((node) => /^(Clockwork|Mire)/u.test(node.textContent ?? ""))
    .map((node) => node.textContent);
  check(
    "creatures in the tree show their ratings and which of them only the DM sees",
    JSON.stringify(creatureBadges) ===
      JSON.stringify(["Clockwork HeronCR 2Hidden", "Mire LanternsCR 1/4–3"]),
    creatureBadges,
    ["Clockwork HeronCR 2Hidden", "Mire LanternsCR 1/4–3"],
  );
  const blockTabs = [
    ...creatureCatalog.querySelectorAll<HTMLButtonElement>(".hb-block-tabs button"),
  ];
  const openBlocks = (): number =>
    creatureCatalog.querySelectorAll(".hb-stat-block:not([hidden])").length;
  const shownBefore = creatureCatalog.querySelector(".hb-preview-name")?.textContent;
  const openBefore = openBlocks();
  blockTabs[1]?.click();
  const creatureForm = [
    creatureCatalog.querySelector<HTMLInputElement>('input[name="name"]')?.value,
    blockTabs.map((tab) => tab.textContent),
    openBefore,
    shownBefore,
    openBlocks(),
    creatureCatalog.querySelector(".hb-preview-name")?.textContent,
    creatureCatalog.querySelectorAll(".hb-preview .hb-message").length,
  ];
  const expectedCreatureForm = [
    "Mire Lanterns",
    ["Mire Lantern", "Elder Mire Lantern"],
    1,
    "Mire Lantern",
    1,
    "Elder Mire Lantern",
    0,
  ];
  check(
    "a link in the address opens the creature, with one stat block shown at a time",
    JSON.stringify(creatureForm) === JSON.stringify(expectedCreatureForm),
    creatureForm,
    expectedCreatureForm,
  );
  const homebrewSpellOffered = [featCatalog, ringCatalog].map(
    (root) => root.querySelectorAll('option[value="hb.ember-lance"]').length > 0,
  );
  check(
    "feat grants and item spells offer this campaign's spells",
    JSON.stringify(homebrewSpellOffered) === JSON.stringify([true, true]),
    homebrewSpellOffered,
    [true, true],
  );
  const headerControls = [
    [...catalog.querySelectorAll(".hb-actions > button, .hb-actions > .hb-new > button")]
      .slice(0, 5)
      .map((node) => node.textContent),
    [...catalog.querySelectorAll(".hb-new-panel button")].map((node) => node.textContent),
    catalog.querySelector<HTMLElement>(".hb-new-panel")?.hidden,
  ];
  const expectedControls = [
    ["New item", "New set", "New…", "Import file", "Export"],
    ["Subclass", "Feat", "Spell", "Species", "Background", "Creature"],
    true,
  ];
  check(
    "the header offers items and sets, and the other kinds under New…",
    JSON.stringify(headerControls) === JSON.stringify(expectedControls),
    headerControls,
    expectedControls,
  );
  const features = subclassCatalog.querySelectorAll(".hb-feature").length;
  check("the subclass editor shows one panel per feature", features === 4, features, 4);
  const target = subclassCatalog.querySelector<HTMLSelectElement>(
    'select[name="features[0].grants.activations[0].modifiers[0].target"]',
  )?.value;
  check("a toggle's change shows its target", target === "speed", target, "speed");
  const classId = subclassCatalog.querySelector<HTMLSelectElement>('select[name="classId"]')?.value;
  check(
    "a class missing from the rules data stays chosen",
    classId === "barbarian",
    classId,
    "barbarian",
  );
  const subclassProblems = subclassCatalog.querySelectorAll(".hb-preview .hb-message").length;
  check("a valid subclass previews without a problem", subclassProblems === 0, subclassProblems, 0);
  const featureLines = lines(subclassCatalog, ".hb-preview .hb-effect-summary");
  const expectedFeatures = [
    "Level 3: War Drum (Toggles)",
    "Level 6: Thunder Ward (Resistances)",
    "Level 10: Rolling Thunder",
    "Level 14: Storm Voice (Skill proficiencies, Advantages)",
  ];
  check(
    "the preview lists the features by level with what they grant",
    JSON.stringify(featureLines) === JSON.stringify(expectedFeatures),
    featureLines,
    expectedFeatures,
  );
  const overflowing = [...document.querySelectorAll<HTMLElement>(".hb-card, .hb-tree, .hb-form")]
    .filter((node) => node.scrollWidth > node.clientWidth + 1)
    .map((node) => node.className);
  check("no panel overflows horizontally", overflowing.length === 0, overflowing, []);
  const page = document.documentElement;
  check(
    "the page does not scroll sideways",
    page.scrollWidth <= page.clientWidth,
    page.scrollWidth,
    `<= ${page.clientWidth}`,
  );
  return { name: "Homebrew items", checks };
};
