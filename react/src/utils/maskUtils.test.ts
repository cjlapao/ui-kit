import { describe, expect, it, vi } from "vitest";
import {
  clearBufferRange,
  compileMask,
  emptyBuffer,
  formatMaskValue,
  isMaskComplete,
  maskDefinitionsKey,
  maskPlaceholderAt,
  maskSeekNext,
  maskSeekPrev,
  revalMask,
  shiftBufferLeft,
  shiftBufferRight,
} from "./maskUtils";

const PHONE = "(999) 999-9999";
const PHONE_OPT = "(999) 999-9999? x99999";
const SSN = "999-99-9999";
const SERIAL = "a*-999-a999";

describe("compileMask", () => {
  it("maps the definition characters to their tests", () => {
    const compiled = compileMask("9a*");
    expect(compiled.slots.map((s) => s.test?.source)).toEqual([
      "[0-9]",
      "[A-Za-z]",
      "[A-Za-z0-9]",
    ]);
    expect(compiled.len).toBe(3);
  });

  it("treats everything else as a literal", () => {
    const compiled = compileMask(PHONE);
    expect(compiled.len).toBe(14);
    expect(compiled.slots[0]).toMatchObject({ test: null, literal: "(" });
    expect(compiled.slots[1].test).toBeTruthy();
  });

  it("drops '?' from the buffer and marks the tail optional", () => {
    const compiled = compileMask(PHONE_OPT);
    expect(compiled.len).toBe(21); // 22 pattern chars minus the '?'
    expect(compiled.partialPosition).toBe(14);
    expect(compiled.slots[14].literal).toBe(" ");
    expect(compiled.slots[14].required).toBe(false);
    expect(compiled.slots[13].required).toBe(true);
    expect(compiled.lastRequiredNonMaskPos).toBe(13);
    expect(compiled.defaultBuffer).toBe("(___) ___-____ x_____");
  });

  it("sets firstNonMaskPos / lastRequiredNonMaskPos for a required mask", () => {
    const compiled = compileMask(SSN);
    expect(compiled.firstNonMaskPos).toBe(0);
    expect(compiled.lastRequiredNonMaskPos).toBe(10);
    expect(compiled.partialPosition).toBe(11);
  });

  it("cycles a multi-character slotChar like PrimeVue's getPlaceholder", () => {
    const compiled = compileMask("99999", ".-");
    expect([0, 1, 2, 3, 4].map((i) => maskPlaceholderAt(compiled, i))).toEqual(
      [".", "-", ".", ".", "."],
    );
  });
});

describe("seek", () => {
  it("skips literals forward and backward", () => {
    const compiled = compileMask(PHONE);
    expect(maskSeekNext(compiled, 0)).toBe(1); // '(' is a literal
    expect(maskSeekNext(compiled, 3)).toBe(6); // past ") "
    expect(maskSeekPrev(compiled, 6)).toBe(3);
    expect(maskSeekNext(compiled, 13)).toBe(14); // len — nothing left
  });
});

describe("clearBufferRange / shift", () => {
  it("blanks only slots, never literals", () => {
    const compiled = compileMask(SSN);
    const buffer = emptyBuffer(compiled);
    buffer[0] = "5";
    buffer[1] = "5";
    buffer[2] = "5";
    buffer[4] = "5";
    clearBufferRange(buffer, compiled, 0, 5);
    expect(buffer.slice(0, 5).join("")).toBe("___-_");
    expect(buffer[3]).toBe("-"); // literal survives
  });

  it("shifts remaining input left after a deletion", () => {
    const compiled = compileMask(SSN);
    const buffer = emptyBuffer(compiled);
    for (const [i, c] of [
      [0, "1"],
      [1, "2"],
      [2, "3"],
      [4, "4"],
    ] as const) {
      buffer[i] = c;
    }
    // Delete the leading "1": "234" compacts into the slots left of the '-'.
    shiftBufferLeft(buffer, compiled, 0, 0);
    expect(buffer.slice(0, 5).join("")).toBe("234-_");
  });

  it("shifts right, dropping the character that no longer fits", () => {
    const compiled = compileMask("99");
    const buffer = emptyBuffer(compiled);
    buffer[0] = "1";
    buffer[1] = "2";
    shiftBufferRight(buffer, compiled, 0);
    expect(buffer.join("")).toBe("_1"); // "2" fell off the end
    buffer[0] = "9";
    expect(buffer.join("")).toBe("91");
  });
});

