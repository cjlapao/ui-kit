import { useEffect, useRef, useState } from "react";
import { MultiToggle } from "@cjlapao/ui-kit";
import type { MultiToggleProps } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  GROUP_REPORT,
  INDICATOR_REPORT,
  LABELS_REPORT,
  SELECTION_REPORT,
  STAGE_CLASS,
  TRACK_CLASS,
  ariaLabelOf,
  classOf,
  disabledOf,
  gapOf,
  hasSeparator,
  hidesOne,
  indicatorOf,
  isPermissionShape,
  multiToggleCaption,
  onlyActiveLabelOf,
  optionsOf,
  optionMaxWidthOf,
  roundedOf,
  separatorPaddingOf,
  sizeOf,
  springDurationOf,
  springOf,
  toneOf,
  truncateOf,
  valueOf,
  variantOf,
  widthStrategyOf,
} from "./multiToggleFixture";
import { multiToggleCode, multiToggleConfig } from "./multiTogglePlayground";

/**
 * The stage hands `MultiToggle` the props the Code view prints, then reads the row
 * back out of the DOM after the commit: how many segments became radios, which one
 * the component says is checked, which one it made the single tab stop, where the
 * indicator thinks the selection is, and what the hairline is actually wearing.
 *
 * The reason for reading rather than reciting is `hidden`. A caller can pass five
 * options and get three radios; it can pass a `value` that is in the list and still
 * get no checked segment; and the pill can be present in the tree while being
 * completely withdrawn. None of that is guessable from the props, and a stage that
 * reported its own `value` would tell the reader the pill was under a segment that
 * has left the row.
 */

interface Notes {
  selection: string;
  indicator: string;
  labels: string;
  group: string;
}

const EMPTY: Notes = { selection: "", indicator: "", labels: "", group: "" };

const quote = (value: string): string => `“${value}”`;

/** The height class the track carries, so the reader can watch `size` take effect. */
const trackHeight = (className: string): string =>
  /\bh-[0-9.]+/.exec(className)?.[0] ?? "no height class";

const textOf = (node: Element): string =>
  (node.textContent ?? "").trim() || "(no label drawn)";

