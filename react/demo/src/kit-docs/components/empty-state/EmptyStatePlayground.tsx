import { EmptyState, Panel } from "@cjlapao/ui-kit";
import type {
  ButtonColor,
  ButtonVariant,
  ControlSize,
  EmptyStateSize,
  EmptyStateVariant,
  GlassOpacity,
  GlassVibrancy,
  SpecularMode,
  SurfaceCorner,
  SurfacePadding,
  SurfaceTone,
  SurfaceTransparency,
  TrueColor,
} from "@cjlapao/ui-kit";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps, PlaygroundState } from "../../shared/playground";
import {
  EMPTY_STATE_CONFIG,
  EMPTY_STATE_FILENAME,
  EMPTY_STATE_FIELDS,
  emptyStateCode,
} from "./emptyStatePlayground";
import {
  captionOf,
  customFooterOnOf,
  iconOf,
  textOf,
} from "./emptyStateFixture";

const FIELD_BY_ID = new Map(EMPTY_STATE_FIELDS.map((field) => [field.id, field]));

/**
 * A prop the reader cannot see is a prop the plate must not wear.
 *
 * Every field whose control is hidden by its `when` also stops reaching the
 * mount, so the Code view can never describe an effect the picture is not
 * showing — a hidden `corner` on a `plain` empty state would otherwise print on
 * a card that discards it.
 */
const shows = (state: PlaygroundState, id: string): boolean => {
  const field = FIELD_BY_ID.get(id);
  if (!field || field.prop === null) return false;
  return field.when ? field.when(state) : true;
};

const pick = <T,>(state: PlaygroundState, id: string, value: T): T | undefined =>
  shows(state, id) ? value : undefined;

const flag = (state: PlaygroundState, id: string): boolean => state[id] === true;

interface Readout {
  surface: string;
  named: string;
  heard: string;
  icon: string;
  action: string;
  rule: string;
}

/**
 * Read off the mounted node, never recited from state. A caption written from
 * the state object would keep describing a card the component decided not to
 * draw.
 */
function measure(wrap: HTMLElement | null, presses: number): Readout {
  const section = wrap?.querySelector("section") ?? null;
  if (!section) {
    return {
      surface: "no node",
      named: "no node",
      heard: "no node",
      icon: "no node",
      action: "no node",
      rule: "no node",
    };
  }

  // `Panel`'s own root carries `min-h-0` in its class list; the `plain` branch
  // writes a bare section without it, which is how the two are told apart here.
  const isCard = section.className.includes("min-h-0");
  const labelledBy = section.getAttribute("aria-labelledby");
  const heading = labelledBy
    ? section.querySelector<HTMLElement>(`[id="${labelledBy}"]`)
    : null;

  const words = Array.from(
    section.querySelectorAll<HTMLElement>("p, button, [data-empty-state-copy]"),
  )
    .map((node) => (node.textContent ?? "").trim())
    .filter((text) => text !== "");

  const glyph = section.querySelector("svg");
  const placeholder = section.querySelector("span.uppercase");
  const iconState = placeholder
    ? `placeholder “${placeholder.textContent ?? "?"}”`
    : glyph
      ? "glyph"
      : "absent";
  const decorative = section.querySelector("[aria-hidden='true']");

  const buttons = Array.from(section.querySelectorAll("button"));
  const action =
    buttons.length === 0
      ? "no action"
      : buttons
          .map((button) => {
            const label = (button.textContent ?? "").trim() || "(unlabelled)";
            const type = button.getAttribute("type") ?? "(no type)";
            const parts = [`“${label}” type=${type}`];
            if (button.disabled) parts.push("disabled — out of the tab order");
            const busy = button.getAttribute("aria-busy");
            if (busy === "true") parts.push("aria-busy");
            return parts.join(" · ");
          })
          .join(" | ");

  return {
    surface: isCard ? "Panel card" : "bare section — no card",
    named: heading ? "section titled by its heading" : "unnamed section — not a landmark",
    heard: words.length > 0 ? words.join(" · ") : "nothing — no words to hear",
    icon:
      iconState === "absent"
        ? "absent"
        : `${iconState}${decorative ? " · aria-hidden" : ""}`,
    action: presses > 0 ? `${action} · presses ${presses}` : action,
    rule: section.className.includes("outline-dashed") ? "dashed outline" : "no rule",
  };
}

