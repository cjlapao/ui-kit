/**
 * The Breakdown Card playground's declarative layer: one field list that produces
 * the controls column, the preview's props and the printed snippet.
 *
 * The card has thirteen own props and all of them are here. Three more fields are
 * levers into the data — `Dataset` and `Formatted values` decide what the caller
 * hands over, `Report the button press` decides whether a press is written down —
 * and `Provider language` is a preview-only lever with `prop: null`: the card has
 * no locale prop and its strings are literals, so showing a reader that a German
 * wrapper changes nothing is the honest version of an Internationalization
 * section. The `Dataset` control writes three fields at once, which is the one
 * thing the union cannot do, which is why that one field is a custom control.
 */
import { createElement } from "react";
import {
  MultiToggle,
  type BreakdownItem,
  type BreakdownStat,
  type SurfaceTone,
} from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundState,
} from "../../shared/playground";
import { SurfaceToneSwatches } from "../../shared/SurfaceToneControl";
import {
  DATASETS,
  DATASET_LABEL,
  DATASET_ORDER,
  SURFACE_TO_BUTTON,
  plainItems,
  type DatasetId,
} from "./breakdownCardFixture";

/* ── option lists, in the order the controls show them ────────────────────── */

const option = (value: string, label?: string) => ({
  value,
  label: label ?? value[0].toUpperCase() + value.slice(1),
});

const VARIANTS = [
  "none",
  "elevated",
  "outlined",
  "subtle",
  "tonal",
  "default",
  "glass",
  "simple",
  "liquid-glass",
];
const PADDINGS = ["none", "xs", "sm", "md", "lg", "xl"];
const CORNERS = [
  "auto",
  "none",
  "rounded",
  "rounded-sm",
  "rounded-md",
  "rounded-lg",
  "rounded-xl",
];
const CTA_VARIANTS = ["auto", "solid", "soft", "outline", "ghost", "link"];
export const LOCALES = ["en", "de", "fr"];

export const LOCALE_LABEL: Record<string, string> = {
  en: "English",
  de: "Deutsch",
  fr: "Français",
};

/* ── reading the state ────────────────────────────────────────────────────── */

export const text = (
  state: PlaygroundState,
  id: string,
  fallback: string,
): string => {
  const value = state[id];
  return typeof value === "string" && value !== "" ? value : fallback;
};

export const isOn = (state: PlaygroundState, id: string): boolean =>
  state[id] === true;

export const datasetOf = (state: PlaygroundState): DatasetId => {
  const value = text(state, "dataset", "spend") as DatasetId;
  return DATASET_ORDER.includes(value) ? value : "spend";
};

/** The parts as the caller hands them over, formatted or not. */
export const itemsOf = (state: PlaygroundState): BreakdownItem[] => {
  const items = DATASETS[datasetOf(state)].items;
  return isOn(state, "format") ? items : plainItems(items);
};

/** The summary strip — nothing when the lever is off. */
export const statsOf = (state: PlaygroundState): BreakdownStat[] =>
  isOn(state, "stats") ? DATASETS[datasetOf(state)].stats : [];

/** The button's label — the empty string means the card renders no button. */
export const ctaLabelOf = (state: PlaygroundState): string =>
  isOn(state, "cta") ? DATASETS[datasetOf(state)].cta : "";

/** The pinned CTA variant, or null when the card's surface decides. */
export const ctaVariantOf = (state: PlaygroundState): string | null => {
  const value = text(state, "ctaVariant", "auto");
  return value === "auto" ? null : value;
};

export const toneOf = (state: PlaygroundState): SurfaceTone =>
  text(state, "tone", "none") as SurfaceTone;

export const cornerOf = (state: PlaygroundState): string =>
  text(state, "corner", "auto");

/* ── what the tag is allowed to carry ─────────────────────────────────────── */

/** Every attribute name the emitter may print, so a test can refuse the rest. */
export const printedAttributes = (): string[] => [
  "title",
  "caption",
  "items",
  "stats",
  "ctaLabel",
  "onCta",
  "loading",
  "ctaVariant",
  "variant",
  "tone",
  "padding",
  "corner",
  "raisedSurface",
];

/** The props whose printed value is a string literal rather than an attribute. */
const lit = (value: string): string => `"${value}"`;

/**
 * The attributes to print, in the order a reader should read them: what the card
 * says, then what it splits, then the button, then the surface it sits on. Only
 * off-default ones — a card wearing its own defaults does not recite them.
 */
