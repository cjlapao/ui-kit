import { createElement } from "react";
import type { SurfaceTone, TrueColor } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundDataSource,
  PlaygroundGroup,
  PlaygroundState,
} from "../../shared/playground/schema";
import { SurfaceToneSwatches } from "../../shared/SurfaceToneControl";
import { HueSwatches } from "../../shared/HueControl";
import {
  BROKEN_SRC,
  identityOf,
  isImageKind,
  LOGO_SRC,
  MODE_ORDER,
  modesOf,
  passed,
} from "./identityPickerFixture";
import {
  CORNER_OPTIONS,
  DEFAULT_ERROR,
  EMOJI_OPTIONS,
  ICON_SIZE_OPTIONS,
  IMAGE_OPTIONS,
  KIND_OPTIONS,
  PADDING_OPTIONS,
  SIZE_OPTIONS,
  VARIANT_OPTIONS,
} from "./identityPickerStage";

/**
 * Identity Picker’s controls.
 *
 * The card is driven by one discriminated union, so the controls are arranged
 * the way the component reads itself: which member of the union it carries,
 * which kinds the app offers, what the Panel around it and the segmented
 * selector wear, what the three fields nested inside it answer for their
 * accents, how it is behaving, and what copy the app has taken over.
 * `defaultValue` prints as the very object the stage mounts, hoisted above the
 * card the way `LOGO_SRC` is.
 */

export const IDENTITY_PICKER_GROUPS: PlaygroundGroup[] = [
  { id: "identity", title: "The identity it carries", defaultOpen: true },
  { id: "offer", title: "What the card offers", defaultOpen: true },
  { id: "card", title: "The card" },
  { id: "fields", title: "The fields inside the card" },
  { id: "states", title: "States" },
  { id: "copy", title: "Copy the app owns" },
  { id: "standard", title: "Standard" },
];

const ALL_MODES = MODE_ORDER.join(",");

const isImageIdentity = (state: PlaygroundState): boolean => isImageKind(state);

/** Which hoisted name the printed object should point at, if any. */
const imageConst = (state: PlaygroundState): string | null => {
  const value = identityOf(state);
  if (value?.type !== "image") return null;
  return value.src === BROKEN_SRC ? "BROKEN_SRC" : "LOGO_SRC";
};

const identitySource: PlaygroundDataSource = {
  id: "identity",
  constName: "IDENTITY",
  prop: "defaultValue",
  label: "The identity the card starts on",
  note: "the member of the union the specimen really mounts, printed as the object it is",
  value: (state) => identityOf(state),
  emit: "source",
  // The URI is 300-odd characters; it belongs in one hoisted const above, not in
  // the object a reader has to parse.
  source: (state, h) =>
    h.jsx(identityOf(state), {
      replace: imageConst(state)
        ? { src: imageConst(state) as string }
        : undefined,
    }),
  when: (state) => state.kind !== "none",
};

