/**
 * The Spinner plate's own words, plus the readout that is measured off the two spans
 * the kit just rendered rather than recited from the playground state.
 *
 * The distinction matters here more than on most pages: everything interesting about
 * a spinner lives in its `class` attribute — which animation, which edges got a
 * colour, which border width — and a readout that printed the state would just be
 * printing the controls back at the reader.
 */

export const STAGE_CAPTION = "Deploy status plate";

/** The heading above the readout. */
export const STAGE_READOUT = "Read off the nodes the kit rendered";

/** What a row shows before the effect has had a chance to measure. */
export const STAGE_UNMEASURED = "—";

/** The note under a plate whose ring is wearing a visible label. */
export const STAGE_LABEL_NOTE =
  "With a visible label there is no second copy of the words: the text you can see is the text a screen reader hears.";

/** The note under a plate holding the silent copy instead — an empty box counts as none. */
export const STAGE_SILENT_NOTE =
  "No visible label, so the plate holds a screen-reader-only copy of the kit’s loading phrase — the ring itself says nothing.";

/** Row labels, in the order the readout prints them. */
export const READOUT_ROWS = [
  "region role",
  "announced as",
  "animation",
  "reduced-motion guard",
  "painted edges",
  "clear edges",
  "ring box",
  "label colour",
] as const;

export type ReadoutRow = (typeof READOUT_ROWS)[number];

/** What a reader of the readout is being told about the ring. */
export interface SpinnerMeasure {
  role: string;
  announced: string;
  animation: string;
  reducedMotion: string;
  paintedEdges: string;
  clearEdges: string;
  box: string;
  labelColour: string;
}

const SIDES = ["t", "r", "b", "l"] as const;
const SIDE_NAMES: Record<(typeof SIDES)[number], string> = {
  t: "top",
  r: "right",
  b: "bottom",
  l: "left",
};

/** Drop the `dark:` prefix so one predicate reads both modes. */
const flat = (token: string): string => token.replace(/^dark:/, "");

/** A border width utility — `border`, `border-2`, `border-[3.5px]` — and not a colour. */
const isWidthClass = (token: string): boolean =>
  flat(token) === "border" ||
  flat(token).startsWith("border-[") ||
  /^border-\d+(\.\d+)?$/.test(flat(token));

/** A per-side colour utility, `border-t-blue-500` or its `dark:` twin. */
const edgeOf = (token: string): (typeof SIDES)[number] | null => {
  const match = /^border-([trbl])-/.exec(flat(token));
  return match ? (match[1] as (typeof SIDES)[number]) : null;
};

/** The visible label's node, or `null` when the component rendered the silent copy. */
export const labelNodeOf = (status: HTMLElement): HTMLElement | null => {
  for (const child of Array.from(status.children)) {
    if (child === status.firstElementChild) continue;
    if (child.classList.contains("sr-only")) return null;
    return child instanceof HTMLElement ? child : null;
  }
  return null;
};

/**
 * Measure the plate. `root` is the stage node; the component renders a
 * `role="status"` wrapper whose first child is the ring and whose second is either
 * the visible label or the screen-reader-only copy.
 */
export const measureOf = (root: HTMLElement | null): SpinnerMeasure | null => {
  const status = root?.querySelector('[role="status"]');
  if (!(status instanceof HTMLElement)) return null;
  const ring = status.firstElementChild;
  if (!(ring instanceof HTMLElement)) return null;

  const classes = ring.className.split(/\s+/).filter(Boolean);
  const animation = classes.find((token) => token.startsWith("animate-")) ?? "none";
  const guard = classes.includes("motion-reduce:animate-none")
    ? "motion-reduce:animate-none"
    : "absent";

  const painted = classes.filter((token) => edgeOf(token) !== null);
  const paintedSides = SIDES.filter((side) =>
    painted.some((token) => edgeOf(token) === side),
  );
  const clearSides = SIDES.filter((side) => !paintedSides.includes(side));

  const diameter = classes.filter((token) => /^(h-|w-)/.test(token));
  const width = classes.filter(isWidthClass);
  const box = [...diameter, ...width].join(" ") || "no size classes";

  const labelNode = labelNodeOf(status);
  const labelColour =
    labelNode === null ? "no visible label" : labelNode.className || "no classes";

  return {
    role: status.getAttribute("role") ?? "none",
    announced: (status.textContent ?? "").trim() || "nothing",
    animation,
    reducedMotion: guard,
    paintedEdges: painted.join(" ") || "none — the ring is invisible",
    clearEdges: clearSides.map((side) => SIDE_NAMES[side]).join(" ") || "all four",
    box,
    labelColour,
  };
};

/** One readout row's value, kept in one place so the test and the page agree. */
export const readoutValueOf = (row: ReadoutRow, measured: SpinnerMeasure): string => {
  switch (row) {
    case "region role":
      return measured.role;
    case "announced as":
      return measured.announced;
    case "animation":
      return measured.animation;
    case "reduced-motion guard":
      return measured.reducedMotion;
    case "painted edges":
      return measured.paintedEdges;
    case "clear edges":
      return measured.clearEdges;
    case "ring box":
      return measured.box;
    case "label colour":
      return measured.labelColour;
    default:
      return STAGE_UNMEASURED;
  }
};
