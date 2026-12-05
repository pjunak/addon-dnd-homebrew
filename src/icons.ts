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
});

export function createUiIconSlot(
  document: Document,
  name: UIIconName,
  className = "",
  fallbackText = "",
): HTMLSpanElement {
  const root = document.createElement("span");
  if (className) root.className = className;
  root.dataset["uiIcon"] = name;
  root.setAttribute("aria-hidden", "true");
  if (fallbackText) root.textContent = fallbackText;
  return root;
}

export function createHomebrewIcon(document: Document, key: KindKey): HTMLSpanElement {
  const root = createUiIconSlot(document, HOMEBREW_KIND_ICONS[key], "hb-icon");
  root.dataset["hbIcon"] = key;
  return root;
}
