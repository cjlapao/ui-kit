/** A popup width relative to its trigger, for example "120%". */
export type DropdownWidth = `${number}%`;

/** Invalid or non-positive values fall back to the trigger width. */
export function dropdownWidthRatio(value?: DropdownWidth): number {
  if (!value || !/^\d+(?:\.\d+)?%$/.test(value)) return 1;
  const ratio = Number.parseFloat(value) / 100;
  return Number.isFinite(ratio) && ratio > 0 ? ratio : 1;
}
