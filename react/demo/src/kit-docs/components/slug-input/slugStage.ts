import type { PlaygroundState } from "../../shared/playground/schema";
import {
  CUSTOM_LABEL,
  allowedOf,
  casingOf,
  hasError,
  hasHelpText,
  hasHint,
  isControlled,
  isDisabled,
  isReadOnly,
  isRequired,
  rulesApply,
  separatorOf,
  showsSlugLine,
  slugLabelModeOf,
  slugOf,
  surfaceOf,
  textOf,
  toneOf,
  fillToneOf,
  transformOf,
  variantOf,
  sizeOf,
  statusOf,
} from "./slugFixture";

/**
 * The line under the stage, in the reader’s language.
 *
 * It says what the picture cannot say on its own: which half of the component is
 * answering — the field, the rules, or the notes — and what the derived text under
 * the box actually is. It carries no line numbers, and no phrase here is a claim the
 * specimen does not show.
 */

const SURFACE_PHRASE: Record<string, string> = {
  flat: "flat bordered box",
  elevated: "bordered box with a shadow",
  ghost: "wash that gains an edge on hover",
  underline: "rule with no box at all",
  glass: "sheer, blurred box",
  gradient: "box with a glowing emitter behind it",
};

const SEPARATOR_PHRASE: Record<string, string> = {
  _: "words collapse to an underscore",
  "-": "words collapse to a dash",
  "": "words run together with no separator at all",
};

const CASE_PHRASE: Record<string, string> = {
  lower: "casing applied last leaves it lowercase",
  upper: "casing applied last raises it to UPPER",
  preserve: "case is kept exactly as it was typed",
};

const NOTE = "in the surface’s muted copy";

const clause = (parts: string[]): string =>
  parts.filter((part) => part !== "").join(", ");

export const stageCaption = (state: PlaygroundState): string => {
  const sentences: string[] = [];

  const tone = toneOf(state);
  const fill = fillToneOf(state);
  const hue =
    tone && fill
      ? `where ${tone} owns focus and ${fill} owns the fill`
      : tone
        ? `in ${tone}`
        : fill
          ? `in blue, with ${fill} owning the fill`
          : "in blue, the kit’s own default";

  sentences.push(
    clause([
      `Draws a ${SURFACE_PHRASE[variantOf(state)] ?? variantOf(state)}`,
      hue,
      `at the ${sizeOf(state)} rung`,
      surfaceOf(state) === "glass"
        ? "on a translucent card, so the notes step darker to survive it"
        : "on a solid card",
    ]),
  );

  const slug = slugOf(state);
  const mode = slugLabelModeOf(state);
  const prefix = mode === "kit" ? "id: " : mode === "custom" ? `${CUSTOM_LABEL} ` : "";
  if (showsSlugLine(state)) {
    sentences.push(
      `Under the box the slug line reads “${prefix}${slug}” ${NOTE}`,
    );
  } else if (state.showSlug === false) {
    sentences.push(
      slug === ""
        ? "the slug line is switched off, and the value has nothing sluggable in it anyway"
        : `the slug line is switched off, though the value still slugs to “${slug}”`,
    );
  } else {
    sentences.push(
      "the value has nothing sluggable in it, so no slug line is drawn at all",
    );
  }

  if (rulesApply(state)) {
    const rules: string[] = [SEPARATOR_PHRASE[separatorOf(state)] ?? ""];
    rules.push(CASE_PHRASE[casingOf(state) ?? "lower"] ?? "");
    const allowed = allowedOf(state);
    if (allowed !== "") {
      rules.push(`“${allowed}” is kept alongside letters and digits`);
    }
    if (transformOf(state)) {
      rules.push("“&” is rewritten to “ and ” before the rules run");
    }
    sentences.push(`${clause(rules)} — the rules the kit derives it by`);
  } else {
    sentences.push(
      "the algorithm itself has been handed over, so the rules above are never consulted",
    );
  }

  const status = statusOf(state);
  if (hasError(state)) {
    sentences.push(
      status === "error" && textOf(state, "validationStatus") === "error"
        ? "an error note in rose sits below, and the box is rose because validationStatus said so"
        : "an error note in rose sits below, and it is that note which puts the rose border on the box",
    );
  } else if (status === "error") {
    sentences.push("the box wears the error border because validationStatus said so");
  } else if (status === "success") {
    sentences.push("the box wears the success border because validationStatus said so");
  }

  if (hasHint(state)) {
    sentences.push(
      hasError(state)
        ? "a hint is set too, but the error takes its place — only one of them renders"
        : status === "success"
          ? "a hint reads in emerald, because the field is in success"
          : "a hint reads in the surface’s muted copy",
    );
  }
  if (hasHelpText(state)) {
    sentences.push(
      hasError(state)
        ? "help text is unaffected by the error and is printed above it"
        : "help text reads in the surface’s muted copy",
    );
  }

  if (isDisabled(state)) {
    sentences.push("the field is switched off, and the slug line stays where it is");
  }
  if (isReadOnly(state)) {
    sentences.push("the text can be read and selected but not edited");
  }
  if (isRequired(state)) {
    sentences.push("the browser is asked to insist on a value");
  }
  if (isControlled(state)) {
    sentences.push("the app holds the text, so the slug follows what it renders");
  }

  const said = sentences.map((each) => each.charAt(0).toUpperCase() + each.slice(1));
  return `${said.join(". ")}.`;
};
