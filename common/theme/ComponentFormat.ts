// The kit's shared view ladder, defined in the framework-agnostic theme
// source so both kits speak one vocabulary — the same reason
// `surfaceTransparency.ts` lives here: a component's `format` is a theme
// decision spoken in components, not a component-private string union.

/**
 * The kit's component formats — the "views" a component may draw. A
 * component whose design calls for different views speaks these rungs
 * through a `format?: ComponentFormat` prop. The rung names the
 * *treatment*; drawing it is the component's own call:
 *
 * - `desktop` — the roomy, full composition: every part the component
 *   has. The default everywhere.
 * - `tablet` — the same composition, dressed for tighter widths.
 * - `mobile` — the minimal view: only what a thumb-sized header has
 *   room for.
 *
 * The contract a component signs when it adopts a `format` prop: draw
 * the rungs it has actually designed, document per rung what renders and
 * what is dropped or ignored, expose every rung in its playground, and
 * test each rung it draws. A component never invents a rung — a new view
 * shape is a ladder decision, made here.
 */
export const COMPONENT_FORMATS = ["desktop", "tablet", "mobile"] as const;
export type ComponentFormat = (typeof COMPONENT_FORMATS)[number];
