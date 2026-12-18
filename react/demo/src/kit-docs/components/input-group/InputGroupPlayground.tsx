import { useEffect, useRef, useState } from "react";
import { Button, Input, InputGroup, Select } from "@cjlapao/ui-kit";
import type { InputGroupProps } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  EDGE_REPORT,
  FOCUS_REPORT,
  GROUP_CLASS,
  INSIDE_REPORT,
  PREFIX,
  SECOND_UNIT,
  STAGE_CLASS,
  SUBMIT_REPORT,
  SUFFIX,
  VALUE_SEED,
  ariaLabelOf,
  classOf,
  cornerOf,
  disabledOf,
  fillToneOf,
  glowOf,
  gradientFromOf,
  gradientToOf,
  hasButton,
  hasSecondField,
  inputGroupCaption,
  insideOf,
  isGradient,
  isLockedAlone,
  isPageHeld,
  leadingTextOf,
  nameOf,
  sideOf,
  sizeOf,
  statusOf,
  toneOf,
  trailingTextOf,
  variantOf,
} from "./inputGroupFixture";
import { inputGroupCode, inputGroupConfig } from "./inputGroupPlayground";

/**
 * The stage hands the group the same props the Code view prints, then stops
 * describing them from memory: everything under the box is read off the elements
 * the kit drew after the last commit — what a real `FormData` carries out of the
 * live form, which children the group rewrote and which it left alone, who wears
 * the edge, and what the halo's own inline opacity says about where focus is.
 *
 * The clone rule is the part a page can most easily get wrong, because it is
 * invisible in the props: a field comes back bare and a Button comes back
 * untouched, and only the DOM says so.
 */

interface Notes {
  submit: string;
  inside: string;
  edge: string;
  focus: string;
}

const EMPTY: Notes = { submit: "", inside: "", edge: "", focus: "" };

const quote = (value: string): string => `“${value}”`;

/** The paint a field would wear if nobody had taken it away from it. */
const PAINT = /border-|bg-|rounded|ring-|shadow/;

