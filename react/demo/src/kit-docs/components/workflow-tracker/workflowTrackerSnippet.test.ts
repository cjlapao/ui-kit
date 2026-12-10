/**
 * Guards for the Workflow Tracker playground's Code view. Every claim the snippet makes is
 * checked against the emitter's real output and against what
 * react/src/components/WorkflowTracker/ actually says — the defaults in WorkflowTracker.tsx,
 * the label dictionary in chrome.ts, the legend order in WorkflowTimeline.tsx. Nothing here
 * is remembered from a spec: where a line disagrees with the source, the source wins and
 * this file is wrong.
 */
import { readFileSync } from "node:fs";
import { JsxEmit, ModuleKind, ScriptTarget, transpileModule } from "typescript";
import { describe, expect, it } from "vitest";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { createEmitter } from "../../shared/playground/emit";
import type { PlaygroundState, PlaygroundValue } from "../../shared/playground/schema";
import {
  WORKFLOW_FIELDS,
  printedAttributes,
  workflowCode,
  workflowConfig,
} from "./workflowTrackerPlayground";
import {
  COPY_PRESETS,
  DEFAULT_ENGLISH,
  SELECTORS,
  WORKFLOW_ACTION_PROPS,
  WORKFLOW_DATA_PROPS,
  WORKFLOW_LABEL_PROPS,
  WORKFLOW_PART_PROPS,
  WORKFLOW_STEP_PROPS,
  WORKFLOW_SUBSTEP_PROPS,
  WORKFLOW_TRACKER_PROPS,
} from "./workflowTrackerFixture";

import collapsibleRailCode from "./examples/CollapsibleRail.tsx?raw";
import composablePartsCode from "./examples/ComposableParts.tsx?raw";
import detailsCardCode from "./examples/DetailsCard.tsx?raw";
import lockedStagesCode from "./examples/LockedStages.tsx?raw";
import releasePipelineCode from "./examples/ReleasePipeline.tsx?raw";
import statesCode from "./examples/States.tsx?raw";
import subStepCapCode from "./examples/SubStepCap.tsx?raw";
import vendorOnboardingCode from "./examples/VendorOnboarding.tsx?raw";
import scrollToActiveCode from "./examples/ScrollToActive.tsx?raw";
import pageCode from "./WorkflowTrackerPage.tsx?raw";
import stageCode from "./WorkflowTrackerPlayground.tsx?raw";

/* ------------------------------------------------------------------ harness */

const seeds = (changes: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of WORKFLOW_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default as PlaygroundValue;
  }
  return Object.assign(state, changes) as PlaygroundState;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = seeds(changes);
  return workflowCode({ state, data: {}, h: createEmitter(workflowConfig, state) });
};

/** The element's own attribute run, comments gone and whitespace flattened. */
const tagOf = (changes: Partial<PlaygroundState> = {}): string => {
  const code = snippet(changes);
  const start = code.indexOf("<WorkflowTracker");
  if (start < 0) throw new Error("the snippet prints no tracker");
  const end = code.indexOf("/>", start);
  return code
    .slice(start + "<WorkflowTracker".length, end)
    .split("\n")
    .filter((line) => !line.trim().startsWith("//"))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
};

const has = (changes: Partial<PlaygroundState>, attribute: string): boolean =>
  // A name is only an attribute when it stands at a boundary and is either followed by
  // `=` or stands alone, which is how a boolean prop prints.
  new RegExp(`(^|[\\s])${attribute}(=|[\\s]|$)`).test(tagOf(changes));

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const SOURCE = {
  composite: () =>
    read("../../../../../../react/src/components/WorkflowTracker/WorkflowTracker.tsx"),
  timeline: () =>
    read("../../../../../../react/src/components/WorkflowTracker/WorkflowTimeline.tsx"),
  chrome: () => read("../../../../../../react/src/components/WorkflowTracker/chrome.ts"),
  types: () => read("../../../../../../react/src/components/WorkflowTracker/types.ts"),
  rail: () =>
    read("../../../../../../react/src/components/WorkflowTracker/WorkflowTrackerRail.tsx"),
  skeleton: () =>
    read("../../../../../../react/src/components/WorkflowTracker/WorkflowSkeleton.tsx"),
  actions: () =>
    read("../../../../../../react/src/components/WorkflowTracker/WorkflowQuickActions.tsx"),
  details: () =>
    read("../../../../../../react/src/components/WorkflowTracker/WorkflowDetailsCard.tsx"),
  footer: () =>
    read("../../../../../../react/src/components/WorkflowTracker/useWorkflowFooterResize.ts"),
  node: () =>
    read("../../../../../../react/src/components/WorkflowTracker/WorkflowStatusNode.tsx"),
  registry: () => read("../../../../../../react/src/icons/registry.ts"),
};