const Stage: React.FC<PlaygroundPreviewProps> = ({ state, data }) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [presses, setPresses] = useState(0);
  const [readout, setReadout] = useState<Readout>(() => measure(null, 0));

  const handleAction = useCallback(() => setPresses((n) => n + 1), []);

  const signature = JSON.stringify(state) + JSON.stringify(Object.keys(data));
  useEffect(() => {
    setReadout(measure(wrapRef.current, presses));
  }, [signature, presses]);

  const onGlass = flag(state, "onGlass");
  const tone = (state.tone as SurfaceTone | undefined) ?? "none";
  const footerOn = customFooterOnOf(state);

  const str = (id: string): string | undefined => textOf(state, id);

  return (
    <div className="w-full">
      <Panel
        variant={onGlass ? "liquid-glass" : "outlined"}
        tone={onGlass ? tone : "neutral"}
        padding="md"
      >
        <div className="flex w-full flex-col gap-3">
          <p className="text-xs font-medium uppercase tracking-wide opacity-60">
            {captionOf(state)}
          </p>
          <div ref={wrapRef} data-empty-state-stage="true" className="w-full">
            <EmptyState
              variant={(state.variant as EmptyStateVariant | undefined) ?? "outlined"}
              tone={tone}
              color={pick(state, "color", str("color") as TrueColor | undefined)}
              corner={pick(state, "corner", state.corner as SurfaceCorner | undefined)}
              padding={pick(state, "padding", state.padding as SurfacePadding | undefined)}
              raisedSurface={pick(state, "raisedSurface", flag(state, "raisedSurface"))}
              dashed={pick(state, "dashed", flag(state, "dashed"))}
              size={(state.size as EmptyStateSize | undefined) ?? "md"}
              title={str("title")}
              subtitle={str("subtitle")}
              showIcon={flag(state, "showIcon")}
              icon={iconOf(state)}
              iconBackground={flag(state, "iconBackground")}
              iconSize={pick(state, "iconSize", str("iconSize"))}
              iconColor={pick(state, "iconColor", str("iconColor") as TrueColor | undefined)}
              actionLabel={str("actionLabel")}
              actionVariant={pick(
                state,
                "actionVariant",
                str("actionVariant") as ButtonVariant | undefined,
              )}
              actionColor={pick(
                state,
                "actionColor",
                str("actionColor") as ButtonColor | undefined,
              )}
              actionSize={pick(
                state,
                "actionSize",
                str("actionSize") as ControlSize | undefined,
              )}
              actionLeadingIcon={pick(state, "actionLeadingIcon", str("actionLeadingIcon"))}
              actionLoading={pick(state, "actionLoading", flag(state, "actionLoading"))}
              actionDisabled={pick(state, "actionDisabled", flag(state, "actionDisabled"))}
              onAction={
                shows(state, "onAction") && flag(state, "onAction")
                  ? handleAction
                  : undefined
              }
              actions={footerOn ? (data.footer as React.ReactNode) : undefined}
              fullWidth={pick(state, "fullWidth", flag(state, "fullWidth"))}
              fullHeight={pick(state, "fullHeight", flag(state, "fullHeight"))}
              glassOpacity={pick(
                state,
                "glassOpacity",
                (str("glassOpacity") as GlassOpacity | undefined) ?? "frosted",
              )}
              vibrancy={pick(
                state,
                "vibrancy",
                (str("vibrancy") as GlassVibrancy | undefined) ?? "medium",
              )}
              specularMode={pick(
                state,
                "specularMode",
                str("specularMode") as SpecularMode | undefined,
              )}
              transparency={pick(
                state,
                "transparency",
                str("transparency") as SurfaceTransparency | undefined,
              )}
              textSize={pick(state, "textSize", str("textSize") as ControlSize | undefined)}
              disableBorder={flag(state, "disableBorder")}
              transparentBackground={flag(state, "transparentBackground")}
            />
          </div>
          <dl
            className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-xs opacity-80"
            data-empty-state-readout="true"
          >
            {(
              [
                ["surface", readout.surface],
                ["named", readout.named],
                ["heard", readout.heard],
                ["icon", readout.icon],
                ["action", readout.action],
                ["rule", readout.rule],
              ] as const
            ).map(([term, value]) => (
              <React.Fragment key={term}>
                <dt className="font-semibold opacity-70">{term}</dt>
                <dd data-readout={term}>{value}</dd>
              </React.Fragment>
            ))}
          </dl>
        </div>
      </Panel>
    </div>
  );
};

export const EmptyStatePlayground: React.FC = () => {
  const playground = usePlayground(EMPTY_STATE_CONFIG);

  return (
    <Playground
      playground={playground}
      code={emptyStateCode}
      filename={EMPTY_STATE_FILENAME}
      preview={Stage}
      hint={
        <p className="text-xs opacity-70" data-playground-hint="true">
          <span className="font-semibold">Plain</span> draws no card at all — for
          an empty state dropped inside a panel the app already owns, which is
          also why its corner, padding, raised-surface and dashed-rule controls
          leave the plate: the component hands those props to{" "}
          <span className="font-semibold">Panel</span>, and on the plain branch
          there is no Panel to hand them to. The{" "}
          <span className="font-semibold">dashed rule</span> is an{" "}
          <code>outline</code>, not a border, so it sits on top of any variant
          without fighting the card&apos;s own edge. The action button takes the
          empty state&apos;s tone and a size derived from{" "}
          <span className="font-semibold">size</span> — including the literal{" "}
          <code>&quot;none&quot;</code>, which is not a button colour, so a
          toneless card with an untinted action is what you get unless you name{" "}
          <span className="font-semibold">Action colour</span>. The icon is
          decoration: the kit never gives it an accessible name, so a reader hears
          the copy and never the glyph.
        </p>
      }
    />
  );
};

export default EmptyStatePlayground;
