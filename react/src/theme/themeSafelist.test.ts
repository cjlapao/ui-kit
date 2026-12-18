import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  TRUE_COLORS,
  ALERT_VARIANTS,
  getAlertVariantTokens,
  getBadgeColorClasses,
  getBreadcrumbToneTokens,
  getButtonActiveClasses,
  getButtonActiveHoverClasses,
  getButtonColorClasses,
  getButtonHoverClasses,
  getButtonOpenClasses,
  getToggleVariantTokens,
  getAppDividerToneTokens,
  getInputVariantTokens,
  getCheckboxControlTokens,
  getCheckboxGlassCheckedTokens,
  getCollapsibleHelpToneTokens,
  getMultiToggleColorTokens,
  getMultiToggleVariantTokens,
  getPanelToneStyles,
  getPillColorClasses,
  getRadioControlTokens,
  getRadioGlassDotTokens,
  getRadioHoverTokens,
  getRadioRestTintTokens,
  getSidebarSurfaceTokens,
  getSideMenuItemTokens,
  getSelectedRowTokens,
  getStatTileColorClasses,
  getStepperTonePalette,
  getSubItemHoverClasses,
  getTreeRowTokens,
  getOptionRowWashClasses,
  getOptionSelectedClasses,
  getSurfaceActiveTokens,
  getSurfaceHoverTokens,
  getSurfaceTriggerTokens,
  getSurfaceVariantClasses,
  INPUT_VARIANTS,
  BUTTON_VARIANTS,
  TOGGLE_VARIANTS,
  SURFACE_VARIANTS,
  SURFACE_TRANSPARENCIES,
  getTabsColorTokens,
  type SidebarVariant,
} from "./Theme";

import {
  getActiveTitleTint,
  getRowHover,
} from "../components/WorkflowTracker/surfaces";

/**
 * The theme builds its per-tone classes with template literals
 * (`bg-${color}-500`), which Tailwind's scanner can never see. They exist in
 * the stylesheet **only** if `scripts/generate-safelist.mjs` declares their
 * shape — and when it does not, the class is simply absent and the property
 * silently falls back.
 *
 * That failure is invisible in review and mostly invisible on screen: a
 * missing `border-{c}-400/40` leaves `border` resolving to `currentColor`,
 * which painted a near-black rule around a blue pill. Sixteen shapes were
 * missing for all 21 tones when this test was written, including Panel's
 * `muted` copy, its overlay gradient and decoration, StatCard's decoration
 * corner and Tabs' segmented container.
 *
 * This reads the built stylesheet, so it only runs after a build.
 */
const DIST = resolve(process.cwd(), "dist/index.css");

const collect = (value: unknown, into: Set<string>): void => {
  if (typeof value === "string") {
    for (const cls of value.split(/\s+/)) if (cls) into.add(cls);
  } else if (value && typeof value === "object") {
    for (const v of Object.values(value)) collect(v, into);
  }
};

