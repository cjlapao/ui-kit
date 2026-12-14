import type { BacklogItemMenuProps } from "@cjlapao/ui-kit";
import type { PlaygroundField, PlaygroundState } from "../../shared/playground/schema";
import { controlSizeOptions, glassOpacityOptions, glassVibrancyOptions, panelCornerOptions, panelPaddingOptions, surfaceVariantOptions, trueColorOptions } from "../../shared/options";

type Option = { label: string; value: string };
const options = (values: string[]): Option[] => values.map(value => ({ label: value, value }));
const auto = (values: readonly Option[]) => [{ label: "Default", value: "auto" }, ...values.filter(value => value.value !== "auto")];
const fields: PlaygroundField[] = [];
const choice = (id: string, label: string, value: string, choices: readonly Option[]) => fields.push({ id: `menu_${id}`, label, group: "itemMenu", kind: "choice", default: value, options: [...choices], control: "select", prop: null, when: state => state.showItemMenu === true });
const toggle = (id: string, label: string, value: boolean) => fields.push({ id: `menu_${id}`, label, group: "itemMenu", kind: "toggle", default: value, prop: null, when: state => state.showItemMenu === true });
choice("size", "Item size", "xs", controlSizeOptions);
choice("padding", "Menu padding", "xs", panelPaddingOptions);
choice("itemPadding", "Item padding", "xs", panelPaddingOptions);
choice("placement", "Placement", "bottom", options(["top", "bottom", "left", "right"]));
choice("align", "Alignment", "end", options(["start", "end", "grow"]));
choice("variant", "Variant", "auto", auto(surfaceVariantOptions));
choice("tone", "Menu tone", "auto", auto([{ label: "None", value: "none" }, ...trueColorOptions]));
choice("corner", "Menu corner", "auto", auto(panelCornerOptions));
choice("itemTone", "Item tone", "auto", auto([{ label: "None", value: "none" }, ...trueColorOptions]));
choice("itemCorner", "Item corner", "auto", auto(panelCornerOptions));
choice("transparency", "Transparency", "auto", options(["auto", "none", "low", "medium", "high"]));
choice("glassOpacity", "Glass opacity", "auto", auto(glassOpacityOptions));
choice("vibrancy", "Glass vibrancy", "auto", auto(glassVibrancyOptions));
choice("submenuMode", "Submenu mode", "tiered", options(["tiered", "inline"]));
toggle("closeOnSelect", "Close on selection", true);
toggle("washSelected", "Tint selected radio items", false);
toggle("raisedSurface", "Raised surface", false);
export const backlogItemMenuFields = fields;
export function backlogItemMenuProps(state: PlaygroundState): BacklogItemMenuProps {
  const props: Record<string, unknown> = {};
  for (const field of fields) {
    const value = state[field.id];
    if (value !== undefined && value !== field.default) props[field.id.slice(5)] = value;
  }
  return props as BacklogItemMenuProps;
}