describe("revalMask", () => {
  it("lays raw digits over the literal scaffold", () => {
    const compiled = compileMask(PHONE);
    const r = revalMask(compiled, "5551234567");
    expect(r.buffer.join("")).toBe("(555) 123-4567");
    expect(r.rawValue).toBe("5551234567");
    expect(r.incomplete).toBe(false);
    expect(r.modelValue).toBe("(555) 123-4567");
  });

  it("re-lays-out an already formatted value identically", () => {
    const compiled = compileMask(PHONE);
    const r = revalMask(compiled, "(555) 123-4567");
    expect(r.modelValue).toBe("(555) 123-4567");
    expect(r.rawValue).toBe("5551234567");
  });

  it("drops characters that no slot accepts", () => {
    const compiled = compileMask(SSN);
    const r = revalMask(compiled, "ab5c5d5-12-34", { allowPartial: true });
    expect(r.rawValue).toBe("5551234");
    expect(r.buffer.slice(0, 8).join("")).toBe("555-12-3");
  });

  it("clears an incomplete value on commit when autoClear is on", () => {
    const compiled = compileMask(SSN);
    const r = revalMask(compiled, "55", { autoClear: true });
    expect(r.incomplete).toBe(true);
    expect(r.modelValue).toBe("");
  });

  it("keeps the padded partial visible when autoClear is off", () => {
    const compiled = compileMask(SSN);
    const r = revalMask(compiled, "55", { autoClear: false });
    expect(r.modelValue).toBe("55_-__-____");
  });

  it("trims trailing placeholders on a completed value", () => {
    const compiled = compileMask(PHONE_OPT);
    const r = revalMask(compiled, "(555) 123-4567");
    expect(r.incomplete).toBe(false);
    expect(r.modelValue).toBe("(555) 123-4567"); // no " x_____"
  });

  it("fills the optional tail past the boundary", () => {
    const compiled = compileMask(PHONE_OPT);
    const r = revalMask(compiled, "(555) 123-4567 x12345");
    expect(r.modelValue).toBe("(555) 123-4567 x12345");
    expect(r.rawValue).toBe("555123456712345");
  });

  it("allowPartial keeps the padded buffer as the model", () => {
    const compiled = compileMask(SSN);
    const r = revalMask(compiled, "55", { allowPartial: true });
    expect(r.modelValue).toBe("55_-__-____");
    expect(r.incomplete).toBe(true);
  });

  it("an empty value yields the empty buffer, never the padded one", () => {
    const compiled = compileMask(SSN);
    const r = revalMask(compiled, "");
    expect(r.modelValue).toBe("");
    expect(r.buffer.join("")).toBe(
      compileMask(SSN).defaultBuffer as string,
    );
  });
});

describe("unmask / complete", () => {
  it("unmaskValue drops placeholders and literals", () => {
    const compiled = compileMask(SERIAL);
    const r = revalMask(compiled, "Z9-123-a999", { allowPartial: true });
    expect(r.rawValue).toBe("Z9123a999");
  });

  it("isMaskComplete only looks at required slots", () => {
    const compiled = compileMask(PHONE_OPT);
    const filled = revalMask(compiled, "(555) 123-4567", {
      allowPartial: true,
    }).buffer;
    expect(isMaskComplete(filled, compiled)).toBe(true);
    const partial = revalMask(compiled, "555", { allowPartial: true }).buffer;
    expect(isMaskComplete(partial, compiled)).toBe(false);
  });
});

describe("formatMaskValue", () => {
  it("formats a raw value for display", () => {
    expect(formatMaskValue(compileMask(PHONE), "5551234567")).toBe(
      "(555) 123-4567",
    );
  });

  it("returns the padded buffer for an incomplete raw value", () => {
    expect(formatMaskValue(compileMask(SSN), "123")).toBe("123-__-____");
  });
});

describe("compile options — definitions and caseSensitive", () => {
  const HEX = { h: "[0-9a-fA-F]" };

  it("turns a definition character into a slot that lays out entry", () => {
    expect(compileMask("#hhhhhh").slots[1]).toMatchObject({ test: null, literal: "h" });

    const compiled = compileMask("#hhhhhh", "_", { definitions: HEX });
    expect(compiled.slots[0]).toMatchObject({ test: null, literal: "#" });
    expect(compiled.slots[1].test?.source).toBe("[0-9a-fA-F]");
    expect(compiled.len).toBe(7);

    const r = revalMask(compiled, "#ff00ag", { allowPartial: true });
    expect(r.rawValue).toBe("ff00a");
    expect(r.buffer.join("")).toBe("#ff00a_");
  });

  it("keeps letters exact only when caseSensitive says so", () => {
    const loose = compileMask("aA");
    expect(loose.slots[0].test?.source).toBe("[A-Za-z]");
    expect(loose.slots[1]).toMatchObject({ test: null, literal: "A" });

    const exact = compileMask("aA", "_", { caseSensitive: true });
    expect(exact.slots[0].test?.source).toBe("[a-z]");
    expect(exact.slots[1].test?.source).toBe("[A-Z]");

    expect(revalMask(exact, "aZ", { allowPartial: true }).rawValue).toBe("aZ");
    expect(revalMask(exact, "az", { allowPartial: true }).rawValue).toBe("a");
  });

  it("lets definitions have the last word over the defaults", () => {
    const compiled = compileMask("a9", "_", { definitions: { a: "[A-Z]" } });
    expect(compiled.slots[0].test?.source).toBe("[A-Z]");
    // checkVal walks forward: 'z' fails the slot and '9' is consumed chasing
    // the same uppercase letter, so the entry is refused as a whole.
    expect(revalMask(compiled, "z9", { allowPartial: true }).rawValue).toBe("");
    expect(revalMask(compiled, "Z9").rawValue).toBe("Z9");
  });

  it("drops an unusable source with a warning and keeps the character as it was", () => {
    const warns = vi.spyOn(console, "warn").mockImplementation(() => {});
    const compiled = compileMask("9h", "_", { definitions: { "9": "(", h: "[" } });
    expect(warns).toHaveBeenCalled();
    expect(compiled.slots[0].test?.source).toBe("[0-9]");
    expect(compiled.slots[1]).toMatchObject({ test: null, literal: "h" });
    warns.mockRestore();
  });

  it("keys a dictionary by content, not object identity", () => {
    expect(maskDefinitionsKey({ h: "[0-9]", a: "[a-z]" }, true)).toBe(
      maskDefinitionsKey({ a: "[a-z]", h: "[0-9]" }, true),
    );
    expect(maskDefinitionsKey(undefined, true)).not.toBe(
      maskDefinitionsKey(undefined, false),
    );
  });
});
