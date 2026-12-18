/**
 * The one source for everything the empty state page shows that is **not** a
 * prop: the copy the reader can fill in with one click, the custom footer the
 * `actions` prop replaces the generated button with, the icon names the plate
 * offers, and the readers the stage uses to coerce what the controls deliver
 * (choice controls hand over strings, so a value the component reads as a
 * number or an element is converted here, once, rather than in two places).
 *
 * Nothing in this file is random. The Code view prints the very object the
 * preview mounts, so a fixture that changed between renders would paint pixels
 * the snippet could not account for.
 */
import { Button } from "@cjlapao/ui-kit";
import type { ControlSize, EmptyStateSize } from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground";

/** The copy the one-click fill writes into the two text fields. */
export const TITLE_TEXT = "All caught up";
export const SUBTITLE_TEXT =
  "Connect your first workspace or import data to see activity here.";
export const ACTION_LABEL_TEXT = "Create workspace";

/**
 * Registry names the plate offers. Every one of these is a real key in the
 * kit's icon registry — the entry point for the missing-glyph path is
 * {@link UNKNOWN_ICON_NAME}, which is deliberately not.
 */
export const ICON_NAMES = ["Add", "Search", "Container", "CloudOff", "Info"] as const;

/** Not in the registry, so `CustomIcon` warns and paints its placeholder. */
export const UNKNOWN_ICON_NAME = "Zephyr";

/**
 * `iconSize` is a class string, not a scale token: the component hands it
 * straight to the icon renderer, which merges it into the icon's own class
 * list. These are the dimensions the five `size` steps would have chosen, so
 * the control can say "the same 48 px the md step picks, but on the xs card".
 *
 * Mirrored from the component's private `SIZE_STYLES`; the snippet test reads
 * the table out of `react/src/components/EmptyState.tsx` and fails if the two
 * ever disagree.
 */
export const ICON_SIZE_LADDER: { label: string; value: string }[] = [
  { label: "From size", value: "" },
  { label: "32 px", value: "h-8 w-8" },
  { label: "40 px", value: "h-10 w-10" },
  { label: "48 px", value: "h-12 w-12" },
  { label: "56 px", value: "h-14 w-14" },
  { label: "64 px", value: "h-16 w-16" },
];

/** The five density steps, with the class each one picks for the glyph. */
export const SIZE_STYLES_MIRROR: Record<
  EmptyStateSize,
  {
    icon: string;
    iconPad: string;
    title: string;
    subtitle: string;
    gap: string;
    actionGap: string;
    action: ControlSize;
  }
> = {
  xs: { icon: "h-8 w-8", iconPad: "p-2", title: "text-sm", subtitle: "text-xs", gap: "gap-2", actionGap: "mt-3", action: "xs" },
  sm: { icon: "h-10 w-10", iconPad: "p-2.5", title: "text-base", subtitle: "text-xs", gap: "gap-2.5", actionGap: "mt-4", action: "xs" },
  md: { icon: "h-12 w-12", iconPad: "p-3", title: "text-lg", subtitle: "text-sm", gap: "gap-3", actionGap: "mt-4", action: "sm" },
  lg: { icon: "h-14 w-14", iconPad: "p-3.5", title: "text-xl", subtitle: "text-base", gap: "gap-3.5", actionGap: "mt-5", action: "md" },
  xl: { icon: "h-16 w-16", iconPad: "p-4", title: "text-2xl", subtitle: "text-lg", gap: "gap-4", actionGap: "mt-6", action: "md" },
};

/**
 * The custom footer the `actions` prop mounts in place of the generated
 * button. Printed by the same call that mounts it, so the Code view cannot
 * describe buttons the plate is not showing.
 */
export const FOOTER_NAMES = { Button };

export function footerActions(): unknown[] {
  return [
    <Button key="primary" size="sm" variant="solid" color="blue">
      Import data
    </Button>,
    <Button key="secondary" size="sm" variant="ghost" color="neutral">
      Read the guide
    </Button>,
  ];
}

/** Verbatim source for the footer, used when the fixture prints as source. */
export const FOOTER_SOURCE = [
  "[",
  '  <Button key="primary" size="sm" variant="solid" color="blue">',
  "    Import data",
  "  </Button>,",
  '  <Button key="secondary" size="sm" variant="ghost" color="neutral">',
  "    Read the guide",
  "  </Button>,",
  "]",
].join("\n");

// ── Readers ────────────────────────────────────────────────────────────────
// Choice controls deliver strings; the component reads some of these props as
// `undefined`, others as a class string. Converting once here keeps the mount
// and the printed snippet in step.

const str = (state: PlaygroundState, id: string): string =>
  typeof state[id] === "string" ? (state[id] as string) : "";

/** Empty string means "the component's own default", so: undefined. */
export const textOf = (state: PlaygroundState, id: string): string | undefined => {
  const value = str(state, id);
  return value === "" ? undefined : value;
};

export const iconOf = (state: PlaygroundState): string => str(state, "icon");

export const iconSizeOf = (state: PlaygroundState): string | undefined =>
  textOf(state, "iconSize");

export const iconColorOf = (state: PlaygroundState): string | undefined =>
  textOf(state, "iconColor");

export const colorOf = (state: PlaygroundState): string | undefined =>
  textOf(state, "color");

export const actionLeadingIconOf = (
  state: PlaygroundState,
): string | undefined => textOf(state, "actionLeadingIcon");

export const sizeOf = (state: PlaygroundState): EmptyStateSize =>
  (str(state, "size") || "md") as EmptyStateSize;

/** `true` when the custom footer stands in for the generated button. */
export const customFooterOnOf = (state: PlaygroundState): boolean =>
  state.customFooter === true;

/** The variants whose own fill is see-through, so the glass props apply. */
export const GLASS_VARIANTS = ["glass", "liquid-glass", "default"] as const;

export const isGlassVariant = (state: PlaygroundState): boolean =>
  (GLASS_VARIANTS as readonly string[]).includes(str(state, "variant"));

/** `plain` draws no card at all — the corner/padding/outline props go unused. */
export const isPlainVariant = (state: PlaygroundState): boolean =>
  str(state, "variant") === "plain" ||
  (state.disableBorder === true && state.transparentBackground === true);

/** The heading the plate wears above the card. */
export function captionOf(state: PlaygroundState): string {
  const title = str(state, "title");
  const subtitle = str(state, "subtitle");
  const copy = [title, subtitle].filter(Boolean).join(" · ");
  const surface = isPlainVariant(state) ? "no card" : `${str(state, "variant")} card`;
  return copy === "" ? `Empty state on a ${surface} — no copy` : `${copy} on a ${surface}`;
}
