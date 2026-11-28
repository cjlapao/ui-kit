import { useEffect, useRef, useState } from "react";
import { PasswordInput } from "@cjlapao/ui-kit";
import type { PasswordInputProps } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  CALLER_REPORT,
  EYE_REPORT,
  FIELD_CLASS,
  INPUT_CLASS,
  MASK_REPORT,
  STAGE_CLASS,
  SUBMIT_REPORT,
  ariaLabelOf,
  classOf,
  disabledOf,
  eyeLabelOf,
  fillToneOf,
  glowOf,
  gradientFromOf,
  gradientToOf,
  hasLeadingIcon,
  inputClassOf,
  isControlled,
  isGradient,
  leadingIconOf,
  nameOf,
  passwordInputCaption,
  passwordOf,
  placeholderOf,
  readOnlyOf,
  revealedOf,
  revealableOf,
  sizeOf,
  statusOf,
  toneOf,
  variantOf,
} from "./passwordInputFixture";
import { passwordInputCode, passwordInputConfig } from "./passwordInputPlayground";

/**
 * The stage hands the component the props the Code view prints, then reads the
 * answer off the DOM after the commit: the `<input>`'s own `type`, whether a
 * `<button>` was drawn beside it and what it is named, what a real `FormData`
 * carries out of the live form, and which element the caller's classes landed on.
 *
 * That discipline matters most here because the interesting prop is a lie waiting
 * to happen. `revealed` says *show it*; the component is allowed to refuse, and a
 * stage that reported its own prop would tell the reader the mask came off when the
 * field is still a password input.
 */

interface Notes {
  submit: string;
  mask: string;
  eye: string;
  caller: string;
}

const EMPTY: Notes = { submit: "", mask: "", eye: "", caller: "" };

const quote = (value: string): string => `“${value}”`;

/** The size step the inline button carries, so the reader can see it scale. */
const buttonSize = (className: string): string =>
  /\bh-[0-9.]+ w-[0-9.]+\b/.exec(className)?.[0] ?? "its own size";

