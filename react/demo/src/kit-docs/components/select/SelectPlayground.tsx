import { useEffect, useRef, useState } from "react";
import { Select } from "@cjlapao/ui-kit";
import type { SelectProps } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  BOX_REPORT,
  CLICK_REPORT,
  REGIONS,
  SELECT_CLASS,
  STAGE_CLASS,
  SUBMIT_REPORT,
  VALUE_REPORT,
  ariaLabelOf,
  closeOnSelectOf,
  cornerOf,
  disabledOf,
  fillToneOf,
  glowOf,
  gradientFromOf,
  gradientToOf,
  hideCaretOf,
  isControlled,
  isGradient,
  isMultiple,
  leadingIconOf,
  linesOf,
  nameOf,
  placeholderOf,
  presetOf,
  selectCaption,
  selectedOf,
  sizeOf,
  statusOf,
  toneOf,
  unstyledOf,
  variantOf,
} from "./selectFixture";
import { selectCode, selectConfig } from "./selectPlayground";

/**
 * The stage hands the select the same props the Code view prints, then stops
 * describing them from memory: every line under the box is read off the elements
 * the kit drew — the control's own `value` and `selectedIndex`, which element
 * carries the border and the radius, whether a caret glyph is in the tree at all,
 * and what a real `FormData` built from the live form says.
 *
 * That last one is why the stage wraps the field in a `form`: a select's whole
 * contribution to a page is a name and a value, and the only honest way to say
 * what a submit carries is to build one.
 */

interface Notes {
  submit: string;
  value: string;
  box: string;
  click: string;
}

const EMPTY: Notes = { submit: "", value: "", box: "", click: "" };

