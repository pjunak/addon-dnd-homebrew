import { defineCatalogElement } from "./catalog-element.js";
import { defineGalleryElement } from "./gallery-element.js";
import { translator } from "./catalogs.js";
import { ReferenceLoader } from "./references.js";
import { HomebrewRepository } from "./repository.js";
import { registerRuntime } from "./runtime.js";
import type { AddonContext, Disposable } from "./sdk.js";
import {
  Cached,
  PublishedCache,
  provideHiddenCreatures,
  provideReferences,
} from "./wiki-provider.js";

export async function activate(context: AddonContext): Promise<Disposable> {
  context.capabilities.require("data.transactions");
  context.capabilities.require("services.own");
  context.capabilities.require("ui.contributions");
  context.capabilities.require("ui.markdown");
  context.capabilities.require("ui.markdown-editor");
  context.capabilities.require("ui.controls.v1");
  context.capabilities.require("ui.i18n");
  context.capabilities.require("ui.menu.v1");
  context.signal.throwIfAborted();
  const importer = await context.services.own("codex.import-adapter", { signal: context.signal });
  const repository = new HomebrewRepository(context);
  // Connected on first use: the pickers are optional and the Compendium may come later.
  const rules = new ReferenceLoader(
    () =>
      context.services.connect("dnd5e.rules-data", {
        range: "^3.0.0",
        cardinality: "many",
        signal: context.signal,
      }),
    context.signal,
  );
  const references = new PublishedCache(repository, context.signal);
  const creatures = new Cached(() => repository.creatures(context.signal));
  const unsubscribe = repository.subscribe(() => {
    references.invalidate();
    creatures.invalidate();
  }, context.signal);
  const unregister = registerRuntime(context.addon.generation, {
    repository,
    importer,
    references: rules,
    signal: context.signal,
    ui: context.ui,
    i18n: context.i18n,
  });
  const bindings = [
    context.ui.bind("homebrew.route", {
      kind: "element",
      tag: defineCatalogElement(context.addon.generation),
    }),
    context.ui.bind("gallery.route", {
      kind: "element",
      tag: defineGalleryElement(context.addon.generation),
    }),
    context.ui.bind("homebrew.wiki", {
      kind: "model-provider",
      provide: (request, { signal }) =>
        provideReferences(references, request, signal, () => translator(context.i18n)),
    }),
    context.ui.bind("hidden-creatures.wiki", {
      kind: "model-provider",
      provide: (request, { signal }) =>
        provideHiddenCreatures(creatures, references, request, signal, () =>
          translator(context.i18n),
        ),
    }),
  ];
  let disposed = false;
  return Object.freeze({
    dispose(): void {
      if (disposed) return;
      disposed = true;
      for (const binding of bindings.reverse()) binding.dispose();
      unsubscribe();
      unregister();
    },
  });
}
