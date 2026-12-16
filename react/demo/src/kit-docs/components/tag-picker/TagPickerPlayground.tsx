import { useEffect, useRef, useState } from "react";
import { TagPicker } from "@cjlapao/ui-kit";
import type { TagPickerProps } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  CHEVRON_SELECTOR,
  LIST_REPORT,
  PILLS_REPORT,
  POPUP_SELECTOR,
  SEARCH_REPORT,
  STAGE_CLASS,
  TRIGGER_REPORT,
  allowCreateOf,
  classOf,
  disabledOf,
  emptyMessageOf,
  glowIntensityOf,
  formatOf,
  highlightNewOf,
  itemColorOf,
  itemsOf,
  keepNewOf,
  loadingMessageOf,
  loadingOf,
  NONE,
  multiOf,
  normalizeOf,
  optionHoverToneOf,
  optionSelectedToneOf,
  panelCornerOf,
  panelVariantOf,
  placeholderOf,
  raisedSurfaceOf,
  readOnlyOf,
  searchPlaceholderOf,
  sizeOf,
  tagLimitOf,
  tagPickerCaption,
  toneOf,
  validationOf,
  valueOf,
  variantOf,
} from "./tagPickerFixture";
import { tagPickerCode, tagPickerConfig } from "./tagPickerPlayground";

/**
 * The stage hands `TagPicker` the props the Code view prints, then reads the field back
 * out of the DOM after the commit: whether the field body is interactive at all, what
 * the chevron button answers, how many pills were painted against how many ids are in
 * `value`, which of them carry a remove button, what the portalled listbox says about
 * itself, and which words on the screen the caller typed.
 *
 * Reading rather than reciting matters here for four reasons. The field body is a plain
 * `<div>` with no role and no key handler, so the only thing a keyboard can reach is the
 * chevron beside it — a fact no prop list mentions. The popup is a portal on
 * `document.body`, so the field's own subtree cannot report it. Every `role="option"`
 * here answers `aria-selected`, `false` included, and the listbox answers
 * `aria-multiselectable="false"` in single mode rather than staying quiet. And half the
 * sentences are the kit's: leaving `placeholder` alone is what gets them.
 */

interface Notes {
  trigger: string;
  pills: string;
  list: string;
  search: string;
}

const EMPTY: Notes = { trigger: "", pills: "", list: "", search: "" };

const quote = (value: string): string => `“${value}”`;

const textOf = (node: Element | null | undefined): string =>
  (node?.textContent ?? "").trim() || "(nothing)";

const classesOf = (node: Element | null | undefined): string =>
  node?.getAttribute("class") ?? "";

/** Write a reading only when it differs, so the watch below cannot feed itself. */
const writeReport = (
  ref: { current: HTMLSpanElement | null },
  value: string,
): void => {
  const node = ref.current;
  if (node && node.textContent !== value) node.textContent = value;
};

/**
 * The popup this field's own chevron opened. A second TagPicker on the page portals its
 * own popup to the same body, so the only reliable thread is the listbox the chevron
 * just named through `aria-controls`; a closed field owns no popup at all.
 */
const popupOf = (chevron: Element | null): HTMLElement | null => {
  if (!chevron || chevron.getAttribute("aria-expanded") !== "true") return null;
  const named = chevron.getAttribute("aria-controls");
  const namedNode = named ? document.getElementById(named) : null;
  const owned = namedNode?.closest<HTMLElement>(POPUP_SELECTOR) ?? null;
  if (owned) return owned;
  const popups = document.querySelectorAll<HTMLElement>(POPUP_SELECTOR);
  return popups.length > 0 ? (popups[popups.length - 1] as HTMLElement) : null;
};

/** The wrapper spans the field paints around each pill; the +N button is not one. */
const pillsIn = (body: Element): HTMLElement[] => {
  const wrap = body.querySelector<HTMLElement>(
    "span[class*='flex-1'][class*='flex-wrap']",
  );
  if (!wrap) return [];
  return Array.from(wrap.children).filter(
    (child) => child.tagName === "SPAN",
  ) as HTMLElement[];
};