/** Every class the theme generates, across every tone. */
const generatedClasses = (): Set<string> => {
  const out = new Set<string>();
  for (const tone of TRUE_COLORS) {
    for (const variant of SURFACE_VARIANTS) {
      for (const transparency of SURFACE_TRANSPARENCIES) {
        collect(getSurfaceVariantClasses(variant, tone, { transparency }), out);
      }
    }
    collect(getPanelToneStyles(tone), out);
    // The callout family — Alert and Toast share this table, and its `solid`
    // rim and `tonal` fill are built entirely from template literals. Walking
    // it for the first time turned up five shapes the generator had never
    // emitted: `border-{c}-600`, `dark:border-{c}-600`, `text-{c}-950` and the
    // `/95` detail alpha, plus `dark:hover:text-{c}-950`, which has been
    // missing since before this variant existed — the dismiss has been hovering
    // to its own rest colour. A missing rim shape does not fail loudly: the
    // border falls back to `currentColor`, so `alertRim.test.ts` would be
    // measuring a colour the stylesheet never contained.
    for (const variant of ALERT_VARIANTS) {
      collect(getAlertVariantTokens(tone, variant), out);
    }
    // Container hover, pressed and rim — every variant, and every rim kind
    // either kit may ask for. This walk is the reason the shape list is in the
    // generator at all: Panel used to build its hover string inline, outside
    // every getter, which is exactly how `dark:hover:bg-{c}-900/20` shipped for
    // two releases with no rule behind it.
    for (const variant of SURFACE_VARIANTS) {
      for (const rimKind of ["border", "ring", "none"] as const) {
        collect(getSurfaceHoverTokens(variant, tone, rimKind), out);
      }
    }
    // The sustained-selection rim (`Panel active`) — same template-literal
    // grammar as the hover rim, same obligation on the generator.
    collect(getSurfaceActiveTokens(tone), out);
    // The field fill override. `fieldFillFor` and the `ghost` ladder both build
    // their classes by template literal, so every variant × hue pair has to be
    // in the stylesheet; `fieldFillFor`'s `neutral` answers are plain literals,
    // which is the one case the scanner already sees on its own.
    for (const variant of INPUT_VARIANTS) {
      collect(
        getInputVariantTokens(variant, tone, "auto", { fillTone: tone }),
        out,
      );
    }
    collect(getMultiToggleColorTokens(tone), out);
    collect(getMultiToggleVariantTokens(tone), out);
    collect(getStatTileColorClasses(tone), out);
    collect(getTabsColorTokens(tone), out);
    collect(getStepperTonePalette(tone), out);
    collect(getBadgeColorClasses(tone), out);
    collect(getSurfaceTriggerTokens(tone), out);
    collect(getBreadcrumbToneTokens(tone), out);
    collect(getCollapsibleHelpToneTokens(tone), out);
    collect(getAppDividerToneTokens(tone), out);
    collect(getSideMenuItemTokens(tone), out);
    // Menu's `washSelected` fill — faded wash + toned copy, per tone.
    collect(getSelectedRowTokens(tone), out);
    // The Tree/FileTree row ladder — chosen fill and hued hover, per tone
    // and variant. The whole row surface lives in this one table, so the
    // whole row surface has to exist in the stylesheet.
    for (const rowVariant of ["soft", "solid"] as const) {
      collect(getTreeRowTokens(tone, rowVariant), out);
    }
    // The WorkflowTracker's expanded step row — the pointer's wash per hue and
    // per card (opaque / see-through), and the copy the active step's title
    // wears. All three are built by template literal in `surfaces.ts`, so a hue
    // the generator has never heard of would leave a selected step with a bold
    // word in the wrong colour and a row painting nothing under the pointer.
    collect(getRowHover(tone, false), out);
    collect(getRowHover(tone, true), out);
    collect(getActiveTitleTint(tone), out);
    // ActivityFeed sub-row hover — wash and dot lift, per tone.
    collect(getSubItemHoverClasses(tone), out);
    // The popup family's toned row washes — pointer/cursor wash and the
    // selected triple, per tone (`optionHoverTone` / `optionSelectedTone`).
    collect(getOptionRowWashClasses(tone), out);
    collect(getOptionSelectedClasses(tone), out);
    // The control family — Checkbox's box and Radio's circle are drawn from
    // getter-built template literals: the checked fill and ring border, the
    // dot, the glass tint and the focus ring. A shape the generator never
    // emitted leaves the checked box painting nothing but its border.
    collect(getCheckboxControlTokens(tone), out);
    collect(getCheckboxGlassCheckedTokens(tone), out);
    collect(getRadioControlTokens(tone), out);
    collect(getRadioGlassDotTokens(tone), out);
    // The hover rim and the rest wash — the pointer's rung and the identity
    // fill glass/ghost carry while unselected. The glass wash's `bg-{c}-100/45`
    // step is new to the generator; the ghost steps ride the field recipes.
    collect(getRadioHoverTokens(tone), out);
    for (const variant of INPUT_VARIANTS) {
      collect(getRadioRestTintTokens(variant, tone), out);
    }
    // The paint an open popup's trigger keeps on — every variant's hover rung
    // rewritten to `aria-expanded:`. Derived, not hand-written, which is
    // precisely why it needs walking here: retune one hover token and the new
    // shade must already be in the generator, or the open trigger silently
    // paints nothing.
    for (const variant of BUTTON_VARIANTS) {
      collect(getButtonOpenClasses(variant, tone), out);
    }
    // `simple`'s four rungs walked in their own right, not only through their
    // open-state twin above: it is the variant whose fill *is* the affordance,
    // and the only one wearing four different shades of its tone at once, so a
    // shape missing from the generator would leave a state painting nothing
    // where nothing else carries the meaning either.
    collect(getButtonColorClasses("simple", tone), out);
    collect(getButtonHoverClasses("simple", tone), out);
    collect(getButtonActiveClasses("simple", tone), out);
    collect(getButtonActiveHoverClasses("simple", tone), out);
    // The toggle tracks, all six rungs: `getToggleVariantTokens` builds the
    // on-state fill from the tone the same way, and `simple`'s is the button's
    // active rung — a shade no other toggle was using before.
    for (const variant of TOGGLE_VARIANTS) {
      collect(getToggleVariantTokens(tone, variant), out);
    }
    for (const variant of ["solid", "soft", "outline"] as const) {
      collect(getPillColorClasses(tone, variant), out);
    }
    for (const variant of [
      "sidebar",
      "inset",
      "floating",
      "glass",
      "floating-glass",
    ] satisfies SidebarVariant[]) {
      collect(getSidebarSurfaceTokens(variant, tone), out);
    }
  }
  return out;
};

/** Tailwind escapes `:` and `/` in the selector it emits. */
const escapeClass = (cls: string): string =>
  cls.replace(/[^\w-]/g, char => `\\${char}`);

describe("theme tokens are safelisted", () => {
  it.runIf(existsSync(DIST))(
    "every generated per-tone class exists in the built stylesheet",
    () => {
      const css = readFileSync(DIST, "utf8");
      const toned = new RegExp(`-(${TRUE_COLORS.join("|")})-`);

      const missing = [...generatedClasses()]
        // Only tone-bearing classes are the safelist's business; static ones
        // are scanned straight out of the component source.
        .filter((cls) => toned.test(cls))
        .filter((cls) => !css.includes(escapeClass(cls)));

      // Report the shape, not 21 near-identical lines.
      const shapes = [...new Set(missing.map((cls) => cls.replace(toned, "-{tone}-")))];
      expect(shapes).toEqual([]);
    },
  );

  it("collects a meaningful number of classes to check", () => {
    expect(generatedClasses().size).toBeGreaterThan(500);
  });
});
