import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import InputMask, { type InputMaskProps } from "./InputMask";

const PHONE = "(999) 999-9999";
const SSN = "999-99-9999";
const PHONE_OPT = "(999) 999-9999? x99999";

const setup = (props: Partial<InputMaskProps> = {}) => {
  const onChange = vi.fn();
  const onValueChange = vi.fn();
  const onComplete = vi.fn();
  const utils = render(
    <InputMask mask={PHONE} onChange={onChange} onValueChange={onValueChange} onComplete={onComplete} {...props} />,
  );
  const el = screen.getByRole("textbox") as HTMLInputElement;
  return { ...utils, el, onChange, onValueChange, onComplete };
};

/** One printable keystroke, optionally after parking the caret. */
const press = (el: HTMLInputElement, char: string, at?: number) => {
  if (at !== undefined) el.setSelectionRange(at, at);
  fireEvent.keyPress(el, { key: char, charCode: char.charCodeAt(0) });
};

const pressKeys = (el: HTMLInputElement, text: string, at = 0) => {
  text.split("").forEach((c, i) => press(el, c, i === 0 ? at : undefined));
};

/** Last call's first argument — ts target lacks Array.prototype.at. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const lastCall = (mock: { mock: { calls: any[][] } }): any =>
  mock.mock.calls[mock.mock.calls.length - 1]?.[0];

const backspace = (el: HTMLInputElement, at?: number) => {
  if (at !== undefined) el.setSelectionRange(at, at);
  fireEvent.keyDown(el, { key: "Backspace" });
};

describe("InputMask", () => {
  describe("rendering", () => {
    it("renders a plain text input that starts empty", () => {
      const { el } = setup();
      expect(el).toHaveAttribute("type", "text");
      expect(el.value).toBe("");
    });

    it("seeds an empty entry with slotChar placeholders only while editing", () => {
      const { el } = setup({ slotChar: "." });
      fireEvent.focus(el);
      press(el, "5");
      expect(el.value).toBe("(5__) ___-____".replace(/_/g, "."));
    });
  });

  describe("typing", () => {
    it("fills slots and auto-skips literals", () => {
      const { el } = setup();
      pressKeys(el, "5551234567");
      expect(el.value).toBe("(555) 123-4567");
    });

    it("rejects characters a slot does not accept", () => {
      const { el, onChange } = setup();
      pressKeys(el, "abc");
      expect(el.value).toBe("");
      expect(onChange).not.toHaveBeenCalled();
    });

    it("accepts letters where the pattern says a", () => {
      const { el } = setup({ mask: "a*-999" });
      pressKeys(el, "z9-123"); // the literal '-' is auto-filled, skipped by typing
      expect(el.value).toBe("z9-123");
    });

    it("inserts into the middle, shifting what is there right", () => {
      const { el } = setup({ defaultValue: "5551234567" });
      press(el, "1", 0);
      expect(el.value).toBe("(155) 512-3456"); // last digit pushed off the end
    });

    it("replaces the selection before inserting", () => {
      const { el } = setup({ defaultValue: "5551234567" });
      el.setSelectionRange(1, 4);
      fireEvent.keyPress(el, { key: "1", charCode: 49 });
      expect(el.value).toBe("(112) 345-67__");
    });

    it("fires onComplete exactly when the last required slot fills", () => {
      const { el, onComplete } = setup();
      pressKeys(el, "555123456");
      expect(onComplete).not.toHaveBeenCalled();
      press(el, "7");
      expect(onComplete).toHaveBeenCalledTimes(1);
      expect(onComplete).toHaveBeenCalledWith({
        value: "(555) 123-4567",
        rawValue: "5551234567",
      });
    });

    it("consumes every keystroke it handles", () => {
      const { el } = setup();
      const event = fireEvent.keyPress(el, { key: "x", charCode: 120 });
      expect(event).toBe(false); // preventDefault called
    });

    it("lets Tab and shortcuts through", () => {
      const { el } = setup();
      expect(fireEvent.keyPress(el, { key: "Tab" })).toBe(true);
      expect(fireEvent.keyPress(el, { key: "a", ctrlKey: true })).toBe(true);
    });
  });

  describe("deleting", () => {
    it("Backspace clears the previous slot and compacts what follows", () => {
      const { el } = setup({ defaultValue: "5551234567" });
      backspace(el, 2);
      expect(el.value).toBe("(551) 234-567_");
    });

    it("Backspace with a selection clears and compacts the range", () => {
      const { el } = setup({ defaultValue: "5551234567" });
      el.setSelectionRange(1, 4);
      fireEvent.keyDown(el, { key: "Backspace" });
      // "1234567" compacts left into the slots.
      expect(el.value).toBe("(123) 456-7___");
    });

    it("Backspace at the start is a no-op", () => {
      const { el } = setup({ defaultValue: "5551234567" });
      backspace(el, 0);
      expect(el.value).toBe("(555) 123-4567");
    });

    it("Delete clears the next slot and compacts", () => {
      const { el } = setup({ defaultValue: "5551234567" });
      el.setSelectionRange(1, 1);
      fireEvent.keyDown(el, { key: "Delete" });
      expect(el.value).toBe("(551) 234-567_");
    });
  });

  describe("paste and autofill", () => {
    it("re-lays-out pasted digits through the same placement as typing", () => {
      const { el } = setup();
      fireEvent.change(el, { target: { value: "5551234567" } });
      expect(el.value).toBe("(555) 123-4567");
    });

    it("drops characters that no slot accepts", () => {
      const { el } = setup({ mask: SSN });
      fireEvent.change(el, { target: { value: "ab5c5d5-12-34" } });
      expect(el.value).toBe("555-12-34__");
    });

    it("ignores composition updates mid-IME", () => {
      const { el, onChange } = setup();
      fireEvent.change(el, { target: { value: "55" } });
      const before = onChange.mock.calls.length;
      const event = new Event("input", { bubbles: true }) as InputEvent;
      Object.defineProperty(event, "isComposing", { value: true });
      el.value = "5551";
      el.dispatchEvent(event);
      expect(onChange.mock.calls.length).toBe(before);
    });
  });

  describe("blur commit", () => {
    it("clears an incomplete entry by default (autoClear)", () => {
      const { el, onChange } = setup();
      pressKeys(el, "55");
      fireEvent.blur(el);
      expect(el.value).toBe("");
      const last = lastCall(onChange);
      expect(last).toEqual({ type: "change", target: { value: "" }, nativeEvent: expect.anything() });
    });

    it("keeps a half-typed value visible when autoClear is off", () => {
      const { el } = setup({ autoClear: false });
      pressKeys(el, "55");
      fireEvent.blur(el);
      expect(el.value).toBe("(55_) ___-____");
    });

    it("trims an optional-tail entry to the last filled slot on blur", () => {
      const { el } = setup({ mask: PHONE_OPT, defaultValue: "5551234567" });
      fireEvent.focus(el);
      fireEvent.blur(el);
      expect(el.value).toBe("(555) 123-4567");
    });

    it("emits the empty string, never the placeholder skeleton", () => {
      const { el, onChange } = setup({ autoClear: false });
      fireEvent.focus(el);
      fireEvent.blur(el);
      // Only the focus-time emission (if any) may exist — and it must be ""
      onChange.mock.calls.forEach(([event]) => {
        expect(event.target.value).not.toContain("__");
      });
    });
  });

  describe("Escape", () => {
    it("reverts to the value held when focus arrived", () => {
      const { el } = setup({ defaultValue: "5551234567" });
      fireEvent.focus(el);
      press(el, "1", 0);
      expect(el.value).toBe("(155) 512-3456");
      fireEvent.keyDown(el, { key: "Escape" });
      expect(el.value).toBe("(555) 123-4567");
    });
  });

  describe("Enter", () => {
    it("blurs the field to commit", () => {
      const onBlur = vi.fn();
      const { el } = setup({ onBlur });
      el.focus();
      fireEvent.keyDown(el, { key: "Enter" });
      expect(onBlur).toHaveBeenCalledTimes(1);
    });
  });

  describe("value contracts", () => {
    it("onChange carries the masked model value", () => {
      const { el, onChange } = setup();
      pressKeys(el, "5551234567");
      expect(lastCall(onChange).target.value).toBe("(555) 123-4567");
    });

    it("unmask makes the model carry the raw entry", () => {
      const { el, onChange } = setup({ unmask: true });
      pressKeys(el, "5551234567");
      expect(el.value).toBe("(555) 123-4567"); // display still masked
      expect(lastCall(onChange).target.value).toBe("5551234567");
    });

    it("onValueChange reports both forms regardless of unmask", () => {
      const { el, onValueChange } = setup({ unmask: true });
      pressKeys(el, "5551234567");
      expect(lastCall(onValueChange)).toEqual({
        value: "5551234567",
        rawValue: "5551234567",
      });
    });

    it("seeds from defaultValue masked or raw alike", () => {
      const a = setup({ defaultValue: "(555) 123-4567" });
      expect(a.el.value).toBe("(555) 123-4567");
      a.unmount();
      const b = setup({ defaultValue: "5551234567" });
      expect(b.el.value).toBe("(555) 123-4567");
    });

    it("re-lays-out when a controlled value changes", () => {
      const { el, rerender } = setup({ value: "5551234567" });
      expect(el.value).toBe("(555) 123-4567");
      rerender(
        <InputMask
          mask={PHONE}
          value="9998887777"
          onChange={vi.fn()}
          onValueChange={vi.fn()}
          onComplete={vi.fn()}
        />,
      );
      expect(el.value).toBe("(999) 888-7777");
    });

    it('emits the empty string when the entry empties out', () => {
      const { el, onChange } = setup({ defaultValue: "5551234567" });
      el.setSelectionRange(0, 14);
      fireEvent.keyDown(el, { key: "Backspace" });
      expect(el.value).toBe("(___) ___-____"); // still editing: padded view
      const last = lastCall(onChange);
      expect(last.target.value).toBe("");
    });
  });

  describe("optional tails", () => {
    it("completes on the required part alone", () => {
      const { el, onComplete } = setup({ mask: PHONE_OPT });
      pressKeys(el, "5551234567");
      expect(onComplete).toHaveBeenCalledTimes(1);
    });

    it("keeps accepting the optional extension", () => {
      const { el } = setup({ mask: PHONE_OPT });
      pressKeys(el, "555123456712345");
      expect(el.value).toBe("(555) 123-4567 x12345");
    });
  });

  describe("readOnly and disabled", () => {
    it("takes no input while readOnly", () => {
      const { el } = setup({ readOnly: true, defaultValue: "5551234567" });
      press(el, "1", 0);
      expect(el.value).toBe("(555) 123-4567");
    });

    it("takes no input while disabled", () => {
      const { el } = setup({ disabled: true });
      press(el, "5", 0);
      expect(el.value).toBe("");
    });
  });

  describe("pattern changes", () => {
    it("re-lays-out the current entry when the mask changes", () => {
      const { el, rerender } = setup({ mask: SSN, defaultValue: "5551234567" });
      expect(el.value).toBe("555-12-3456"); // SSN holds nine, the tenth is gone
      rerender(
        <InputMask
          mask={PHONE}
          defaultValue="5551234567"
          onChange={vi.fn()}
          onValueChange={vi.fn()}
          onComplete={vi.fn()}
        />,
      );
      // The entry travels through the model, so the lost tenth stays lost.
      expect(el.value).toBe("(555) 123-456_");
    });
  });

  describe("definitions and caseSensitive", () => {
    it("types a hex colour through a definition slot, both cases, nothing else", () => {
      const { el } = setup({ mask: "#hhhhhh", definitions: { h: "[0-9a-fA-F]" } });
      pressKeys(el, "ff00AA");
      expect(el.value).toBe("#ff00AA");
      press(el, "g");
      expect(el.value).toBe("#ff00AA");
    });

    it("the same mask without the dictionary keeps h a literal", () => {
      const { el } = setup({ mask: "hh9" });
      pressKeys(el, "ab9");
      // 'h' is literal: auto-filled, and nothing types into it.
      expect(el.value).toBe("hh9");
    });

    it("caseSensitive makes a refuse uppercase", () => {
      const { el } = setup({ mask: "a9", caseSensitive: true });
      press(el, "Z");
      expect(el.value).toBe("");
      press(el, "z");
      expect(el.value).toBe("z_");
      press(el, "9");
      expect(el.value).toBe("z9");
    });

    it("caseSensitive makes A refuse lowercase", () => {
      const { el, onComplete } = setup({ mask: "A9", caseSensitive: true });
      pressKeys(el, "z9");
      expect(el.value).toBe("");
      pressKeys(el, "Z9");
      expect(el.value).toBe("Z9");
      expect(onComplete).toHaveBeenCalled();
    });

    it("a fresh dictionary object is identity, changed content re-keys", () => {
      const { el, rerender } = setup({ mask: "#hhhhhh", definitions: { h: "[0-9a-fA-F]" } });
      pressKeys(el, "ff00aa");
      // Same content, new object literal: the field is untouched.
      rerender(<InputMask mask="#hhhhhh" definitions={{ h: "[0-9a-fA-F]" }} />);
      expect(el.value).toBe("#ff00aa");
      // Different content: the field re-keys and the letters no longer fit.
      rerender(<InputMask mask="#hhhhhh" definitions={{ h: "[0-9]" }} />);
      expect(el.value).not.toBe("#ff00aa");
    });
  });
});
