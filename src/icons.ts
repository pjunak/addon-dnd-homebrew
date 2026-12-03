import type { KindKey } from "./overview.js";

const SVG_NS = "http://www.w3.org/2000/svg";

type VectorShape =
  | { readonly kind: "path"; readonly d: string; readonly fill?: "currentColor" }
  | {
      readonly kind: "circle";
      readonly cx: number;
      readonly cy: number;
      readonly r: number;
      readonly fill?: "currentColor";
    }
  | {
      readonly kind: "line";
      readonly x1: number;
      readonly y1: number;
      readonly x2: number;
      readonly y2: number;
    }
  | {
      readonly kind: "rect";
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly rx?: number;
    }
  | { readonly kind: "polygon"; readonly points: string };

const HOMEBREW_ICONS: Readonly<Record<KindKey, readonly VectorShape[]>> = Object.freeze({
  item: [
    // Jeweled signet ring with faceted crown gem
    { kind: "circle", cx: 12, cy: 14.5, r: 5.5 },
    { kind: "polygon", points: "12 3.5 15.2 6.8 12 9 8.8 6.8" },
    { kind: "line", x1: 12, y1: 2, x2: 12, y2: 3 },
  ],
  set: [
    // Iron-banded collection chest
    { kind: "rect", x: 4, y: 7, width: 16, height: 12.5, rx: 1.5 },
    { kind: "line", x1: 4, y1: 11.5, x2: 20, y2: 11.5 },
    { kind: "line", x1: 9, y1: 7, x2: 9, y2: 19.5 },
    { kind: "line", x1: 15, y1: 7, x2: 15, y2: 19.5 },
    { kind: "rect", x: 10.7, y: 10.3, width: 2.6, height: 3, rx: 0.4 },
  ],
  subclass: [
    // Heraldic compass star
    {
      kind: "polygon",
      points: "12 2.5 14.5 9.5 21.5 12 14.5 14.5 12 21.5 9.5 14.5 2.5 12 9.5 9.5",
    },
    { kind: "circle", cx: 12, cy: 12, r: 1.5, fill: "currentColor" },
  ],
  feat: [
    // Laurel-framed mastery medal
    { kind: "circle", cx: 12, cy: 10, r: 5.5 },
    {
      kind: "polygon",
      points: "12 6.8 13 9 15.3 9.2 13.6 10.8 14.1 13 12 11.8 9.9 13 10.4 10.8 8.7 9.2 11 9",
    },
    { kind: "path", d: "M9 14.8 7.5 21 12 18.8 16.5 21 15 14.8" },
  ],
  spell: [
    // Arcane starburst with orbiting motes
    {
      kind: "path",
      d: "M12 3c.9 4.8 4.2 8.1 9 9-4.8.9-8.1 4.2-9 9-.9-4.8-4.2-8.1-9-9 4.8-.9 8.1-4.2 9-9Z",
    },
    { kind: "circle", cx: 18.5, cy: 5.5, r: 1, fill: "currentColor" },
    { kind: "circle", cx: 5.5, cy: 18.5, r: 0.9, fill: "currentColor" },
  ],
  species: [
    // Botanical lineage leaf & roots
    {
      kind: "path",
      d: "M12 3.5c4.5 1.8 7 5.5 6.5 10.5-3.2.5-6-.6-6.5-3.5-.5 2.9-3.3 4-6.5 3.5-.5-5 2-8.7 6.5-10.5Z",
    },
    { kind: "line", x1: 12, y1: 7.5, x2: 12, y2: 20.5 },
    { kind: "path", d: "M9 20.5h6" },
  ],
  background: [
    // Wax-sealed chronicle scroll
    { kind: "path", d: "M6.5 4.5h11a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-11" },
    { kind: "path", d: "M6.5 4.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2 2 2 0 0 0 2-2v-11a2 2 0 0 0-2-2Z" },
    { kind: "line", x1: 11, y1: 9, x2: 16.5, y2: 9 },
    { kind: "line", x1: 11, y1: 12.5, x2: 16.5, y2: 12.5 },
    { kind: "line", x1: 11, y1: 16, x2: 14.5, y2: 16 },
  ],
});

export function createHomebrewIcon(document: Document, key: KindKey): SVGSVGElement {
  const root = document.createElementNS(SVG_NS, "svg");
  root.setAttribute("class", "hb-icon");
  root.setAttribute("viewBox", "0 0 24 24");
  root.setAttribute("aria-hidden", "true");
  root.setAttribute("focusable", "false");
  root.setAttribute("data-hb-icon", key);
  for (const shape of HOMEBREW_ICONS[key]) {
    const node = document.createElementNS(SVG_NS, shape.kind);
    switch (shape.kind) {
      case "path":
        node.setAttribute("d", shape.d);
        if (shape.fill) node.setAttribute("fill", shape.fill);
        break;
      case "circle":
        node.setAttribute("cx", String(shape.cx));
        node.setAttribute("cy", String(shape.cy));
        node.setAttribute("r", String(shape.r));
        if (shape.fill) node.setAttribute("fill", shape.fill);
        break;
      case "line":
        node.setAttribute("x1", String(shape.x1));
        node.setAttribute("y1", String(shape.y1));
        node.setAttribute("x2", String(shape.x2));
        node.setAttribute("y2", String(shape.y2));
        break;
      case "rect":
        node.setAttribute("x", String(shape.x));
        node.setAttribute("y", String(shape.y));
        node.setAttribute("width", String(shape.width));
        node.setAttribute("height", String(shape.height));
        if (shape.rx !== undefined) node.setAttribute("rx", String(shape.rx));
        break;
      case "polygon":
        node.setAttribute("points", shape.points);
        break;
    }
    root.append(node);
  }
  return root;
}