const allSources = (): string =>
  [
    SOURCE.composite,
    SOURCE.timeline,
    SOURCE.chrome,
    SOURCE.types,
    SOURCE.rail,
    SOURCE.skeleton,
    SOURCE.actions,
    SOURCE.details,
    SOURCE.footer,
    SOURCE.node,
  ].reduce((text, one) => `${text}\n${one()}`, "");

/* --------------------------------------------------- the snippet, at its defaults */

describe("the snippet as it arrives", () => {
  it("imports the composite and the mark it hands the header", () => {
    const code = snippet();
    expect(code).toContain('import { WorkflowTracker, CustomIcon } from "@cjlapao/ui-kit";');
    expect(code).toContain('import type { WorkflowData } from "@cjlapao/ui-kit";');
    expect(code).toContain("export default function WorkflowTrackerDemo() {");
  });

  it("prints the workflow as data, in the order the reader wrote it", () => {
    const code = snippet();
    expect(code).toContain("const WORKFLOW: WorkflowData = {");
    expect(code).toContain('  eyebrow: "VENDOR ONBOARDING - REQ-4128",');
    expect(code).toContain('  title: "Northwind Logistics GmbH",');
    expect(code).toContain('  icon: <CustomIcon icon="Rocket" customSize={22} tone="blue" />,');
    expect(code).toContain('    { id: "intake", label: "Request submitted", status: "done", meta: "2m" },');
    expect(code).toContain("data={WORKFLOW}");
  });

  it("keeps the preset's own live value out of the snippet", () => {
    // The vendor workflow ships live: true, so overriding it is news and leaving it is not.
    expect(snippet()).not.toMatch(/\blive:/);
    expect(snippet({ live: "false" })).toContain("  live: false,");
    expect(snippet({ workflow: "single", live: "true" })).toContain("  live: true,");
    expect(snippet({ workflow: "single" })).not.toMatch(/\blive:/);
  });

  it("hands back the three handlers it was told to, and only those", () => {
    expect(snippet()).toContain("onStepSelect={selectStep}");
    expect(snippet()).toContain("onStepAction={runAction}");
    expect(snippet()).not.toContain("onSubStepSelect");
    expect(snippet({ subStepSelectable: true })).toContain("onSubStepSelect={selectSubStep}");
    expect(snippet({ selectable: false })).not.toContain("onStepSelect");
    expect(snippet({ quickActions: false })).not.toContain("onStepAction");
    // The stubs are only written when the props that need them are there.
    expect(snippet({ quickActions: false })).toContain("const selectStep = (stepId: string) => {");
    expect(snippet({ quickActions: false, selectable: false })).not.toContain("const selectStep");
  });

  it("prints nothing the component already defaults to", () => {
    for (const attribute of [
      "variant",
      "cardTone",
      "corner",
      "iconCorner",
      "padding",
      "glassOpacity",
      "vibrancy",
      "specularMode",
      "raisedSurface",
      "maxWidth",
      "railWidth",
      "stickyRail",
      "fillHeight",
      "fillHeightOffset",
      "loading",
      "loadingRows",
      "maxVisibleSubSteps",
      "subStepLoadMode",
      "subStepOrder",
      "disableFutureSteps",
      "showHeader",
      "showLegend",
      "accentColor",
      "attentionColor",
      "autoProgressTone",
      "stepHoverColor",
      "stepActiveColor",
      "blockedColor",
      "failedColor",
      "mutedColor",
      "emptyState",
      "labels",
      "customStatuses",
      "translucentSurfaces",
    ]) {
      expect(has({}, attribute)).toBe(false);
    }
  });

  it("names the class a details node has to bring, and only when one exists", () => {
    expect(snippet()).toContain("const DETAILS_CLASS =");
    expect(snippet()).toContain("details: <p className={DETAILS_CLASS}>");
    // The empty workflow has no step, so there is no details node to frame.
    expect(snippet({ workflow: "empty" })).not.toContain("DETAILS_CLASS");
  });

  it("leaves no undefined behind and never prints an empty string attribute", () => {
    const code = snippet({ subStepCap: 3, subStepLoad: "button", copyLanguage: "de" });
    expect(code).not.toContain("undefined");
    expect(code).not.toContain('=""');
    expect(code).not.toMatch(/=\s*\n/);
  });
});

