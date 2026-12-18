import {
  DEVICES,
  autoSearchOf,
  buttonDashedOf,
  buttonVariantOf,
  chipsFor,
  debounceOf,
  filtersOverflowOf,
  isControlled,
  isDisabled,
  isGlass,
  isMenuTextFilter,
  isLoading,
  isSingleArm,
  itemLabelOf,
  loaderProgressOf,
  loaderTypeOf,
  loadingMessageOf,
  paddingOf,
  searchTextOf,
  seededValueOf,
  showEmptyStateOf,
  showFilterLabelOf,
  showLeadingOf,
  showMenuCountsOf,
  resultCountShownOf,
  showResultCountOf,
  showSearchOf,
  showTrailingOf,
  sizeOf,
  effectiveSizeOf,
  formatOf,
  variantOf,
  vibrancyOf,
  glassOpacityOf,
  resultsFor,
} from "./filterBarFixture";
import type { PlaygroundState } from "../../shared/playground/schema";

/* -------------------------------------------------------------------------- *
 * What the stage is showing, in the reader's language.
 *
 * The caption is the part of the playground that has to keep its promises: it
 * says what is on screen, so it may only say things the state actually decides.
 * No line numbers, no `Component.tsx:123`, nothing a reader cannot see.
 * -------------------------------------------------------------------------- */

const sentence = (text: string): string =>
  text.length === 0 ? text : text[0].toUpperCase() + text.slice(1) + ".";

const quoted = (text: string): string => `“${text}”`;

/**
 * The strip, its view and the scale its controls actually wear — said once, in
 * the reader's words. Two facts and not one, because the rung picks the scale
 * and the reader may pin over it: naming only the `size` control would tell a
 * reader who left it at Auto that the strip is `md` when the view is drawing it
 * at `xs`. And the size scale is a *scale*, not a rung — the ladder's word
 * belongs to the view alone.
 */
const surfaceClause = (state: PlaygroundState): string => {
  const variant = variantOf(state);
  const pinned = sizeOf(state) !== undefined;
  const size = effectiveSizeOf(state);
  const padding = paddingOf(state);
  const pieces = [
    `the strip is a ${quoted(variant)} panel drawing the ${quoted(formatOf(state))} view`,
    pinned
      ? `its controls are pinned to the ${quoted(size)} scale by size`
      : `its controls take the ${quoted(size)} scale that view hands them`,
    `with ${quoted(padding)} inset`,
  ];
  if (isGlass(state)) {
    pieces.push(`on a glass face at ${quoted(glassOpacityOf(state) ?? "frosted")} opacity, ${quoted(vibrancyOf(state) ?? "medium")} vibrancy`);
  }
  return pieces.join(", ");
};

/** Search: what the collapsed magnifier does, and when a query is sent. */
const searchClause = (state: PlaygroundState): string | null => {
  if (!showSearchOf(state)) {
    return "the search half is switched off, and hiding it keeps the query it had already run";
  }
  const text = searchTextOf(state);
  const pieces: string[] = [];
  pieces.push(
    text === ""
      ? "search starts collapsed, so the magnifier is the control that opens the field"
      : `search opens already expanded, holding ${quoted(text)}, because an initial value means the reader arrived with a query`,
  );
  if (autoSearchOf(state)) {
    pieces.push(`typing waits ${debounceOf(state)}ms after the last keystroke before it counts as a search`);
  } else {
    pieces.push("with auto search off, a typed query waits for Enter or the magnifier");
  }
  if (state.searchBusy === true) {
    pieces.push("the field is mid-search — the glyph spins and the strip reports busy, yet typing stays allowed on purpose");
  }
  return pieces.join("; ");
};

/** The chip row, described by what it actually holds. */
const chipClause = (state: PlaygroundState): string => {
  const chips = chipsFor(state, seededValueOf(state));
  if (chips.length === 0) {
    return showEmptyStateOf(state)
      ? "nothing is applied, so the row is blank where the chips would sit and the bar keeps its own empty message for a reader rather than for the eye"
      : "nothing is applied and the empty message is switched off, so that part of the strip is blank";
  }
  const named = chips.map((chip) => quoted(chip)).join(" and ");
  /* The glyph is the row's marker, not the heading's decoration: it arrives with
     the first chip, and the word is what `showFilterLabel` pays for on top. */
  const heading = showFilterLabelOf(state)
    ? "the Filters heading stands at the head of the row, word and all"
    : "the funnel glyph alone marks the head of the row, its word left out";
  return `${named} sit in the chip row — one chip per category holding something, ${heading}; click a chip's label to edit that category or its × to drop it`;
};

/** The two arms, because they behave nothing alike. */
const armsClause = (state: PlaygroundState): string[] => {
  const pieces: string[] = [];
  pieces.push(
    isSingleArm(state)
      ? "Enrollment is a single arm — a checkmark menu that applies the pick on the click that made it, with no Done to confirm it"
      : "Enrollment is the staged checkbox arm — tick boxes, then Done commits them",
  );
  pieces.push(
    isMenuTextFilter(state)
      ? "Name is a text filter drilled into from the popup, where Enter commits the draft exactly as Done does"
      : "Name is a text filter with its field sitting in the bar, and typing stays local there until Enter or a blur commits the term",
  );
  return pieces;
};

