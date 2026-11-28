import { useEffect, useRef, useState } from "react";
import { VariablePicker } from "@cjlapao/ui-kit";
import type { VariablePickerProps } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  CARD_ATTR,
  CARD_REPORT,
  HEADER_REPORT,
  MASK,
  PICKER,
  RESOLVER,
  ROWS_REPORT,
  SEARCH_REPORT,
  STAGE_CLASS,
  TABS_REPORT,
  classOf,
  closableOf,
  cornerOf,
  groupsOf,
  initialSearchOf,
  inputFillToneOf,
  optionHoverToneOf,
  panelToneOf,
  raisedSurfaceOf,
  resolveOf,
  shapeOf,
  sizeOf,
  titleOf,
  toneOf,
  variantOf,
  variableCaption,
} from "./variablePickerFixture";
import {
  variablePickerCode,
  variablePickerConfig,
} from "./variablePickerPlayground";

type Notes = {
  card: string;
  header: string;
  search: string;
  tabs: string;
  rows: string;
};

const EMPTY: Notes = { card: "", header: "", search: "", tabs: "", rows: "" };

const textOf = (node: Element | null | undefined): string =>
  (node?.textContent ?? "").trim();

const classesOf = (node: Element | null | undefined): string[] =>
  (node?.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);

const quote = (value: string): string => `“${value}”`;

const writeReport = (
  ref: React.RefObject<HTMLSpanElement | null>,
  value: string,
): void => {
  const node = ref.current;
  if (node && node.textContent !== value) node.textContent = value;
};

/** The stage wraps the picker in this attribute; the card — the Panel — is its child. */
const cardIn = (host: HTMLElement | null): HTMLElement | null =>
  host?.querySelector<HTMLElement>(`[${CARD_ATTR}] > *`) ?? null;

/** Every tab the kit's Tabs built, in order. */
const tabsIn = (card: Element | null): HTMLElement[] =>
  Array.from(card?.querySelectorAll<HTMLElement>('[role="tab"]') ?? []);

/**
 * `Tabs` keeps a panel per group in the document and hides the inactive ones with the
 * `hidden` attribute, so a reading has to ask which panel is open rather than take the
 * first one it finds.
 */
const openPanelIn = (card: Element | null): HTMLElement | null => {
  const panels = Array.from(
    card?.querySelectorAll<HTMLElement>('[role="tabpanel"]') ?? [],
  );
  return panels.find((element) => !element.hidden) ?? panels[0] ?? null;
};

