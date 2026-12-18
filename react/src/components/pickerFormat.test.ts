import { describe, it, expect } from "vitest";
import { COMPONENT_FORMATS } from "../theme";
import { PICKER_FORMATS } from "./Picker";
import { TAG_PICKER_FORMATS } from "./TagPicker";
import { VARIABLE_PICKER_FORMATS } from "./VariablePicker";
import {
  pickPickerRung,
  pickTriggerFloorClass,
  pickerSheetListMaxHeightPx,
} from "./pickerFormat";

// The ladder is the theme's, never a component's (AGENTS.md: no private
// unions). Identity — not equality — is the claim being tested: a component
// that quietly copied the union would still compare equal.
describe("picker format aliases", () => {
  it("are the theme's own array, not copies of it", () => {
    expect(PICKER_FORMATS).toBe(COMPONENT_FORMATS);
    expect(TAG_PICKER_FORMATS).toBe(COMPONENT_FORMATS);
    expect(VARIABLE_PICKER_FORMATS).toBe(COMPONENT_FORMATS);
  });
});

describe("pickPickerRung", () => {
  it("reads an unnamed rung as desktop", () => {
    for (const format of [undefined, "desktop"] as const) {
      const rung = pickPickerRung(format);
      expect(rung.isMobile).toBe(false);
      expect(rung.isTablet).toBe(false);
      expect(rung.sheet).toBeUndefined();
      // Today's literals, verbatim — the desktop render has to stay
      // byte-identical, so the desktop rung asks for what the code already said.
      expect(rung.searchRowClass).toBe("px-3 py-2");
      expect(rung.searchInputClass).toBe("text-sm");
      expect(rung.filterChipClass).toBe("text-[10px]");
      expect(rung.rowClass).toBe("");
      expect(rung.pillCap).toBeUndefined();
      expect(rung.triggerFloor).toBeUndefined();
    }
  });

  it("keeps the desktop card on tablet and only dresses it tighter", () => {
    const rung = pickPickerRung("tablet");
    expect(rung.isTablet).toBe(true);
    expect(rung.sheet).toBeUndefined();
    expect(rung.searchRowClass).toBe("px-3 py-1.5");
    expect(rung.pillCap).toBe(2);
    // Same card, so the same rows and the same search scale.
    expect(rung.rowClass).toBe("");
    expect(rung.searchInputClass).toBe("text-sm");
  });

  it("opens a sheet and asks for thumb sizes on mobile", () => {
    const rung = pickPickerRung("mobile");
    expect(rung.isMobile).toBe(true);
    expect(rung.sheet?.wrapperClass).toContain("inset-x-0");
    expect(rung.sheet?.wrapperClass).toContain("bottom-0");
    expect(rung.sheet?.wrapperClass).toContain("max-h-[72vh]");
    expect(rung.sheet?.wrapperClass).toContain("rounded-t-2xl");
    expect(rung.sheet?.listMaxHeight).toBe("56vh");
    expect(rung.rowClass).toBe("min-h-11");
    // Not a style choice: below 16px iOS zooms the viewport on focus.
    expect(rung.searchInputClass).toBe("text-base");
    expect(rung.filterChipClass).toBe("text-xs");
    expect(rung.pillCap).toBe(1);
  });
});

describe("pickTriggerFloorClass", () => {
  it("lifts only a stubby field, and only on mobile", () => {
    expect(pickTriggerFloorClass("mobile", "md")).toBe("min-h-11");
    expect(pickTriggerFloorClass("mobile", "xs")).toBe("min-h-11");
    // A blanket floor would make an `xl` field *smaller* — the opposite of
    // what a rung is for. Those sizes already clear 44px.
    expect(pickTriggerFloorClass("mobile", "lg")).toBeUndefined();
    expect(pickTriggerFloorClass("mobile", "xl")).toBeUndefined();
    expect(pickTriggerFloorClass("tablet", "md")).toBeUndefined();
    expect(pickTriggerFloorClass("desktop", "md")).toBeUndefined();
    expect(pickTriggerFloorClass(undefined, "md")).toBeUndefined();
  });
});

describe("pickerSheetListMaxHeightPx", () => {
  it("is the px form of the sheet's 56% list share", () => {
    const original = window.innerHeight;
    window.innerHeight = 800;
    expect(pickerSheetListMaxHeightPx()).toBe(448);
    window.innerHeight = 500;
    expect(pickerSheetListMaxHeightPx()).toBe(280);
    window.innerHeight = original;
  });
});
