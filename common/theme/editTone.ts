// The edit-mode accent shared by the kit's drag surfaces — SmartGridLayout's
// tiles/ghosts and PanelList's drop ghost. Lives here (not in the components)
// so the two drag engines paint one ghost language; framework-free so the Vue
// kit re-uses it as-is.
import { TRUE_COLORS, type TrueColor } from "./Theme";

/**
 * The edit-mode accent, generated from `TRUE_COLORS`.
 *
 * This replaces a hand-written map of **10 tones out of 21** — pass `teal`,
 * `indigo`, `purple`, `pink`, `red`, `green`, `yellow`, `cyan`, `slate`,
 * `gray`, `zinc` or `stone` and it silently rendered blue. It also carried
 * hardcoded `rgb: "59,130,246"` triplets, a third copy of the palette in a
 * third format; the tint is a plain alpha utility now.
 *
 * The class shapes are declared in `scripts/generate-safelist.mjs`.
 */
export type EditToneTokens = {
  /** Dashed outline around a draggable tile. */
  border: string;
  /** Fill behind a draggable tile. */
  tint: string;
  /** Solid accent for drop indicators and the resize handle. */
  solid: string;
};

const EDIT_TONE_TOKENS: Record<TrueColor, EditToneTokens> = Object.fromEntries(
  TRUE_COLORS.map((c) => [
    c,
    {
      border: `border-${c}-300 dark:border-${c}-700`,
      tint: `bg-${c}-500/10`,
      solid: `bg-${c}-500 dark:bg-${c}-400`,
    },
  ]),
) as Record<TrueColor, EditToneTokens>;

export const getEditToneTokens = (tone: TrueColor): EditToneTokens =>
  EDIT_TONE_TOKENS[tone] ?? EDIT_TONE_TOKENS.blue;