export function cardAttributes(state: PlaygroundState): string[] {
  const out: string[] = [];
  out.push(`title=${lit(text(state, "title", DATASETS[datasetOf(state)].title))}`);
  const caption = state["caption"];
  if (typeof caption === "string" && caption !== "") out.push(`caption=${lit(caption)}`);
  out.push("items={ITEMS}");
  if (isOn(state, "stats")) out.push("stats={STATS}");
  const cta = ctaLabelOf(state);
  if (cta !== "") {
    out.push(`ctaLabel=${lit(cta)}`);
    if (isOn(state, "report")) {
      out.push(
        `onCta={() => setEvents((prev) => [...prev.slice(-3), ${lit(`onCta → ${cta}`)}])}`,
      );
    }
    // A variant is a property of a button that exists. With no label there is no
    // button, and printing a pinned variant would describe furniture that was
    // never delivered.
    const ctaVariant = ctaVariantOf(state);
    if (ctaVariant !== null) out.push(`ctaVariant=${lit(ctaVariant)}`);
  }
  if (isOn(state, "loading")) out.push("loading");
  const variant = text(state, "variant", "outlined");
  if (variant !== "outlined") out.push(`variant=${lit(variant)}`);
  const tone = toneOf(state);
  if (tone !== "none") out.push(`tone=${lit(tone)}`);
  const padding = text(state, "padding", "md");
  if (padding !== "md") out.push(`padding=${lit(padding)}`);
  const corner = cornerOf(state);
  if (corner !== "auto") out.push(`corner=${lit(corner)}`);
  if (isOn(state, "raisedSurface")) out.push("raisedSurface");
  return out;
}

/** The one line a pinned CTA owes the reader: what the surface would have given. */
export const impliedCtaVariant = (state: PlaygroundState): string =>
  SURFACE_TO_BUTTON[text(state, "variant", "outlined")] ?? "solid";

/* ── the data, declared once and printed verbatim ─────────────────────────── */

const itemLiteral = (item: BreakdownItem): string => {
  const bits = [`id: ${lit(item.id)}`, `label: ${lit(item.label)}`, `value: ${item.value}`];
  if (item.displayValue !== undefined) bits.push(`displayValue: ${lit(item.displayValue)}`);
  if (item.tone !== undefined) bits.push(`tone: ${lit(item.tone)}`);
  return `{ ${bits.join(", ")} }`;
};

/** The lines above the component: the parts, and the strip when there is one. */
export function dataDecls(state: PlaygroundState): string[] {
  const decls: string[] = [];
  const items = itemsOf(state);
  decls.push(
    `const ITEMS: BreakdownItem[] = [\n${items
      .map((item) => `  ${itemLiteral(item)},`)
      .join("\n")}\n];`,
  );
  const stats = statsOf(state);
  if (stats.length > 0) {
    decls.push(
      `const STATS: BreakdownStat[] = [${stats
        .map((stat) => `{ label: ${lit(stat.label)}, value: ${lit(stat.value)} }`)
        .join(", ")}];`,
    );
  }
  return decls;
}

/* ── the snippet ──────────────────────────────────────────────────────────── */

export function breakdownCardCode(context: PlaygroundCodeContext): string {
  const { state, h } = context;
  const language = text(state, "language", "en");
  const reporting = isOn(state, "report") && ctaLabelOf(state) !== "";
  const withStats = isOn(state, "stats");

  const names: string[] = ["BreakdownCard"];
  if (language !== "en") names.push("I18nProvider");
  const types: string[] = ["BreakdownItem"];
  if (withStats) types.push("BreakdownStat");

  const imports = [...names, ...types.map((name) => `type ${name}`)];
  const decls = dataDecls(state);
  if (reporting) decls.unshift('import { useState } from "react";');

  const body: string[] = [];
  body.push("export default function BreakdownCardDemo() {");
  if (reporting) body.push('  const [events, setEvents] = useState<string[]>([]);');
  body.push("");
  body.push("  return (");
  if (language !== "en") {
    body.push(
      `    <I18nProvider locales={{}} locale="${language}" detect={false} updateDocument={false}>`,
    );
  }
  body.push('    <div className="mx-auto w-full max-w-xl">');
  body.push("      <BreakdownCard");
  cardAttributes(state).forEach((attribute) => {
    body.push(`        ${attribute}`);
  });
  body.push("      />");
  if (reporting) {
    body.push(
      '      <ul className="flex min-h-[52px] w-full flex-col gap-1 rounded-lg border border-dashed border-neutral-300 p-2 text-[11px] dark:border-neutral-700">',
    );
    body.push("        {events.map((line, index) => (");
    body.push(
      '          <li className="font-mono text-neutral-500 dark:text-neutral-400" key={`${index}:${line}`}>',
    );
    body.push("            {line}");
    body.push("          </li>");
    body.push("        ))}");
    body.push("      </ul>");
  }
  body.push("    </div>");
  if (language !== "en") body.push("    </I18nProvider>");
  body.push("  );");
  body.push("}");

  return h.snippet({ imports, decls, body: body.join("\n") });
}