/** Rows are plain buttons inside the open panel; the header's close button is not. */
const rowsIn = (panel: Element | null): HTMLElement[] =>
  Array.from(panel?.querySelectorAll<HTMLElement>('button[type="button"]') ?? []);

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLSpanElement | null>(null);
  const headerRef = useRef<HTMLSpanElement | null>(null);
  const searchRef = useRef<HTMLSpanElement | null>(null);
  const tabsRef = useRef<HTMLSpanElement | null>(null);
  const rowsRef = useRef<HTMLSpanElement | null>(null);

  // The card owns its search term, its active tab and its filtered counts, and none of
  // that is page state — so the stage nudges a render whenever the pointer or a key
  // touches it, which is what lets the post-commit reading below see the new card.
  const [, bump] = useState(0);
  const remeasure = () => bump((count) => count + 1);

  // What the card last reported through the two callbacks a caller has to supply.
  const [chosen, setChosen] = useState("");
  const [closes, setCloses] = useState(0);

  const readNotes = (): Notes => {
    const notes: Notes = { ...EMPTY };
    const card = cardIn(hostRef.current);
    if (!card) {
      return {
        card: "the stage cannot find the card",
        header: "the stage cannot find the card",
        search: "the stage cannot find the card",
        tabs: "the stage cannot find the card",
        rows: "the stage cannot find the card",
      };
    }

    const shape = shapeOf(state);
    const classes = classesOf(card);
    const panelTone = panelToneOf(state);

    // ── The card. ─────────────────────────────────────────────────────────────
    const cardParts: string[] = [
      `this is a Panel the page renders, not a portal: variant ${variantOf(state)} paints ${
        classes
          .filter(
            (token) =>
              token.startsWith("shadow") ||
              token.startsWith("ring-") ||
              token.startsWith("backdrop-blur") ||
              token.startsWith("bg-"),
          )
          .slice(0, 3)
          .join(" ") || "no surface of its own"
      }`,
      `corner ${cornerOf(state)} resolves to ${
        classes.find((token) => token.startsWith("rounded")) ??
        "the theme’s container radius"
      }`,
    ];
    cardParts.push(
      `the card says so itself — data-variant="${card.getAttribute(
        "data-variant",
      )}" and data-tone="${card.getAttribute("data-tone")}"`,
    );
    cardParts.push(
      panelTone === "auto"
        ? "panelTone was left on auto, which the component resolves to the field default — no tint at all"
        : `panelTone ${panelTone} tints the card itself, which is a different decision from inputFillTone, which tints only the search box`,
    );
    if (raisedSurfaceOf(state)) {
      cardParts.push(
        "raisedSurface forces at least the first nested-panels depth step, so a tinted card survives a matching background",
      );
    }
    if (classOf(state)) {
      cardParts.push(
        `and className put ${classOf(state)
          .split(/\s+/)
          .join(" ")} on the card, which is the only place className reaches — the header, the box and the rows are none of its business`,
      );
    }
    notes.card = cardParts.join("; ");

    // ── The header. ───────────────────────────────────────────────────────────
    const heading = card.querySelector<HTMLElement>("h3");
    const close = card.querySelector<HTMLButtonElement>(
      `button[aria-label="${PICKER.close}"]`,
    );
    const headerParts: string[] = [
      titleOf(state)
        ? `the title reads ${textOf(heading)}, the caller’s own words`
        : `the title reads ${textOf(heading)} — the kit’s word, because title was left alone`,
    ];
    if (close) {
      headerParts.push(
        `the only other thing up there is a button named ${quote(
          PICKER.close,
        )}, because onClose is wired`,
      );
      if (closes > 0) {
        headerParts.push(
          `it has been used ${
            closes === 1 ? "once" : closes === 2 ? "twice" : `${closes} times`
          } — the card is still here because this stage keeps rendering it; a page would unmount it`,
        );
      }
    } else {
      headerParts.push(
        "there is no close button at all: with no onClose the header is a title and nothing else, and Escape has nothing to ladder down to",
      );
    }
    notes.header = headerParts.join("; ");

    // ── The search box. ───────────────────────────────────────────────────────
    const box = card.querySelector<HTMLInputElement>('input[type="text"]');
    if (!box) {
      notes.search = "the card holds no search box";
    } else {
      const clearButton = card.querySelector<HTMLElement>(
        'button[aria-label="Clear search"]',
      );
      const filled = box.value.trim() !== "";
      const searchParts: string[] = [
        `the box is a plain input[type="text"] with no name of its own: the only words it carries are its placeholder ${quote(
          box.getAttribute("placeholder") ?? "",
        )}, the kit’s, and unlike a field there is no prop that changes it`,
      ];
      if (filled) {
        searchParts.push(
          `it holds ${quote(box.value)}, which is what the badges and the rows are being filtered by${
            initialSearchOf(state)
              ? " — the card was mounted holding it, which is the only way initialSearch reaches the box, and editing it from there stays the reader’s own doing"
              : ""
          }`,
        );
      } else {
        searchParts.push(
          initialSearchOf(state)
            ? "and it is empty even though initialSearch names a word: the box keeps the text it was mounted with, so a page changing the word has to mount the card again"
            : "and it is empty, so every variable of the open group is showing",
        );
      }
      if (clearButton) {
        searchParts.push(
          `a clear button named ${quote(
            clearButton.getAttribute("aria-label") ?? "",
          )} exists only while the box holds text — and it is that key handler, not the card’s, that takes the first Escape`,
        );
      }
      if (shape === "none") {
        searchParts.push(
          "and it is painted even with nothing to filter, because the card is built from the same parts whether or not groups arrived",
        );
      }
      notes.search = searchParts.join("; ");
    }

    // ── The tab strip. ────────────────────────────────────────────────────────
    const tabs = tabsIn(card);
    const panel = openPanelIn(card);
    if (tabs.length === 0) {
      notes.tabs =
        shape === "none"
          ? `no groups, so no tablist was built at all — the card went straight to ${quote(
              PICKER.noVariables,
            )}`
          : "the card renders no tabs";
    } else {
      const stops = tabs.filter((tab) => tab.getAttribute("tabindex") === "0");
      const active = tabs.find(
        (tab) => tab.getAttribute("aria-selected") === "true",
      );
      const named = tabs
        .map((tab) => {
          const label = textOf(tab.querySelector("span.truncate"));
          const badge = textOf(tab.querySelector('[class*="badge-count"]'));
          return badge ? `${label} ${badge}` : `${label} — no badge`;
        })
        .join(", ");
      notes.tabs = [
        `the strip is a tablist of ${tabs.length} tab${
          tabs.length === 1 ? "" : "s"
        }: ${named} — a badge is that group’s count after the search, and a group filtered to nothing drops the badge rather than printing 0`,
        `aria-selected is true on ${quote(
          textOf((active ?? tabs[0] ?? null)?.querySelector("span.truncate")),
        )} and only there, and ${stops.length} of the ${
          tabs.length
        } tab${
          tabs.length === 1 ? "" : "s"
        } is a tab stop — the rest carry tabindex="-1", so Tab does not walk every tab`,
        `the open panel is labelled by ${
          panel?.getAttribute("aria-labelledby") ?? "nothing"
        }, and every other group’s panel is still in the document, hidden`,
      ].join("; ");
    }

    // ── The rows. ─────────────────────────────────────────────────────────────
    const rows = rowsIn(panel);
    const rowParts: string[] = [];
    if (rows.length === 0) {
      const empty =
        panel?.querySelector<HTMLElement>("div[class*='text-center']") ??
        card.querySelector<HTMLElement>("div[class*='text-center']");
      const line = textOf(empty);
      rowParts.push(
        line
          ? `the panel holds no rows, only the card’s own sentence ${quote(
              line,
            )}${
              box && box.value.trim() !== ""
                ? ", which is what the kit says when a search runs dry"
                : ", which is what the kit says for a group that was handed nothing"
            }`
          : "the panel holds no rows",
      );
    } else {
      rowParts.push(
        `the open panel holds ${rows.length} real button${
          rows.length === 1 ? "" : "s"
        } — a row is a plain <button>, so Enter and Space are the browser’s own; there is no listbox, no aria-selected and no cursor a mouse can leave stranded`,
      );
      const named = rows
        .slice(0, 3)
        .map((row) => {
          const label =
            textOf(row.querySelector("span > span.truncate")) || textOf(row);
          const value = row.querySelector("span > span[class*='font-mono']");
          if (!value) {
            return `“${label}” prints no value at all, because resolve was not passed`;
          }
          const shown = textOf(value);
          if (classesOf(value).includes("text-rose-500")) {
            return `“${label}” prints ${quote(
              shown,
            )} in rose, because the resolver called it missing`;
          }
          if (shown === MASK) {
            return `“${label}” prints ${MASK}, because it is a secret and the component masks it`;
          }
          return `“${label}” prints ${shown}`;
        })
        .join(", ");
      rowParts.push(named);
      const badge = rows[0].querySelector<HTMLElement>("span[title]");
      if (badge) {
        rowParts.push(
          `the first row’s badge reads ${textOf(
            badge,
          )} and carries ${quote(
            badge.getAttribute("title") ?? "",
          )} in its title, so the token travels with the row rather than being decoration — and it is the fallback blue pill whatever the hue controls say, because the picker hands the badge no groups to look a tone up in`,
        );
      }
      const wash =
        classesOf(rows[0]).find((token) => token.startsWith("hover:bg-")) ??
        "no wash at all";
      const ring =
        classesOf(rows[0]).find((token) =>
          /^focus-visible:ring-[a-z]+-\d+$/.test(token),
        ) ?? "no ring";
      rowParts.push(
        optionHoverToneOf(state)
          ? `the rows wash with ${wash}, because optionHoverTone overrules the list doctrine on purpose`
          : `the rows wash neutral — ${wash} — because optionHoverTone was left alone: a hue riding a row would read as selection across a menu`,
      );
      rowParts.push(
        `and the row you tab to is ringed by ${ring}, the hue its group wears rather than the picker’s own tone`,
      );
    }
    rowParts.push(
      chosen
        ? `onSelect last reported ${chosen}`
        : "onSelect has not been called — nothing has been chosen yet",
    );
    notes.rows = rowParts.join("; ");
    return notes;
  };

  // The card filters, counts and selects inside itself, and Tabs hides panels behind an
  // attribute the component writes, so the stage watches the document as well as its own
  // render cycle. Writes are skipped when nothing changed, so a reading can never feed
  // the observer that asked for it.
  useEffect(() => {
    const observer = new MutationObserver(() => remeasure());
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "class",
        "hidden",
        "aria-selected",
        "aria-labelledby",
        "aria-label",
      ],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const notes = readNotes();
    writeReport(cardRef, notes.card);
    writeReport(headerRef, notes.header);
    writeReport(searchRef, notes.search);
    writeReport(tabsRef, notes.tabs);
    writeReport(rowsRef, notes.rows);
  });

  // ── The props the Code view prints. ─────────────────────────────────────────
  const props: VariablePickerProps = {
    groups: groupsOf(state),
    onSelect: (variable) => {
      setChosen(variable.fullToken);
      remeasure();
    },
  };

  if (closableOf(state)) {
    props.onClose = () => {
      setCloses((count) => count + 1);
      remeasure();
    };
  }
  if (resolveOf(state)) props.resolve = RESOLVER;

  const tone = toneOf(state);
  if (tone) props.tone = tone;
  const hover = optionHoverToneOf(state);
  if (hover) props.optionHoverTone = hover;
  const fill = inputFillToneOf(state);
  if (fill) props.inputFillTone = fill;

  props.variant = variantOf(state);
  props.panelTone = panelToneOf(state);
  props.corner = cornerOf(state);
  props.size = sizeOf(state);
  if (raisedSurfaceOf(state)) props.raisedSurface = true;

  const title = titleOf(state);
  if (title) props.title = title;
  const query = initialSearchOf(state);
  if (query) props.initialSearch = query;
  const extra = classOf(state);
  if (extra) props.className = extra;

  return (
    <div
      ref={hostRef}
      className="flex flex-col gap-3"
      data-stage={STAGE_CLASS}
      onClick={remeasure}
      onKeyUp={remeasure}
      onInput={remeasure}
      onChange={remeasure}
      onFocus={remeasure}
      onBlur={remeasure}
      onKeyDown={remeasure}
    >
      {/* A page that opens the card on a half-typed word mounts it holding that word:
          the search box takes its text once, at mount, so the seed is a mount-time
          decision and the stage models it that way rather than pretending a prop change
          can rewrite a box the reader is holding. */}
      <div
        className="flex justify-center p-4"
        key={`open:${query}`}
        {...{ [CARD_ATTR]: "" }}
      >
        <VariablePicker {...props} />
      </div>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {variableCaption(state).join(" ")}
      </p>

      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        Click a row and the line under the card shows what <C>onSelect</C> was handed.
        Press <C>Escape</C> with the box empty and <C>onClose</C> fires; type a word first
        and that key belongs to the search box&rsquo;s clear instead, which is why the card
        only closes on the second one. Focus walks the header button, the search box, one
        tab, then every row — the rows are buttons, so <C>Enter</C> and <C>Space</C> are
        the browser&rsquo;s, not the component&rsquo;s.
      </p>

      <dl className="flex flex-col gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
        <div>
          <dt className="inline font-semibold text-neutral-700 dark:text-neutral-300">
            the card:{" "}
          </dt>
          <dd className="inline">
            <span data-report={CARD_REPORT} ref={cardRef} />
          </dd>
        </div>
        <div>
          <dt className="inline font-semibold text-neutral-700 dark:text-neutral-300">
            the header:{" "}
          </dt>
          <dd className="inline">
            <span data-report={HEADER_REPORT} ref={headerRef} />
          </dd>
        </div>
        <div>
          <dt className="inline font-semibold text-neutral-700 dark:text-neutral-300">
            the search box:{" "}
          </dt>
          <dd className="inline">
            <span data-report={SEARCH_REPORT} ref={searchRef} />
          </dd>
        </div>
        <div>
          <dt className="inline font-semibold text-neutral-700 dark:text-neutral-300">
            the tabs:{" "}
          </dt>
          <dd className="inline">
            <span data-report={TABS_REPORT} ref={tabsRef} />
          </dd>
        </div>
        <div>
          <dt className="inline font-semibold text-neutral-700 dark:text-neutral-300">
            the rows:{" "}
          </dt>
          <dd className="inline">
            <span data-report={ROWS_REPORT} ref={rowsRef} />
          </dd>
        </div>
      </dl>

      <p
        data-chosen
        className="font-mono text-xs text-neutral-600 dark:text-neutral-400"
      >
        {chosen || "Nothing chosen yet"}
      </p>

      <p className="text-xs text-neutral-400 dark:text-neutral-500">
        Nothing here opens the card, holds its search term or chooses its tab: the only
        page state is what <C>onSelect</C> and <C>onClose</C> reported.
      </p>
    </div>
  );
};

export function VariablePickerPlayground() {
  const playground = usePlayground(variablePickerConfig);
  return (
    <Playground
      playground={playground}
      code={variablePickerCode}
      preview={Stage}
      filename="InsertVariable.tsx"
      hint={
        <p>
          The card owns its search term, its active tab and its filtered counts; the two
          things a page must supply are <C>groups</C> and <C>onSelect</C>, and{" "}
          <C>onClose</C> is the one that decides whether the header and <C>Escape</C> do
          anything at all. Pass <C>resolve</C> and every row gains a value span — masked
          to <C>••••••</C> for a secret, rose when the resolver says the variable has no
          value. Leave it out and a row is only its label, its description and its token
          badge.
        </p>
      }
    />
  );
}

export default VariablePickerPlayground;
