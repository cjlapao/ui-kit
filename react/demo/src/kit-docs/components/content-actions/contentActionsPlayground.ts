import { createElement } from "react";
import type { ChangeEvent } from "react";
import type { MultiToggleOption } from "@cjlapao/ui-kit";
import type {
  PlaygroundConfig,
  PlaygroundOption,
} from "../../shared/playground/schema";
import { ChoiceControl } from "../../shared/PlaygroundPanel";
import { controlSizeOptions } from "../../shared/options";
import {
  ACTIONS_CHOICES,
  ACTION_SET_LABELS,
  DEFAULT_ACTIONS,
  DEFAULT_SUMMARY,
  DEFAULT_TITLE,
  DEFAULT_WIDTH,
  defined,
  hasActions,
  MAX_WIDTH,
  MIN_WIDTH,
  stageWidth,
} from "./contentActionsStage";

/**
 * Content Actions' controls.
 *
 * The component owns two props — `children` and `actions` (:15-16) — and inherits
 * the rest from `ContentActionsLayoutProps` in
 * `common/components/contentActions.ts`, so the interesting work here is deciding
 * what each one is allowed to say:
 *
 *   - `gap` and `align` open on the values the component destructures (:22-23), so
 *     they print only when the reader moves them — and `gap` is worth moving,
 *     because it lands in two places at once (the gap between the regions, :44, and
 *     the gap between the actions, :57).
 *   - `actions` is not a value but whether a *second region exists at all*. The
 *     component tests `actions != null && typeof actions !== "boolean"` (:31) and
 *     renders nothing otherwise (:49), so the choice that means "no actions" prints
 *     nothing rather than `actions={null}`.
 *   - `contentClassName` opens on `overflow-hidden` even though the component's own
 *     default is nothing (:46): truncating the content needs it, and a snippet that
 *     omitted the class would show a header that squashes instead of ellipsizing.
 *     Its own `emit` owns the bar, so the value still prints.
 *   - `actionsWidth` (:43 of common/components/contentActions.ts) is the one
 *     switch that changes what the row costs the content. `auto` is the
 *     component's own default, so it stays unprinted and the preview behaves the
 *     way it always did; `stable` prints one prop and buys the reflow back.
 *   - `reserveMargin` hangs off that switch: how much wider than the widest reveal
 *     the parked room should be. It is hidden, and unprinted, beside `auto` —
 *     there is no room to be generous about — and it opens on the component's own
 *     ten, so the snippet says nothing until the reader asks for more air. What the
 *     slider buys is empty row, never a wider label: the reveal is priced from the
 *     measurement, not from the room.
 *   - `ariaLabel` prints a prop that does very little: the root is a plain div with
 *     no role (:41-64), so most assistive tech ignores the name. It is here to be
 *     compared against the actions, which must each arrive with their own.
 */

/*
 * `MultiToggleOption`'s members are all optional and its `label` is a ReactNode,
 * while `PlaygroundOption` requires both and narrows `label` to a string — so the
 * shared lists arrive as the loose shape and leave as the strict one.
 */
const options = (list: readonly MultiToggleOption[]): PlaygroundOption[] =>
  list as unknown as PlaygroundOption[];

const ACTION_CHOICES = options(
  ACTIONS_CHOICES.map((id) => ({ label: ACTION_SET_LABELS[id], value: id })),
);

const ALIGN_CHOICES = options([
  { label: "Start", value: "start" },
  { label: "Center", value: "center" },
  { label: "End", value: "end" },
]);

const LABEL_CHOICES = options([
  { label: "None", value: "absent" },
  { label: "Agent header", value: "Agent header" },
]);

const ACTIONS_WIDTH_CHOICES = options([
  { label: "Grows with the reveal", value: "auto" },
  { label: "Holds the room for the widest reveal", value: "stable" },
]);

/** The width slider is a stage lever: nothing about it belongs in the snippet. */
const WidthSlider = ({
  value,
  onChange,
}: {
  value: number;
  onChange: (next: number) => void;
}) =>
  createElement(
    "div",
    { className: "space-y-1.5" },
    createElement(
      "div",
      { className: "flex items-center justify-between text-xs" },
      createElement("span", null, "Available width"),
      createElement("span", { className: "font-mono opacity-70" }, `${value}px`),
    ),
    createElement("input", {
      type: "range",
      min: MIN_WIDTH,
      max: MAX_WIDTH,
      step: 10,
      value,
      "aria-label": "Available width",
      onChange: (event: ChangeEvent<HTMLInputElement>) =>
        onChange(Number(event.target.value)),
      className: "w-full accent-blue-500",
    }),
  );