/* ------------------------------------------------------- what the reader copies out */

/** The compiler's own verdict on the snippet, which is what a reader pastes into a file. */
const syntaxErrors = (changes: Partial<PlaygroundState> = {}): string[] => {
  const out = transpileModule(snippet(changes), {
    reportDiagnostics: true,
    compilerOptions: {
      jsx: JsxEmit.ReactJSX,
      module: ModuleKind.ESNext,
      target: ScriptTarget.ES2020,
    },
  });
  return (out.diagnostics ?? []).map((diagnostic) => diagnostic.messageText.toString());
};

describe("the snippet is a file, not a rendering", () => {
  const states: [string, Partial<PlaygroundState>][] = [
    ["the onboarding default", {}],
    ["a release with a custom status", { workflow: "release", customStatus: true }],
    ["the empty workflow with its own words", { workflow: "empty", emptyWords: "Nothing queued" }],
    ["a single step, read-only", { workflow: "single", selectable: false, quickActions: false }],
    ["a capped tail that pages by hand", { subStepCap: 2, subStepLoad: "button", subStepOrder: "forward" }],
    ["the tallest glass card", { variant: "liquid-glass", cardTone: "violet", fillHeight: true, fillHeightOffset: "10vh" }],
    ["the loading skeleton", { loading: true, loadingRows: 2 }],
    ["German copy", { copyLanguage: "de" }],
    ["a pinned mid-stage", { activeStep: "middle", stickyRail: true }],
  ];
  for (const [name, changes] of states) {
    it(`compiles clean for ${name}`, () => {
      expect(syntaxErrors(changes)).toEqual([]);
    });
  }

});

/* ------------------------------------------------------------------ the gates */

