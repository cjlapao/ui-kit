import { useEffect, useRef, useState } from "react";
import { Picker } from "@cjlapao/ui-kit";
import type { PickerItem, PickerProps } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  LIST_REPORT,
  POPUP_SELECTOR,
  ROWS,
  SEARCH_REPORT,
  STAGE_CLASS,
  TRIGGER_REPORT,
  WORDS_REPORT,
  allowCreateOf,
  classOf,
  cornerOf,
  disabledOf,
  emptyMessageOf,
  filterOf,
  glowIntensityOf,
  formatOf,
  groupSelectableOf,
  hideCaretOf,
  inputFillToneOf,
  itemsOf,
  leadingIconOf,
  linesOf,
  loadingOf,
  maxPillsShownOf,
  multiOf,
  optionHoverToneOf,
  optionSelectedToneOf,
  panelCornerOf,
  panelVariantOf,
  pickedIdsOf,
  pickerCaption,
  placeholderOf,
  searchPlaceholderOf,
  selectionOf,
  shapeOf,
  sizeOf,
  toneOf,
  validationOf,
  variantOf,
} from "./pickerFixture";
import { pickerCode, pickerConfig } from "./pickerPlayground";

/**
 * The stage hands `Picker` the props the Code view prints, then reads the field back
 * out of the DOM after the commit: what the trigger button announces, whether a popup
 * is in the document at all, how many rows became `role="option"`, which of them say
 * they are selected, where `aria-activedescendant` points and which words on the
 * screen the caller typed.
 *
 * Reading rather than reciting matters here for three reasons. The popup is a portal
 * on `document.body`, so the field's own subtree can say nothing about it. An
 * unpicked option in single-select mode carries no `aria-selected` at all rather than
 * `false`, which no prop list shows. And half the sentences in this control are the
 * kit's — leaving `placeholder` alone is what gets them, so the report has to quote
 * the element and say who supplied it.
 */

interface Notes {
  trigger: string;
  list: string;
  search: string;
  words: string;
}

const EMPTY: Notes = { trigger: "", list: "", search: "", words: "" };

const quote = (value: string): string => `“${value}”`;

const textOf = (node: Element | null | undefined): string =>
  (node?.textContent ?? "").trim() || "(nothing)";

/** Write a reading only when it differs, so the watch below cannot feed itself. */
const writeReport = (
  ref: { current: HTMLSpanElement | null },
  value: string,
): void => {
  const node = ref.current;
  if (node && node.textContent !== value) node.textContent = value;
};

/** `role="option"` count excludes group headers, which are not options. */
const optionsIn = (popup: Element): HTMLElement[] =>
  Array.from(popup.querySelectorAll<HTMLElement>('[role="option"]'));

/** The popup this stage opened, not one an example further down the page left behind. */
const popupOf = (): HTMLElement | null => {
  const popups = Array.from(
    document.querySelectorAll<HTMLElement>(POPUP_SELECTOR),
  );
  if (popups.length === 0) return null;
  return (
    popups.find((each) => each.textContent?.includes(ROWS[0].title)) ??
    popups[popups.length - 1]
  );
};

/** The picked-count row is the popup's only full-width button. */
const countRowOf = (popup: Element): HTMLElement | null =>
  popup.querySelector<HTMLElement>('button[class~="justify-between"]');

