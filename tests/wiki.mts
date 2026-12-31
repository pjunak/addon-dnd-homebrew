import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { translator } from "#web/catalogs";
import { provideReferences } from "#web/wiki-provider";
import type { Published } from "#web/model";
import type { PublishedState } from "#web/repository";

const fixture = JSON.parse(
  await readFile(new URL("./fixtures/publish.json", import.meta.url), "utf8"),
) as { cases: { published: Published }[] };
const records = fixture.cases.map((testCase) => testCase.published);
const withdrawn: Published = { ...records[3]!, withdrawn: true };
const state: PublishedState = {
  records: new Map(
    [...records.slice(0, 3), withdrawn].map((value) => [value.id, { value, revision: 1 }]),
  ),
  subclasses: new Map(),
  feats: new Map(),
  spells: new Map(),
  species: new Map(),
  backgrounds: new Map(),
  creatures: new Map(),
  meta: undefined,
  unreadable: [],
};
const cache = { get: async () => state };
const signal = new AbortController().signal;
type Response = {
  matches: {
    index: number;
    label: string;
    description: string;
    hint?: string;
    target: { route: string; query: string[][] };
  }[];
};
const resolve = async (...references: [string, string][]): Promise<Response> =>
  (await provideReferences(
    cache,
    {
      contractVersion: "wiki-links.v1",
      operation: "resolve",
      references: references.map(([label, hint]) => ({ label, hint })),
    },
    signal,
    translator,
  )) as Response;

void test("exact homebrew ids resolve for the sheet that holds them, revealed or not", async () => {
  const { matches } = await resolve(
    ["Ring of Wit", "magic-item:hb.ring-of-wit"],
    ["Shield", "spell:hb.ring-of-wit"],
    ["Ring of Protection", "magic-item:ring-of-protection"],
    ["Trinket", "magic-item:hb.trinket"],
  );
  assert.deepEqual(
    matches.map((match) => [match.index, match.label]),
    [[0, "Ring of Wit"]],
  );
  assert.deepEqual(matches[0]!.target, {
    route: "gallery.route",
    query: [["id", "hb.ring-of-wit"]],
  });
  assert.ok(
    matches[0]!.description.startsWith("Ring, Uncommon (Requires Attunement) Your Intelligence"),
  );
  assert.ok(matches[0]!.description.length <= 500);
});

void test("labels and search see only revealed items", async () => {
  const { matches } = await resolve(
    ["Cursed Card: Defense", ""],
    ["Ring of Wit", "magic-item"],
    ["Destiny", ""],
  );
  assert.deepEqual(
    matches.map((match) => match.label),
    ["Cursed Card: Defense"],
  );
  const search = (await provideReferences(
    cache,
    { contractVersion: "wiki-links.v1", operation: "search", query: "card", limit: 5 },
    signal,
    translator,
  )) as Response;
  assert.deepEqual(
    search.matches.map((match) => [match.label, match.description, match.hint]),
    [["Cursed Card: Defense", "Cursed Cards · Rare", "magic-item:hb.defense"]],
  );
});

void test("malformed wiki requests are refused", async () => {
  for (const request of [
    {},
    { contractVersion: "wiki-links.v1", operation: "search", query: "x", limit: 21 },
    {
      contractVersion: "wiki-links.v1",
      operation: "resolve",
      references: [{ label: 1, hint: "" }],
    },
    { contractVersion: "wiki-links.v1", operation: "rename" },
    { contractVersion: "wiki-links.v1", operation: "preview", reference: { label: "x" } },
  ])
    await assert.rejects(provideReferences(cache, request, signal, translator));
});

void test("preview cards show an item's rarity, attunement and effects, not its type line", async () => {
  const preview = async (label: string, hint: string) =>
    (await provideReferences(
      cache,
      { contractVersion: "wiki-links.v1", operation: "preview", reference: { label, hint } },
      signal,
      translator,
    )) as { contractVersion: string; preview?: Record<string, unknown> };
  const ring = (await preview("Ring of Wit", "magic-item:hb.ring-of-wit")).preview;
  assert.equal(ring?.title, "Ring of Wit");
  assert.equal(ring?.kind, "Magic item");
  assert.equal(ring?.subtitle, "Ring");
  assert.deepEqual(ring?.badges, [
    { label: "Uncommon", tone: "positive" },
    { label: "Requires attunement", tone: "accent" },
  ]);
  assert.equal("source" in (ring ?? {}), false, "the page says where an item comes from");
  assert.match(String(ring?.body), /^Your Intelligence score increases by 1/u);
  assert.match(String(ring?.body), /\*\*Effects:\*\*\n\n- /u);
  assert.equal(ring?.more, false);
  const card = (await preview("Cursed Card: Defense", "")).preview;
  assert.match(String(card?.body), /\*\*Curse\.\*\*/u);
  const destiny = (await preview("Destiny", "magic-item:hb.destiny")).preview;
  assert.deepEqual(destiny?.tiles, [{ label: "Weight (lb)", value: "0.5" }]);
  // Labels see revealed items only; withdrawn and foreign ids have no card.
  for (const [label, hint] of [
    ["Ring of Wit", "magic-item"],
    ["Trinket", "magic-item:hb.trinket"],
    ["Fireball", "spell:fireball"],
  ] as const)
    assert.deepEqual(await preview(label, hint), { contractVersion: "wiki-links.v1" });
});

void test("descriptions and cards read links as words and leave tables to the page", async () => {
  const ring = records[1]!;
  const text =
    "Pick [[Fireball|spell]] once.\n\n| d4 | Effect |\n| --- | --- |\n| 1 | Spark |\n\nThen rest.";
  const tabled: Published = { ...ring, record: { ...ring.record, text } };
  const only = {
    get: async () => ({
      ...state,
      records: new Map([[tabled.id, { value: tabled, revision: 1 }]]),
    }),
  };
  const call = async (request: unknown) =>
    (await provideReferences(only, request, signal, translator)) as Response & {
      preview?: { body?: string; more?: boolean };
    };
  const reference = { label: "Ring of Wit", hint: "magic-item:hb.ring-of-wit" };
  const resolved = await call({
    contractVersion: "wiki-links.v1",
    operation: "resolve",
    references: [reference],
  });
  assert.equal(resolved.matches[0]?.description, "Pick Fireball once. Then rest.");
  const { preview } = await call({
    contractVersion: "wiki-links.v1",
    operation: "preview",
    reference,
  });
  assert.match(String(preview?.body), /^Pick \[\[Fireball\|spell\]\] once\.\n\nThen rest\./u);
  assert.doesNotMatch(String(preview?.body), /Spark/u);
  assert.equal(preview?.more, true);
});