const quote = (value: string): string => `“${value}”`;

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const many = isMultiple(state);
  const controlled = isControlled(state);
  const seed = selectedOf(state);
  const key = [
    presetOf(state),
    String(many),
    String(unstyledOf(state)),
    placeholderOf(state),
  ].join("|");

  const [held, setHeld] = useState<string[]>(seed);
  const [, setTick] = useState(0);
  const [lastClick, setLastClick] = useState<string | null>(null);
  const seeded = useRef(key);
  const formRef = useRef<HTMLFormElement | null>(null);
  const selectRef = useRef<HTMLSelectElement | null>(null);
  const submitRef = useRef<HTMLSpanElement | null>(null);
  const valueRef = useRef<HTMLSpanElement | null>(null);
  const boxRef = useRef<HTMLSpanElement | null>(null);
  const clickRef = useRef<HTMLSpanElement | null>(null);

  // What the page holds changes only with the preset; the reader's own picks are
  // the stage's to keep, and an uncontrolled field belongs to the browser.
  useEffect(() => {
    if (seeded.current === key) return;
    seeded.current = key;
    setHeld(seed);
    setLastClick(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const bump = () => setTick((n) => n + 1);

  /**
   * Read the field as it stands in the DOM. This runs *after* a commit, never
   * during one: a render's own body still sees the elements as the previous pass
   * left them, and a report written from that would describe the field the reader
   * has just changed rather than the one now on screen.
   */
  const readNotes = (): Notes => {
    const notes: Notes = { ...EMPTY };
    const el = selectRef.current;
    if (el) {
      // ── What the control itself answers. ────────────────────────────────────
      const invalid = el.getAttribute("aria-invalid");
      const invalidClause = invalid
        ? `; it also says aria-invalid="${invalid}" on itself`
        : "";
      if (many) {
        const chosen = Array.from(el.selectedOptions).map((option) =>
          quote(option.textContent ?? ""),
        );
        notes.value = chosen.length
          ? `the control answers ${chosen.length} ${chosen.length === 1 ? "row" : "rows"} — ${chosen.join(", ")}${invalidClause}`
          : `the control answers no rows at all${invalidClause}`;
      } else if (el.value === "") {
        notes.value = `the control answers the empty string — the hidden placeholder option is the one showing, which is what the kit's own defaultValue="" seed buys${invalidClause}`;
      } else {
        const shown = el.selectedIndex >= 0 ? el.options[el.selectedIndex] : null;
        notes.value = `the control answers ${quote(el.value)}${
          shown ? `, the option labelled ${quote(shown.textContent ?? "")}` : ""
        } — number ${el.selectedIndex + 1} of ${el.options.length} in the list${invalidClause}`;
      }

      // ── Who wears the surface. ──────────────────────────────────────────────
      const wrapper = el.closest<HTMLElement>(`[class~="${SELECT_CLASS}"]`);
      if (wrapper) {
        const wrapperRadius =
          /\brounded(-\S+)?\b/.exec(wrapper.className)?.[0] ?? "no radius";
        const controlRadius =
          /\brounded(-\S+)?\b/.exec(el.className)?.[0] ?? "no radius";
        const caret = wrapper.querySelector<HTMLElement>('[class~="ml-2"]');
        const scroller =
          el.parentElement !== wrapper
            ? el.closest<HTMLElement>('[class~="max-h-[18rem]"]')
            : null;
        const caretNote = caret
          ? "the caret is the kit’s own glyph, marked pointer-events-none so a click on it lands on the wrapper instead of vanishing"
          : many
            ? "no caret is drawn: a list of rows has no popup to point at"
            : "no caret is drawn, and appearance-none has already hidden the platform’s";
        const scrollNote = many
          ? scroller
            ? "; the rows are capped at 18rem by the kit’s own ScrollArea, so the frame owns the scrollbar"
            : "; the rows are left to the platform’s own scrollbar"
          : "";
        notes.box = unstyledOf(state)
          ? `unstyled left the wrapper bare — ${wrapperRadius} on it and ${controlRadius} on the control, with no border or fill on either${scrollNote}`
          : `the surface is on the wrapper: ${wrapperRadius} there and ${controlRadius} on the control underneath, which wears no border and no fill because appearance-none leaves it transparent; ${caretNote}${scrollNote}`;
      } else {
        notes.box = "the stage cannot find the field’s wrapper";
      }
    }

    // ── What a submit would carry, from a real FormData. ──────────────────────
    if (formRef.current) {
      const entries = Array.from(new FormData(formRef.current).entries());
      const body = entries
        .map(([field, value]) => `${field}=${String(value)}`)
        .join("&");
      const tail = disabledOf(state)
        ? " — a disabled control is left out of a submit entirely"
        : nameOf(state) === ""
          ? " — the field has no name, so nothing of it can ever arrive"
          : many
            ? " — no row is ticked"
            : "";
      notes.submit = entries.length
        ? `a submit would carry ${body}`
        : `a submit carries nothing at all${tail}`;
    }

    // ── Whether the last click reached the popup. ─────────────────────────────
    notes.click =
      lastClick ??
      (many || disabledOf(state)
        ? "nothing has been clicked, and there is nothing to open here"
        : "nothing has been clicked yet — the caret and the padding sit outside the control");

    return notes;
  };

  useEffect(() => {
    const notes = readNotes();
    if (submitRef.current) submitRef.current.textContent = notes.submit;
    if (valueRef.current) valueRef.current.textContent = notes.value;
    if (boxRef.current) boxRef.current.textContent = notes.box;
    if (clickRef.current) clickRef.current.textContent = notes.click;
    // Every render re-reads the DOM, which is the point: the reports are never
    // computed from the state the stage believes it asked for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  });

  const props: SelectProps = {
    size: sizeOf(state),
    variant: variantOf(state),
    tone: toneOf(state),
    fillTone: fillToneOf(state),
    corner: cornerOf(state),
    validationStatus: statusOf(state),
    disabled: disabledOf(state),
    multiple: many,
    unstyled: unstyledOf(state),
    hideCaret: hideCaretOf(state),
    closeOnSelect: closeOnSelectOf(state),
    leadingIcon: leadingIconOf(state) || undefined,
    placeholder: placeholderOf(state) || undefined,
    name: nameOf(state) || undefined,
    "aria-label": ariaLabelOf(state) || undefined,
    className: SELECT_CLASS,
    onFocus: bump,
    onBlur: bump,
  };
  if (isGradient(state)) {
    props.glowIntensity = glowOf(state);
    props.gradientFrom = gradientFromOf(state) || undefined;
    props.gradientTo = gradientToOf(state) || undefined;
  }
  const lines = linesOf(state);
  if (lines) props.lines = lines;
  if (controlled) {
    props.value = many ? held : held[0] ?? "";
    props.onChange = (event) => {
      setHeld(
        many
          ? Array.from(event.target.selectedOptions, (option) => option.value)
          : [event.target.value],
      );
      bump();
    };
  } else {
    props.onChange = () => bump();
  }

  // Mirrors the component's own rule for a wrapper click: only a click that did
  // not land on the control, in a field that has a popup and can answer, is
  // handed to showPicker().
  const onStageClick = (event: React.MouseEvent<HTMLElement>) => {
    const node = selectRef.current;
    if (!node) return;
    if (node.contains(event.target as Node)) {
      setLastClick(
        "that click landed on the control itself, so the platform opened the popup on its own",
      );
    } else if (many) {
      setLastClick(
        "a list of rows has no popup, so the kit leaves the click exactly as it is",
      );
    } else if (disabledOf(state)) {
      setLastClick("a frozen field opens nothing, and the kit does not try");
    } else {
      const canShowPicker =
        typeof (node as HTMLSelectElement & { showPicker?: () => void }).showPicker ===
        "function";
      setLastClick(
        canShowPicker
          ? "that click landed outside the control — on the caret or the padding — and the kit handed it to the control’s own showPicker()"
          : "that click landed outside the control, and where the platform has no showPicker the kit falls back to focusing the control rather than losing the click",
      );
    }
    bump();
  };

  return (
    <div data-stage={STAGE_CLASS} className="w-full space-y-4">
      <form
        ref={formRef}
        onSubmit={(event) => event.preventDefault()}
        onClick={onStageClick}
        onKeyDown={bump}
        className="flex w-full max-w-sm flex-col items-start gap-3 py-2"
      >
        <div className="flex w-full flex-col gap-1">
          {/* The same option list the Code view prints, so the stage and the
              snippet describe one field. */}
          <Select ref={selectRef} key={key} {...props}>
            {REGIONS.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </Select>
        </div>
        <button
          type="submit"
          className="rounded-lg border border-neutral-300 px-3 py-1 text-xs dark:border-neutral-700"
        >
          Submit
        </button>
      </form>

      <div className="flex flex-col gap-1 text-sm text-neutral-600 dark:text-neutral-300">
        <span data-report={SUBMIT_REPORT} ref={submitRef} className="font-medium" />
        <span data-report={VALUE_REPORT} ref={valueRef} />
        <span data-report={BOX_REPORT} ref={boxRef} />
        <span data-report={CLICK_REPORT} ref={clickRef} />
      </div>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {selectCaption(state)}
        {many
          ? " Tick two rows and read the submit line again: an array arrives as one entry per row, which is why the name on the field matters more here than anywhere else on the page."
          : ""}
      </p>

      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        Pick an option with the mouse or the keyboard — the popup, the arrows and the
        type-ahead are the platform&rsquo;s, which is the whole point of a{" "}
        <C>&lt;select&gt;</C>. The kit adds the box, the caret and one seed nobody
        thinks to pass.
      </p>
    </div>
  );
};

export function SelectPlayground() {
  const playground = usePlayground(selectConfig);
  return (
    <Playground
      playground={playground}
      code={selectCode}
      preview={Stage}
      filename="RegionSelect.tsx"
      hint={
        <p>
          The four lines under the box are read off what the kit drew: the live
          form&rsquo;s own <C>FormData</C>, the control&rsquo;s value and which option
          it points at, who wears the surface, and where the last click went. Empty
          the <C>name</C> control, or switch to a list, and the lines change because
          the field really changed.
        </p>
      }
    />
  );
}

export default SelectPlayground;
