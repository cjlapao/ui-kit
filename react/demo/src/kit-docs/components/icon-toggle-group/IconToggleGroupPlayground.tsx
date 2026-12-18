import { useEffect, useRef, useState } from "react";
import { IconToggleGroup } from "@cjlapao/ui-kit";
import type { IconToggleGroupProps } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  NAMES_REPORT,
  SELECTION_REPORT,
  TRACK_REPORT,
  VARIANTS_REPORT,
  STAGE_CLASS,
  TRACK_CLASS,
  ariaLabelOf,
  buttonVariantOf,
  classOf,
  disabledOf,
  fullWidthOf,
  iconToggleGroupCaption,
  optionsOf,
  roundedOf,
  sizeOf,
  valueOf,
  variantOf,
} from "./iconToggleGroupFixture";
import {
  iconToggleGroupCode,
  iconToggleGroupConfig,
} from "./iconToggleGroupPlayground";

/**
 * The stage hands `IconToggleGroup` the props the Code view prints, then reads the
 * row back out of the DOM after the commit: how many options became radios, which
 * one the component says is checked, which one it made the single tab stop, what
 * `IconButton` variant each button is actually wearing, how each one is named, and
 * whether the track is painting anything at all.
 *
 * Reading instead of reciting matters here for three reasons. The selected button is
 * not the variant the `buttonVariant` control selected — the component overrides it
 * to `icon`, so the only honest way to say what a button wears is to ask the button.
 * A disabled option stays in the tree as an unchecked radio with its name intact,
 * which no prop list shows. And `variant="none"` strips the track's classes entirely,
 * leaving a `role="radiogroup"` div that paints nothing — a fact about the element,
 * not about the prop.
 */

interface Notes {
  selection: string;
  variants: string;
  names: string;
  track: string;
}

const EMPTY: Notes = { selection: "", variants: "", names: "", track: "" };

const quote = (value: string): string => `“${value}”`;

/**
 * The name a button answers to. For an icon-only control that is its
 * `aria-label`, not its text content — the whole point of the component is that
 * there is nothing drawn to read, so the accessible name is the only name.
 */
const nameOf = (node: Element): string =>
  (node.getAttribute("aria-label") ?? "").trim() ||
  (node.textContent ?? "").trim() ||
  "(unnamed)";

/** Does the class list paint anything, or is this a box of thin air? */
const paintsSomething = (className: string): boolean =>
  /(^|\s)(bg-|border|ring-|shadow-|backdrop-|divide-)/.test(className);