export const identityPickerConfig: PlaygroundConfig = {
  groups: IDENTITY_PICKER_GROUPS,
  data: [identitySource],
  fields: [
    // ── Which member of the union the card carries. ──────────────────────────
    {
      id: "kind",
      label: "the identity — which kind the card is showing",
      group: "identity",
      kind: "choice",
      prop: null,
      default: "emoji",
      options: KIND_OPTIONS,
      emit: () => null,
    },
    {
      id: "emoji",
      label: "emoji — a mark from the bundled catalogue",
      group: "identity",
      kind: "choice",
      prop: null,
      default: "⚡",
      options: EMOJI_OPTIONS,
      when: (state) => String(state.kind ?? "emoji") === "emoji",
      emit: () => null,
    },
    {
      id: "image",
      label: "image — what the saved src points at",
      group: "identity",
      kind: "choice",
      prop: null,
      default: "stored",
      options: IMAGE_OPTIONS,
      when: isImageIdentity,
      emit: () => null,
    },
    {
      id: "monogram",
      label: "monogram — the letters, drawn upper-cased",
      group: "identity",
      kind: "text",
      prop: null,
      default: "PA",
      when: (state) => String(state.kind ?? "emoji") === "monogram",
      emit: () => null,
    },
    {
      id: "name",
      label: "name — the source for automatic initials",
      group: "identity",
      kind: "text",
      prop: "name",
      default: "",
      placeholder: "Project Atlas",
    },

    // ── Which kinds the app supports. ───────────────────────────────────────
    {
      id: "modes",
      label: "modes — the kinds the card is allowed to offer",
      group: "offer",
      kind: "custom",
      prop: "modes",
      default: ALL_MODES,
      render: ({ state, set }) =>
        createElement(
          "div",
          { className: "flex flex-wrap gap-2" },
          MODE_ORDER.map((mode) => {
            const picked = modesOf(state).includes(mode);
            return createElement(
              "label",
              {
                key: mode,
                className:
                  "flex cursor-pointer items-center gap-2 rounded-md border px-2 py-1 text-xs " +
                  (picked
                    ? "border-neutral-500 bg-neutral-100 dark:bg-neutral-800"
                    : "border-neutral-300 dark:border-neutral-700"),
              },
              createElement("input", {
                type: "checkbox",
                className: "accent-neutral-700",
                checked: picked,
                onChange: (event: { target: { checked: boolean } }) => {
                  const next = modesOf(state).filter((entry) => entry !== mode);
                  if (event.target.checked) next.push(mode);
                  set("modes", next.join(","));
                },
              }),
              mode,
            );
          }),
        ),
      emit: (value) => {
        const modes = modesOf({ modes: String(value ?? ALL_MODES) });
        if (modes.length === MODE_ORDER.length) return null;
        return `modes={${JSON.stringify(modes)}}`;
      },
    },
    {
      id: "compact",
      label: "compact — category beside search, fields inline",
      group: "offer",
      kind: "toggle",
      prop: "compact",
      default: true,
    },

    // ── The Panel the card wears. ───────────────────────────────────────────
    {
      id: "variant",
      label: "variant",
      group: "card",
      kind: "choice",
      prop: "variant",
      default: "outlined",
      options: VARIANT_OPTIONS,
      control: "segments",
    },
    {
      id: "tone",
      label: "tone — the card, and the tiles, chips, selector segments and avatar on it",
      group: "card",
      kind: "custom",
      prop: "tone",
      default: "none",
      render: ({ state, set }) =>
        createElement(SurfaceToneSwatches, {
          value: String(state.tone ?? "none") as SurfaceTone,
          onSelect: (next: SurfaceTone) => set("tone", next),
        }),
      emit: (value, _state, h) =>
        String(value ?? "none") === "none" ? null : `tone=${h.lit(value)}`,
    },
    {
      id: "size",
      label: "size — the card’s own rung",
      group: "card",
      kind: "choice",
      prop: "size",
      default: "md",
      options: SIZE_OPTIONS,
      control: "segments",
    },
    {
      id: "iconSize",
      label: "iconSize — the header avatar on a rung of its own",
      group: "card",
      kind: "choice",
      prop: "iconSize",
      default: "",
      options: ICON_SIZE_OPTIONS,
    },
    {
      id: "padding",
      label: "padding — otherwise the card picks from compact",
      group: "card",
      kind: "choice",
      prop: "padding",
      default: "",
      options: PADDING_OPTIONS,
    },
    {
      id: "corner",
      label: "corner — the avatar and the tiles follow it too",
      group: "card",
      kind: "choice",
      prop: "corner",
      default: "",
      options: CORNER_OPTIONS,
    },
    {
      id: "raisedSurface",
      label: "raisedSurface — the card on a background of its own tint",
      group: "card",
      kind: "toggle",
      prop: "raisedSurface",
      default: false,
    },
    {
      id: "trackVariant",
      label: "trackVariant — the segmented selector’s own surface",
      group: "card",
      kind: "choice",
      prop: "trackVariant",
      default: "subtle",
      options: VARIANT_OPTIONS,
    },
    {
      id: "trackTone",
      label: "trackTone — the selector’s accent, over the card’s",
      group: "card",
      kind: "custom",
      prop: "trackTone",
      default: "",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: passed(state, "trackTone") as TrueColor | undefined,
          onSelect: (next?: TrueColor) => set("trackTone", next ?? ""),
          autoLabel: "Auto — the card’s accent",
        }),
      emit: (value, _state, h) =>
        String(value ?? "").trim() === "" ? null : `trackTone=${h.lit(value)}`,
    },
    {
      id: "trackBackground",
      label: "trackBackground — the selector’s track painted at all",
      group: "card",
      kind: "toggle",
      prop: "trackBackground",
      default: true,
    },
    {
      id: "bareImagePreview",
      label: "bareImagePreview — an image sits as drawn, wash and hairline gone",
      group: "card",
      kind: "toggle",
      prop: "bareImagePreview",
      default: false,
      when: isImageIdentity,
    },

    // ── The three fields nested inside the card. ────────────────────────────
    {
      id: "inputTone",
      label: "inputTone — what the nested fields focus in",
      group: "fields",
      kind: "custom",
      prop: "inputTone",
      default: "",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: passed(state, "inputTone") as TrueColor | undefined,
          onSelect: (next?: TrueColor) => set("inputTone", next ?? ""),
          autoLabel: "Auto — the card’s accent",
        }),
      emit: (value, _state, h) =>
        String(value ?? "").trim() === "" ? null : `inputTone=${h.lit(value)}`,
    },
    {
      id: "inputFillTone",
      label: "inputFillTone — the hue the nested fields are filled with",
      group: "fields",
      kind: "custom",
      prop: "inputFillTone",
      default: "",
      render: ({ state, set }) =>
        createElement(HueSwatches, {
          value: passed(state, "inputFillTone") as TrueColor | undefined,
          onSelect: (next?: TrueColor) => set("inputFillTone", next ?? ""),
          autoLabel: "None — the variant’s own fill",
        }),
      emit: (value, _state, h) =>
        String(value ?? "").trim() === ""
          ? null
          : `inputFillTone=${h.lit(value)}`,
    },

    // ── How the card is behaving. ───────────────────────────────────────────
    {
      id: "disabled",
      label: "disabled",
      group: "states",
      kind: "toggle",
      prop: "disabled",
      default: false,
    },
    {
      id: "loading",
      label: "loading — the same lock, and the card says it is busy",
      group: "states",
      kind: "toggle",
      prop: "loading",
      default: false,
    },
    {
      id: "error",
      label: "error — the message the card reports below its controls",
      group: "states",
      kind: "text",
      prop: "error",
      default: "",
      placeholder: DEFAULT_ERROR,
    },

    // ── The copy the app owns. ──────────────────────────────────────────────
    {
      id: "copyTitle",
      label: "labels.title — the card’s heading, when English is not what you need",
      group: "copy",
      kind: "text",
      prop: null,
      default: "",
      placeholder: "Project identity",
      emit: (value, _state, h) => {
        const title = String(value ?? "").trim();
        return title === "" ? null : `labels={{ title: ${h.lit(title)} }}`;
      },
    },

    // ── Standard. ───────────────────────────────────────────────────────────
    {
      id: "className",
      label: "className — added to the card",
      group: "standard",
      kind: "text",
      prop: "className",
      default: "",
    },
  ],
};

