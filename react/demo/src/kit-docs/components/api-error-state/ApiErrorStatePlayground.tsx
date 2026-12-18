import React, { useEffect, useRef, useState } from "react";
import { ApiErrorState } from "@cjlapao/ui-kit";
import type {
  ApiErrorKind,
  ControlSize,
  EmptyStateVariant,
  SurfaceCorner,
  SurfacePadding,
  TrueColor,
} from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps } from "../../shared/playground";
import {
  API_ERROR_STATE_CONFIG,
  API_ERROR_STATE_FILENAME,
  apiErrorStateCode,
} from "./apiErrorStatePlayground";
import {
  CUSTOM_ACTIONS_ID,
  STAGE_CAPTION,
  isOn,
  textOf,
} from "./apiErrorStateFixture";

/**
 * The stage's readout, in order. Each row is read off the mounted node after the
 * paint, never from the state that produced it — which is the whole point: this
 * component's most important behaviours are the ones a reader cannot see, like the
 * fact that a failure screen announces nothing.
 */
const READOUT_ROWS = [
  "card",
  "announced",
  "named",
  "heading",
  "body",
  "glyph",
  "disc",
  "rule",
  "action",
  "actionState",
  "actionBusy",
  "busy",
  "focusable",
] as const;

type ReadoutRow = (typeof READOUT_ROWS)[number];

type Readout = Record<ReadoutRow, string>;

const EMPTY_READOUT: Readout = {
  card: "—",
  announced: "—",
  named: "—",
  heading: "—",
  body: "—",
  glyph: "—",
  disc: "—",
  rule: "—",
  action: "—",
  actionState: "—",
  actionBusy: "—",
  busy: "—",
  focusable: "—",
};

/** Two readings are the same reading when every row agrees. */
const sameReadout = (a: Readout, b: Readout): boolean =>
  READOUT_ROWS.every((row) => a[row] === b[row]);

/**
 * The name the button would be read with: its text, minus the parts the kit marks
 * as decoration. An unregistered action glyph paints the name's first letter inside
 * the button, and whether that letter reaches a reader is exactly the kind of thing
 * no one can tell from looking at the plate.
 */
const accessibleName = (node: Element): string => {
  let text = "";
  node.childNodes.forEach((child) => {
    if (child.nodeType === 3) {
      text += child.textContent ?? "";
      return;
    }
    if (child.nodeType === 1 && (child as Element).getAttribute("aria-hidden") !== "true") {
      text += accessibleName(child as Element);
    }
  });
  return text;
};

/** What the card's root element actually carries, read once per paint. */
const measure = (root: HTMLElement | null): Readout => {
  if (!root) return { ...EMPTY_READOUT, card: "unmounted" };

  const labelledBy = root.getAttribute("aria-labelledby");
  const heading = labelledBy
    ? document.getElementById(labelledBy)?.textContent ?? ""
    : "";
  // The card marks the body copy with its own class; the heading is a `p` too, so
  // counting paragraphs would call the heading the body whenever the copy is short.
  const body = root.querySelector("p.leading-relaxed")?.textContent ?? "";
  const iconDisc = root.querySelector("div.rounded-full");
  // The glyph is read inside the disc: the action carries a glyph of its own, and
  // counting svgs anywhere in the card called the button's icon the card's.
  const discPath = iconDisc?.querySelector("path") ?? null;
  const action = root.querySelector("button");
  const actionName = action ? accessibleName(action).trim() : "";
  const focusable = root.querySelectorAll(
    "a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])",
  );

  return {
    card: root.getAttribute("data-variant")
      ? `section · ${root.getAttribute("data-variant")}`
      : "section · plain",
    announced:
      root.getAttribute("role") ??
      root.getAttribute("aria-live") ??
      "no role, no aria-live",
    named: labelledBy ? (heading ? "aria-labelledby → title" : "aria-labelledby → empty") : "no name",
    heading: heading === "" ? "no heading" : heading,
    body: body === "" ? "no body" : body,
    glyph: !iconDisc ? "absent" : discPath ? "registry glyph" : "placeholder",
    disc: !iconDisc
      ? "no disc"
      : (iconDisc.getAttribute("class") ?? "").includes("bg-")
        ? "tinted"
        : "plain",
    rule: (root.getAttribute("class") ?? "").includes("outline-dashed")
      ? "dashed"
      : (root.getAttribute("class") ?? "").includes("outline-2")
        ? "solid"
        : "none",
    action: !action ? "no button" : actionName === "" ? "unnamed button" : actionName,
    actionState: !action
      ? "no button"
      : action.hasAttribute("disabled")
        ? "disabled"
        : "enabled",
    actionBusy: !action
      ? "no button"
      : action.getAttribute("aria-busy") ?? "not written",
    busy: root.getAttribute("aria-busy") ?? "not written",
    focusable: String(focusable.length),
  };
};