/** What the row does when it runs out of room — the one layout promise the bar makes. */
const overflowClause = (state: PlaygroundState): string | null =>
  filtersOverflowOf(state) === "scroll"
    ? "the strip is held to one row: the search, the heading, the actions and the slots keep their own width, the chip row takes what is left and scrolls sideways when that is gone — a chip keeps the width its label needs and is never squeezed to make things fit, so it is the row that overflows and not the words on it — and a filter you add from here is brought into view rather than added off the edge; squeezed past a single chip the row keeps its floor and still refuses to wrap, and the heading stays outside the scroll so a row that has moved still says what it is; past the width at which the bar can seat the search, the heading and the actions beside that floor, the row is clipped where it stands — nothing is ever painted on top of a control, and nothing is squeezed"
    : null;

/** The summary line, spelled out from the numbers on screen. */
const summaryClause = (state: PlaygroundState): string => {
  const value = seededValueOf(state);
  const query = searchTextOf(state);
  const shown = resultsFor(state, query, value).length;
  const total = DEVICES.length;
  if (!resultCountShownOf(state)) {
    return showResultCountOf(state) === false
      ? "the result summary is switched off, so the actions are the last thing on the strip"
      : "the view leaves the result summary out, so the actions are the last thing on the strip and the chips have the line to themselves";
  }
  const counts = showMenuCountsOf(state)
    ? "the popup badges each category and option with how many devices carry it"
    : "the counts inside the popup are switched off, so rows carry no badges";
  return `the summary reads ${quoted(`${shown} of ${total} ${itemLabelOf(state)}`)} from the counts this page computes for itself, and ${counts}`;
};

/** Treatment the reader moved away from the kit's own answers. */
const actionClause = (state: PlaygroundState): string | null => {
  const pieces: string[] = [];
  if (buttonVariantOf(state) !== "outline") {
    pieces.push(`Add filter wears ${quoted(buttonVariantOf(state))}`);
  }
  if (!buttonDashedOf(state)) {
    pieces.push("the outline ring of Add filter is solid rather than dashed");
  }
  if (state.chipVariant !== undefined && state.chipVariant !== "soft") {
    pieces.push(`chips are ${quoted(String(state.chipVariant))}`);
  }
  return pieces.length === 0 ? null : pieces.join(", ");
};

/** Busy, in whichever of the three shapes the bar knows. */
const busyClause = (state: PlaygroundState): string | null => {
  if (!isLoading(state)) return null;
  const type = loaderTypeOf(state);
  if (type === "skeleton") {
    return "the bar is busy: its own pieces are redrawn in pulsing placeholder ink while the search field, the slots and any half-typed text stay mounted beneath them, hidden and out of the tab order";
  }
  const progress = loaderProgressOf(state);
  const pieces = [
    `the bar is busy under a ${quoted(type)} overlay, with the live controls still mounted behind the scrim and the strip itself reporting busy`,
  ];
  if (progress !== undefined) {
    pieces.push(`the bar sits at ${progress}% because this page passes a progress value`);
  } else {
    pieces.push("no progress value is passed, so the overlay keeps its own fill");
  }
  const message = loadingMessageOf(state);
  if (message) pieces.push(`the overlay publishes ${quoted(message)}`);
  else pieces.push("the overlay labels itself with the kit's own word for loading");
  return pieces.join("; ");
};

/** The consumer slots, when they are there. */
const slotClause = (state: PlaygroundState): string | null => {
  const leading = showLeadingOf(state);
  const trailing = showTrailingOf(state);
  if (!leading && !trailing) return null;
  const parts = [leading ? "a consumer dropdown heads the bar" : null, trailing ? "a consumer toggle trails it" : null].filter(
    (part): part is string => part !== null,
  );
  return `these are slot content — ${parts.join(" and ")}, and the bar only lays them out: it does not disable them, clear them, or unmount them while it is busy`;
};

/** Who holds the value, and what that means for the chips. */
const holderClause = (state: PlaygroundState): string =>
  isControlled(state)
    ? "this page holds the value, so the chips say exactly what it is told and nothing the bar does survives a re-render it did not approve"
    : "the bar holds its own value, seeded from the initial one, and hands every commit to the callback";

/**
 * The paragraph under the stage. Sentences arrive in the order a reader looks at
 * the strip: the surface, search, chips, arms, counts, treatment, busy, slots,
 * who is in charge.
 */
export const stageCaption = (state: PlaygroundState): string => {
  const pieces: (string | null)[] = [
    surfaceClause(state),
    searchClause(state),
    chipClause(state),
    overflowClause(state),
    ...armsClause(state),
    summaryClause(state),
    actionClause(state),
    busyClause(state),
    slotClause(state),
    isDisabled(state)
      ? "the bar is disabled — Add filter and the fields stop taking input, while the slots keep working because the bar's own disabled never reaches them"
      : null,
    holderClause(state),
  ];
  return pieces
    .filter((piece): piece is string => piece !== null && piece.length > 0)
    .map(sentence)
    .join(" ");
};