const Stage = ({ state, set }: PlaygroundPreviewProps) => {
  const asked = optionsOf(state).length;

  // The component takes no ref, so the stage reads the row out of the subtree it
  // renders — which is the point: the reports describe the element, not the props.
  const hostRef = useRef<HTMLDivElement | null>(null);
  const selectionRef = useRef<HTMLSpanElement | null>(null);
  const variantsRef = useRef<HTMLSpanElement | null>(null);
  const namesRef = useRef<HTMLSpanElement | null>(null);
  const trackRef = useRef<HTMLSpanElement | null>(null);

  // The row moves focus itself on every arrow key, and a keystroke that lands on the
  // value the page already holds changes nothing this page owns — so the stage nudges
  // a render to make sure the post-commit read below runs again.
  const [, bump] = useState(0);
  const remeasure = () => bump((count) => count + 1);

  // Which keystroke moved the selection last, so the report can say what the row did
  // with it rather than what the keyboard table claims in general.
  const keyRef = useRef<{ key: string; from: string } | null>(null);

  /** Read the row as the browser sees it now, after the last commit. */
  const readNotes = (): Notes => {
    const notes: Notes = { ...EMPTY };
    const track = hostRef.current?.querySelector<HTMLElement>(
      `[role="radiogroup"][class~="${TRACK_CLASS}"]`,
    );
    if (!track) {
      notes.selection = "the stage cannot find the track";
      notes.variants = "the stage cannot find the track";
      notes.names = "the stage cannot find the track";
      notes.track = "the stage cannot find the track";
      return notes;
    }

    const radios = Array.from(
      track.querySelectorAll<HTMLButtonElement>('[role="radio"]'),
    );
    const checked = radios.filter(
      (radio) => radio.getAttribute("aria-checked") === "true",
    );
    const tabStops = radios.filter((radio) => radio.tabIndex === 0);
    const dimmed = radios.filter((radio) => radio.disabled);
    const options = optionsOf(state);
    const trackClass = track.getAttribute("class") ?? "";

    // ── Who is in the row, and which one answers for it. ────────────────────
    const checkedNames = checked.map((radio) => quote(nameOf(radio)));
    const stopClause =
      tabStops.length === 1
        ? `the row offers exactly one tab stop, at ${quote(nameOf(tabStops[0]))}`
        : tabStops.length === 0
          ? "the row offers no tab stop at all — every button is tabIndex -1"
          : `the row offers ${tabStops.length} tab stops, which a radiogroup should not`;
    const lockedClause =
      track.getAttribute("aria-disabled") === "true"
        ? ", and the group itself says aria-disabled=\"true\""
        : "";
    const dimClause = dimmed.length
      ? `; ${quote(nameOf(dimmed[0]))} stays in the tree as an unchecked radio, disabled with tabIndex ${dimmed[0].tabIndex}`
      : "";
    const keyClause = keyRef.current
      ? ` — the row answered ${quote(keyRef.current.key)} by moving the checked button from ${quote(keyRef.current.from)} to ${quote(checked.length ? nameOf(checked[0]) : "(nothing)")}, and the tab stop travelled with it`
      : "";
    notes.selection =
      `${radios.length} of the ${asked} options handed over are radios` +
      (radios.length !== asked ? " — the rest never reached the tree" : "") +
      `; ${checked.length === 1 ? `${checkedNames[0]} carries aria-checked="true"` : checked.length === 0 ? "not one button is checked" : `${checked.length} buttons claim aria-checked="true"`}, ${stopClause}${lockedClause}${dimClause}${keyClause}.`;

    // ── What each button is actually wearing. ────────────────────────────────
    const wornBy = (list: HTMLButtonElement[]): string[] =>
      list
        .map((radio) => radio.getAttribute("data-variant") ?? "(no variant)")
        .filter((value, index, all) => all.indexOf(value) === index)
        .sort();
    const resting = wornBy(radios.filter((radio) => !checked.includes(radio)));
    const active = wornBy(checked);
    const sameClause =
      resting.length === 1 && active.length === 1 && resting[0] === active[0]
        ? ", which is the very variant the selection wears — so the chosen button is no longer the one box on show"
        : active.length === 1 && active[0] === "icon"
          ? `, while the selected one is overridden to ${quote("icon")}`
          : "";
    notes.variants =
      `every button is an IconButton announcing itself through data-variant: ` +
      `the resting ones read ${resting.map(quote).join(", ") || "(none)"}${sameClause}` +
      `${
        buttonVariantOf(state) === "glass"
          ? "; glass paints its own chrome and ignores the active state, so the selection is carried by the fill alone"
          : ""
      }. The group asked for ${quote(buttonVariantOf(state))}, and the tree is the authority on what arrived.`;

    // ── How each button is named. ───────────────────────────────────────────
    const named = radios.map((radio) =>
      (radio.getAttribute("aria-label") ?? "").trim(),
    );
    const unspoken = named.filter((name) => name === "");
    const titled = radios.filter((radio) => radio.hasAttribute("title"));
    const byValue = radios
      .map((radio, index) => ({
        name: (radio.getAttribute("aria-label") ?? "").trim(),
        value: options[index]?.value ?? "",
      }))
      .filter((entry) => entry.name !== "" && entry.name === entry.value)
      .map((entry) => entry.value);
    notes.names =
      `${named.length} buttons carry an aria-label (${named
        .filter(Boolean)
        .slice(0, 3)
        .map(quote)
        .join(", ")}${named.filter(Boolean).length > 3 ? ", …" : ""})` +
      (unspoken.length
        ? `; ${unspoken.length} of them carry no name at all, which the fallback chain is meant to prevent`
        : "") +
      (byValue.length
        ? `; ${byValue.map(quote).join(", ")} ${byValue.length === 1 ? "is" : "are"} named by the value they were handed, because no label was passed and the chain ran out to the last link`
        : "") +
      `; ${titled.length === radios.length && radios.length > 0
        ? "every button also carries a native title"
        : titled.length === 0
          ? "no button carries a native title — a styled tooltip replaces it, so the name is not doubled"
          : `${titled.length} of ${radios.length} carry a native title and the rest rely on the styled tooltip`}.`;

    // ── The element a reader hears as the group. ────────────────────────────
    const corner = /\brounded-[a-z]+/.exec(trackClass)?.[0] ?? "no corner class";
    const gap = /\bgap-[0-9.]+/.exec(trackClass)?.[0] ?? "no gap class";
    const own = classOf(state)
      ? `; the classes the caller passed (${quote(classOf(state))}) landed on the group element itself`
      : "";
    const stretch = trackClass.split(/\s+/).includes("w-full")
      ? ", stretched across the parent"
      : "";
    const shade = trackClass.split(/\s+/).includes("opacity-60")
      ? ", and the whole row is dimmed with the not-allowed cursor"
      : "";
    notes.track =
      `the element a reader hears as role="radiogroup" carries ${quote(corner)} and ${quote(gap)} at the ${quote(sizeOf(state))} scale${stretch}${shade}${own}; ` +
      (paintsSomething(trackClass)
        ? "it paints a surface of its own"
        : "it paints nothing at all — no fill, no border, no blur — so the buttons sit directly on the page") +
      `; ${radios.length} buttons are its children and the group is named ${
        track.getAttribute("aria-label")
          ? quote(track.getAttribute("aria-label") ?? "")
          : "nothing, so a reader announces it as an unlabelled radiogroup"
      }.`;

    return notes;
  };

  useEffect(() => {
    const notes = readNotes();
    if (selectionRef.current) selectionRef.current.textContent = notes.selection;
    if (variantsRef.current) variantsRef.current.textContent = notes.variants;
    if (namesRef.current) namesRef.current.textContent = notes.names;
    if (trackRef.current) trackRef.current.textContent = notes.track;
    // Re-read on every render: which button is checked, what each one wears and how
    // it is named are the component's answers, not this page's.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  });

  const props: IconToggleGroupProps = {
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
        keyRef.current = {
          ...keyRef.current,
          from: before ? nameOf(before) : "(nothing)",
        };
      }
      set("value", next);
    },
    disabled: disabledOf(state),
    size: sizeOf(state) as IconToggleGroupProps["size"],
    tone: (state.tone || undefined) as IconToggleGroupProps["tone"],
    accentTone: (state.accentTone || undefined) as IconToggleGroupProps["accentTone"],
    variant: variantOf(state) as IconToggleGroupProps["variant"],
    buttonVariant: buttonVariantOf(state) as IconToggleGroupProps["buttonVariant"],
    rounded: roundedOf(state) as IconToggleGroupProps["rounded"],
    fullWidth: fullWidthOf(state),
    className: classOf(state) ? `${TRACK_CLASS} ${classOf(state)}` : TRACK_CLASS,
    "aria-label": ariaLabelOf(state),
  };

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
              from: before ? nameOf(before) : "(nothing)",
            };
          }
          remeasure();
        }}
        onClick={remeasure}
      >
        <IconToggleGroup {...props} />
      </div>

      <div className="flex flex-col gap-1 text-sm text-neutral-600 dark:text-neutral-300">
        <span data-report={SELECTION_REPORT} ref={selectionRef} className="font-medium" />
        <span data-report={VARIANTS_REPORT} ref={variantsRef} />
        <span data-report={NAMES_REPORT} ref={namesRef} />
        <span data-report={TRACK_REPORT} ref={trackRef} />
      </div>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {iconToggleGroupCaption(state)}
      </p>

      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        Put the keyboard on a button and press <C>ArrowRight</C> — the row moves the
        selection, not just the focus ring, and the lines above are read off the element
        afterwards: the radios in the tree, their <C>aria-checked</C>, <C>tabIndex</C>,{" "}
        <C>data-variant</C> and <C>aria-label</C>, and what the track is wearing. A
        switched-off option stays in the tree as an unchecked radio, and the arrow keys
        step over it.
      </p>
    </div>
  );
};

export function IconToggleGroupPlayground() {
  const playground = usePlayground(iconToggleGroupConfig);
  return (
    <Playground
      playground={playground}
      code={iconToggleGroupCode}
      preview={Stage}
      filename="ViewModePicker.tsx"
      hint={
        <p>
          The stage holds the selection, because <C>value</C> and <C>onChange</C> are
          required props: this row is controlled, and without a listener the buttons
          would refuse to move. Each button is an <C>IconButton</C>, so what it wears is
          written on it as <C>data-variant</C> — the selected one is always overridden to{" "}
          <C>icon</C> whatever <C>buttonVariant</C> says, and the report quotes the
          attribute rather than the control. Put a <C>tooltip</C> on the options and the
          native <C>title</C> disappears, because the styled tooltip replaces it instead
          of doubling it.
        </p>
      }
    />
  );
}

export default IconToggleGroupPlayground;