import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ActionPanel } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import {
  ACTION_PANEL_CONFIG,
  ACTION_PANEL_FILENAME,
  actionPanelCode,
} from "./actionPanelPlayground";
import {
  CLICKABLE_AUTO,
  CLICKABLE_NO,
  ICON_CUSTOM,
  ICON_NONE,
  NO_REPORT_VALUE,
  REPORT_KEYS,
  StatusGlyph,
  type ReportKey,
  hueOf,
  iconChoiceOf,
  isRichTitle,
  onClickOn,
  richTitleNode,
  showActionsOf,
} from "./actionPanelFixture";

/**
 * The Action Panel playground: the schema in `actionPanelPlayground.ts` in, the
 * controls column, the live panel and the Code view out.
 *
 * The panel is a surface, so the interesting question a reader cannot answer by
 * looking is what the kit actually put on the section element. `ActionPanel`
 * forwards its ref to Panel's section — the same node Modal reads for its focus
 * trap — so the stage measures the real thing rather than restating the props it
 * was handed. `aria-busy` is a string, not a boolean; `tabindex` appears only on
 * a card that is really a button. Those are the readings the report column below
 * the panel prints, and the preview test compares them with what the kit's own
 * source says should be there.
 */
export const ActionPanelPlayground: React.FC = () => {
  const playground = usePlayground(ACTION_PANEL_CONFIG);

  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={actionPanelCode}
      filename={ACTION_PANEL_FILENAME}
      previewClassName="items-center"
      hint={<Hint />}
    />
  );
};

/**
 * What the controls column says about itself. Each sentence is a behaviour the
 * preview test measures; none of it is a claim repeated from a README.
 */
const Hint: React.FC = () => (
  <div className="flex flex-col gap-2 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
    <p>
      The accent edge is one absolutely painted span, aria-hidden. Changing its
      colour, its corner radius or whether it appears at all moves no layout: the
      row keeps its width.
    </p>
    <p>
      Enter and Space press the card only while focus is on the card itself. Type
      Enter inside one of the action buttons and the keystroke stays in that
      button, which is also why the stage never passes its own key handler — a
      caller&apos;s would replace the kit&apos;s.
    </p>
    <p>
      A panel with a title labels its own section, and an unnamed section is not a
      landmark. Blank the title box and the name goes with it.
    </p>
    <p>
      A clickable panel whose body holds controls is announced as one button named
      after all of its text, so the kit warns about that pairing in development.
    </p>
  </div>
);

type Readout = Record<ReportKey, string>;

const EMPTY_READOUT: Readout = REPORT_KEYS.reduce((acc, key) => {
  acc[key] = NO_REPORT_VALUE;
  return acc;
}, {} as Readout);

/** Read the section the kit rendered, not the props this stage passed it. */
const measure = (
  section: HTMLElement | null,
  activations: number,
): Readout => {
  const next: Readout = { ...EMPTY_READOUT, activations: String(activations) };
  if (!section) return next;

  next.role = section.getAttribute("role") ?? NO_REPORT_VALUE;
  next.tabindex = section.getAttribute("tabindex") ?? NO_REPORT_VALUE;
  next.busy = section.getAttribute("aria-busy") ?? NO_REPORT_VALUE;
  next.tone = section.getAttribute("data-tone") ?? NO_REPORT_VALUE;

  const labelledBy = section.getAttribute("aria-labelledby");
  const title = section.querySelector('[data-action-panel-part="title"]');
  const namedByTitle =
    labelledBy !== null && title !== null && title.id === labelledBy;
  next.named = labelledBy === null ? NO_REPORT_VALUE : namedByTitle ? "title" : "other";

  const parts = Array.from(section.querySelectorAll("[data-action-panel-part]"))
    .map((node) => node.getAttribute("data-action-panel-part"))
    .filter((name): name is string => name !== null);
  next.parts = parts.length === 0 ? NO_REPORT_VALUE : parts.join(" ");

  const accent = section.querySelector('[data-action-panel-part="accent"]');
  const accentClass = accent?.getAttribute("class") ?? "";
  const swatch = /\bbg-([a-z]+)-\d{3}\b/.exec(accentClass);
  next.accent = accent === null ? "off" : swatch ? swatch[1] : NO_REPORT_VALUE;

  const iconChip = section.querySelector('[data-action-panel-part="icon"]');
  const glyph = iconChip?.querySelector("svg");
  next.icon =
    iconChip === null || !glyph
      ? NO_REPORT_VALUE
      : glyph.getAttribute("aria-hidden") === "true"
        ? "hidden"
        : glyph.getAttribute("role") === "img"
          ? "labelled"
          : "plain";

  next.focus =
    typeof document !== "undefined" && document.activeElement === section
      ? "section"
      : NO_REPORT_VALUE;

  return next;
};