/**
 * The snippet is the uncontrolled form, which is what the component is for:
 * `defaultValue` seeds the card, the app keeps what it is handed. The reader’s
 * click on an emoji tile is what the `onChange` here stands in for.
 */
export const identityPickerCode = ({
  state,
  h,
}: PlaygroundCodeContext): string => {
  const lines: string[] = [
    'import { IdentityPicker, type IdentityValue } from "@cjlapao/ui-kit";',
    'import { useState } from "react";',
  ];

  const hoisted = imageConst(state);
  if (hoisted) {
    lines.push(
      "",
      `const ${hoisted} = ${h.lit(hoisted === "BROKEN_SRC" ? BROKEN_SRC : LOGO_SRC)};`,
    );
  }
  if (identitySource.when?.(state)) lines.push("", h.decl("identity"));

  const tag = h.element(
    "IdentityPicker",
    [...h.props(), "onChange={(identity) => setLastIdentity(identity)}"],
    0,
  );

  const body = [
    "export default function Demo() {",
    "  const [lastIdentity, setLastIdentity] = useState<IdentityValue | null>(null);",
    "",
    "  return (",
    h.indent(tag, 2),
    "  );",
    "}",
  ].join("\n");

  return `${lines.join("\n")}\n\n${body}\n`;
};
