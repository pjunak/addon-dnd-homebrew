// A creature's form: its name, who sees it, and its stat blocks behind tabs.
// Each block is complete on its own; a new one starts as a copy of the block
// being looked at, so a variant changes only what differs.
import { problemText, type Translator } from "./catalogs.js";
import {
  actionButton,
  checkField,
  compactAction,
  element,
  formSection,
  markdown,
  markdownField,
  messageBlock,
  numberField,
  selectField,
  setting,
  textField,
} from "./fields.js";
import {
  abilities,
  challengeRatings,
  creatureProblem,
  creatureTypes,
  flattenCreature,
  freeId,
  maxMarkdown,
  maxStatBlockLine,
  maxStatBlocks,
  newStatBlock,
  statBlockLines,
  statBlockSizes,
  type ChallengeRating,
  type Creature,
  type MonsterRecord,
  type StatBlock,
  type StatBlockLine,
  type StatBlockSize,
} from "./model.js";

const alignments = [
  "Unaligned",
  "Neutral",
  "Lawful Good",
  "Neutral Good",
  "Chaotic Good",
  "Lawful Neutral",
  "Chaotic Neutral",
  "Lawful Evil",
  "Neutral Evil",
  "Chaotic Evil",
];
const examples: Readonly<Record<StatBlockLine, string>> = {
  savingThrows: "Dex +4, Wis +2",
  skills: "Stealth +6",
  vulnerabilities: "Fire",
  resistances: "Cold; Bludgeoning",
  immunities: "Poison; Poisoned",
  gear: "Leather Armor, Scimitar",
  senses: "Darkvision 60 ft.; Passive Perception 9",
  languages: "Common, Goblin",
};

/** "+2" for a score of 14. */
export function abilityModifier(score: number): string {
  const modifier = Math.floor((score - 10) / 2);
  return `${modifier >= 0 ? "+" : ""}${modifier}`;
}
/** A creature's ratings at a glance: "1/4" or "1/8–1". */
export function challengeRange(creature: Pick<Creature, "blocks">): string {
  const ratings = challengeRatings.filter((cr) => creature.blocks.some((block) => block.cr === cr));
  const first = ratings[0] ?? "",
    last = ratings.at(-1) ?? "";
  return first === last ? first : `${first}–${last}`;
}
/** A stat block as Markdown, in the printed order. */
export function statBlockText(record: MonsterRecord): string {
  return [
    `*${record.type}, ${record.alignment}*`,
    [
      `**AC** ${record.ac}`,
      `**HP** ${record.hp}`,
      `**Speed** ${record.speed}`,
      `**CR** ${record.cr}`,
    ].join("  \n"),
    abilities
      .map(
        (ability) =>
          `**${ability}**\u00a0${record.stats[ability]}\u00a0(${abilityModifier(record.stats[ability])})`,
      )
      .join(" "),
    record.traits.map((trait) => `**${trait.name}** ${trait.text}`).join("  \n"),
    record.text,
  ]
    .filter((part) => part !== "")
    .join("\n\n");
}

export interface CreatureEditorContext {
  readonly document: Document;
  readonly t: Translator;
  /** Ids in use, for the id a new draft takes from its name. */
  readonly takenIds: () => ReadonlySet<string>;
  /** Called after the form's own controls were added, removed or replaced. */
  readonly restructured: () => void;
}
export interface CreatureEditor {
  /** The creature as the form holds it; validation happens where it is checked. */
  read(): Creature;
  /** Shows one stat block, counted from 1, such as the one a problem names. */
  show(position: number): void;
}