const Stage = ({ state, set }: PlaygroundPreviewProps) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const listRef = useRef<HTMLSpanElement | null>(null);
  const searchRef = useRef<HTMLSpanElement | null>(null);
  const wordsRef = useRef<HTMLSpanElement | null>(null);

  // The field opens its own popup, moves its own keyboard cursor and filters its own
  // list — none of which is page state — so the stage nudges a render whenever the
  // pointer or a key touches it, which makes the post-commit read below run again.
  const [, bump] = useState(0);
  const remeasure = () => bump((count) => count + 1);
  const [pickedIds, setPickedIds] = useState<string[] | null>(null);

  // The reader's own additions. `onCreateItem` is a notification, so the stage plays
  // the caller it is standing in for and appends the value to its catalogue — which
  // is precisely what turns the offer row's emerald into the field's tone: the row
  // stops being an invention the moment the list owns it.
  const [created, setCreated] = useState<PickerItem[]>([]);
  const shape = shapeOf(state);
  useEffect(() => {
    // A different list of rows is a different demonstration; an addition made to the
    // old one has no business still being on the page.
    setCreated([]);
  }, [shape]);

  // Which keystroke the popup last answered, and what it answered with, so the report
  // can say what happened rather than what the keyboard table promises in general.
  const keyRef = useRef<{ key: string; from: string } | null>(null);

  /** Read the field as the browser sees it now, after the last commit. */
  const readNotes = (): Notes => {
    const notes: Notes = { ...EMPTY };
    const trigger = hostRef.current?.querySelector<HTMLButtonElement>("button");
    if (!trigger) {
      notes.trigger = "the stage cannot find the trigger";
      notes.list = "the stage cannot find the trigger";
      notes.search = "the stage cannot find the trigger";
      notes.words = "the stage cannot find the trigger";
      return notes;
    }

    const popup = popupOf();
    const multi = multiOf(state);
    const options = popup ? optionsIn(popup) : [];
    const picked = options.filter(
      (option) => option.getAttribute("aria-selected") === "true",
    );
    const headers = popup
      ? Array.from(popup.querySelectorAll<HTMLElement>('[role="checkbox"]'))
      : [];

    // ── The trigger. ──────────────────────────────────────────────────────────
    const iconCount = trigger.querySelectorAll("svg").length;
    const chips = Array.from(trigger.querySelectorAll<HTMLElement>("span")).filter(
      (span) => (span.getAttribute("class") ?? "").includes("leading-none"),
    );
    const counter = chips.find((span) => /^\+\d+$/.test(textOf(span)));
    const parts: string[] = [
      `the trigger is a button saying ${quote(textOf(trigger))}`,
      `it answers aria-haspopup="listbox" and aria-expanded="${
        trigger.getAttribute("aria-expanded") === "true"
      }"`,
      trigger.hasAttribute("aria-controls")
        ? "and names the listbox through aria-controls"
        : "and names no listbox — aria-controls only appears while the popup is open",
    ];
    if (trigger.disabled) {
      parts.push(
        disabledOf(state)
          ? "the field is switched off, and the browser will not let it be reached"
          : "the field will not open while it is loading — a spinner is doing the talking",
      );
    }
    if (trigger.getAttribute("aria-busy")) {
      parts.push('it is announcing itself as busy with aria-busy="true"');
    }
    if (trigger.getAttribute("aria-invalid")) {
      parts.push('and as invalid with aria-invalid="true"');
    }
    parts.push(
      iconCount === 0
        ? "it holds no icon at all — every decoration it would have worn is switched off"
        : `it holds ${iconCount} svg${iconCount === 1 ? "" : "s"}, each of them aria-hidden, so none of them adds to its name`,
    );
    if (multi && chips.length > 0) {
      parts.push(
        counter
          ? `its content is ${chips.length - 1} tinted chip${
            chips.length === 2 ? "" : "s"
          } plus the counter ${quote(textOf(counter))}, which is what the pill cap leaves behind — maxPillsShown, or the rung's own number while that control sits at its default`
          : `its content is ${chips.length} tinted chip${
              chips.length === 1 ? "" : "s"
            }, each one the text of a picked row`,
      );
    }
    notes.trigger = parts.join("; ");

    // ── The list. ─────────────────────────────────────────────────────────────
    if (!popup) {
      notes.list =
        "there is no popup in the document — the trigger’s own click puts it there, and no prop can do it for the reader";
    } else if (options.length === 0) {
      const said = popup
        .querySelector<HTMLElement>('[class~="text-center"]')
        ?.textContent?.trim();
      notes.list =
        shapeOf(state) === "empty"
          ? `the popup is on document.body with a listbox holding no options at all, and the sentence the kit chose — ${quote(
              said ?? "(nothing)",
            )} — is what fills it${
              emptyMessageOf(state)
                ? ", after the caller’s own words were asked for"
                : ", because no emptyMessage was passed"
            }`
          : `the popup is on document.body with a listbox holding no options — everything was filtered out, and ${quote(
              said ?? "(nothing)",
            )} is what the kit says when a search runs dry`;
    } else {
      const search = popup.querySelector<HTMLInputElement>('input[role="combobox"]');
      const pointedAt = search?.getAttribute("aria-activedescendant");
      const target = pointedAt
        ? options.find((option) => option.id === pointedAt)
        : undefined;
      const listParts: string[] = [
        `the popup is a portal on document.body, not a child of the field: its listbox holds ${
          options.length
        } option${options.length === 1 ? "" : "s"}`,
        picked.length === 0
          ? multi
            ? "none of them saying aria-selected — with nothing picked, no row may claim to be"
            : "none of them saying aria-selected"
          : `${picked.length} of them saying aria-selected="true"`,
        multi
          ? 'aria-multiselectable="true" is on the list'
          : "and an unpicked option carries no aria-selected attribute at all, rather than a false one",
      ];
      if (target) {
        listParts.push(
          `the search box points at ${quote(
            textOf(target),
          )} with aria-activedescendant, so the typed query survives while the cursor walks`,
        );
      } else {
        listParts.push(
          "nothing is under the keyboard cursor yet — in multi mode with nothing picked, the kit lights no row",
        );
      }
      const last = keyRef.current;
      if (last && target) {
        listParts.push(
          ` — the popup answered ${quote(last.key)} by moving the cursor from ${quote(
            last.from,
          )} to ${quote(textOf(target))}`,
        );
      }
      if (headers.length > 0) {
        const states = headers
          .map((header) => header.getAttribute("aria-checked") ?? "no state")
          .join(", ");
        listParts.push(
          `; ${headers.length} group header${
            headers.length === 1 ? "" : "s"
          } sit in the list as a li with role="presentation" wrapping a role="checkbox" — ${
            headers.length === 1 ? "it is" : "they are"
          } ${states}, and they are not options`,
        );
      }
      const offer = options.find((option) =>
        (option.id ?? "").endsWith("-option-create"),
      );
      if (offer) {
        listParts.push(
          `; the last option is no row the caller handed over — it is the kit’s own offer, ${quote(
            offer.getAttribute("aria-label") ?? textOf(offer),
          )}, which is the typed query wearing a plus sign, and the ring’s last stop`,
        );
      }
      notes.list = listParts.join(", ");
    }

    // ── The search row. ───────────────────────────────────────────────────────
    if (!popup) {
      notes.search =
        "the search box does not exist until the popup does — it is the combobox that drives the list";
    } else {
      const search = popup.querySelector<HTMLInputElement>('input[role="combobox"]');
      const hint = search?.getAttribute("placeholder") ?? "";
      const typed = searchPlaceholderOf(state);
      const filterButton = Array.from(
        popup.querySelectorAll<HTMLButtonElement>("button"),
      ).find((each) =>
        [filterOf(state)?.label, "All"].includes(textOf(each)),
      );
      const clear = popup.querySelector<HTMLButtonElement>(
        'button[aria-label="Clear search"]',
      );
      const searchParts: string[] = [
        search
          ? 'the search box is an input with role="combobox", aria-expanded="true" and aria-controls naming the listbox'
          : "the popup holds no combobox input",
        typed
          ? `its hint reads ${quote(hint)} because the caller typed that into searchPlaceholder`
          : `its hint reads ${quote(
              hint,
            )} — the caller left searchPlaceholder alone, so those are the kit’s words`,
      ];
      if (filterButton) {
        searchParts.push(
          textOf(filterButton) === "All"
            ? `the slice toggle reads ${quote(
                "All",
              )}, a word written into the component rather than the catalogue, and it is showing the whole list`
            : `the slice toggle reads ${quote(
                textOf(filterButton),
              )}, the label the caller passed to defaultFilter, and the hint above names that same slice`,
        );
      }
      searchParts.push(
        clear
          ? `; a button with aria-label ${quote(
              clear.getAttribute("aria-label") ?? "",
            )} stands ready because there is something to clear`
          : "; there is no clear button, because there is nothing typed to clear",
      );
      notes.search = searchParts.join(", ");
    }

    // ── The sentences the kit owns. ───────────────────────────────────────────
    const list = popup?.querySelector<HTMLElement>('[role="listbox"]');
    const search = popup?.querySelector<HTMLInputElement>('input[role="combobox"]');
    const countRow = popup ? countRowOf(popup) : null;
    const wordParts: string[] = [];
    if (!popup) {
      wordParts.push(
        "the only sentence in the document is the trigger’s — every other word this field can say lives in the popup",
      );
    } else {
      wordParts.push(
        `the list is named ${quote(
          list?.getAttribute("aria-label") ?? "(nothing)",
        )} and the search box ${quote(
          search?.getAttribute("aria-label") ?? "(nothing)",
        )} — both read off the elements, both supplied by the kit unless the caller overrode them`,
      );
      if (multi && countRow) {
        wordParts.push(
          `the picked-count row reads ${quote(
            textOf(countRow),
          )}, ${
            picked.length === 0
              ? "painted but invisible while nothing is picked, so the list never shifts when the first row is chosen"
              : "and it is visible now that something is picked"
          }`,
        );
      }
      // The sheet has no picked-count row — the tally moved down to the footer,
      // where a thumb can reach it, so the page says where the words live now.
      const footer = popup?.querySelector<HTMLElement>(
        '[data-slot="picker-sheet-footer"]',
      );
      if (multi && footer) {
        wordParts.push(
          `on the sheet the tally has moved out of the list into a footer reading ${quote(
            textOf(footer),
          )} — its Clear empties every picked row at once, and its Done only puts the sheet away without changing what is picked`,
        );
      }
    }
    wordParts.push(
      placeholderOf(state)
        ? `the trigger’s words are the caller’s — ${quote(
            placeholderOf(state) ?? "",
          )} was typed into the placeholder control`
        : `with nothing picked the trigger speaks the kit’s own placeholder, ${quote(
            textOf(trigger),
          )}`,
    );
    notes.words = wordParts.join("; ");

    return notes;
  };

  // The popup is a portal on `document.body`, so nothing in this subtree changes when
  // the field opens it, filters it or moves its cursor — an effect alone would report
  // a field as it was before the popup answered. The stage watches the document and
  // reads the field again whenever the portal appears, disappears or edits itself.
  // Writes are skipped when nothing changed, so a reading can never feed the observer
  // that asked for it.
  useEffect(() => {
    const observer = new MutationObserver(() => remeasure());
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "data-active",
        "aria-activedescendant",
        "aria-selected",
        "aria-checked",
        "aria-expanded",
      ],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const notes = readNotes();
    writeReport(triggerRef, notes.trigger);
    writeReport(listRef, notes.list);
    writeReport(searchRef, notes.search);
    writeReport(wordsRef, notes.words);
  });

  const items = created.length > 0 ? [...itemsOf(state), ...created] : itemsOf(state);
  const props: PickerProps = { items };

  const multi = multiOf(state);
  // The picked rows are the component’s answer, not the count control’s: a group
  // header picks the members of *its* group, which are rarely the leading rows of
  // the array. The list is kept locally so a click on a header selects the rows it
  // really selected, while the count control still seeds it whenever it is moved —
  // so the Code view and the stage never disagree about how many are picked.
  const leading = pickedIdsOf(state);
  const picked =
    multi && pickedIds && pickedIds.length === leading.length ? pickedIds : leading;
  if (multi) {
    props.multi = true;
    props.selectedIds = picked;
    props.onMultiChange = (ids) => {
      setPickedIds(ids);
      set("pickedCount", ids.length);
    };
  } else {
    const selection = selectionOf(state);
    if (selection !== "none") props.selectedId = selection;
    props.onSelect = (item) => set("selection", item.id);
  }

  const maxPillsShown = maxPillsShownOf(state);
  if (maxPillsShown !== undefined) props.maxPillsShown = maxPillsShown;
  const groupSelectable = groupSelectableOf(state);
  if (groupSelectable !== undefined) props.groupSelectable = groupSelectable;
  if (allowCreateOf(state)) {
    props.allowCreate = true;
    props.onCreateItem = (item) =>
      setCreated((prev) =>
        prev.some((each) => each.id === item.id) ? prev : [...prev, item],
      );
  }
  const filter = filterOf(state);
  if (filter) props.defaultFilter = filter;

  props.variant = variantOf(state) as PickerProps["variant"];
  const tone = toneOf(state);
  if (tone && tone !== "blue") props.tone = tone as PickerProps["tone"];
  const inputFillTone = inputFillToneOf(state);
  if (inputFillTone)
    props.inputFillTone = inputFillTone as PickerProps["inputFillTone"];
  const optionSelectedTone = optionSelectedToneOf(state);
  if (optionSelectedTone)
    props.optionSelectedTone =
      optionSelectedTone as PickerProps["optionSelectedTone"];
  const optionHoverTone = optionHoverToneOf(state);
  if (optionHoverTone)
    props.optionHoverTone = optionHoverTone as PickerProps["optionHoverTone"];

  props.size = sizeOf(state) as PickerProps["size"];
  // The rung is passed explicitly even at `desktop`, because the stage prints
  // what the reader is looking at — and `desktop` is the component's default.
  props.format = formatOf(state) as PickerProps["format"];
  const corner = cornerOf(state);
  if (corner) props.corner = corner as PickerProps["corner"];
  const panelVariant = panelVariantOf(state);
  if (panelVariant && panelVariant !== "auto")
    props.panelVariant = panelVariant as PickerProps["panelVariant"];
  const panelCorner = panelCornerOf(state);
  if (panelCorner && panelCorner !== "auto")
    props.panelCorner = panelCorner as PickerProps["panelCorner"];
  const glow = glowIntensityOf(state);
  if (glow) props.glowIntensity = glow as PickerProps["glowIntensity"];

  const leadingIcon = leadingIconOf(state);
  if (leadingIcon) props.leadingIcon = leadingIcon;
  if (hideCaretOf(state)) props.hideCaret = true;
  const lines = linesOf(state);
  if (lines) props.lines = lines;

  const validation = validationOf(state);
  if (validation !== "none")
    props.validationStatus = validation as PickerProps["validationStatus"];
  if (loadingOf(state)) props.loading = true;
  if (disabledOf(state)) props.disabled = true;

  const placeholder = placeholderOf(state);
  if (placeholder) props.placeholder = placeholder;
  const searchPlaceholder = searchPlaceholderOf(state);
  if (searchPlaceholder) props.searchPlaceholder = searchPlaceholder;
  const emptyMessage = emptyMessageOf(state);
  if (emptyMessage) props.emptyMessage = emptyMessage;
  const className = classOf(state);
  if (className) props.className = className;

  return (
    <div data-stage={STAGE_CLASS} className="w-full space-y-4">
      <div
        ref={hostRef}
        className="flex w-full max-w-md flex-col items-start gap-3 py-2"
        onClick={remeasure}
        onKeyDown={(event) => {
          if (
            event.key === "ArrowDown" ||
            event.key === "ArrowUp" ||
            event.key === "Home" ||
            event.key === "End" ||
            event.key === "Enter" ||
            event.key === "Escape"
          ) {
            const popup = popupOf();
            const before = popup?.querySelector<HTMLElement>(
              '[role="option"][data-active="true"]',
            );
            keyRef.current = { key: event.key, from: textOf(before) };
          }
          remeasure();
        }}
        onKeyUp={remeasure}
        onInput={remeasure}
        onChange={remeasure}
        onFocus={remeasure}
        onBlur={remeasure}
      >
        <Picker {...props} />
      </div>

      <div className="flex flex-col gap-1 text-sm text-neutral-600 dark:text-neutral-300">
        <span data-report={TRIGGER_REPORT} ref={triggerRef} className="font-medium" />
        <span data-report={LIST_REPORT} ref={listRef} />
        <span data-report={SEARCH_REPORT} ref={searchRef} />
        <span data-report={WORDS_REPORT} ref={wordsRef} />
      </div>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {pickerCaption(state)}
      </p>

      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        Click the field, then put the keyboard in the search box and press{" "}
        <C>ArrowDown</C> — focus never leaves that box, the list moves underneath it,
        and the lines above are read off the elements afterwards: the popup on{" "}
        <C>document.body</C>, the options in its <C>role=&quot;listbox&quot;</C>, their{" "}
        <C>aria-selected</C>, and where <C>aria-activedescendant</C> is pointing.{" "}
        <C>Escape</C> closes it and forgets the query. The rows themselves listen for no
        keys at all, which is why typing survives a walk down the list.
      </p>
    </div>
  );
};

export function PickerPlayground() {
  const playground = usePlayground(pickerConfig);
  return (
    <Playground
      playground={playground}
      code={pickerCode}
      preview={Stage}
      filename="WorkspacePicker.tsx"
      hint={
        <p>
          The stage holds the selection, because a Picker is controlled:{" "}
          <C>selectedId</C> with <C>onSelect</C> in single mode,{" "}
          <C>selectedIds</C> with <C>onMultiChange</C> in multi, and only the pair the
          current mode uses. The popup itself is the component&rsquo;s — no control here
          can open it, so click the field and the four readings above change with it.
          Turn on <C>multi</C> and the rows keep their <C>aria-selected</C> while the
          trigger swaps its words for chips; set the list to <C>empty</C> and the
          sentence you get is the kit&rsquo;s, not the caller&rsquo;s.
        </p>
      }
    />
  );
}

export default PickerPlayground;