const Stage = ({ state, set }: PlaygroundPreviewProps) => {
  const asked = optionsOf(state).filter((option) => option.type !== "separator")
    .length;

  // The component takes no ref — the track is its own element — so the stage reads
  // the row out of the subtree it renders, which is the point anyway.
  const hostRef = useRef<HTMLDivElement | null>(null);
  const selectionRef = useRef<HTMLSpanElement | null>(null);
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  const labelsRef = useRef<HTMLSpanElement | null>(null);
  const groupRef = useRef<HTMLSpanElement | null>(null);

  // The row moves focus itself on every arrow key, and a key that lands on the same
  // value changes nothing this page owns — so the stage nudges a render to make sure
  // the post-commit read below runs again after the component has had its say.
  const [, bump] = useState(0);
  const remeasure = () => bump((count) => count + 1);

  // Which keystroke moved the selection last, so the report can say what the row
  // actually did with it rather than what the keyboard table claims in general.
  const keyRef = useRef<{ key: string; from: string } | null>(null);

  /** Read the row as the browser sees it now, after the last commit. */
  const readNotes = (): Notes => {
    const notes: Notes = { ...EMPTY };
    const track = hostRef.current?.querySelector<HTMLElement>(
      `[role="radiogroup"][class~="${TRACK_CLASS}"]`,
    );
    if (!track) {
      notes.selection = "the stage cannot find the track";
      notes.indicator = "the stage cannot find the track";
      notes.labels = "the stage cannot find the track";
      notes.group = "the stage cannot find the track";
      return notes;
    }

    const radios = Array.from(
      track.querySelectorAll<HTMLButtonElement>('[role="radio"]'),
    );
    const separators = track.querySelectorAll<HTMLElement>('[role="separator"]');
    const labelSpans = track.querySelectorAll<HTMLElement>(
      "[data-multi-toggle-label]",
    );
    const pill = track.querySelector<HTMLElement>(".multi-toggle-indicator");
    const checked = radios.filter(
      (radio) => radio.getAttribute("aria-checked") === "true",
    );
    const tabStops = radios.filter((radio) => radio.tabIndex === 0);
    const dimmed = radios.filter((radio) => radio.disabled);

    // ── Who is in the row, and which one answers for it. ────────────────────
    const hiddenClause = hidesOne(state)
      ? `; ${quote("Quarter")} was passed and never appeared — a hidden option is not rendered at all, so it cannot be tabbed to or arrowed onto`
      : "";
    const dimClause = dimmed.length
      ? `; ${quote(textOf(dimmed[0]))} is in the row but dimmed, and it stays a tab stop nowhere`
      : "";
    const checkedClause = checked.length
      ? `${quote(textOf(checked[0]))} carries aria-checked="true"`
      : "not one segment is checked — the value names an option the row cannot offer";
    const stopClause =
      tabStops.length === 1
        ? `and ${quote(
            textOf(tabStops[0]),
          )} is the one tab stop the row offers`
        : tabStops.length === 0
          ? "and the row offers no tab stop at all"
          : `and ${String(
              tabStops.length,
            )} segments claim to be tab stops, which a roving tabindex should never allow`;
    const moved = keyRef.current;
    const keyClause =
      moved && checked.length
        ? ` — the row answered ${quote(
            moved.key,
          )} by moving the checked segment from ${quote(
            moved.from,
          )} to ${quote(textOf(checked[0]))}, and the tab stop travelled with it`
        : "";
    notes.selection = `${radios.length} of the ${asked} options handed over are radios${hiddenClause}${dimClause}; ${checkedClause} ${stopClause}${keyClause}`;

    // ── The pill. ───────────────────────────────────────────────────────────
    const alpha = pill?.style.getPropertyValue("--mt-opacity") ?? "";
    const offset = pill?.style.getPropertyValue("--mt-offset") ?? "";
    const width = pill?.style.getPropertyValue("--mt-width") ?? "";
    const duration = track.style.getPropertyValue("--mt-spring-duration");
    const withdrawn = hidesOne(state) && valueOf(state) === "quarter";
    const jumped = pill?.hasAttribute("data-mt-jump");
    // The queue, read as the browser sees it: one dot per toned segment,
    // permanent, and the pill wearing one tone right now — the selected
    // option's own when it has one, the group's otherwise.
    const dots = track.querySelectorAll<HTMLElement>(
      '[role="radio"] [data-multi-toggle-dot]',
    );
    const worn = pill
      ?.querySelector<HTMLElement>(".multi-toggle-indicator-fill")
      ?.className.match(/border-([a-z]+)-\d{3}/)?.[1];
    const dotClause = dots.length
      ? `; ${String(dots.length)} segments queue a dot of their own — ${Array.from(
          dots,
        )
          .map(
            (dot) =>
              `${quote(
                textOf(dot.closest('[role="radio"]') ?? dot),
              )} in ${dot.getAttribute("data-multi-toggle-dot")}`,
          )
          .join(", ")}, and the pill is wearing ${
          worn ?? "no colour rule at all"
        }${
          worn && worn !== (toneOf(state) ?? "blue")
            ? " — the chosen option’s own, because a toned option owns the active state while it is selected"
            : ""
        }`
      : "";
    notes.indicator = pill
      ? `the pill is a <span> pinned to the track at ${
          offset || "an offset the layout has still to work out"
        } and ${width || "a width the layout has still to work out"}, painted by the ${indicatorOf(
          state,
        )} indicator at one step tighter a corner than the track’s ${roundedOf(
          state,
        )}, riding the ${springOf(state)} curve at ${
          duration || "the preset’s own duration"
        }; its ${quote("--mt-opacity")} reads ${alpha || "1"}${
          withdrawn
            ? ", which is how it withdraws instead of sitting over the wrong segment — the value stayed the caller’s, only the paint left"
            : ""
        }${
          jumped
            ? ", and this render carries the jump flag: it appeared where it had to be rather than sliding there"
            : ""
        }${dotClause}`
      : "no pill is drawn at all";

    // ── The labels. ─────────────────────────────────────────────────────────
    const drawnLabels = Array.from(labelSpans);
    const truncated = drawnLabels.filter((span) =>
      span.className.includes("truncate"),
    ).length;
    const height = trackHeight(track.className);
    const gap = track.style.columnGap;
    const labelClause = onlyActiveLabelOf(state)
      ? `${String(drawnLabels.length)} label${
          drawnLabels.length === 1 ? "" : "s"
        } is in the tree for ${String(
          radios.length,
        )} segments — the rest are hidden, and the segments shrink to their glyphs`
      : `${String(drawnLabels.length)} segments carry a label span of their own`;
    const truncateClause = truncateOf(state)
      ? `${String(truncated)} of them can ellipsise`
      : "labels are held on one line whatever they collide with";
    const widthClause =
      widthStrategyOf(state) === "max"
        ? `, every segment is being measured against the widest label${
            track.querySelector('[aria-hidden]')
              ? ", which is what the off-screen measuring element is for"
              : ""
          }`
        : "";
    notes.labels = `${labelClause}; ${truncateClause}; the track is on the ${sizeOf(
      state,
    )} scale (${height}) with ${
      gap ? `${gap} of gap` : "the size’s own gap"
    } between segments${widthClause}`;

    // ── What a reader is told about the row as a whole. ──────────────────────
    const named = track.getAttribute("aria-label");
    const callerClass = classOf(state).trim().split(/\s+/)[0];
    const ownClause = callerClass
      ? `, and ${quote(callerClass)} from the caller landed on the track itself`
      : "";
    const separatorClause = separators.length
      ? `; the ${String(
          separators.length,
        )} hairline is a plain <span role="separator" aria-orientation="vertical"> keeping ${
          separators[0].style.paddingLeft || `${separatorPaddingOf(state) || 8}px`
        } on each side${
          gapOf(state)
            ? ` and ${
                separators[0].style.marginLeft || `-${gapOf(state)}px`
              } of negative margin to cancel the gap on both sides`
            : ""
        }, which is why it never pays gap plus padding`
      : "; there is no hairline in this row";
    notes.group = `the row is one element with role="radiogroup" and aria-disabled="${String(
      track.getAttribute("aria-disabled") ?? "null",
    )}"${
      disabledOf(state)
        ? " — the whole row is locked, so every segment lost its tab stop"
        : ""
    }; it is named ${named ? quote(named) : "nothing, so a reader announces it as an unlabelled radiogroup"}${ownClause}${separatorClause}`;

    return notes;
  };

  useEffect(() => {
    const notes = readNotes();
    if (selectionRef.current) selectionRef.current.textContent = notes.selection;
    if (indicatorRef.current) indicatorRef.current.textContent = notes.indicator;
    if (labelsRef.current) labelsRef.current.textContent = notes.labels;
    if (groupRef.current) groupRef.current.textContent = notes.group;
    // Re-read on every render: which segment is checked, where the pill sits and how
    // many labels are drawn are the component's answers, not this page's.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  });

  const props: MultiToggleProps = {
    options: optionsOf(state),
    value: valueOf(state),
    onChange: (next: string) => {
      const track = hostRef.current?.querySelector<HTMLElement>(
        `[role="radiogroup"][class~="${TRACK_CLASS}"]`,
      );
      const before = track?.querySelector<HTMLButtonElement>(
        '[role="radio"][aria-checked="true"]',
      );
      if (keyRef.current) {
        keyRef.current = { ...keyRef.current, from: before ? textOf(before) : "(nothing)" };
      }
      // The permission row keeps its selection in its own state variable —
      // one vocabulary per shape, so no control ever names a missing segment.
      set(isPermissionShape(state) ? "permissionValue" : "value", next);
    },
    disabled: disabledOf(state),
    size: sizeOf(state),
    format: (state.format || "desktop") as MultiToggleProps["format"],
    tone: (state.tone || undefined) as MultiToggleProps["tone"],
    accentTone: (state.accentTone || undefined) as MultiToggleProps["accentTone"],
    fullWidth: state.fullWidth === true,
    spring: springOf(state) as MultiToggleProps["spring"],
    variant: variantOf(state),
    background: state.background !== false,
    indicator: indicatorOf(state),
    rounded: roundedOf(state),
    showOnlyActiveLabel: onlyActiveLabelOf(state),
    truncateOverflow: truncateOf(state),
    adaptiveWidth: state.adaptiveWidth === true,
    activeWidthStrategy: widthStrategyOf(state) as MultiToggleProps["activeWidthStrategy"],
    className: classOf(state)
      ? `${TRACK_CLASS} ${classOf(state)}`
      : TRACK_CLASS,
    "aria-label": ariaLabelOf(state) || undefined,
  };
  const gap = gapOf(state);
  if (gap) props.gap = gap;
  const separatorPadding = separatorPaddingOf(state);
  // The control is hidden with no hairline in the row, and the stage stays in step
  // with it: nothing is passed that the Code view does not print.
  if (separatorPadding && hasSeparator(state)) props.separatorPadding = separatorPadding;
  const springDuration = springDurationOf(state);
  if (springDuration) props.springDuration = springDuration;
  const optionMaxWidth = optionMaxWidthOf(state);
  if (optionMaxWidth) props.optionMaxWidth = optionMaxWidth;

  return (
    <div data-stage={STAGE_CLASS} className="w-full space-y-4">
      <div
        ref={hostRef}
        className="flex w-full max-w-md flex-col items-start gap-3 py-2"
        onKeyDown={(event) => {
          if (
            event.key === "ArrowRight" ||
            event.key === "ArrowLeft" ||
            event.key === "ArrowUp" ||
            event.key === "ArrowDown" ||
            event.key === "Home" ||
            event.key === "End"
          ) {
            const before = event.currentTarget.querySelector<HTMLButtonElement>(
              '[role="radio"][aria-checked="true"]',
            );
            keyRef.current = {
              key: event.key,
              from: before ? textOf(before) : "(nothing)",
            };
          }
          remeasure();
        }}
        onClick={remeasure}
      >
        <MultiToggle {...props} />
      </div>

      <div className="flex flex-col gap-1 text-sm text-neutral-600 dark:text-neutral-300">
        <span data-report={SELECTION_REPORT} ref={selectionRef} className="font-medium" />
        <span data-report={INDICATOR_REPORT} ref={indicatorRef} />
        <span data-report={LABELS_REPORT} ref={labelsRef} />
        <span data-report={GROUP_REPORT} ref={groupRef} />
      </div>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {multiToggleCaption(state)}
      </p>

      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        Put the keyboard on a segment and press <C>ArrowRight</C> — the row moves the
        selection, not just the focus ring, and the lines above are read off the
        element afterwards: the radios in the tree, their <C>aria-checked</C> and{" "}
        <C>tabIndex</C>, the pill&rsquo;s own inline geometry, and what the hairline is
        wearing. <C>Home</C> and <C>End</C> jump to the first and last segment that can
        be chosen, and a segment that is <C>hidden</C> is never reached at all.
      </p>
    </div>
  );
};

export function MultiTogglePlayground() {
  const playground = usePlayground(multiToggleConfig);
  return (
    <Playground
      playground={playground}
      code={multiToggleCode}
      preview={Stage}
      filename="PeriodPicker.tsx"
      hint={
        <p>
          The stage holds the selection, because <C>value</C> and <C>onChange</C> are
          required props: this row is controlled, and without a listener the segments
          would refuse to move. Turn on <C>hidden</C> while <C>Quarter</C> is the chosen
          segment and watch the two answers separate — the value stays{" "}
          <C>quarter</C> in the Code view, while <C>--mt-opacity</C> drops to 0 because
          the component will not park the pill over a segment that has left the row.
          Then hand any segment its own <C>tone</C> from the picker: its dot queues the
          meaning permanently, and while that segment is checked the pill, its label and
          the focus ring wear the same hue — the track and every other segment&rsquo;s
          hover stay on the group&rsquo;s tone, and the Code view prints the hue inside
          that one option object, not as a group attribute. A toned row also grows a{" "}
          <C>dot</C> switch: switch the permanent queue off and the tone speaks only
          while that segment is checked — <C>showToneDot: false</C> in the printed
          object. The canned shape of the same
          trick is <C>Allow / Deny / Ask, each toned</C>, where the hues are the meaning
          itself — green yes, red no, amber maybe.
        </p>
      }
    />
  );
}

export default MultiTogglePlayground;