describe("controls that only exist when they can do something", () => {
  it("hides the tint for the variants that paint no ground", () => {
    expect(has({ variant: "outlined" }, "cardTone")).toBe(false);
    expect(has({ variant: "none" }, "cardTone")).toBe(false);
    expect(has({ variant: "tonal", cardTone: "blue" }, "cardTone")).toBe(true);
    expect(snippet({ variant: "tonal", cardTone: "blue" })).toContain('cardTone="blue"');
  });

  it("keeps the glass trio for the variants that are see-through", () => {
    expect(has({ variant: "glass", glassOpacity: "frosted" }, "glassOpacity")).toBe(true);
    expect(snippet({ variant: "glass", glassOpacity: "frosted" })).toContain(
      'glassOpacity="frosted"',
    );
    expect(has({ variant: "outlined", glassOpacity: "frosted" }, "glassOpacity")).toBe(false);
    expect(has({ variant: "liquid-glass", vibrancy: "high" }, "vibrancy")).toBe(true);
    expect(has({ variant: "glass", vibrancy: "high" }, "vibrancy")).toBe(false);
    expect(has({ variant: "simple", specularMode: "halo" }, "specularMode")).toBe(true);
  });

  it("asks for a sub-step tail only when something is folded away", () => {
    expect(has({ subStepCap: 0 }, "maxVisibleSubSteps")).toBe(false);
    expect(has({ subStepCap: 2 }, "maxVisibleSubSteps")).toBe(true);
    expect(snippet({ subStepCap: 2 })).toContain("maxVisibleSubSteps={2}");
    expect(has({ subStepCap: 2 }, "subStepLoadMode")).toBe(false);
    expect(has({ subStepCap: 2, subStepLoad: "button" }, "subStepLoadMode")).toBe(true);
    expect(snippet({ subStepCap: 2, subStepLoad: "button" })).toContain(
      'subStepLoadMode="button"',
    );
    // A cap past the list folds nothing, so it earns no tail control either.
    expect(has({ subStepCap: 8 }, "subStepLoadMode")).toBe(false);
  });

  it("ties the offset to fill mode and the skeleton rows to loading", () => {
    expect(has({ fillHeight: false, fillHeightOffset: "88px" }, "fillHeightOffset")).toBe(false);
    expect(has({ fillHeight: true, fillHeightOffset: "88px" }, "fillHeightOffset")).toBe(true);
    expect(snippet({ fillHeight: true, fillHeightOffset: "10vh" })).toContain(
      'fillHeight\n      fillHeightOffset="10vh"',
    );
    expect(has({ loading: false, loadingRows: 3 }, "loadingRows")).toBe(false);
    expect(has({ loading: true, loadingRows: 3 }, "loadingRows")).toBe(true);
    expect(snippet({ loading: true, loadingRows: 3 })).toContain("loadingRows={3}");
  });

  it("offers the empty-state words only where a placeholder can appear", () => {
    expect(has({ workflow: "onboarding", emptyWords: "Nope" }, "emptyState")).toBe(false);
    expect(has({ workflow: "empty", emptyWords: "Nope" }, "emptyState")).toBe(true);
    expect(snippet({ workflow: "empty", emptyWords: "Nothing queued" })).toContain(
      'emptyState="Nothing queued"',
    );
  });

  it("hides the title mark once the header is gone or the workflow is loading", () => {
    expect(snippet({ showIcon: false })).not.toContain("CustomIcon");
    expect(snippet({ showHeader: false })).not.toContain("CustomIcon");
    expect(snippet({ loading: true })).not.toContain("CustomIcon");
  });

  it("registers the custom status only when a step uses it", () => {
    expect(has({ workflow: "onboarding", customStatus: true }, "customStatuses")).toBe(false);
    expect(has({ workflow: "release", customStatus: true }, "customStatuses")).toBe(true);
    const code = snippet({ workflow: "release", customStatus: true });
    expect(code).toContain("customStatuses={SHIPPING}");
    expect(code).toContain('icon: "Rocket"');
    expect(code).toContain('status: "shipping"');
    expect(code).toContain("WorkflowCustomStatusMap");
  });

  it("prints the label dictionary only when the reader asked for other words", () => {
    expect(snippet()).not.toContain("labels={COPY}");
    const code = snippet({ copyLanguage: "de" });
    expect(code).toContain("labels={COPY}");
    expect(code).toContain("const COPY: WorkflowTrackerLabels = {");
    expect(code).toContain(COPY_PRESETS.de.labels?.progress ?? "Fortschritt");
    expect(code).toContain('"statuses"'.replace('"', "").replace('"', ""));
  });
});

/* ------------------------------------------------------- the API table is honest */

describe("every attribute the Code view can print", () => {
  it("is a row of one of the page's tables", () => {
    const documented = new Set<string>(
      [
        ...WORKFLOW_TRACKER_PROPS,
        ...WORKFLOW_DATA_PROPS,
        ...WORKFLOW_STEP_PROPS,
        ...WORKFLOW_SUBSTEP_PROPS,
        ...WORKFLOW_ACTION_PROPS,
        ...WORKFLOW_LABEL_PROPS,
        ...WORKFLOW_PART_PROPS,
      ].flatMap((doc) => doc.name.split(" / ").map((part) => part.trim().split(" ")[0])),
    );
    for (const attribute of printedAttributes()) {
      expect(documented.has(attribute), attribute).toBe(true);
    }
  });

  it("is declared in the component's own types, or written into the composite", () => {
    const types = SOURCE.types();
    const written = SOURCE.composite();
    for (const doc of WORKFLOW_TRACKER_PROPS) {
      const name = doc.name.split(" ")[0];
      const declared = new RegExp(`\\b${name}\\??:`).test(types);
      const used = new RegExp(`\\b${name}\\b`).test(written);
      expect(declared || used, doc.name).toBe(true);
    }
  });

  it("keeps the parts' rows inside the files that declare them", () => {
    const parts = `${SOURCE.rail()}${SOURCE.composite()}`;
    for (const doc of WORKFLOW_PART_PROPS) {
      const first = doc.name.split(" / ")[0].trim();
      expect(parts.includes(first), doc.name).toBe(true);
    }
  });
});

