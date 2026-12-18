import React, { useState } from "react";
import { Tabs } from "@cjlapao/ui-kit";
import type {
  ControlSize,
  SpecularMode,
  TabItem,
  TabsJustify,
  TabsOrientation,
  TabsRadius,
  TabsVariant,
  TrueColor,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { Kbd } from "../../shared/A11ySections";
import { tabsConfig, tabsCode } from "./tabsPlayground";
import { overflowMenuOf } from "./tabsOverflowMenu";
import {
  READOUT_EVENT,
  READOUT_SELECTED,
  STAGE_CLASS,
  initialTabId,
  isControlled,
  stageCaption,
  str,
} from "./tabsStage";
import { TAB_LABELS } from "./tabsFixture";

/**
 * Tabs’ playground: the config in `tabsPlayground.ts` in, the controls column,
 * a live bar and the Code view out.
 *
 * The stage keeps one piece of state — the id it was last told about — because a
 * controlled `Tabs` only moves when its owner says so: reading the bar back
 * without that would show a control that appears not to respond to its own
 * arrows. The snippet prints the same arrangement as a `useState` the reader can
 * paste.
 */
export const TabsPlayground: React.FC = () => {
  const playground = usePlayground(tabsConfig);

  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={tabsCode}
      filename="Tabs.tsx"
      hint={
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Click a tab, then try the keyboard: <Kbd>Tab</Kbd> reaches the bar,{" "}
          <Kbd>→</Kbd> <Kbd>↓</Kbd> step to the next tab and{" "}
          <Kbd>←</Kbd> <Kbd>↑</Kbd> back — the arrows <em>select</em>, skipping
          the disabled tab, and <Kbd>Home</Kbd> <Kbd>End</Kbd> jump to the ends.
          Switch to Code for the <code>&lt;Tabs /&gt;</code> these settings make,
          including the <code>TAB_ITEMS</code> array the bar is actually
          rendering.
        </p>
      }
    />
  );
};

/** The live bar, its two readouts and the caption that explains them. */
const Stage: React.FC<PlaygroundPreviewProps> = ({ state, data }) => {
  const controlled = isControlled(state);
  const opening = initialTabId(state);
  const items = (data.items ?? []) as TabItem[];

  // What the stage was last told is selected, and the last event it was told
  // about. Remounted whenever the fixture or the ownership changes, so the
  // stage never reports a tab that is no longer on screen.
  const [picked, setPicked] = useState<string | null>(null);
  const [lastEvent, setLastEvent] = useState("nothing yet");

  // The tab the bar is on: the stage’s own click in either mode, the opening tab
  // until something moves it. Uncontrolled, that mirrors the component (its index
  // starts at `defaultValue ?? items[0].id`); controlled, it is the value fed back.
  const shownId = picked ?? opening;
  const shownLabel = TAB_LABELS[shownId] ?? shownId;

  const vertical = str(state, "orientation", "horizontal") === "vertical";
  const hasPanels = items.some((item) => item.panel !== undefined);

  return (
    <div className={`${STAGE_CLASS} w-full`}>
      <div
        className="w-full"
        style={{ height: vertical ? (hasPanels ? 420 : 260) : hasPanels ? 300 : 160, width: !vertical && state.overflow === "menu" ? Number(state.previewWidth ?? 380) : undefined, maxWidth: "100%" }}
      >
        <Tabs
          key={`${str(state, "mode")}:${opening}:${items
            .map((item) => `${item.id}${item.disabled ? "!" : ""}`)
            .join(",")}`}
          items={items}
          overflow={state.overflow === "menu" && !vertical ? "menu" : "scroll"}
          overflowMenuProps={overflowMenuOf(state)}
          value={controlled ? shownId : undefined}
          // Uncontrolled, the bar seeds its own index — and the tab it seeds at
          // is exactly the one the picker names (:392-394). Controlled, the
          // value above owns the index and this is ignored, so it stays out.
          defaultValue={controlled ? undefined : opening || undefined}
          onChange={(id, item) => {
            setPicked(id);
            setLastEvent(`${TAB_LABELS[id] ?? item.label ?? id}`);
          }}
          variant={str(state, "variant", "underline") as TabsVariant}
          size={str(state, "size", "md") as ControlSize}
          color={str(state, "color", "blue") as TrueColor}
          orientation={str(state, "orientation", "horizontal") as TabsOrientation}
          justify={str(state, "justify", "start") as TabsJustify}
          fullWidth={state.fullWidth === true}
          showDividers={state.showDividers === true}
          hideUnderlineContainer={state.hideUnderlineContainer === true}
          allowReselect={state.allowReselect === true}
          vibrancy={str(state, "vibrancy", "medium") as "low" | "medium" | "high"}
          glassOpacity={str(state, "glassOpacity", "frosted") as
            | "frosted"
            | "light"
            | "clear"}
          specularMode={str(state, "specularMode", "none") as SpecularMode}
          radius={str(state, "radius", "md") as TabsRadius}
          actionsColor={str(state, "actionsColor", "auto") as "auto" | TrueColor}
          panelIdPrefix={str(state, "panelIdPrefix", "tab-panel")}
          className={str(state, "className") || undefined}
          listClassName={str(state, "listClassName") || undefined}
          containerClassName={str(state, "containerClassName") || undefined}
          panelClassName={str(state, "panelClassName") || undefined}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
        <span data-report={READOUT_SELECTED}>
          Selected <strong className="font-semibold text-neutral-900 dark:text-neutral-100">{shownLabel}</strong>
        </span>
        <span data-report={READOUT_EVENT}>
          Last onChange <strong className="font-semibold text-neutral-900 dark:text-neutral-100">{lastEvent}</strong>
        </span>
      </div>

      <p
        data-stage-caption
        className="mt-2 max-w-prose text-xs leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {stageCaption(state)}
      </p>
    </div>
  );
};