const Stage = ({ state, set }: PlaygroundPreviewProps) => {
  const controlled = isControlled(state);
  const gradient = isGradient(state);

  // A fresh mount per structural change: the component's own flag is genuinely
  // internal, so switching modes has to start it over the way a new page would.
  const key = [
    String(controlled),
    passwordOf(state),
    String(disabledOf(state)),
    String(readOnlyOf(state)),
  ].join("|");

  const formRef = useRef<HTMLFormElement | null>(null);
  // The field is uncontrolled, so a keystroke changes what the reports should say
  // without changing anything this component owns. These handlers exist to force a
  // re-render so the post-commit read below runs again.
  const [, bump] = useState(0);
  const remeasure = () => bump((count) => count + 1);
  const submitRef = useRef<HTMLSpanElement | null>(null);
  const maskRef = useRef<HTMLSpanElement | null>(null);
  const eyeRef = useRef<HTMLSpanElement | null>(null);
  const callerRef = useRef<HTMLSpanElement | null>(null);

  /** Read the field as the browser sees it now, after the last commit. */
  const readNotes = (): Notes => {
    const notes: Notes = { ...EMPTY };
    const wrapper = formRef.current?.querySelector<HTMLElement>(
      `[class~="${FIELD_CLASS}"]`,
    );
    const input = wrapper?.querySelector<HTMLInputElement>("input");
    const button = wrapper?.querySelector<HTMLButtonElement>("button");

    if (!formRef.current || !wrapper || !input) {
      notes.submit = "the stage cannot find the field";
      notes.mask = "the stage cannot find the field";
      notes.eye = "the stage cannot find the field";
      notes.caller = "the stage cannot find the field";
      return notes;
    }

    // ── What a submit carries, from a real FormData. ────────────────────────
    const entries = Array.from(new FormData(formRef.current).entries());
    const body = entries
      .map(([field, value]) => `${field}=${String(value)}`)
      .join("&");
    const tail = input.disabled
      ? " — the field is disabled, and a disabled control is left out of a submit entirely"
      : nameOf(state) === ""
        ? " — the field has no name, so what it holds can never arrive"
        : "";
    notes.submit = entries.length
      ? `a submit would carry ${body}${
          input.readOnly ? ", read-only though the field is, which does not hold a value back" : ""
        }`
      : `a submit carries nothing at all${tail}`;

    // ── The mask, as the element itself reports it. ─────────────────────────
    const asked = controlled && revealedOf(state);
    const masked = input.type === "password";
    notes.mask = `the field reports type="${
      input.type
    }", so the ${masked ? "dots are the browser’s own doing" : "characters are plain text right now"}; it holds ${
      input.value.length
    } characters${
      asked && masked
        ? ` — the page did ask for it revealed, and the component refused, because it only reveals a field it is safe to read back`
        : asked
          ? ", and the page is the one holding that flag"
          : ", with the eye carrying its own flag"
    }`;

    // ── The eye, if one was drawn. ──────────────────────────────────────────
    notes.eye = button
      ? `the eye is a real ${
          button.tagName.toLowerCase()
        } with type="${
          button.getAttribute("type") ?? ""
        }" named ${quote(
          button.getAttribute("aria-label") ?? "",
        )} — a tab stop at ${buttonSize(
          button.className,
        )} that can never submit the form${
          document.activeElement === button
            ? ", and focus stayed on it through the last flip"
            : ""
        }`
      : `no eye is drawn: the field reads disabled=${String(
          input.disabled,
        )} and readOnly=${String(
          input.readOnly,
        )}, and the component offers one only when the value could still be changed back`;

    // ── Where the caller's own words and classes ended up. ───────────────────
    const askedLabel = eyeLabelOf(state);
    const said = button?.getAttribute("aria-label") ?? "";
    const labelClause = askedLabel
      ? askedLabel === said
        ? `the caller asked for ${quote(askedLabel)} and that is what it says`
        : `the caller asked for ${quote(
            askedLabel,
          )} and the button still says ${quote(
            said,
          )}, because the name comes from the kit’s catalogue`
      : `nobody named it but the catalogue, which says ${quote(said)}`;
    const boxClasses = classOf(state)
      ? `${classOf(state).trim().split(/\s+/)[0]} sits on the box`
      : "the caller added no classes of its own";
    const innerClasses = inputClassOf(state)
      ? `; ${inputClassOf(state).trim().split(/\s+/)[0]} sits on the <input> itself`
      : "";
    notes.caller = `${labelClause} — ${boxClasses}${innerClasses}`;

    return notes;
  };

  useEffect(() => {
    const notes = readNotes();
    if (submitRef.current) submitRef.current.textContent = notes.submit;
    if (maskRef.current) maskRef.current.textContent = notes.mask;
    if (eyeRef.current) eyeRef.current.textContent = notes.eye;
    if (callerRef.current) callerRef.current.textContent = notes.caller;
    // Re-read every render: the mask can change without this component's own state
    // changing at all, because the answer belongs to the component, not the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  });

  const props: PasswordInputProps = {
    variant: variantOf(state),
    size: sizeOf(state),
    tone: toneOf(state),
    fillTone: fillToneOf(state),
    validationStatus: statusOf(state),
    revealable: revealableOf(state),
    disabled: disabledOf(state),
    readOnly: readOnlyOf(state),
    name: nameOf(state) || undefined,
    "aria-label": ariaLabelOf(state) || undefined,
    placeholder: placeholderOf(state) || undefined,
    trailingIconLabel: eyeLabelOf(state) || undefined,
    leadingIcon: hasLeadingIcon(state) ? leadingIconOf(state) : undefined,
    defaultValue: passwordOf(state),
    className: classOf(state)
      ? `${FIELD_CLASS} ${classOf(state)}`
      : FIELD_CLASS,
    inputClassName: inputClassOf(state)
      ? `${INPUT_CLASS} ${inputClassOf(state)}`
      : INPUT_CLASS,
  };
  if (gradient) {
    props.glowIntensity = glowOf(state);
    props.gradientFrom = gradientFromOf(state) || undefined;
    props.gradientTo = gradientToOf(state) || undefined;
  }
  if (controlled) {
    props.revealed = revealedOf(state);
    props.onRevealedChange = (next: boolean) => set("revealed", next);
  }

  return (
    <div data-stage={STAGE_CLASS} className="w-full space-y-4">
      <form
        ref={formRef}
        onSubmit={(event) => event.preventDefault()}
        onFocus={remeasure}
        onBlur={remeasure}
        onInput={remeasure}
        // A click on the eye changes the component's own answer, not this page's
        // state, so the form listens for clicks too and re-reads afterwards.
        onClick={remeasure}
        className="flex w-full max-w-sm flex-col items-start gap-3 py-2"
      >
        <PasswordInput key={key} {...props} />
        <button
          type="submit"
          className="rounded-lg border border-neutral-300 px-3 py-1 text-xs dark:border-neutral-700"
        >
          Submit
        </button>
      </form>

      <div className="flex flex-col gap-1 text-sm text-neutral-600 dark:text-neutral-300">
        <span data-report={SUBMIT_REPORT} ref={submitRef} className="font-medium" />
        <span data-report={MASK_REPORT} ref={maskRef} />
        <span data-report={EYE_REPORT} ref={eyeRef} />
        <span data-report={CALLER_REPORT} ref={callerRef} />
      </div>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {passwordInputCaption(state)}
      </p>

      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        Click the eye — it is a <C>&lt;button type=&quot;button&quot;&gt;</C> in the
        field&rsquo;s trailing slot, so it takes <C>Tab</C> and <C>Enter</C> from the
        browser and never submits the form around it. The four lines above are read
        off the field itself: its <C>type</C>, the button beside it, the live
        form&rsquo;s <C>FormData</C>, and which element the caller&rsquo;s classes
        reached.
      </p>
    </div>
  );
};

export function PasswordInputPlayground() {
  const playground = usePlayground(passwordInputConfig);
  return (
    <Playground
      playground={playground}
      code={passwordInputCode}
      preview={Stage}
      filename="PasswordField.tsx"
      hint={
        <p>
          The stage asks for props; the component decides what the field ends up
          being. Turn on <C>disabled</C> while the page holds <C>revealed</C> and the
          report says so in the field&rsquo;s own words — <C>type=&quot;password&quot;</C>{" "}
          — because a mask that stayed off on a locked field was the bug this
          component exists to prevent.
        </p>
      }
    />
  );
}

export default PasswordInputPlayground;
