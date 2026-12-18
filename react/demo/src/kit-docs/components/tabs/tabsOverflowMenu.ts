import type { TabsOverflowMenuProps } from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/** One source for the preview and generated snippet; unset leaves kit defaults intact. */
export function overflowMenuOf(state: PlaygroundState): TabsOverflowMenuProps | undefined {
  if (state.overflow !== "menu" || state.orientation === "vertical") return undefined;
  const keys: Array<keyof TabsOverflowMenuProps> = [
    "menuVariant", "menuTone", "menuCorner", "menuPadding", "menuGlassOpacity",
    "menuTransparency", "menuVibrancy", "menuSpecularMode", "menuPlacement", "menuAlign",
    "itemTone", "itemPadding", "itemCorner",
  ];
  const entries: Array<[string, string | number | boolean]> = keys.flatMap(key => {
    const value = state[key];
    return typeof value === "string" && value !== "__default" && value !== "" ? [[key, value]] : [];
  });
  for (const key of ["menuWidth", "menuMaxWidth", "menuMaxHeight"] as const) {
    const value = Number(state[key]);
    if (Number.isFinite(value) && value > 0) entries.push([key, value]);
  }
  if (state.washSelected === true) entries.push(["washSelected", true]);
  const values = Object.fromEntries(entries);
  return Object.keys(values).length ? values as TabsOverflowMenuProps : undefined;
}
