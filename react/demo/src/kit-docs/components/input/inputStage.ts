import type { PlaygroundState } from "../../shared/playground/schema";
import {
  defaultValueOf,
  fillToneOf,
  glowOf,
  isDisabled,
  isFullHeight,
  isInRow,
  isPassword,
  isReadOnly,
  isRequired,
  isUnstyled,
  leadingIconOf,
  linesOf,
  maxLengthOf,
  sizeOf,
  statusOf,
  textOf,
  toneOf,
  trailingIconOf,
  trailingLabelOf,
  variantOf,
} from "./inputFixture";

/**
 * What the Input stage says about itself.
 *
 * The caption is the reader’s sentence: it names the surface, the rung, the hue
 * split, the glyphs and the state, and cites nothing — citations belong to the
 * tables and the prose, never to a stage the reader is looking at.
 */

/** Short phrases for the six surfaces, so the caption reads as English. */
const SURFACE_PHRASE: Record<string, string> = {
  flat: "a flat bordered box",
  elevated: "an elevated box with a shadow",
  ghost: "a ghost wash with no border at rest",
  underline: "an underline — text on a rule, no box at all",
  glass: "a glass substrate with a blur behind it",
  gradient: "a gradient box with a glowing emitter",
};

export const stageCaption = (state: PlaygroundState): string => {
  const parts: string[] = [];

  parts.push(`Draws ${SURFACE_PHRASE[variantOf(state)] ?? "a flat bordered box"}`);

  const hue = toneOf(state) === undefined && fillToneOf(state) === undefined;
  parts.push(
    hue
      ? "in blue, the kit’s own default"
      : `where ${toneOf(state) ?? "blue"} owns focus${
          fillToneOf(state) ? ` and ${fillToneOf(state)} owns the fill` : ""
        }`,
  );

  parts.push(`at the ${sizeOf(state)} rung${linesOf(state) === 2 ? ", floored at two lines" : ""}`);

  const glow = glowOf(state);
  if (glow) parts.push(`with the emitter reading ${glow} at rest and brighter on focus`);

  const leading = leadingIconOf(state);
  const trailing = trailingIconOf(state);
  const glyphs = [
    leading ? `a leading ${leading} glyph` : null,
    trailing ? `a trailing ${trailing} glyph` : null,
  ].filter((part): part is string => part !== null);
  if (glyphs.length > 0) parts.push(`carrying ${glyphs.join(" and ")}`);

  const label = trailingLabelOf(state);
  if (label) parts.push(`with the trailing glyph a button named “${label}”`);
  else if (trailing) parts.push("with the trailing glyph as decoration, not a control");

  const status = statusOf(state);
  if (status === "error") parts.push("wearing the error border and inset ring");
  if (status === "success") parts.push("wearing the success border and inset ring");

  if (isPassword(state)) parts.push("masking whatever is typed");
  if (isReadOnly(state)) parts.push("reading but refusing edits");
  if (isDisabled(state)) parts.push("switched off — no focus, no typing, out of the tab order");
  if (isRequired(state)) parts.push("asking the browser to insist on a value");
  if (maxLengthOf(state)) parts.push(`stopping the reader at ${maxLengthOf(state)} characters`);
  if (isUnstyled(state)) parts.push("wearing no surface of its own, only the classes handed to it");
  if (isFullHeight(state)) parts.push("stretching to the height its parent gives it");
  if (isInRow(state)) parts.push("sitting in a FieldRow, so the row’s control band decides its width");

  const seed = defaultValueOf(state);
  parts.push(
    seed
      ? `and opens holding “${seed}”`
      : `opens empty, showing ${textOf(state, "placeholder") ? `the hint “${textOf(state, "placeholder")}”` : "no hint at all"}`,
  );

  return `${parts.join(", ")}.`;
};
