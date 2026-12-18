import { SURFACE_TO_BUTTON_VARIANT, type SurfaceVariant, type ToggleVariant } from "../theme/Theme";

/** Map the surface treatment to the closest toggle treatment. */
export function collapsibleToggleVariant(variant: SurfaceVariant): ToggleVariant {
  const mapped = SURFACE_TO_BUTTON_VARIANT[variant];
  return mapped === "link" || mapped === "clear" || mapped === "icon" ? "ghost" : mapped;
}
