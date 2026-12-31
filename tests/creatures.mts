import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { translator } from "#web/catalogs";
import { challengeRange, statBlockText } from "#web/creature-editor";
import {
  challengeRatings,
  exportDocument,
  flattenCreature,
  newCreature,
  parseCreature,
  parsePublishedCreature,
  planImport,
  planPublish,
  creatureProblem,
  printedChallenge,
  speedsOf,
  withdrawnCreature,
  type Creature,
  type PublishedCreature,
  type Stored,
} from "#web/model";
import type { PublishedState } from "#web/repository";
import { provideHiddenCreatures } from "#web/wiki-provider";

interface CreatureFixture {
  valid: Creature[];
  invalid: { name: string; change: Record<string, unknown> }[];
  published: PublishedCreature;
}
const read = async (path: string): Promise<unknown> =>
  JSON.parse(await readFile(new URL(path, import.meta.url), "utf8")) as unknown;
const fixture = (await read("./fixtures/creatures.json")) as CreatureFixture;
const sample = await read("../docs/examples/sample-creatures.json");
const [lanterns, heron] = fixture.valid as [Creature, Creature];

void test("creature drafts follow the shared fixture the worker checks", () => {
  for (const creature of fixture.valid)
    assert.equal(creatureProblem(parseCreature(creature)), undefined, creature.id);
  for (const testCase of fixture.invalid)
    assert.throws(() => parseCreature({ ...lanterns, ...testCase.change }), testCase.name);
  assert.equal(creatureProblem(newCreature("Starter", "starter", 1)), undefined);
  // A problem in a variant says which one.
  assert.equal(
    creatureProblem({
      ...lanterns,
      blocks: [lanterns.blocks[0]!, { ...lanterns.blocks[1]!, ac: 0 }],
    })?.params?.["position"],
    2,
  );
});

void test("a creature publishes one monster record for each stat block", () => {
  assert.deepEqual(flattenCreature(lanterns), fixture.published);
  assert.deepEqual(parsePublishedCreature(fixture.published), fixture.published);
  const [minor, elder] = fixture.published.records;
  assert.equal(minor!.id, "hb.mire-lanterns.mire-lantern");
  assert.equal(minor!.cr, "1/4 (XP 50; PB +2)");
  assert.equal(minor!.crValue, 0.25);
  assert.equal(minor!.type, "Small Fey");
  assert.deepEqual(minor!.speeds, { walk: 5, fly: 30 });
  assert.deepEqual([minor!.group, elder!.group], ["Mire Lanterns", "Mire Lanterns"]);
  assert.deepEqual(
    elder!.traits.map((trait) => trait.name),
    ["Saving Throws", "Skills", "Resistances", "Immunities", "Senses", "Languages"],
  );
  // One stat block of the creature's own name stands alone, as in the SRD.
  const [alone] = flattenCreature(heron).records;
  assert.equal(alone!.group, undefined);
  for (const change of [
    { withdrawn: true },
    { records: [] },
    { records: [{ ...minor, id: "hb.other.mire-lantern" }] },
    { records: [{ ...minor, kind: "feat" }] },
    { records: [minor, minor] },
  ])
    assert.throws(() => parsePublishedCreature({ ...fixture.published, ...change }));
});

void test("ratings and speeds read as the books print them", () => {
  assert.deepEqual(challengeRatings.slice(0, 6), ["0", "1/8", "1/4", "1/2", "1", "2"]);
  assert.equal(printedChallenge("4"), "4 (XP 1,100; PB +2)");
  assert.equal(printedChallenge("5"), "5 (XP 1,800; PB +3)");
  assert.equal(printedChallenge("30"), "30 (XP 155,000; PB +9)");
  assert.equal(challengeRange(lanterns), "1/4–3");
  assert.equal(challengeRange(heron), "2");
  assert.deepEqual(speedsOf("20 ft., Burrow 5 ft., Climb 20 ft."), {
    walk: 20,
    burrow: 5,
    climb: 20,
  });
  assert.equal(speedsOf("as its rider"), undefined);
  assert.match(
    statBlockText(fixture.published.records[0]!),
    /\*\*STR\*\*\s4\s\(-3\) \*\*DEX\*\*\s16\s\(\+3\)/u,
  );
});

const planOf = (
  creatures: Creature[],
  published: ReadonlyMap<string, Stored<PublishedCreature>>,
): ReturnType<typeof planPublish> =>
  planPublish(
    [],
    [],
    new Map(),
    undefined,
    5,
    [],
    new Map(),
    [],
    new Map(),
    [],
    new Map(),
    [],
    new Map(),
    [],
    new Map(),
    creatures,
    published,
  );