interface BlockEditor {
  readonly node: HTMLElement;
  readonly name: () => string;
  readonly typedId: () => string;
  read(name: string, id: string): StatBlock;
}
function blockEditor(
  document: Document,
  t: Translator,
  block: StatBlock,
  index: number,
  saved: boolean,
): BlockEditor {
  const path = `blocks[${index}]`;
  const line = (
    label: string,
    field: string,
    value: string,
    options: { readonly suggestions?: readonly string[]; readonly placeholder?: string } = {},
  ): HTMLLabelElement =>
    textField(document, label, `${path}.${field}`, value, {
      maxLength: maxStatBlockLine,
      ...options,
    });
  const row = (...fields: HTMLElement[]): HTMLElement => {
    const node = element(document, "div", "hb-row");
    node.append(...fields);
    return node;
  };
  const name = textField(document, t("Stat block name"), `${path}.name`, block.name, {
    maxLength: 120,
    placeholder: "Goblin Boss",
  });
  const id = textField(document, t("Id"), `${path}.id`, block.id, {
    maxLength: 64,
    readOnly: saved,
    placeholder: "goblin-boss",
    hint: saved
      ? t("Links refer to it; it cannot change.")
      : t("Leave it empty to make one from the name."),
  });
  const size = selectField(
    document,
    t("Size"),
    `${path}.size`,
    block.size,
    statBlockSizes.map((entry) => [entry, t(entry)] as const),
  );
  const type = line(t("Creature type"), "creatureType", block.creatureType, {
    suggestions: creatureTypes,
  });
  const alignment = line(t("Alignment"), "alignment", block.alignment, { suggestions: alignments });
  const ac = numberField(document, t("Armor Class"), `${path}.ac`, block.ac, { min: 1, max: 40 });
  const hp = line(t("Hit Points"), "hp", block.hp, { placeholder: "11 (2d8 + 2)" });
  const speed = line(t("Speed"), "speed", block.speed, { placeholder: "30 ft., Fly 60 ft." });
  const cr = selectField(
    document,
    t("Challenge Rating"),
    `${path}.cr`,
    block.cr,
    challengeRatings.map((rating) => [rating, rating] as const),
  );
  const scores = element(document, "div", "hb-scores");
  const scoreFields = abilities.map((ability) =>
    numberField(document, t(ability), `${path}.stats.${ability}`, block.stats[ability], {
      min: 1,
      max: 30,
    }),
  );
  scores.append(...scoreFields);
  const lines = element(document, "div", "hb-stat-lines");
  const lineFields = statBlockLines.map(([field, label]) =>
    line(t(label), field, block[field] ?? "", { placeholder: examples[field] }),
  );
  lines.append(...lineFields);
  const text = markdownField(
    document,
    t("Traits and actions"),
    `${path}.text`,
    block.text,
    maxMarkdown,
    t(
      "Put each kind under its own heading, as printed: Traits, Actions, Bonus Actions, Reactions, Legendary Actions.",
    ),
  );
  const node = element(document, "div", "hb-stat-block");
  const head = element(document, "div", "hb-feature-head");
  head.append(name, id);
  node.append(head, row(size, type, alignment), row(ac, hp, speed, cr), scores, lines, text);

  const value = (control: HTMLElement): string =>
    (
      control.querySelector<HTMLElement & { value: string }>("codex-addon-markdown-editor") ??
      control.querySelector<HTMLInputElement | HTMLSelectElement>("input, select")!
    ).value;
  // An emptied number is no number, never zero.
  const number = (control: HTMLElement): number => {
    const typed = value(control).trim();
    return typed === "" ? Number.NaN : Number(typed);
  };
  return {
    node,
    name: () => value(name).trim(),
    typedId: () => (saved ? block.id : value(id).trim()),
    read: (blockName, blockId) => ({
      id: blockId,
      name: blockName,
      size: value(size) as StatBlockSize,
      creatureType: value(type).trim(),
      alignment: value(alignment).trim(),
      ac: number(ac),
      hp: value(hp).trim(),
      speed: value(speed).trim(),
      cr: value(cr) as ChallengeRating,
      stats: Object.fromEntries(
        abilities.map((ability, at) => [ability, number(scoreFields[at]!)]),
      ) as StatBlock["stats"],
      ...Object.fromEntries(
        statBlockLines.flatMap(([field], at) => {
          const typed = value(lineFields[at]!).trim();
          return typed ? [[field, typed]] : [];
        }),
      ),
      text: value(text),
    }),
  };
}

