import { useEffect, useRef, useState } from "react";
import { Combobox } from "@cjlapao/ui-kit";
import type {
  ComboboxOption,
  ComboboxSize,
  ComboboxValidationStatus,
  ComboboxVariant,
  OptionRowTone,
  SurfaceCorner,
  SurfaceTone,
  SurfaceVariant,
  TrueColor,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  CURSOR_REPORT,
  EVENTS_REPORT,
  FIELD_ATTR,
  FIELD_REPORT,
  LIST_REPORT,
  OPTION_SETS,
  POPUP_REPORT,
  POPUP_SLOT,
  STAGE_CLASS,
  accentSourceOf,
  caption,
  classNameOf,
  clearableOf,
  disabledOf,
  emptyMessageOf,
  errorOf,
  fillToneOf,
  hueOf,
  leadingIconOf,
  linesOf,
  listClassNameOf,
  loadingMessageOf,
  loadingOf,
  optionHoverToneProp,
  optionSetOf,
  panelCornerOf,
  panelToneOf,
  panelVariantOf,
  placeholderOf,
  raisedSurfaceOf,
  readOnlyOf,
  selectedToneOf,
  sizeOf,
  validationStatusOf,
  valueOf,
  variantOf,
  visibleRowsOf,
  withOnSelectOf,
} from "./comboboxFixture";
import { comboboxCode, comboboxConfig } from "./comboboxPlayground";

/**
 * The preview for the Combobox page.
 *
 * A combobox is three documents at once — the field, the listbox, and a card portaled into
 * `document.body` — so the stage reads all three from the DOM after the commit instead of
 * restating its own props: what the field says it controls, which rows the listbox is
 * holding, what the portaled card is wearing, where the keyboard cursor parked, and what the
 * last callback carried. The props are the thing under test, so they are never the source of
 * a report.
 */

const textOf = (node: Element | null | undefined): string =>
  (node?.textContent ?? "").trim();

const classesOf = (node: Element | null | undefined): string[] =>
  (node?.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);

const quote = (value: string): string => `“${value}”`;

/** The message rows say their own words; the spinner inside brings its own name. */
const ownWords = (node: Element): string =>
  Array.from(node.childNodes)
    .filter((each) => each.nodeType === 3)
    .map((each) => each.textContent ?? "")
    .join("")
    .trim();

const writeReport = (
  ref: React.RefObject<HTMLSpanElement | null>,
  value: string,
): void => {
  const node = ref.current;
  if (node && node.textContent !== value) node.textContent = value;
};

