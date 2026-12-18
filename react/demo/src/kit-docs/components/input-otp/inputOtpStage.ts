import type { PlaygroundState } from "../../shared/playground/schema";
import {
  MAX_LENGTH,
  ariaLabelOf,
  drawnLength,
  disabledOf,
  fillToneOf,
  glowOf,
  integerOnlyOf,
  invalidOf,
  isGradient,
  maskOf,
  nameOf,
  namingSentence,
  readOnlyOf,
  sizeOf,
  cornerOf,
  postedValue,
  toneOf,
  variantOf,
  writableSentence,
} from "./inputOtpFixture";

/**
 * The paragraph under the field. Each clause is a claim the preview test checks
 * against the rendered DOM, so a sentence here can only survive if the kit
 * really does it — and each one says the thing the component does, not the thing
 * a prop name suggests.
 */

const sentence = (text: string): string =>
  text.length === 0 ? text : text[0].toUpperCase() + text.slice(1);

const join = (clauses: string[]): string =>
  clauses
    .filter((clause) => clause.length > 0)
    .map(sentence)
    .join(". ") + ".";

const cellsClause = (state: PlaygroundState): string => {
  const cells = drawnLength(state);
  const corner = cornerOf(state);
  const rounded =
    corner === "auto"
      ? "rounded by the size ladder itself"
      : `rounded on the pill scale (${corner})`;
  return `${cells} ${cells === 1 ? "cell" : "cells"} at the ${sizeOf(
    state,
  )} rung of the control scale, ${rounded}`;
};

const surfaceClause = (state: PlaygroundState): string => {
  const variant = variantOf(state);
  const fill = fillToneOf(state);
  const hue = toneOf(state);
  const parts: string[] = [];
  if (variant === "glass") {
    parts.push("the cells are glass, so they blur what sits behind them");
  } else if (variant === "underline") {
    parts.push("underline paints no box, which is also why fillTone does nothing here");
  } else {
    parts.push(`every cell wears the ${variant} input surface`);
  }
  if (fill) {
    parts.push(
      `the fill comes in ${fill} while focus, the ring and the halo keep following ${
        hue ?? "the tone"
      }`,
    );
  }
  return parts.join(", ");
};

const typingClause = (state: PlaygroundState): string => {
  const parts: string[] = [];
  if (maskOf(state) && integerOnlyOf(state)) {
    parts.push("the cells are password fields and take 0–9 only");
  } else if (maskOf(state)) {
    parts.push("each cell is a password field, so the character is hidden by the browser");
  } else if (integerOnlyOf(state)) {
    parts.push(
      "only 0–9 get through, and the cells ask the platform for a numeric keypad",
    );
  } else {
    parts.push("a cell takes any non-space character");
  }
  parts.push(
    "a keystroke in a hole past the end writes at the end instead, because the code is one contiguous string",
  );
  parts.push(
    "Backspace on an empty cell clears the cell before it and moves the caret there",
  );
  parts.push(
    "the first cell is the one that says one-time-code, so the platform’s autofill can hand the whole code over at once",
  );
  return parts.join(", ");
};

const submitClause = (state: PlaygroundState, code: string): string => {
  const name = nameOf(state);
  if (!name) {
    return "no cell carries a name, so nothing in this group reaches a form";
  }
  if (code.length === 0) {
    return `the named cell posts ${name}= as an empty value, because a text field posts its key whatever it holds`;
  }
  return `only the first cell carries the name and every cell holds one character, so a submit posts ${name}=${postedValue(
    code,
  )} — the rest of the code leaves through onChange or onComplete, never through the form`;
};

const stateClause = (state: PlaygroundState): string => {
  const parts: string[] = [];
  if (disabledOf(state)) {
    parts.push(writableSentence(state));
  } else if (readOnlyOf(state)) {
    parts.push(writableSentence(state));
  }
  if (invalidOf(state)) {
    parts.push(
      "invalid replaces the tone focus pair with the error border and sets aria-invalid on every cell",
    );
  }
  return parts.join(", ");
};

const glowClause = (state: PlaygroundState): string => {
  if (!isGradient(state)) return "";
  return `one halo sits behind the whole group rather than one per cell, at ${glowOf(
    state,
  )} strength, brightening while a cell holds focus; the two colours default to the tone’s 600 and 400 shades`;
};

const lengthClause = (state: PlaygroundState): string => {
  const asked = Number(state.length);
  if (!Number.isFinite(asked)) return "";
  if (asked < 1 || asked > MAX_LENGTH) {
    return `length asked for ${asked}, which the kit clamps into its 1–${MAX_LENGTH} range before it draws anything`;
  }
  return "";
};

const wordsClause = (state: PlaygroundState): string => {
  const clause = namingSentence(state);
  const given = ariaLabelOf(state);
  return given ? clause : `${clause} — clearing ariaLabel lets the catalog speak`;
};

export function inputOtpCaption(state: PlaygroundState, code: string): string {
  return join([
    cellsClause(state),
    surfaceClause(state),
    typingClause(state),
    submitClause(state, code),
    stateClause(state),
    glowClause(state),
    lengthClause(state),
    wordsClause(state),
  ]);
}