/** The creature form; fields go into `main`, and the preview follows the block being looked at. */
export function creatureEditor(
  context: CreatureEditorContext,
  form: HTMLFormElement,
  main: HTMLElement,
  initial: Creature,
  saved: boolean,
): CreatureEditor {
  const { document, t } = context;
  const preview = element(document, "aside", "hb-preview");
  preview.setAttribute("aria-live", "polite");
  const savedBlocks = new Set(saved ? initial.blocks.map((block) => block.id) : []);

  const name = textField(document, t("Name"), "name", initial.name, {
    maxLength: 120,
    placeholder: "Goblins",
    hint: t("The Compendium lists its stat blocks together under this name."),
  });
  const visible = checkField(
    document,
    t("Visible to players"),
    "playerVisible",
    initial.playerVisible,
    t(
      "While it is hidden, only you see it, also where an article links to it. Publish after changing this.",
    ),
  );
  const id = textField(document, t("Id"), "id", initial.id, {
    maxLength: 64,
    readOnly: saved,
    placeholder: "goblins",
    hint: saved
      ? t("Links refer to it; it cannot change.")
      : t("Leave it empty to make one from the name."),
  });
  const nameInput = name.querySelector("input")!,
    idInput = id.querySelector("input")!,
    visibleInput = visible.querySelector("input")!;

  const tabs = element(document, "div", "hb-block-tabs");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", t("Stat blocks"));
  const body = element(document, "div", "hb-block-body");
  const tools = element(document, "div", "hb-row-actions");
  tools.dataset["uiActions"] = "";
  let editors: BlockEditor[] = [],
    current = 0;

  /** A single block may leave its name to the creature. */
  const blockName = (editor: BlockEditor): string =>
    editor.name() || (editors.length === 1 ? nameInput.value.trim() : "");
  function readBlocks(): StatBlock[] {
    // Typed ids first, so a made-up one never takes a typed one's id.
    const taken = new Set(editors.map((editor) => editor.typedId()).filter(Boolean));
    return editors.map((editor) => {
      const named = blockName(editor);
      const blockId = editor.typedId() || freeId(named || "block", taken);
      taken.add(blockId);
      return editor.read(named, blockId);
    });
  }
  function read(): Creature {
    const typed = nameInput.value.trim();
    return {
      id: saved ? initial.id : idInput.value.trim() || freeId(typed, context.takenIds()),
      schemaVersion: 1,
      name: typed,
      playerVisible: visibleInput.checked,
      blocks: readBlocks(),
      updatedAt: Date.now(),
    };
  }

  function renderTabs(): void {
    tabs.replaceChildren(
      ...editors.map((editor, index) => {
        const tab = compactAction(document, blockName(editor) || t("New stat block"), () => {
          show(index + 1);
          tabs.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
        });
        tab.setAttribute("aria-pressed", String(index === current));
        return tab;
      }),
    );
    tabs.hidden = editors.length < 2;
  }
  function show(position: number): void {
    current = Math.min(Math.max(position - 1, 0), editors.length - 1);
    for (const [index, editor] of editors.entries()) editor.node.hidden = index !== current;
    renderTabs();
    update();
  }
  function render(blocks: readonly StatBlock[], position: number): void {
    editors = blocks.map((block, index) =>
      blockEditor(document, t, block, index, savedBlocks.has(block.id)),
    );
    body.replaceChildren(...editors.map((editor) => editor.node));
    add.disabled = editors.length >= maxStatBlocks;
    remove.hidden = editors.length < 2;
    show(position);
  }
  /** Rebuilds the blocks after one was added or removed, which counts as an edit. */
  function restructure(blocks: readonly StatBlock[], position: number): void {
    render(blocks, position);
    context.restructured();
    form.dispatchEvent(new Event("change"));
    editors[current]?.node.querySelector<HTMLElement>("input")?.focus();
  }
  const add = actionButton(document, t("Add a variant"), () => {
    const blocks = readBlocks();
    const source = blocks[current] ?? newStatBlock("", "");
    restructure([...blocks, { ...source, id: "", name: "" }], blocks.length + 1);
  });
  const remove = actionButton(
    document,
    t("Remove this stat block"),
    () =>
      restructure(
        readBlocks().filter((_, index) => index !== current),
        current,
      ),
    "danger",
  );
  tools.append(add, remove);

  main.append(
    name,
    formSection(
      document,
      t("Stat blocks"),
      element(
        document,
        "p",
        "hb-hint",
        t(
          "Every variant is a complete stat block. A new one starts as a copy of the one you are looking at.",
        ),
      ),
      tabs,
      body,
      tools,
    ),
    setting(visible),
    setting(id),
  );
  form.append(preview);

  function update(): void {
    const creature = read();
    const shown = creature.name || t("New creature");
    const failure = creatureProblem({ ...creature, id: creature.id || "creature", name: shown });
    const block = creature.blocks[current];
    preview.replaceChildren(
      element(document, "h3", "", t("As published")),
      element(document, "p", "hb-preview-name", block?.name || shown),
    );
    if (failure) preview.append(messageBlock(document, problemText(t, failure), "alert"));
    // An empty number would print as NaN, so a broken block shows its problem alone.
    else if (block)
      preview.append(
        markdown(document, statBlockText(flattenCreature(creature).records[current]!)),
      );
  }
  const edited = (): void => {
    const pressed = tabs.children[current];
    if (pressed) pressed.textContent = blockName(editors[current]!) || t("New stat block");
    if (!saved) {
      const typed = nameInput.value.trim();
      idInput.placeholder = typed ? freeId(typed, context.takenIds()) : "goblins";
    }
    update();
  };
  form.addEventListener("input", edited);
  form.addEventListener("change", edited);
  render(initial.blocks, 1);
  return { read, show };
}