/* ------------------------------------------- what the source really defaults to */

describe("the defaults the playground claims", () => {
  it("matches WorkflowTracker.tsx", () => {
    const composite = SOURCE.composite();
    for (const literal of [
      'variant = "outlined"',
      'cardTone = "none"',
      'glassOpacity = "light"',
      'raisedSurface = false',
      'maxWidth = 1180',
      'railWidth = 360',
      'stickyRail = false',
      'fillHeight = false',
      'fillHeightOffset = 0',
      'loading = false',
      'loadingRows = 6',
      'subStepLoadMode = "scroll"',
      'subStepOrder = "reverse"',
      'followActiveStep = true',
      'showHeader = true',
      'showLegend = true',
      'disableFutureSteps = false',
      'accentColor = "blue"',
      'attentionColor = "rose"',
      'blockedColor = "amber"',
      'failedColor = "red"',
      'mutedColor = "neutral"',
      "autoProgressTone = true",
      'stepHoverColor = "auto"',
      'stepActiveColor = "auto"',
    ]) {
      expect(composite, literal).toContain(literal);
    }
  });

  it("draws the LIVE dot from a hue name, never a colour", () => {
    expect(SOURCE.composite()).toContain("`bg-${accentColor}-500 dark:bg-${accentColor}-400`");
    expect(SOURCE.composite()).not.toMatch(/bg-\[#[0-9a-f]{3,6}\]/i);
  });

  it("lists the legend in the order the page repeats, without running", () => {
    const literal = /const LEGEND_ORDER: WorkflowStatus\[\] = \[([\s\S]*?)\];/.exec(
      SOURCE.timeline(),
    );
    if (!literal) throw new Error("no LEGEND_ORDER to check the legend against");
    expect(literal[1]).toContain('"in_progress"');
    expect(literal[1]).toContain('"not_started"');
    expect(literal[1]).not.toContain('"running"');
  });

  it("keeps every string of its own in the label dictionary", () => {
    const chrome = SOURCE.chrome();
    for (const value of Object.values(DEFAULT_ENGLISH)) {
      if (typeof value !== "string") continue;
      expect(chrome, value).toContain(value);
    }
    expect(chrome).toContain("resolveLabels");
    // The one word the family says that no label key reaches.
    expect(SOURCE.timeline()).toContain("Try again");
    expect(chrome).not.toMatch(/\bretry\??:/);
  });

  it("leaves the standalone rail's four names out of the composite's reach", () => {
    const rail = SOURCE.rail();
    for (const literal of [
      'expandLabel = "Expand workflow rail"',
      'collapseLabel = "Collapse workflow rail"',
      'footerLabel = "Workflow footer"',
      'footerResizeLabel = "Resize workflow footer"',
    ]) {
      expect(rail, literal).toContain(literal);
    }
    expect(SOURCE.composite()).not.toContain("footerResizable");
    expect(SOURCE.composite()).not.toContain("collapsible");
    expect(SOURCE.composite()).not.toContain("renderControls");
  });

  it("binds exactly one key handler, on the footer separator", () => {
    const sources = allSources();
    expect(SOURCE.footer()).toContain('event.key === "ArrowUp"');
    expect(SOURCE.footer()).toContain('event.key === "ArrowDown"');
    expect(SOURCE.footer()).toContain('event.key === "Home" ? 10');
    expect(SOURCE.footer()).toContain('event.key === "End" ? 80');
    expect(SOURCE.footer()).toContain("event.shiftKey ? 10 : 5");
    const handlers = sources.match(/onKeyDown/g) ?? [];
    expect(handlers.length).toBe(1);
    for (const key of ["Escape", "ArrowLeft", "ArrowRight"]) {
      expect(sources).not.toContain(`"${key}"`);
    }
    expect(sources).not.toContain('role="tab"');
    expect(sources).not.toContain("aria-live");
  });

  it("publishes the accessibility hooks the page describes", () => {
    const timeline = SOURCE.timeline();
    expect(timeline).toContain('aria-current={isActive ? "step" : undefined}');
    expect(timeline).toContain("aria-valuetext={`${progress}%`}");
    expect(timeline).toContain('role="status"');
    expect(timeline).toContain('data-slot="workflow-substeps-scroll-error"');
    expect(timeline).toContain("data-disabled");
    expect(SOURCE.composite()).toContain("aria-busy={loading || undefined}");
    expect(SOURCE.rail()).toContain("aria-busy={loading || undefined}");
    expect(SOURCE.skeleton()).toContain('aria-hidden="true"');
    expect(SOURCE.actions()).toContain('role="group"');
    expect(SOURCE.details()).toContain('role="region"');
    expect(SOURCE.footer()).toContain('"aria-orientation": "horizontal" as const');
  });

  it("uses a registry name for the mark it prints", () => {
    expect(SOURCE.registry()).toContain('| "Rocket"');
    expect(SOURCE.registry()).toContain("Rocket: Rocket,");
  });
});

/* ------------------------------------------- the selectors the stage reads back */

describe("the selectors the fixture claims are the component's own", () => {
  it("match markup the source writes", () => {
    const sources = allSources();
    const claimed: [string, string][] = [
      ['ol className="m-0 list-none p-0"', "the rail's ordered list"],
      ['space-y-2.5', "the nested sub-step box"],
      ["divide-y", "the step card's sub-step table"],
      ["gap-x-4", "the legend"],
      ['data-workflow-status-node', "the status glyph"],
      ["data-workflow-substep-live", "the nested row the run is on"],
      ["animate-pulse", "the skeletons"],
    ];
    for (const [needle, why] of claimed) {
      expect(sources, `${needle} (${why})`).toContain(needle);
    }
    const selectors = Object.values(SELECTORS).join(" ");
    expect(selectors).toContain('aria-current="step"');
    expect(selectors).toContain('role="group"');
    expect(selectors).toContain('role="region"');
    expect(selectors).toContain('role="progressbar"');
  });
});

/* ------------------------------------------------------------------ no citations */

describe("nothing the reader reads carries a source citation", () => {
  it("keeps file:line references out of the controls", () => {
    for (const field of WORKFLOW_FIELDS) {
      expect(hasCitation(field.label), field.label).toBe(false);
    }
    for (const group of workflowConfig.groups) {
      expect(hasCitation(group.title), group.title).toBe(false);
    }
  });

  it("keeps them out of the labels the snippet prints", () => {
    for (const preset of Object.values(COPY_PRESETS)) {
      expect(hasCitation(preset.label), preset.label).toBe(false);
    }
    expect(hasCitation(snippet({ copyLanguage: "ja" }))).toBe(false);
  });

  it("keeps them out of the examples and the page prose", () => {
    for (const [name, code] of Object.entries({
      CollapsibleRail: collapsibleRailCode,
      ComposableParts: composablePartsCode,
      DetailsCard: detailsCardCode,
      LockedStages: lockedStagesCode,
      ReleasePipeline: releasePipelineCode,
      States: statesCode,
      SubStepCap: subStepCapCode,
      VendorOnboarding: vendorOnboardingCode,
      ScrollToActive: scrollToActiveCode,
    })) {
      expect(/\.tsx?:\d/.test(code), name).toBe(false);
      expect(code.includes("react/src"), name).toBe(false);
    }
    expect(/\.tsx?:\d/.test(pageCode)).toBe(false);
    expect(pageCode.includes("react/src")).toBe(false);
  });

  it("keeps the stage's own prose free of them too", () => {
    const caption = /const writeBack[\s\S]*?\n  \};/.exec(stageCode)?.[0] ?? "";
    expect(caption.length).toBeGreaterThan(1000);
    const quoted = caption.match(/"([^"]{40,})"/g) ?? [];
    expect(quoted.length).toBeGreaterThan(6);
    for (const line of quoted) {
      expect(hasCitation(line), line.slice(0, 48)).toBe(false);
    }
  });
});
