/**
 * Does this anchor belong to a surface that is currently open? `Menu` stamps
 * `data-menu-open` on its trigger, so a tip anchored to that element — or to a
 * wrapper the author put around it, which is exactly what the standalone
 * `Tooltip` does — can tell that the space under it now belongs to a popup.
 * Checked by query rather than by prop so the rule holds for whoever anchored
 * the tip, not only for the callers that remembered to pass `disabled`.
 *
 * Lives here, next to the placement maths, because both kits read the exact
 * same rule: React has had this guard since it was written, Vue never got it,
 * and the divergence is exactly how a floating tip ended up sitting on top of
 * an open menu in one kit and not the other.
 */
export const anchorsOpenSurface = (el: Element | null): boolean =>
  !!el &&
  (!!el.closest("[data-menu-open]") || !!el.querySelector("[data-menu-open]"));