export const contentActionsConfig: PlaygroundConfig = {
  groups: [
    { id: "layout", title: "Layout", defaultOpen: true },
    { id: "content", title: "Content", defaultOpen: true },
    { id: "actions", title: "Actions", defaultOpen: true },
    { id: "root", title: "Root element", defaultOpen: false },
  ],
  fields: [
    // ── How the two regions sit against each other. ──────────────────────────
    {
      id: "width",
      label: "Available width",
      group: "layout",
      kind: "custom",
      prop: null,
      // The width of the box is the demo's business: `ContentActions` fills
      // whatever it is given (flex-1 content, :46) and never sizes itself.
      default: DEFAULT_WIDTH,
      render: ({ state, set }) =>
        createElement(WidthSlider, {
          value: stageWidth(state),
          onChange: (next: number) => set("width", next),
        }),
    },
    {
      id: "gap",
      label: "Gap",
      group: "layout",
      kind: "choice",
      prop: "gap",
      // One knob, two gaps: between the regions (:44) and between the actions
      // (:57). `md` is what the component destructures, so it stays unprinted.
      default: "md",
      options: options(controlSizeOptions),
    },
    {
      id: "align",
      label: "Align",
      group: "layout",
      kind: "choice",
      prop: "align",
      // Cross-axis only — `items-start|center|end` (:44 with the map in
      // common/components/contentActions.ts:66-71). The horizontal split comes
      // from flex-1 vs flex-initial (:46,:56), not from this prop.
      default: "start",
      options: ALIGN_CHOICES,
    },

    // ── The region that yields. ──────────────────────────────────────────────
    {
      id: "title",
      label: "Title",
      group: "content",
      kind: "text",
      prop: null,
      // Children, not a prop (:15): the content region renders whatever it is
      // given and adds nothing but `min-w-0 flex-1` (:46).
      default: DEFAULT_TITLE,
    },
    {
      id: "summary",
      label: "Summary",
      group: "content",
      kind: "text",
      prop: null,
      default: DEFAULT_SUMMARY,
    },
    {
      id: "contentClassName",
      label: "Content class",
      group: "content",
      kind: "text",
      prop: "contentClassName",
      // Not the component's default (:46) — the component adds no class beyond
      // `min-w-0 flex-1` — but the honest setting for a truncating title: without
      // it a long word widens the flex item instead of ellipsizing. Own emit, so it
      // still prints, and blank means the prop is absent.
      default: "overflow-hidden",
      emit: (value, _state, h) => {
        const text = defined(value);
        return text === undefined ? null : `contentClassName=${h.lit(text)}`;
      },
    },

    // ── The region that never wraps. ─────────────────────────────────────────
    {
      id: "actions",
      label: "Actions",
      group: "actions",
      kind: "custom",
      prop: "actions",
      // Three, one, six (past the edge, where `overflow-x-auto` and
      // `[&>*]:shrink-0` at :56 take over) or none at all — and "none" prints
      // nothing, because the region is not rendered (:31,:49) rather than
      // rendered empty.
      default: DEFAULT_ACTIONS,
      emit: (_value, state) => (hasActions(state) ? "actions={ACTIONS}" : null),
      render: ({ state, set }) =>
        createElement(ChoiceControl, {
          label: "Actions",
          options: ACTION_CHOICES,
          value: String(state.actions ?? DEFAULT_ACTIONS),
          onChange: (next: string) => set("actions", next),
        }),
    },
    {
      id: "actionsWidth",
      label: "Actions width",
      group: "actions",
      kind: "choice",
      prop: "actionsWidth",
      // A prop of the row, because the number it holds is a fact about the whole
      // set of actions and no action can compute it alone. `auto` is what the
      // component destructures (:26), so the at-rest snippet prints neither.
      default: "auto",
      options: ACTIONS_WIDTH_CHOICES,
    },
    {
      id: "reserveMargin",
      label: "Headroom on the room (%)",
      group: "actions",
      kind: "number",
      prop: "reserveMargin",
      // A room is a measurement the row trusts for the rest of its life, so the
      // reader may want it generous — but only a pinned row has a room, which is
      // why `when` hides both the control and its line of code beside `auto`.
      // 10 is the component's own (:27 of the component, :56 of the shared model),
      // so at rest the snippet stays silent; 0 is the exact fit, 100 the ceiling.
      when: (state) => state.actionsWidth === "stable",
      default: 10,
      min: 0,
      max: 100,
      step: 5,
    },
    {
      id: "actionsClassName",
      label: "Actions class",
      group: "actions",
      kind: "text",
      prop: "actionsClassName",
      // The hook for the row that already carries flex-nowrap, items-center and
      // overflow-x-auto (:56); blank leaves those classes alone.
      default: "",
      emit: (value, _state, h) => {
        const text = defined(value);
        return text === undefined ? null : `actionsClassName=${h.lit(text)}`;
      },
    },

    // ── What the root div accepts, and what it does with it. ─────────────────
    {
      id: "ariaLabel",
      label: "Root aria-label",
      group: "root",
      kind: "choice",
      prop: "aria-label",
      // A plain div with no role (:41-64): the name lands on an element most
      // assistive tech will not announce. Kept on purpose, next to actions that
      // each carry a real name — the difference is the lesson.
      default: "absent",
      options: LABEL_CHOICES,
      emit: (value, _state, h) => {
        const text = defined(value);
        return text === undefined ? null : `aria-label=${h.lit(text)}`;
      },
    },
  ],
};
