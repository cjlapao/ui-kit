import { useEffect, useRef, useState } from "react";
import { DynamicFormField } from "@cjlapao/ui-kit";
import type {
  CapsuleBlueprintParameter,
  DynamicFormFieldProps,
  DynamicFormFieldValue,
  KeyValuePair,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  BRANCH_WORDING,
  CHANGES_REPORT,
  CHROME_REPORT,
  ENTRY_REPORT,
  FIELD_ATTR,
  FIELD_REPORT,
  HELP_REPORT,
  KIT,
  STAGE_CLASS,
  branchOf,
  caption,
  classOf,
  cornerOf,
  disabledOf,
  errorOf,
  glassOf,
  helpToneOf,
  helpTitleOf,
  inputFillToneOf,
  inputToneOf,
  inputVariantOf,
  listRowsOf,
  paddingOf,
  raisedSurfaceOf,
  readOnlyOf,
  sizeOf,
  specFor,
  toneOf,
  valueOf,
  variantOf,
  visibleOf,
} from "./dynamicFormFieldFixture";
import {
  dynamicFormFieldCode,
  dynamicFormFieldConfig,
} from "./dynamicFormFieldPlayground";

/**
 * The preview for the Dynamic Form Field page.
 *
 * Everything this page claims is a claim about the document, so the stage asks the document
 * rather than its own props: which element the value type actually produced, whether the
 * label points at it, which text `aria-describedby` names, whether a card was drawn at all,
 * what the help disclosure's button is called, and what the last call through `onChange`
 * carried. The reading happens after the commit, from the DOM the browser is holding — the
 * props are the thing under test, so they are never the source of a report.
 */

type Notes = {
  field: string;
  entry: string;
  chrome: string;
  help: string;
  changes: string;
};

const EMPTY: Notes = { field: "", entry: "", chrome: "", help: "", changes: "" };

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

/** The element the component drew, if it drew anything. */
const fieldIn = (host: HTMLElement | null): HTMLElement | null =>
  host?.querySelector<HTMLElement>(`[${FIELD_ATTR}] > *`) ?? null;

/**
 * The entry the value type called for: the first control in the field that is not one of
 * the key/value editor's buttons or the help disclosure's.
 */
const entryIn = (field: Element | null): HTMLElement | null => {
  const controls = Array.from(
    field?.querySelectorAll<HTMLElement>(
      'input:not([type="hidden"]), textarea, select',
    ) ?? [],
  );
  return controls[0] ?? null;
};

/** The text behind the entry's `aria-describedby`, resolved through the ids it names. */
const describedWordsOf = (entry: Element | null): string[] => {
  const ids = (entry?.getAttribute("aria-describedby") ?? "")
    .split(/\s+/)
    .filter(Boolean);
  return ids
    .map((id) => document.getElementById(id))
    .filter((node): node is HTMLElement => node !== null)
    .map((node) => textOf(node))
    .filter(Boolean);
};

const labelsIn = (field: Element | null): HTMLLabelElement[] =>
  Array.from(field?.querySelectorAll<HTMLLabelElement>("label") ?? []);

const helpButtonIn = (field: Element | null): HTMLButtonElement | null => {
  const buttons = Array.from(
    field?.querySelectorAll<HTMLButtonElement>('button[type="button"]') ?? [],
  );
  return (
    buttons.find((button) => {
      const label = button.getAttribute("aria-label") ?? "";
      return label === KIT.expand || label === KIT.collapse;
    }) ?? null
  );
};

interface Report {
  count: number;
  line: string;
}