const Stage = ({ state, set }: PlaygroundPreviewProps) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const pillsRef = useRef<HTMLSpanElement | null>(null);
  const listRef = useRef<HTMLSpanElement | null>(null);
  const searchRef = useRef<HTMLSpanElement | null>(null);

  // The field opens its own popup, filters its own list and moves its own cursor —
  // none of which is page state — so the stage nudges a render whenever the pointer or
  // a key touches it, which makes the post-commit read below run again.
  const [, bump] = useState(0);
  const remeasure = () => bump((count) => count + 1);

  // `value` is required, so the stage holds it. A click answers with the array the
  // component computed — a row toggled, a pill removed, Backspace dropping the last one
  // — and that answer is what gets painted until a control changes the seed underneath.
  const seeded = valueOf(state);
  const [pickedIds, setPickedIds] = useState<string[] | null>(null);
  // The array the component answered with stays painted while it still holds as many ids
  // as the control asked for — which row it toggled is the component's business, not the
  // count control's. The moment the counts disagree, the control has been moved and its
  // array wins, so the stage and the Code view never disagree about `value`.
  const value: string[] =
    multiOf(state) && pickedIds && pickedIds.length === seeded.length
      ? pickedIds
      : seeded;

  // What `onCreateItem` was told, so the reader can see the hand-off happen.
  const [created, setCreated] = useState<string[]>([]);

  // Which keystroke the popup last answered, and what it answered with, so the report
  // can say what happened rather than what the keyboard table promises in general.
  const keyRef = useRef<{ key: string; from: string } | null>(null);

  const readNotes = (): Notes => {
    const notes: Notes = { ...EMPTY };
    const body = hostRef.current?.querySelector<HTMLElement>("div[class*='cursor-']");
    const chevron = hostRef.current?.querySelector<HTMLElement>(CHEVRON_SELECTOR);
    if (!body || !chevron) {
      notes.trigger = "the stage cannot find the field";
      notes.pills = "the stage cannot find the field";
      notes.list = "the stage cannot find the field";
      notes.search = "the stage cannot find the field";
      return notes;
    }

    const multi = multiOf(state);
    const open = chevron.getAttribute("aria-expanded") === "true";
    const popup = popupOf(chevron);
    const options = popup
      ? Array.from(popup.querySelectorAll<HTMLElement>('[role="option"]'))
      : [];
    const createRow = options.find((row) =>
      (row.textContent ?? "").trim().startsWith("Create"),
    );
    const rows = options.filter((row) => row !== createRow);
    const picked = rows.filter(
      (row) => row.getAttribute("aria-selected") === "true",
    );
    const listbox = popup?.querySelector<HTMLElement>('[role="listbox"]') ?? null;
    const searchBox =
      popup?.querySelector<HTMLElement>('input[role="combobox"]') ?? null;
    const clearButton =
      popup?.querySelector<HTMLElement>('button[aria-label="Clear search"]') ?? null;
    const spinner = popup?.querySelector<HTMLElement>("li svg[class*='animate-spin']");

    const pills = pillsIn(body);
    const removers = Array.from(
      body.querySelectorAll<HTMLElement>('button[aria-label^="Remove "]'),
    );
    const more = body.querySelector<HTMLElement>('button[aria-label^="Show "]');
    const less = body.querySelector<HTMLElement>('button[aria-label="Show less"]');
    const emerald = pills.filter((pill) =>
      classesOf(pill.querySelector("span")).includes("emerald"),
    );

    // ── The field body and its chevron. ───────────────────────────────────────
    const triggerParts: string[] = [
      "the field itself is a plain div — no role, no tabindex, no key handler, so the keyboard can only reach the chevron button beside it",
      `the chevron answers aria-haspopup="listbox" and aria-expanded="${open}"`,
      chevron.hasAttribute("aria-controls")
        ? "and names the listbox through aria-controls"
        : "and names no listbox — aria-controls only appears while the popup is open",
    ];
    if (chevron.getAttribute("aria-disabled") === "true") {
      triggerParts.push(
        disabledOf(state)
          ? "it is aria-disabled because the field is switched off — the button is still focusable, the click simply does nothing"
          : "it is aria-disabled while the list is loading — a spinner on the field is doing the talking",
      );
    }
    if (chevron.getAttribute("aria-busy")) {
      triggerParts.push('and aria-busy="true" tells a reader to wait');
    }
    if (chevron.getAttribute("aria-invalid")) {
      triggerParts.push('and aria-invalid="true" for the failed check');
    }
    if (readOnlyOf(state)) {
      triggerParts.push(
        "readOnly is on, so neither the field nor the chevron will open the popup — a click simply does nothing",
      );
    }
    if (disabledOf(state)) {
      triggerParts.push("the whole field sits at opacity-50 with a not-allowed cursor");
    } else if (readOnlyOf(state)) {
      triggerParts.push("and the field paints opacity-75 with a default cursor");
    }
    if (loadingOf(state)) {
      triggerParts.push(
        `a spinner and the sentence ${quote(textOf(body))} have replaced the pills`,
      );
    }
    notes.trigger = triggerParts.join("; ");

    // ── The pills. ────────────────────────────────────────────────────────────
    const pillParts: string[] = [];
    const held = value;
    if (loadingOf(state)) {
      pillParts.push("no pill is painted at all while the field is loading");
    } else if (pills.length === 0) {
      pillParts.push(
        `value is empty, so the field paints no pill and speaks the ${
          placeholderOf(state) ? "caller’s" : "kit’s"
        } placeholder word ${quote(textOf(body))}`,
      );
    } else {
      pillParts.push(
        held.length > pills.length
          ? `${held.length} ids are in value and ${pills.length} pills are painted — the rest are hiding behind ${quote(
              more?.getAttribute("aria-label") ?? textOf(more),
            )}`
          : `${pills.length} pill${
              pills.length === 1 ? "" : "s"
            } painted for ${held.length} id${
              held.length === 1 ? "" : "s"
            }: ${pills.map((pill) => quote(textOf(pill))).join(", ")}`,
      );
      if (more) {
        pillParts.push(
          `the neutral +N button waits there to be clicked, and it is named ${quote(
            more.getAttribute("aria-label") ?? "",
          )}`,
        );
      }
      if (less) {
        pillParts.push(
          "and it has been clicked — the collapse button reads “Show less”",
        );
      }
      pillParts.push(
        removers.length === 0
          ? multi
            ? "not one pill carries a remove button, because readOnly is on"
            : "no pill carries a remove button, because a single value is changed from the list"
          : `each of the ${removers.length} pill${
              removers.length === 1 ? "" : "s"
            } you can see has its own remove button, the first named ${quote(
              removers[0].getAttribute("aria-label") ?? "",
            )}`,
      );
      if (multi && highlightNewOf(state) && emerald.length > 0) {
        pillParts.push(
          `${emerald.length} of them wear emerald rather than the field’s hue — the kit remembers what was added after mount`,
        );
      }
    }
    notes.pills = pillParts.join("; ");

    // ── The popup. ────────────────────────────────────────────────────────────
    if (!popup) {
      notes.list =
        "there is no popup in the document — the chevron’s click puts it there, and no prop can do it for the reader";
      if (keepNewOf(state) && created.length > 0) {
        notes.list += `; and onCreateItem reported ${quote(
          created[created.length - 1] ?? "",
        )}, which the page is holding — the component kept none of it, and a single-select closes its popup on the way`;
      }
      notes.search = "the search box does not exist until the popup does";
      return notes;
    }
    const listParts: string[] = [
      `the popup is a portal on document.body, not a child of the field: its listbox holds ${
        rows.length
      } option${rows.length === 1 ? "" : "s"}`,
      rows.length > 0
        ? `every one of them answers aria-selected — ${picked.length} say true and the other ${
            rows.length - picked.length
          } say false rather than staying quiet`
        : "there is no row to answer for itself",
      listbox?.hasAttribute("aria-multiselectable")
        ? `the list itself answers aria-multiselectable="${
            listbox.getAttribute("aria-multiselectable") === "true"
          }", in single mode a plain false rather than an absent attribute`
        : "the list carries no aria-multiselectable at all",
    ];
    if (createRow) {
      listParts.push(
        'a Create row sits in the same list as a role="option" that answers aria-selected="false" even after it is used',
      );
    }
    if (spinner) {
      listParts.push(
        "a spinner row has taken the list — the listbox is holding a status, not a choice",
      );
    }
    if (rows.length === 0 && !spinner) {
      const words = (popup.querySelector("ul > li")?.textContent ?? "").trim();
      listParts.push(
        emptyMessageOf(state)
          ? `the list has nothing to show and reads ${quote(
              words,
            )}, after the caller’s own words were asked for`
          : `the list has nothing to show and reads ${quote(
              words,
            )} — the sentence the kit chose, because no emptyMessage was passed`,
      );
    }
    if (keepNewOf(state) && created.length > 0) {
      listParts.push(
        `onCreateItem reported ${quote(
          created[created.length - 1] ?? "",
        )} — the page holds that word now, the component kept none of it`,
      );
    } else if (createRow && keepNewOf(state)) {
      listParts.push(
        "onCreateItem is wired up, so a confirmed word is reported to the page instead of landing in value",
      );
    }
    notes.list = listParts.join("; ");

    // ── The search box. ───────────────────────────────────────────────────────
    if (!searchBox) {
      notes.search = "the popup has no search box in it";
      return notes;
    }
    const searchParts: string[] = [
      'the query box is an input with role="combobox" and aria-autocomplete="list"',
      `its accessible name is ${quote(
        searchBox.getAttribute("aria-label") ?? "",
      )}, which is the kit’s — no prop can change it`,
      searchPlaceholderOf(state)
        ? `and its placeholder ${quote(
            searchBox.getAttribute("placeholder") ?? "",
          )} is what the caller typed into searchPlaceholder`
        : `and its placeholder ${quote(
            searchBox.getAttribute("placeholder") ?? "",
          )} is the kit’s word, because the caller left searchPlaceholder alone`,
    ];
    const pointsAt = searchBox.getAttribute("aria-activedescendant");
    const target = pointsAt
      ? popup.querySelector<HTMLElement>(`#${CSS.escape(pointsAt)}`)
      : null;
    if (target) {
      searchParts.push(
        `aria-activedescendant points at ${quote(
          textOf(target),
        )}, the row under the keyboard cursor`,
      );
    } else {
      searchParts.push(
        multi
          ? "nothing is under the keyboard cursor yet — a multi-select opens unlit unless something is already picked"
          : "nothing is under the keyboard cursor, which single mode only does with an empty list",
      );
    }
    if (keyRef.current) {
      searchParts.push(
        `the popup answered ${quote(keyRef.current.key)} by moving the cursor to ${quote(
          textOf(target),
        )}`,
      );
    }
    if (clearButton) {
      searchParts.push(
        'a "Clear search" button appeared with the query, and pressing it empties the box',
      );
    }
    notes.search = searchParts.join("; ");
    return notes;
  };

  // The popup is a portal on `document.body`, and the component moves its own cursor in
  // an effect that runs one commit after the click that opened the popup — an effect
  // alone would report the field as it was before the popup answered. So the stage
  // watches the document and reads the field again whenever the portal appears,
  // disappears or edits itself. Writes are skipped when nothing changed, so a reading
  // can never feed the observer that asked for it.
  useEffect(() => {
    const observer = new MutationObserver(() => remeasure());
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "class",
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
    writeReport(pillsRef, notes.pills);
    writeReport(listRef, notes.list);
    writeReport(searchRef, notes.search);
  });

  // ── The props the Code view prints. ─────────────────────────────────────────
  const props: TagPickerProps = {
    items: itemsOf(state),
    value,
    onChange: (ids) => {
      setPickedIds(ids);
      if (multiOf(state)) set("pickedCount", ids.length);
      else set("selection", ids[0] ?? NONE);
    },
  };

  if (allowCreateOf(state)) props.allowCreate = true;
  if (keepNewOf(state)) {
    props.onCreateItem = (label) => setCreated((prev) => [...prev, label]);
  }
  if (normalizeOf(state)) props.normalizeValue = (v) => v.toUpperCase();

  props.multi = multiOf(state);
  // Only a number the reader chose is a `tagLimit`. Left at its default, the
  // control is silent and the rung decides how many pills a thumb gets.
  const tagLimit = tagLimitOf(state);
  if (tagLimit !== undefined) props.tagLimit = tagLimit;
  props.format = formatOf(state) as TagPickerProps["format"];
  if (!highlightNewOf(state)) props.highlightNew = false;
  if (readOnlyOf(state)) props.readOnly = true;

  props.variant = variantOf(state) as TagPickerProps["variant"];
  props.size = sizeOf(state) as TagPickerProps["size"];
  const tone = toneOf(state);
  if (tone) props.tone = tone as TagPickerProps["tone"];
  const fill = itemColorOf(state);
  if (fill) props.itemColor = fill as TagPickerProps["itemColor"];
  const optionSelectedTone = optionSelectedToneOf(state);
  if (optionSelectedTone)
    props.optionSelectedTone =
      optionSelectedTone as TagPickerProps["optionSelectedTone"];
  const optionHoverTone = optionHoverToneOf(state);
  if (optionHoverTone)
    props.optionHoverTone = optionHoverTone as TagPickerProps["optionHoverTone"];

  const panelVariant = panelVariantOf(state);
  if (panelVariant && panelVariant !== "auto")
    props.panelVariant = panelVariant as TagPickerProps["panelVariant"];
  const panelCorner = panelCornerOf(state);
  if (panelCorner && panelCorner !== "auto")
    props.panelCorner = panelCorner as TagPickerProps["panelCorner"];
  if (raisedSurfaceOf(state)) props.raisedSurface = true;
  const glow = glowIntensityOf(state);
  if (glow && String(state.variant ?? "") === "gradient")
    props.glowIntensity = glow as TagPickerProps["glowIntensity"];

  const validation = validationOf(state);
  if (validation !== "none")
    props.validationStatus = validation as TagPickerProps["validationStatus"];
  if (loadingOf(state)) props.loading = true;
  if (disabledOf(state)) props.disabled = true;

  const placeholder = placeholderOf(state);
  if (placeholder) props.placeholder = placeholder;
  const searchPlaceholder = searchPlaceholderOf(state);
  if (searchPlaceholder) props.searchPlaceholder = searchPlaceholder;
  const emptyMessage = emptyMessageOf(state);
  if (emptyMessage) props.emptyMessage = emptyMessage;
  const loadingMessage = loadingMessageOf(state);
  if (loadingMessage) props.loadingMessage = loadingMessage;
  const className = classOf(state);
  if (className) props.className = className;

  return (
    <div data-stage={STAGE_CLASS} className="w-full space-y-4">
      <div
        ref={hostRef}
        className={`${STAGE_CLASS} flex w-full max-w-md flex-col items-start gap-3 py-2`}
        onClick={remeasure}
        onPointerDown={remeasure}
        onKeyDown={(event) => {
          // The keystroke that matters is the one the search box answers: focus lives
          // there while the list moves underneath it, so the target is what says which
          // element the key belongs to.
          const target = event.target as HTMLElement | null;
          if (target?.getAttribute?.("role") === "combobox") {
            keyRef.current = { key: event.key, from: "" };
          }
          remeasure();
        }}
        onKeyUp={remeasure}
        onInput={remeasure}
        onChange={remeasure}
        onFocus={remeasure}
        onBlur={remeasure}
      >
        <TagPicker {...props} />
      </div>

      <div className="flex flex-col gap-1 text-sm text-neutral-600 dark:text-neutral-300">
        <span data-report={TRIGGER_REPORT} ref={triggerRef} className="font-medium" />
        <span data-report={PILLS_REPORT} ref={pillsRef} />
        <span data-report={LIST_REPORT} ref={listRef} />
        <span data-report={SEARCH_REPORT} ref={searchRef} />
      </div>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {tagPickerCaption(state).join(" ")}
      </p>

      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        Click the field, or use the chevron — a real button, so <C>Enter</C> opens it and
        it answers <C>ArrowDown</C> as its own open key. Then keep the keyboard in the
        search box: <C>ArrowDown</C> and <C>ArrowUp</C> move the cursor,{" "}
        <C>Enter</C> toggles the row it points at, <C>Backspace</C> on an empty box drops
        the last pill, and <C>Escape</C> closes the popup and forgets the query. Focus
        never leaves the input — which is exactly why the lines above are read back off
        the elements afterwards, not written by hand.
      </p>
    </div>
  );
};

export function TagPickerPlayground() {
  const playground = usePlayground(tagPickerConfig);
  return (
    <Playground
      playground={playground}
      code={tagPickerCode}
      preview={Stage}
      filename="DeployTargets.tsx"
      hint={
        <p>
          The stage holds <C>value</C>, because a TagPicker is controlled in both of its
          modes: the array of ids is what you pass in and what <C>onChange</C> hands back,
          whether pills are being added or a single id is being replaced. The popup is the
          component&rsquo;s — no control here opens it, so click the field and the four
          readings change with it. Turn <C>allowCreate</C> on, type a word nothing matches
          and press <C>Enter</C>: without <C>onCreateItem</C> that word goes straight into{" "}
          <C>value</C> and comes back as a pill the list never knew about.
        </p>
      }
    />
  );
}

export default TagPickerPlayground;
