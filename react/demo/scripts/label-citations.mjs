/**
 * Shared definition of the one piece of playground prose a reader should never
 * see: a **source citation inside a control label**.
 *
 * `label:` is the text the controls column prints — and, for a toggle, the
 * `aria-label` of the switch itself. `(:44,:139)` is scaffolding for whoever
 * audits the page against `react/src`; it belongs in the PropsTable rows, the
 * hint and the a11y topics, where the reader is already being pointed at source,
 * not in the label of a knob they are trying to use.
 *
 * The test is one piece of a parenthesised run is enough: a comma-separated piece
 * that *is* a line reference, or that ends in one. `(best 3)`, `(100%)`, `(ms)` and
 * `(200 px)` are content and stay; `(:44,:139)`, `(Button.tsx:166,:305)` and — the
 * case the all-pieces rule let through — `(ms, :91,:335)` are scaffolding and go,
 * because a reader has no `react/src` checkout to open from inside a knob label.
 */

/** One parenthesised group, innermost, no nesting. */
const GROUP = /\(([^()]*)\)/g;

/** `:44` · `44-56` · `Button.tsx:166` · `Menu:191-192` · `~44` */
const LINE_REF =
  /^(?:(?:[A-Za-z0-9_.-]+\.tsx?:|[A-Za-z][A-Za-z0-9]*:)?\s*:?\d+(?:\s*-\s*\d+)?|~\d+)$/u;

/** A piece that trails off into a line reference: `common/…/gradient.ts:149`. */
const TRAILING_REF = /(?:\.tsx?|[A-Za-z0-9_])[:~]\d+(?:\s*-\s*\d+)?$/u;

/** True when one comma-separated piece is (or ends in) a line reference. */
const isCitationPiece = (piece) => {
  const body = piece.trim();
  return body !== "" && (LINE_REF.test(body) || TRAILING_REF.test(body));
};

/** True when the group carries a citation, beside other words or not. */
const looksLikeLines = (inner) => inner.split(",").some(isCitationPiece);

/** The group's non-citation pieces, re-joined; empty when the group was all refs. */
const keptPieces = (inner) =>
  inner
    .split(",")
    .map((piece) => piece.trim())
    .filter((piece) => piece !== "" && !isCitationPiece(piece))
    .join(", ");

/** True when `text` carries at least one source citation. */
export const hasCitation = (text) =>
  [...String(text).matchAll(GROUP)].some((match) => looksLikeLines(match[1]));

/** `text` with every citation group removed and the dangling punctuation tidied. */
export const stripCitations = (text) => {
  const stripped = String(text).replace(GROUP, (group, inner) => {
    if (!looksLikeLines(inner)) return group;
    const kept = keptPieces(inner);
    return kept === "" ? " " : ` (${kept})`;
  });
  if (stripped === String(text)) return stripped;
  return stripped
    .replace(/\(\s*\)/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    // A removed group can leave its punctuation off by a space: `paint ; a row`.
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/\s+([—–·:,])\s*$/u, "")
    .replace(/\s*[-—–·:,]\s*$/u, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
};