const Stage = ({ state }: PlaygroundPreviewProps) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const fieldRef = useRef<HTMLSpanElement | null>(null);
  const entryRef = useRef<HTMLSpanElement | null>(null);
  const chromeRef = useRef<HTMLSpanElement | null>(null);
  const helpRef = useRef<HTMLSpanElement | null>(null);
  const changesRef = useRef<HTMLSpanElement | null>(null);

  // The controls inside the field — the checkbox, the key/value editor, the help
  // disclosure — move without any playground control changing, so every interaction nudges
  // a render and the post-commit reading below re-reads the document.
  const [, bump] = useState(0);
  const remeasure = () => bump((count) => count + 1);

  const spec = specFor(state);
  const branch = branchOf(state);

  // What the field holds right now, including the edits the reader makes by typing in it.
  const seed = valueOf(state);
  const [draft, setDraft] = useState<DynamicFormFieldValue>(seed);
  const [report, setReport] = useState<Report>({
    count: 0,
    line: "Nothing reported yet",
  });

  // The seed is a mount-time decision for the field, but `useState` only honours an initial
  // value once — so a new parameter, or a new value typed into the controls beside it, has
  // to hand the field its value again. That is what a page does when it loads a different
  // blueprint: the field opens holding what the page was given.
  const mountKey = `${String(state.parameter)}:${JSON.stringify(seed)}`;
  useEffect(() => {
    setDraft(seed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mountKey]);

  const tell = (service: string, key: string, value: unknown, trigger?: boolean) => {
    setReport({
      count: report.count + 1,
      line: `${service}.${key} = ${JSON.stringify(value)} (${typeof value}), trigger=${String(trigger ?? true)}`,
    });
  };

  const readNotes = (): Notes => {
    const field = fieldIn(hostRef.current);
    const entry = entryIn(field);

    if (!field || !entry) {
      const reason = !visibleOf(state)
        ? "isVisible is off, so the marker holds no element at all — not a hidden one, none"
        : branch === "none"
          ? spec.absence ?? "the parameter cannot be drawn"
          : "the control the value type calls for is missing";
      return {
        field: `“${spec.parameter.name}” draws nothing at all — ${reason}`,
        entry: "no entry, because nothing was drawn",
        chrome: "no card either: a field that cannot be drawn is not wrapped in one",
        help: "no help block, because there is no field to hang one on",
        changes: "onChange cannot fire for a field that is not in the document",
      };
    }

    const notes: Notes = { ...EMPTY };
    const tag = field.tagName.toLowerCase();
    const entryTag = entry.tagName.toLowerCase();
    const entryType = entry.getAttribute("type");
    const labels = labelsIn(field);
    const labelPhrase =
      labels.length === 1
        ? "one label is drawn for it"
        : labels.length === 0
          ? "no label is drawn above it — the control names itself"
          : `${labels.length} labels sit in the field`;

    const wording =
      branch === "none" ? "nothing the kit knows how to draw" : BRANCH_WORDING[branch];
    notes.field = `“${spec.parameter.name}” draws a <${tag}> holding a <${entryTag}${
      entryType ? ` type="${entryType}"` : ""
    }> — ${wording}, and ${labelPhrase}`;

    // ── The entry and how it is named to a reader. ────────────────────────────────
    const forId = labels[0]?.getAttribute("for") ?? "";
    const entryId = entry.getAttribute("id") ?? "";
    const described = describedWordsOf(entry);
    const parts: string[] = [
      labels.length === 0
        ? "the field is named through the editor's own label"
        : forId && forId === entryId
          ? `its label points at the entry with for=${quote(entryId)}`
          : `its label's for=${quote(forId)} misses the entry's id ${quote(entryId)}`,
    ];
    parts.push(
      described.length
        ? `aria-describedby carries ${described.map(quote).join(" and ")}`
        : "nothing is described to the entry by id",
    );
    if (entry.getAttribute("aria-required") === "true") {
      parts.push(
        entry.getAttribute("required") !== null
          ? "the parameter is required, so the entry carries aria-required and the required attribute"
          : "the parameter is required but only aria-required reached the entry",
      );
    }
    if (entry.getAttribute("aria-invalid") === "true") {
      parts.push("the error marks the entry aria-invalid");
    }
    if (entry.hasAttribute("disabled")) parts.push("the entry is disabled");
    if (entry.hasAttribute("readonly")) parts.push("the entry is read-only");
    notes.entry = parts.join("; ");

    // ── The card around it. ───────────────────────────────────────────────────────
    const classes = classesOf(field);
    const variant = variantOf(state);
    if (variant === "plain") {
      notes.chrome =
        'with no card: variant="plain" draws a plain <div>, so a form the app already frames gains nothing';
    } else {
      const cardParts = [
        `the card is a <${tag}> with data-variant=${quote(
          field.getAttribute("data-variant") ?? "?",
        )} and data-tone=${quote(field.getAttribute("data-tone") ?? "?")}`,
        `corner ${cornerOf(state)} paints ${
          classes.find((token) => token.startsWith("rounded-")) ?? "no radius class"
        }`,
        `padding paints ${
          classes.find((token) => /^p-[\d.]+$/.test(token)) ?? "no padding class"
        }`,
      ];
      const blur = classes.find((token) => token.startsWith("backdrop-blur"));
      if (blur) cardParts.push(`the see-through card paints ${blur}`);
      const shadow = classes.find((token) => token.startsWith("shadow-"));
      cardParts.push(
        raisedSurfaceOf(state)
          ? `raisedSurface is on, and the card paints ${shadow ?? "no shadow class"} — that depth step only shows once a card sits inside another`
          : `the card paints ${shadow ?? "no shadow class"} at its own depth`,
      );
      notes.chrome = cardParts.join(", ");
    }
    const fillClasses = [...classesOf(entry), ...classesOf(entry.parentElement)];
    const forced = inputVariantOf(state);
    const entryFill = fillClasses.find(
      (token) => token.startsWith("bg-") && !token.includes("transparent"),
    );
    notes.chrome += `; the entry's ${
      forced === "auto" ? "style follows the card" : `style is forced to ${forced}`
    }${inputToneOf(state) ? `, its accent answers ${inputToneOf(state)}` : ""}${
      inputFillToneOf(state)
        ? ` and its fill is asked for as ${inputFillToneOf(state)}, painted ${entryFill ?? "with no fill class yet"}`
        : ""
    }`;

    // ── The help block. ───────────────────────────────────────────────────────────
    if (!spec.parameter.help) {
      notes.help = "this parameter carries no help text, so no disclosure is drawn";
    } else {
      const button = helpButtonIn(field);
      const expanded = button?.getAttribute("aria-expanded") === "true";
      const regionId = button?.getAttribute("aria-controls") ?? "";
      const region = regionId ? document.getElementById(regionId) : null;
      // What is in the document right now, against what the parameter actually carries.
      const shown = (region?.textContent ?? "").length;
      const total = spec.parameter.help?.length ?? 0;
      const heading = textOf(button?.querySelector("[class*='font-semibold']") ?? null);
      const helpParts: string[] = [
        heading
          ? `the block is headed ${quote(heading)}`
          : `the block is headed the kit's own ${quote(KIT.helpTitle)}`,
      ];
      helpParts.push(
        button
          ? expanded
            ? `expanded behind a button reading ${quote(
                button.getAttribute("aria-label") ?? "",
              )}, with all ${shown} of the ${total} characters the parameter carries`
            : `collapsed behind a button labelled ${quote(
                button.getAttribute("aria-label") ?? "",
              )}, showing ${shown} of the ${total} characters the parameter carries`
          : "no disclosure button was drawn at all",
      );
      notes.help = helpParts.join("; ");
    }

    // ── What the caller's onChange has been told. ─────────────────────────────────
    const dependency = spec.parameter.depends_on
      ? "this parameter names a dependency, so blurring it reports again with trigger=true"
      : branch === "text" || branch === "secret" || branch === "int"
        ? "this type re-triggers dependents on blur only when it names a dependency, and it names none"
        : "blurring this type never re-triggers anything; only editing it reports";
    notes.changes = `onChange has reported ${report.count} ${
      report.count === 1 ? "time" : "times"
    }; last: ${report.line}. ${dependency}`;

    return notes;
  };

  useEffect(() => {
    const observer = new MutationObserver(() => remeasure());
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "class",
        "hidden",
        "aria-expanded",
        "aria-describedby",
        "aria-label",
        "aria-required",
        "data-variant",
        "data-tone",
      ],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const notes = readNotes();
    writeReport(fieldRef, notes.field);
    writeReport(entryRef, notes.entry);
    writeReport(chromeRef, notes.chrome);
    writeReport(helpRef, notes.help);
    writeReport(changesRef, notes.changes);
  });

  // ── The props, every one of them read from the controls through the fixture. ──────
  const props: DynamicFormFieldProps = {
    parameter: spec.parameter as CapsuleBlueprintParameter,
    value: draft,
    onChange: (service, key, value, trigger) => {
      setDraft(value);
      tell(service, key, value, trigger);
    },
    size: sizeOf(state) as DynamicFormFieldProps["size"],
    variant: variantOf(state) as DynamicFormFieldProps["variant"],
    corner: cornerOf(state) as DynamicFormFieldProps["corner"],
    padding: paddingOf(state) as DynamicFormFieldProps["padding"],
    inputVariant: inputVariantOf(state),
  };

  const visible = visibleOf(state);
  if (!visible) props.isVisible = false;
  const tone = toneOf(state);
  if (tone !== "none") props.tone = tone as DynamicFormFieldProps["tone"];
  const entryTone = inputToneOf(state);
  if (entryTone) props.inputTone = entryTone as DynamicFormFieldProps["inputTone"];
  const fillTone = inputFillToneOf(state);
  if (fillTone)
    props.inputFillTone = fillTone as DynamicFormFieldProps["inputFillTone"];
  const helpTitle = helpTitleOf(state);
  if (helpTitle) props.helpTitle = helpTitle;
  const helpTone = helpToneOf(state);
  if (helpTone) props.helpTone = helpTone as DynamicFormFieldProps["helpTone"];
  const message = errorOf(state);
  if (message) props.error = message;
  if (disabledOf(state)) props.disabled = true;
  if (readOnlyOf(state)) props.readOnly = true;
  if (raisedSurfaceOf(state)) props.raisedSurface = true;
  if (branch === "list") props.listRows = listRowsOf(state);
  for (const id of ["glassOpacity", "transparency", "vibrancy", "specularMode"] as const) {
    const value = glassOf(state, id);
    if (value) (props as unknown as Record<string, unknown>)[id] = value;
  }
  const extra = classOf(state);
  if (extra) props.className = extra;

  // Editing the field itself never re-seeds it, because that is the reader's typing.
  const pairs = (branch === "map" ? (draft as KeyValuePair[]) : []) ?? [];

  return (
    <div
      ref={hostRef}
      className="flex w-full flex-col gap-3"
      data-stage={STAGE_CLASS}
      onClick={remeasure}
      onKeyUp={remeasure}
      onInput={remeasure}
      onChange={remeasure}
      onFocus={remeasure}
      onBlur={remeasure}
      onKeyDown={remeasure}
    >
      <div key={mountKey} className="w-full max-w-xl" {...{ [FIELD_ATTR]: "" }}>
        {branch === "map" ? (
          <DynamicFormField
            {...props}
            value={pairs}
            onChange={(_service, _key, value) => {
              setDraft(value);
              tell("global", spec.parameter.key, value, true);
            }}
          />
        ) : (
          <DynamicFormField {...props} />
        )}
      </div>

      <p data-reported className="font-mono text-xs text-neutral-600 dark:text-neutral-400">
        {report.line}
      </p>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {caption(state)}
      </p>

      <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
        Type in the field, tick the checkbox, add a key/value entry or open the help block,
        and the line above follows what <C>onChange</C> was handed — the service, the key,
        the value with its type, and whether the field asked for its dependents to be
        re-evaluated. Blur only matters for a text or number field that names a dependency.
      </p>

      <dl className="flex flex-col gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
        {(
          [
            ["the field", FIELD_REPORT, fieldRef],
            ["the entry", ENTRY_REPORT, entryRef],
            ["the card", CHROME_REPORT, chromeRef],
            ["the help block", HELP_REPORT, helpRef],
            ["what the page was told", CHANGES_REPORT, changesRef],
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
      </dl>
    </div>
  );
};

export function DynamicFormFieldPlayground() {
  const playground = usePlayground(dynamicFormFieldConfig);
  return (
    <Playground
      playground={playground}
      code={dynamicFormFieldCode}
      preview={Stage}
      filename="BlueprintParameter.tsx"
      hint={
        <p>
          The control on screen is chosen by <C>parameter.value_type</C>, not by a prop of
          this component — pick a parameter and the branch changes underneath. The card is{" "}
          <C>Panel</C>, and the entry inside it follows the card until <C>inputVariant</C>{" "}
          says otherwise. A page supplies the parameter and <C>onChange</C>; the label, the
          hint, the required marker and the error are the parameter&rsquo;s own words, routed
          through <C>FormField</C> for every branch except the checkbox and the key/value
          editor, which carry their own.
        </p>
      }
    />
  );
}

export default DynamicFormFieldPlayground;