/** What a child element really is, once its wrapper is looked through. */
const nameOfChild = (node: Element): string => {
  if (node.tagName === "BUTTON") return "a button";
  if (node.tagName === "SELECT" || node.querySelector("select")) return "a select";
  if (node.tagName === "INPUT" || node.querySelector("input")) return "a field";
  return `a ${node.tagName.toLowerCase()}`;
};

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const many = hasSecondField(state);
  const button = hasButton(state);
  const held = isPageHeld(state);
  const gradient = isGradient(state);
  const frozen = disabledOf(state);
  const locked = isLockedAlone(state) && !frozen;

  const key = [
    insideOf(state),
    String(held),
    String(frozen),
    String(locked),
    nameOf(state),
    ariaLabelOf(state),
  ].join("|");

  const [typed, setTyped] = useState(VALUE_SEED);
  const [, setTick] = useState(0);
  const seeded = useRef(key);
  const formRef = useRef<HTMLFormElement | null>(null);
  const submitRef = useRef<HTMLSpanElement | null>(null);
  const insideRef = useRef<HTMLSpanElement | null>(null);
  const edgeRef = useRef<HTMLSpanElement | null>(null);
  const focusRef = useRef<HTMLSpanElement | null>(null);

  // The reader's own typing belongs to the stage; a change of shape reseeds it.
  useEffect(() => {
    if (seeded.current === key) return;
    seeded.current = key;
    setTyped(VALUE_SEED);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const bump = () => setTick((n) => n + 1);

  /**
   * Read the group as it stands in the DOM, after the last commit. A render's own
   * body still sees the elements as the previous pass left them, which for a
   * component that rewrites its children is a different group than the one now on
   * screen.
   */
  const readNotes = (): Notes => {
    const notes: Notes = { ...EMPTY };

    // ── What a submit carries, from a real FormData. ────────────────────────
    if (formRef.current) {
      const entries = Array.from(new FormData(formRef.current).entries());
      const body = entries
        .map(([field, value]) => `${field}=${String(value)}`)
        .join("&");
      const lockedInside = Array.from(
        formRef.current.querySelectorAll("input, select, textarea"),
      ).every((node) => (node as HTMLInputElement).disabled);
      const tail = lockedInside
        ? " — every field inside is disabled, and a disabled control is left out of a submit entirely"
        : nameOf(state) === ""
          ? " — the field has no name, so whatever is typed in it can never arrive"
          : "";
      notes.submit = entries.length
        ? `a submit would carry ${body}`
        : `a submit carries nothing at all${tail}`;
    }

    const box = formRef.current?.querySelector<HTMLElement>(
      `[class~="${GROUP_CLASS}"]`,
    );
    if (!box) {
      notes.inside = "the stage cannot find the group box";
      notes.edge = "the stage cannot find the group box";
      notes.focus = "the stage cannot find the group box";
      return notes;
    }

    // ── Who the group rewrote. ──────────────────────────────────────────────
    const row = box.querySelector("div");
    const kids = row ? Array.from(row.children) : [];
    const kept = kids.filter((node) => node.tagName === "BUTTON");
    const rewritten = kids.filter((node) => node.tagName !== "BUTTON");
    const bare = rewritten.filter(
      (node) => !PAINT.test((node as HTMLElement).className),
    );
    const scale = /\btext-(?:xs|sm|base|lg)\b/.exec(
      (rewritten[0] as HTMLElement | undefined)?.className ?? "",
    )?.[0];
    notes.inside = kids.length
      ? `inside sit ${kids.length} ${kids.length === 1 ? "element" : "elements"} — ${kids
          .map(nameOfChild)
          .join(", ")}; ${rewritten.length} ${
          rewritten.length === 1 ? "is" : "are"
        } the kit's own fields, and ${
          bare.length === rewritten.length
            ? `every one came back bare — no border, no fill, no radius on any of them, with the group's scale (${
                scale ?? "its text size"
              }) pushed in`
            : `only ${bare.length} of ${rewritten.length} came back bare`
        }${
          kept.length
            ? `; the button is not a field, so it kept its own surface: ${(
                kept[0] as HTMLElement
              ).className.split(/\s+/).filter(Boolean).slice(0, 4).join(" ")}`
            : ""
        }`
      : "nothing is left inside the group to rewrite";

    // ── Who wears the edge, and what hangs off either side. ─────────────────
    const sides = (["leading", "trailing"] as const).map((side) => {
      const how = sideOf(state, side);
      const span = box.querySelector<HTMLElement>(
        `[class~="${side === "leading" ? "border-r" : "border-l"}"]`,
      );
      const wanted = side === "leading" ? PREFIX : SUFFIX;
      const words =
        (side === "leading" ? leadingTextOf(state) : trailingTextOf(state)) ||
        wanted;
      if (how === "absent") {
        return span
          ? `a ${side} span is drawn although nothing was passed for it`
          : `no ${side} span is drawn at all`;
      }
      if (how === "null") {
        return span
          ? `the ${side} side was passed as null and still drew a bordered span, empty as it stands`
          : `the ${side} side was passed as null and drew nothing`;
      }
      return span
        ? `the ${side} span reads ${quote(
            (span.textContent ?? "").trim(),
          )} on the tone's own addon fill`
        : `the ${side} side asked for ${quote(words)} and drew no span`;
    });
    const radius = /\brounded(-\S+)?\b/.exec(box.className)?.[0] ?? "no radius";
    const status = box.dataset.status ?? "none";
    const edgeColour = /\boutline-(?!offset-)([a-z]+)-[0-9]/.exec(box.className)?.[1];
    const edge = edgeColour
      ? `the edge is an outline in ${edgeColour}${
          status === "none"
            ? ", the tone’s own"
            : ", drawn by the status in place of the tone rather than stacked on it"
        }, after the addons rather than under them`
      : box.className.includes("border-")
        ? "the edge is a rule on one side, because this variant has no box to outline"
        : "the box carries no edge classes at all";
    const caller = classOf(state)
      ? ", and the caller’s own classes landed on this same box"
      : "";
    notes.edge = `${edge}, ${radius} on the box, data-status="${
      box.dataset.status ?? ""
    }" and data-disabled="${box.dataset.disabled ?? ""}"${caller}; ${sides.join(
      "; ",
    )}`;

    // ── Whether anything is watching focus. ─────────────────────────────────
    const host = box.parentElement;
    const halo = gradient
      ? (host?.querySelector<HTMLElement>('[style*="box-shadow"]') ?? null)
      : null;
    const lobes = /(-?[0-9.]+)px 0 ([0-9.]+)px ([0-9.]+)px/.exec(
      halo?.style.boxShadow ?? "",
    );
    notes.focus = halo
      ? `the halo behind the box reads opacity ${
          halo.style.opacity || "1"
        } with focus ${
          box.contains(document.activeElement) ? "inside" : "outside"
        } the box — two lobes ${
          lobes ? String(Math.abs(Number(lobes[1]) * 2)) : "?"
        }px apart on the shadow axis, blurred ${lobes?.[2] ?? "?"}px`
      : gradient
        ? "the gradient variant is on and no halo was drawn, which the source says cannot happen"
        : "the box keeps focus in its own state and nothing here reads it — the edge is CSS focus-within, so Tab lights it with no help from JavaScript";

    return notes;
  };

  useEffect(() => {
    const notes = readNotes();
    if (submitRef.current) submitRef.current.textContent = notes.submit;
    if (insideRef.current) insideRef.current.textContent = notes.inside;
    if (edgeRef.current) edgeRef.current.textContent = notes.edge;
    if (focusRef.current) focusRef.current.textContent = notes.focus;
    // Every render re-reads the DOM, which is the point: the reports are never
    // computed from the state the stage believes it asked for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  });

  const props: Omit<InputGroupProps, "children"> = {
    variant: variantOf(state),
    size: sizeOf(state),
    tone: toneOf(state),
    fillTone: fillToneOf(state),
    corner: cornerOf(state),
    validationStatus: statusOf(state),
    disabled: frozen,
    leadingAddon:
      sideOf(state, "leading") === "text"
        ? leadingTextOf(state)
        : sideOf(state, "leading") === "null"
          ? null
          : undefined,
    trailingAddon:
      sideOf(state, "trailing") === "text"
        ? trailingTextOf(state)
        : sideOf(state, "trailing") === "null"
          ? null
          : undefined,
    className: classOf(state)
      ? `${GROUP_CLASS} ${classOf(state)}`
      : GROUP_CLASS,
  };
  if (gradient) {
    props.glowIntensity = glowOf(state);
    props.gradientFrom = gradientFromOf(state) || undefined;
    props.gradientTo = gradientToOf(state) || undefined;
  }

  return (
    <div data-stage={STAGE_CLASS} className="w-full space-y-4">
      <form
        ref={formRef}
        onSubmit={(event) => event.preventDefault()}
        onFocus={bump}
        onBlur={bump}
        // An uncontrolled field changes without asking the page, so the reports
        // are re-read from the DOM on every input rather than trusted to state.
        onInput={bump}
        className="flex w-full max-w-sm flex-col items-start gap-3 py-2"
      >
        <InputGroup key={key} {...props}>
          <Input
            name={nameOf(state) || undefined}
            aria-label={ariaLabelOf(state) || undefined}
            placeholder={VALUE_SEED}
            disabled={locked}
            {...(held
              ? {
                  value: typed,
                  onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
                    setTyped(event.target.value);
                    bump();
                  },
                }
              : { defaultValue: VALUE_SEED })}
          />
          {many ? (
            <Select name="unit" aria-label="Currency" defaultValue={SECOND_UNIT}>
              <option>USD</option>
              <option>EUR</option>
              <option>GBP</option>
            </Select>
          ) : null}
          {button ? (
            <Button size={sizeOf(state)} variant="solid">
              Go
            </Button>
          ) : null}
        </InputGroup>
        <button
          type="submit"
          className="rounded-lg border border-neutral-300 px-3 py-1 text-xs dark:border-neutral-700"
        >
          Submit
        </button>
      </form>

      <div className="flex flex-col gap-1 text-sm text-neutral-600 dark:text-neutral-300">
        <span data-report={SUBMIT_REPORT} ref={submitRef} className="font-medium" />
        <span data-report={INSIDE_REPORT} ref={insideRef} />
        <span data-report={EDGE_REPORT} ref={edgeRef} />
        <span data-report={FOCUS_REPORT} ref={focusRef} />
      </div>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {inputGroupCaption(state)}
      </p>

      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        Tab through the field — the group itself never takes focus, and the edge
        that lights is the box&rsquo;s <C>focus-within</C> outline. The kit&rsquo;s
        own fields come back <C>unstyled</C> because the group is the surface; a{" "}
        <C>Button</C> is not a field, so it keeps whatever it was written with.
      </p>
    </div>
  );
};

export function InputGroupPlayground() {
  const playground = usePlayground(inputGroupConfig);
  return (
    <Playground
      playground={playground}
      code={inputGroupCode}
      preview={Stage}
      filename="WebsiteField.tsx"
      hint={
        <p>
          The four lines under the box are read off what the kit drew: the live
          form&rsquo;s own <C>FormData</C>, which children came back bare, who wears
          the edge, and what the halo&rsquo;s inline opacity says about focus. Pass
          one side as <C>null</C>, or hand the group a <C>Button</C>, and the lines
          change because the markup really did.
        </p>
      }
    />
  );
}

export default InputGroupPlayground;
