import type { UIIconName } from "./codex/ui-controls.js";
import type { KindKey } from "./overview.js";

const HOMEBREW_KIND_ICONS: Readonly<Record<KindKey, UIIconName>> = Object.freeze({
  item: "magic-item",
  set: "pack",
  subclass: "subclass",
  feat: "feat",
  spell: "spell",
  species: "species",
  background: "background",
  creature: "monster",
});

export function createUiIconSlot(
  document: Document,
  name: UIIconName,
  className = "",
): HTMLSpanElement {
  const root = document.createElement("span");
  if (className) root.className = className;
  root.dataset["uiIcon"] = name;
  root.setAttribute("aria-hidden", "true");
  return root;
}

export function createHomebrewIcon(document: Document, key: KindKey): HTMLSpanElement {
  const root = createUiIconSlot(document, HOMEBREW_KIND_ICONS[key], "hb-icon");
  root.dataset["hbIcon"] = key;
  return root;
}