void test("only creatures shown to players are published, and hiding one leaves nothing behind", () => {
  const first = planOf(fixture.valid, new Map());
  assert.deepEqual(first.problems, []);
  assert.deepEqual(first.changes, [
    { id: "hb.mire-lanterns", name: "Mire Lanterns", operation: "add" },
  ]);
  assert.equal(first.recordCount, 2);
  const published = new Map([["hb.mire-lanterns", { value: fixture.published, revision: 4 }]]);
  assert.equal(planOf(fixture.valid, published).mutations.length, 0);
  const hidden = planOf([{ ...lanterns, playerVisible: false }], published);
  assert.deepEqual(hidden.changes, [
    { id: "hb.mire-lanterns", name: "Mire Lanterns", operation: "withdraw" },
  ]);
  const [put] = hidden.mutations;
  assert.deepEqual(put?.operation === "put" && put.value, withdrawnCreature(fixture.published));
  assert.deepEqual(put?.operation === "put" && (put.value as PublishedCreature).records, []);
  assert.equal(hidden.recordCount, 0);
  const back = planOf(
    [lanterns],
    new Map([["hb.mire-lanterns", { value: withdrawnCreature(fixture.published), revision: 5 }]]),
  );
  assert.equal(back.changes[0]?.operation, "add");
});

void test("the sample creatures import hidden unless they say otherwise, and an export carries them", () => {
  const none = new Map();
  const plan = planImport(sample, none, none, 9);
  assert.deepEqual(plan.summary, { creates: 2, updates: 0, skips: 0, deletes: 0 });
  const creatures = plan.mutations.map((mutation) =>
    parseCreature(mutation.operation === "put" ? mutation.value : undefined),
  );
  assert.deepEqual(
    creatures.map((creature) => [creature.id, creature.playerVisible]),
    [
      ["mire-lanterns", true],
      ["clockwork-heron", false],
    ],
  );
  const document = exportDocument([], [], 9, [], [], [], [], [], creatures);
  const stored = new Map(
    creatures.map((creature) => [creature.id, { value: creature, revision: 1 }]),
  );
  const again = planImport(document, none, none, 10, none, none, none, none, none, stored);
  assert.deepEqual(again.summary, { creates: 0, updates: 0, skips: 2, deletes: 0 });
});

void test("the DM's links reach hidden stat blocks, and published ones are left to the Compendium", async () => {
  const state = {
    records: new Map(),
    subclasses: new Map(),
    feats: new Map(),
    spells: new Map(),
    species: new Map(),
    backgrounds: new Map(),
    creatures: new Map([["hb.mire-lanterns", { value: fixture.published, revision: 1 }]]),
    meta: undefined,
    unreadable: [],
  } as PublishedState;
  const ask = (request: Record<string, unknown>) =>
    provideHiddenCreatures(
      { get: async () => fixture.valid },
      { get: async () => state },
      { contractVersion: "wiki-links.v1", ...request },
      new AbortController().signal,
      translator,
    ) as Promise<{
      matches?: { index: number; label: string; hint?: string; target: unknown }[];
      preview?: { title: string; badges: unknown; tiles: { value: string; note?: string }[] };
    }>;
  const hint = "monster:hb.clockwork-heron.clockwork-heron";
  const { matches } = await ask({
    operation: "resolve",
    references: [
      { label: "Mire Lantern", hint: "monster:hb.mire-lanterns.mire-lantern" },
      { label: "Clockwork Heron", hint: "" },
      { label: "the heron", hint },
    ],
  });
  assert.deepEqual(
    matches!.map(({ index, label, target }) => [index, label, target]),
    [[2, "Clockwork Heron", { route: "homebrew.route", query: [["creature", "clockwork-heron"]] }]],
  );
  const found = await ask({ operation: "search", query: "HERON", limit: 5 });
  assert.equal(found.matches?.[0]?.hint, hint);
  const { preview } = await ask({ operation: "preview", reference: { label: "x", hint } });
  assert.equal(preview?.title, "Clockwork Heron");
  assert.deepEqual(preview?.badges, [{ label: "Hidden", tone: "neutral" }]);
  assert.deepEqual(
    preview?.tiles.map(({ value, note }) => [value, note]),
    [
      ["16", undefined],
      ["52", "7d10 + 14"],
      ["40 ft.", undefined],
      ["2", "XP 450; PB +2"],
    ],
  );
});
