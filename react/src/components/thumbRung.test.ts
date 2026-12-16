import { describe, it, expect } from "vitest";
import { pickPickerRung } from "./pickerFormat";
import {
  SHEET_GRABBER_CLASS,
  SHEET_GRABBER_ROW_CLASS,
  SHEET_LIST_MAX_HEIGHT,
  SHEET_LIST_MAX_VH,
  SHEET_MAX_HEIGHT,
  SHEET_SCRIM_CLASS,
  SHEET_WRAPPER_CLASS,
  THUMB_FLOOR,
  THUMB_FLOOR_TABLET,
  pickThumbFloor,
  SQUARE_FLOOR,
  SQUARE_FLOOR_TABLET,
  pickSquareFloor,
} from "./thumbRung";

// The rung values are Tailwind class strings, so a typo here does not throw —
// it renders nothing and every test still passes. That is why the floor values
// themselves are pinned below, in the units the stylesheet can actually see.
describe("pickThumbFloor", () => {
  it("asks for nothing at desktop — the desktop render is today's render", () => {
    for (const format of [undefined, "desktop"] as const) {
      expect(pickThumbFloor(format)).toBeUndefined();
    }
  });

  it("puts a thumb on the phone floor", () => {
    expect(pickThumbFloor("mobile")).toBe(THUMB_FLOOR);
    expect(THUMB_FLOOR).toBe("min-h-11");
  });

  it("puts a pointer on the tablet floor, one notch under the thumb", () => {
    expect(pickThumbFloor("tablet")).toBe(THUMB_FLOOR_TABLET);
    expect(THUMB_FLOOR_TABLET).toBe("min-h-10");
  });
});

describe("the sheet's geometry has one owner", () => {
  it("keeps the wrapper's cap and the named cap agreeing", () => {
    // Tailwind needs the literal in the class string, so the cap is spelled
    // twice on purpose; this is the assertion that keeps the two spellings from
    // drifting apart, which no compiler can see.
    expect(SHEET_WRAPPER_CLASS).toContain(`max-h-[${SHEET_MAX_HEIGHT}]`);
  });

  it("keeps the list cap and its scalar agreeing", () => {
    expect(SHEET_LIST_MAX_HEIGHT).toBe(`${SHEET_LIST_MAX_VH}vh`);
  });

  it("hands the pickers the same strings it hands every other sheet", () => {
    const sheet = pickPickerRung("mobile").sheet;
    expect(sheet?.wrapperClass).toBe(SHEET_WRAPPER_CLASS);
    expect(sheet?.listMaxHeight).toBe(SHEET_LIST_MAX_HEIGHT);
    expect(pickPickerRung("desktop").sheet).toBeUndefined();
  });

  it("dims with a full-viewport scrim and a grabber that is not a control", () => {
    expect(SHEET_SCRIM_CLASS).toContain("fixed inset-0");
    expect(SHEET_GRABBER_ROW_CLASS).toContain("flex justify-center");
    expect(SHEET_GRABBER_CLASS).toContain("rounded-full");
  });
});

describe("pickSquareFloor", () => {
  // A linear floor on an icon button leaves a 20px-wide target: the thumb lands
  // beside the thing it aimed at, and every test still says it is thumb-sized.
  // Both dimensions carry the floor, which is why this sits next to
  // `pickThumbFloor` instead of being spelled `${floor} min-w-…` at a call site.
  it("asks for nothing at desktop", () => {
    for (const format of [undefined, "desktop"] as const) {
      expect(pickSquareFloor(format)).toBeUndefined();
    }
  });

  it("floors both dimensions of a phone target", () => {
    expect(pickSquareFloor("mobile")).toBe(SQUARE_FLOOR);
    expect(SQUARE_FLOOR).toBe("min-h-11 min-w-11");
  });

  it("floors both dimensions of a tablet target", () => {
    expect(pickSquareFloor("tablet")).toBe(SQUARE_FLOOR_TABLET);
    expect(SQUARE_FLOOR_TABLET).toBe("min-h-10 min-w-10");
  });

  it("agrees with the linear floor about the height it promises", () => {
    // The two helpers must not drift into promising different thumbs.
    expect(pickSquareFloor("mobile")).toContain(pickThumbFloor("mobile"));
    expect(pickSquareFloor("tablet")).toContain(pickThumbFloor("tablet"));
  });
});