/* ── the fields ───────────────────────────────────────────────────────────── */

const withCta = (state: PlaygroundState): boolean => isOn(state, "cta");

export const BREAKDOWN_FIELDS: PlaygroundField[] = [
  {
    id: "title",
    label: "Title",
    group: "card",
    kind: "text",
    default: DATASETS.spend.title,
    prop: "title",
  },
  {
    id: "caption",
    label: "Caption",
    group: "card",
    kind: "text",
    default: DATASETS.spend.caption,
    docDefault: "",
    prop: "caption",
  },
  {
    id: "dataset",
    label: "Deck",
    group: "parts",
    kind: "custom",
    default: "spend",
    emit: () => null,
    // One knob owns three fields: the deck is the title, the caption and the
    // parts together, and a preview that changed only the numbers while the
    // heading went on talking about cloud spend would be lying about both.
    render: ({ state, set }) =>
      createElement(MultiToggle, {
        fullWidth: true,
        size: "sm",
        options: DATASET_ORDER.map((id) => option(id, DATASET_LABEL[id])),
        value: datasetOf(state),
        onChange: (next: string) => {
          const deck = (DATASET_ORDER as string[]).includes(next)
            ? (next as DatasetId)
            : "spend";
          set("dataset", deck);
          set("title", DATASETS[deck].title);
          set("caption", DATASETS[deck].caption);
        },
      }),
  },
  {
    id: "format",
    label: "Formatted values",
    group: "parts",
    kind: "toggle",
    default: true,
    prop: null,
  },
  {
    id: "stats",
    label: "Summary strip",
    group: "parts",
    kind: "toggle",
    default: true,
    docDefault: false,
    prop: "stats",
  },
  {
    id: "cta",
    label: "Call to action",
    group: "parts",
    kind: "toggle",
    default: true,
    docDefault: false,
    prop: "ctaLabel",
  },
  {
    id: "report",
    label: "Report the button press",
    group: "parts",
    kind: "toggle",
    default: true,
    prop: null,
  },
  {
    id: "ctaVariant",
    label: "CTA variant",
    group: "parts",
    kind: "choice",
    default: "auto",
    prop: "ctaVariant",
    options: CTA_VARIANTS.map((value) => option(value)),
    control: "select",
    when: withCta,
  },
  {
    id: "loading",
    label: "Loading",
    group: "parts",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: "loading",
  },
  {
    id: "variant",
    label: "Surface",
    group: "surface",
    kind: "choice",
    default: "outlined",
    docDefault: "outlined",
    prop: "variant",
    options: VARIANTS.map((value) => option(value)),
    control: "select",
  },
  {
    id: "tone",
    label: "Tone",
    group: "surface",
    kind: "custom",
    default: "none",
    prop: "tone",
    emit: (value) => (value === "none" ? null : `tone=${JSON.stringify(value)}`),
    render: ({ state, set }) =>
      createElement(SurfaceToneSwatches, {
        // The card's own default is "none" — the comment above the prop saying
        // "neutral" is a comment, not a default.
        value: toneOf(state),
        onSelect: (next) => set("tone", String(next)),
      }),
  },
  {
    id: "padding",
    label: "Padding",
    group: "surface",
    kind: "choice",
    default: "md",
    docDefault: "md",
    prop: "padding",
    options: PADDINGS.map((value) => option(value)),
    control: "select",
  },
  {
    id: "corner",
    label: "Corner",
    group: "surface",
    kind: "choice",
    default: "auto",
    prop: "corner",
    options: CORNERS.map((value) => option(value)),
    control: "select",
  },
  {
    id: "raisedSurface",
    label: "Raised surface",
    group: "surface",
    kind: "toggle",
    default: false,
    docDefault: false,
    prop: "raisedSurface",
  },
  {
    id: "language",
    label: "Provider language",
    group: "language",
    kind: "choice",
    default: "en",
    prop: null,
    options: LOCALES.map((id) => option(id, LOCALE_LABEL[id])),
    control: "select",
  },
];

export const BREAKDOWN_GROUPS: PlaygroundGroup[] = [
  { id: "card", title: "The card", defaultOpen: true },
  { id: "parts", title: "The parts", defaultOpen: true },
  { id: "surface", title: "Surface" },
  { id: "language", title: "Language" },
];

export const breakdownConfig: PlaygroundConfig = {
  groups: BREAKDOWN_GROUPS,
  fields: BREAKDOWN_FIELDS,
};