const Stage: React.FC<PlaygroundPreviewProps> = ({ state, data }) => {
  const section = useRef<HTMLElement | null>(null);
  const [activations, setActivations] = useState(0);
  const [readout, setReadout] = useState<Readout>(EMPTY_READOUT);

  const setSection = useCallback((node: HTMLElement | null) => {
    section.current = node;
  }, []);

  useEffect(() => {
    const next = measure(section.current, activations);
    setReadout((current) =>
      REPORT_KEYS.every((key) => current[key] === next[key]) ? current : next,
    );
  });

  const text = (id: string): string | undefined => {
    const value = typeof state[id] === "string" ? (state[id] as string) : "";
    return value === "" ? undefined : value;
  };

  const iconChoice = iconChoiceOf(state);
  const icon =
    iconChoice === ICON_NONE
      ? undefined
      : iconChoice === ICON_CUSTOM
        ? <StatusGlyph />
        : iconChoice;

  const rich = isRichTitle(state) && text("title") !== undefined;
  const clickableChoice = String(state.clickable ?? CLICKABLE_AUTO);
  const clickable =
    clickableChoice === CLICKABLE_AUTO
      ? undefined
      : clickableChoice === CLICKABLE_NO
        ? false
        : true;

  return (
    <div className="flex w-full flex-col items-center gap-4 px-2 py-6">
      <div
        data-panel-stage=""
        className="w-full self-stretch rounded-lg bg-neutral-100 p-4 dark:bg-neutral-900 sm:p-6"
      >
        <ActionPanel
          ref={setSection}
          variant={String(state.variant ?? "elevated") as never}
          tone={hueOf(state, "tone") === "" ? undefined : (String(state.tone) as never)}
          accentColor={hueOf(state, "accentColor") === "" ? undefined : (String(state.accentColor) as never)}
          corner={String(state.corner ?? "rounded-md") as never}
          padding={String(state.padding ?? "xs") as never}
          raisedSurface={state.raisedSurface === true}
          accent={state.accent !== false}
          animateAccent={state.animateAccent === true}
          size={String(state.size ?? "sm") as never}
          iconSize={String(state.iconSize ?? "sm") as never}
          icon={icon}
          title={rich ? richTitleNode(hueOf(state, "accentColor") || "amber") : text("title")}
          subtitle={text("subtitle")}
          description={text("description")}
          actions={
            showActionsOf(state)
              ? ((data.actions as readonly ReactNode[] | undefined) ?? [])
              : []
          }
          actionLayout={String(state.actionLayout ?? "inline") as never}
          onClick={onClickOn(state) ? () => setActivations((count) => count + 1) : undefined}
          clickable={clickable}
          disabled={state.disabled === true}
          loading={state.loading === true}
          skeletonLines={Number(state.skeletonLines ?? 3)}
        />
      </div>

      <dl className="grid w-full grid-cols-2 gap-x-4 gap-y-1 text-[11px] sm:grid-cols-3">
        {REPORT_KEYS.map((key) => (
          <div key={key} className="flex items-baseline justify-between gap-2">
            <dt className="uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
              {key}
            </dt>
            <dd
              data-report={key}
              className="truncate font-mono text-neutral-600 dark:text-neutral-300"
            >
              {readout[key]}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
};