/** The row's own words: the label line, falling back to whatever the row says. */
const rowWords = (row: Element): string =>
  textOf(row.querySelector("span[class*='truncate']")) || textOf(row);

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const fieldRef = useRef<HTMLSpanElement | null>(null);
  const listRef = useRef<HTMLSpanElement | null>(null);
  const popupRef = useRef<HTMLSpanElement | null>(null);
  const cursorRef = useRef<HTMLSpanElement | null>(null);

  // The list opens, closes and moves its cursor without a single playground control
  // changing, so every interaction nudges a render and the reading below re-reads the
  // document.
  const [, bump] = useState(0);
  const remeasure = () => bump((count) => count + 1);

  const set = optionSetOf(state);
  const seed = valueOf(state);
  const [draft, setDraft] = useState(seed);
  const [told, setTold] = useState("Nothing reported yet");

  // The seed is what the page hands over on mount; `useState` honours an initial value once,
  // so a new option set or a new value from the controls has to be handed over again. The
  // reader's own typing never re-seeds it — that is what they are doing to the field.
  const mountKey = `${set}:${seed}`;
  useEffect(() => {
    setDraft(seed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mountKey]);

  const hue = hueOf(state);
  const source = accentSourceOf(state);
  const tone =
    hue && (source === "tone" || source === "both") ? (hue as TrueColor) : undefined;
  const color =
    hue && (source === "color" || source === "both") ? (hue as TrueColor) : undefined;
  const hoverAsked = optionHoverToneProp(state);
  const status = validationStatusOf(state);
  /** `validationStatus` outranks the boolean, so the ring says which one spoke (`Combobox.tsx:306`). */
  const ring = status !== "none" ? status : errorOf(state) ? "error" : "none";

  const props = {
    options: OPTION_SETS[set],
    size: sizeOf(state) as ComboboxSize,
    variant: variantOf(state) as ComboboxVariant,
    tone,
    color,
    inputFillTone: fillToneOf(state) ? (fillToneOf(state) as TrueColor) : undefined,
    optionSelectedTone: selectedToneOf(state)
      ? (selectedToneOf(state) as TrueColor)
      : undefined,
    optionHoverTone: hoverAsked ? (hoverAsked as OptionRowTone) : undefined,
    validationStatus: status as ComboboxValidationStatus,
    error: errorOf(state),
    placeholder: placeholderOf(state),
    leadingIcon: leadingIconOf(state),
    lines: linesOf(state),
    clearable: clearableOf(state),
    panelVariant: panelVariantOf(state) as "auto" | SurfaceVariant,
    panelTone: panelToneOf(state) as "auto" | SurfaceTone,
    panelCorner: panelCornerOf(state) as SurfaceCorner,
    raisedSurface: raisedSurfaceOf(state),
    visibleRows: visibleRowsOf(state),
    listClassName: listClassNameOf(state),
    className: classNameOf(state),
    loading: loadingOf(state),
    loadingMessage: loadingMessageOf(state),
    emptyMessage: emptyMessageOf(state),
    disabled: disabledOf(state),
    readOnly: readOnlyOf(state),
  };

  // ── The reading, from the document the browser is holding ──────────────────────────
  useEffect(() => {
    const host = hostRef.current;
    const input = host?.querySelector<HTMLInputElement>('input[role="combobox"]') ?? null;
    const open = input?.getAttribute("aria-expanded") === "true";
    const listId = input?.getAttribute("aria-controls") ?? "";
    const listbox = listId ? document.getElementById(listId) : null;
    const rows = listbox
      ? Array.from(listbox.querySelectorAll<HTMLElement>('[role="option"]'))
      : [];
    const messages = listbox
      ? Array.from(listbox.querySelectorAll<HTMLElement>("li")).filter(
          (row) => !row.hasAttribute("role"),
        )
      : [];

    // The field: what it tells a screen reader about the list it owns.
    const fieldParts: string[] = [];
    fieldParts.push(
      input === null
        ? "no role=combobox is in the document"
        : `role=combobox, aria-haspopup=listbox and aria-autocomplete=list, ${
            open && listbox !== null
              ? `aria-expanded=true pointing at ${quote(`#${listId}`)}`
              : open
                ? "aria-expanded=true, though no listbox answers it"
                : "aria-expanded=false and no aria-controls to point at"
          }`,
    );
    fieldParts.push(
      input && (input.value ?? "") !== ""
        ? `the entry holds ${quote(input.value ?? "")}`
        : "the entry is empty",
    );
    const trailing = host?.querySelector<HTMLButtonElement>("button[aria-label]") ?? null;
    if (trailing) {
      fieldParts.push(
        `its trailing control is a button labelled ${quote(
          trailing.getAttribute("aria-label") ?? "",
        )}`,
      );
    }
    if (input?.hasAttribute("aria-invalid")) {
      fieldParts.push("the entry carries aria-invalid");
    }
    if (ring !== "none") {
      fieldParts.push(
        status !== "none" || !errorOf(state)
          ? `the status reads ${ring}`
          : `the old error flag reads through as ${ring}`,
      );
    }
    if (disabledOf(state)) fieldParts.push("the entry is disabled");
    if (readOnlyOf(state)) fieldParts.push("the entry is read-only");
    writeReport(fieldRef, fieldParts.join("; "));

    // The listbox: rows, or the one message standing in for them.
    const listParts: string[] = [];
    if (listbox === null) {
      listParts.push(
        open
          ? "the entry says the list is open, but no listbox is in the document"
          : "the list is shut, so there is no listbox in the document",
      );
    } else {
      listParts.push(
        `the listbox is named ${quote(listbox.getAttribute("aria-label") ?? "")}`,
      );
      if (rows.length === 0) {
        listParts.push(
          messages.length > 0
            ? `holds no rows, only ${quote(ownWords(messages[0]))}`
            : "holds no rows and no message",
        );
      } else {
        listParts.push(`holds ${rows.length} row${rows.length === 1 ? "" : "s"}`);
        const chosen = rows.find((row) => row.getAttribute("aria-selected") === "true");
        if (chosen) {
          listParts.push(`${quote(rowWords(chosen))} carries aria-selected and the check`);
        }
        const blocked = rows.filter((row) => row.getAttribute("aria-disabled") === "true");
        if (blocked.length > 0) {
          listParts.push(
            `${blocked.map((row) => quote(rowWords(row))).join(", ")} is aria-disabled, so the cursor steps over it`,
          );
        }
      }
    }
    writeReport(listRef, listParts.join("; "));

    // The card: portaled into the body, so it has to be asked directly.
    const popup = document.querySelector<HTMLElement>(`[data-slot="${POPUP_SLOT}"]`);
    const popupParts: string[] = [];
    if (!open || popup === null) {
      popupParts.push("no card is mounted");
    } else {
      const card = popup.querySelector<HTMLElement>("[data-variant]");
      const cardClasses = classesOf(card);
      const corner = cardClasses.find((token) => token.startsWith("rounded"));
      const shadow = cardClasses.find((token) => token.startsWith("shadow-"));
      const asked = listClassNameOf(state);
      popupParts.push(
        `the portaled card is a <${card?.tagName.toLowerCase() ?? "div"}> with data-variant=${quote(
          card?.getAttribute("data-variant") ?? "",
        )} and data-tone=${quote(card?.getAttribute("data-tone") ?? "")}, corner ${
          corner ?? "left to the theme"
        }${shadow ? `, painting ${shadow}` : ""}`,
      );
      popupParts.push(
        popup.getAttribute("style")?.includes("hidden")
          ? "it has not been placed yet and waits invisible for its first measurement"
          : "it is fixed against the viewport, not the scroller it sits in",
      );
      if (asked) {
        popupParts.push(
          classesOf(popup).includes(asked.split(/\s+/)[0]) || cardClasses.includes(asked.split(/\s+/)[0])
            ? `and it carries the classes the reader asked for: ${asked}`
            : `and ${quote(asked)} was passed to the card`,
        );
      }
      const washed = rows.find((row) =>
        classesOf(row).some((token) => token.startsWith("bg-") && !token.includes("hover")),
      );
      if (washed) {
        popupParts.push(
          `${quote(rowWords(washed))} is the row the keyboard parked on, wearing ${
            classesOf(washed).find((token) => token.startsWith("bg-")) ?? "a fill"
          }`,
        );
      }
    }
    writeReport(popupRef, popupParts.join("; "));

    // The cursor: wherever aria-activedescendant points, which arrows alone can move.
    const activeId = input?.getAttribute("aria-activedescendant") ?? "";
    const active = activeId ? document.getElementById(activeId) : null;
    // A hover moves `aria-activedescendant` for the screen reader but paints nothing: the wash
    // is keyboard-initiative, so its absence is what says who moved the name (`:556-566`).
    const washTokens = classesOf(active).filter(
      (token) =>
        !token.includes("hover") &&
        (token.startsWith("bg-") ||
          token.includes("/5") ||
          token.includes("/10") ||
          token.includes("/15") ||
          token.includes("/20")),
    );
    writeReport(
      cursorRef,
      active === null
        ? "no row is under the cursor — typing filters the list, it does not choose one"
        : washTokens.length === 0
          ? `${quote(rowWords(active))} is named by aria-activedescendant, but the pointer moved it — only the keyboard paints a cursor`
          : `the cursor sits on ${quote(rowWords(active))}, ${washTokens.join(" ")}${
              active.getAttribute("aria-selected") === "true"
                ? ", which is also the row that matches the value"
                : ""
            }`,
    );
  });

  // The popup mounts and moves inside `document.body`, outside this subtree, so the only way
  // the reports catch up with it is an observer over the whole document.
  useEffect(() => {
    const observer = new MutationObserver(() => remeasure());
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributeFilter: [
        "class",
        "style",
        "hidden",
        "aria-expanded",
        "aria-selected",
        "aria-disabled",
        "aria-activedescendant",
        "data-variant",
        "data-tone",
      ],
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={hostRef}
      className="flex w-full flex-col gap-3"
      data-stage={STAGE_CLASS}
      onClick={remeasure}
      onKeyUp={remeasure}
      onKeyDown={remeasure}
      onInput={remeasure}
      onChange={remeasure}
      onFocus={remeasure}
      onBlur={remeasure}
    >
      <div key={mountKey} className="w-full max-w-md" {...{ [FIELD_ATTR]: "" }}>
        <Combobox
          {...props}
          value={draft}
          onChange={(next) => {
            setDraft(next);
            setTold(`onChange → ${next === "" ? "an empty entry" : quote(next)}`);
            remeasure();
          }}
          onSelect={
            withOnSelectOf(state)
              ? (option: ComboboxOption) => {
                  setTold(
                    `onSelect → ${quote(option.label ?? option.value)} (${option.value})`,
                  );
                  remeasure();
                }
              : undefined
          }
        />
      </div>

      <p data-reported className="font-mono text-xs text-neutral-600 dark:text-neutral-400">
        {told}
      </p>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {caption(state, draft)}
      </p>

      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        Click into the field, or press <C>↓</C> — the list opens in its own portaled card,
        the cursor answers the arrow keys alone, and the row it parks on is named by{" "}
        <C>aria-activedescendant</C>. Choosing a row calls <C>onSelect</C>; typing calls{" "}
        <C>onChange</C> on every keystroke, which is what separates this from a{" "}
        <C>Select</C>.
      </p>

      <dl className="flex flex-col gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
        {(
          [
            ["the field", FIELD_REPORT, fieldRef],
            ["the list", LIST_REPORT, listRef],
            ["the card", POPUP_REPORT, popupRef],
            ["the cursor", CURSOR_REPORT, cursorRef],
          ] as const
        ).map(([label, which, ref]) => (
          <div key={which}>
            <dt className="inline font-semibold text-neutral-700 dark:text-neutral-300">
              {label}:{" "}
            </dt>
            <dd className="inline">
              <span data-report={which} ref={ref} />
            </dd>
          </div>
        ))}
        <div>
          <dt className="inline font-semibold text-neutral-700 dark:text-neutral-300">
            what the page was told:{" "}
          </dt>
          <dd className="inline">
            <span data-report={EVENTS_REPORT}>{told}</span>
          </dd>
        </div>
      </dl>
    </div>
  );
};

export function ComboboxPlayground() {
  const playground = usePlayground(comboboxConfig);
  return (
    <Playground
      playground={playground}
      code={comboboxCode}
      preview={Stage}
      filename="RegionField.tsx"
      hint={
        <p>
          The field is <C>Input</C> with the ARIA combobox pattern over it, and the list is a{" "}
          <C>Panel</C> portaled into the body — so a card near the bottom of a scroller opens
          above itself instead of off-screen. <C>panelVariant=&quot;auto&quot;</C> pairs the
          card with the field: a glass field opens a glass card, not an opaque slab.
        </p>
      }
    />
  );
}

export default ComboboxPlayground;