const Stage: React.FC<PlaygroundPreviewProps> = ({ state, data }) => {
  const customActionsOn = isOn(state.customActions);
  const generatedButton = isOn(state.showRetry) && !customActionsOn;
  const actionLabel = textOf(state.actionLabel);
  const printsButtonText = generatedButton && actionLabel === "";

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [readout, setReadout] = useState<Readout>(EMPTY_READOUT);
  const signature = JSON.stringify(state);

  /*
   * A live view of the DOM rather than a summary of the state: the container is
   * chosen by props deep inside the card, so a read taken on the first pass can
   * precede the node it is meant to describe. The observer re-reads on every
   * mutation, and the equality guard is what stops its own writes from being a
   * mutation worth reacting to.
   */
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const read = () => {
      const next = measure(node.querySelector<HTMLElement>("section"));
      setReadout((current) => (sameReadout(current, next) ? current : next));
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(node, { childList: true, subtree: true, attributes: true });
    return () => observer.disconnect();
  }, [signature, data]);

  return (
    <div className="w-full" data-apierror-state-stage="true" ref={stageRef}>
      <ApiErrorState
        kind={textOf(state.kind) as ApiErrorKind}
        isError={isOn(state.isError)}
        variant={textOf(state.variant) as EmptyStateVariant}
        size={textOf(state.size) as ControlSize}
        tone={textOf(state.tone) === "" ? undefined : (textOf(state.tone) as TrueColor)}
        corner={textOf(state.corner) as SurfaceCorner}
        padding={textOf(state.padding) as SurfacePadding}
        dashed={isOn(state.dashed)}
        raisedSurface={isOn(state.raisedSurface)}
        fullWidth={isOn(state.fullWidth)}
        fullHeight={isOn(state.fullHeight)}
        title={
          isOn(state.blankTitle)
            ? ""
            : textOf(state.title) === ""
              ? undefined
              : textOf(state.title)
        }
        subtitle={textOf(state.subtitle) === "" ? undefined : textOf(state.subtitle)}
        icon={textOf(state.icon) === "" ? undefined : textOf(state.icon)}
        showIcon={isOn(state.showIcon)}
        iconBackground={isOn(state.iconBackground)}
        iconColor={
          textOf(state.iconColor) === "" ? undefined : (textOf(state.iconColor) as TrueColor)
        }
        onRetry={generatedButton ? () => undefined : undefined}
        retrying={generatedButton && isOn(state.retrying)}
        actionLabel={actionLabel === "" ? undefined : actionLabel}
        buttonText={printsButtonText ? textOf(state.buttonText) : undefined}
        actionLeadingIcon={
          printsButtonText && textOf(state.actionLeadingIcon) !== ""
            ? textOf(state.actionLeadingIcon)
            : undefined
        }
        actionDisabled={isOn(state.actionDisabled)}
        actions={customActionsOn ? (data[CUSTOM_ACTIONS_ID] as React.ReactNode) : undefined}
      />

      {!isOn(state.isError) && (
        <p className="text-center text-xs text-neutral-500 dark:text-neutral-400">
          {STAGE_CAPTION}
        </p>
      )}

      <dl
        className="mt-4 grid grid-cols-1 gap-x-4 gap-y-1 text-[11px] sm:grid-cols-2"
        data-stage-readout="true"
      >
        {READOUT_ROWS.map((row) => (
          <div key={row} className="flex justify-between gap-3">
            <dt className="opacity-60">{row}</dt>
            <dd className="text-right font-mono" data-readout={row}>
              {readout[row]}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

export const ApiErrorStatePlayground: React.FC = () => {
  const playground = usePlayground(API_ERROR_STATE_CONFIG);

  return (
    <Playground
      playground={playground}
      code={apiErrorStateCode}
      filename={API_ERROR_STATE_FILENAME}
      preview={Stage}
      hint={
        <>
          <span className="font-semibold">Kind</span> resolves the tone, the glyph and
          the two strings from one table, and it is a lookup with a fallback: a kind
          outside the six is drawn as <span className="font-semibold">unknown</span>{" "}
          rather than throwing. <span className="font-semibold">Tone</span>,{" "}
          <span className="font-semibold">Icon name</span>,{" "}
          <span className="font-semibold">Title</span> and{" "}
          <span className="font-semibold">Subtitle</span> are the four escape hatches —
          anything you state wins over the table, and the readout shows what the card is
          actually wearing. <span className="font-semibold">Offer the retry</span> is
          what a button depends on: without a handler there is nothing to name, so the
          row disappears entirely, which is why the readout counts focusable elements
          instead of assuming one.
        </>
      }
    />
  );
};
