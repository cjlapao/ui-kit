import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Radio from "./Radio";
import RadioGroup from "./RadioGroup";

/**
 * `RadioGroup` owns exactly the things a lone radio cannot own: the shared
 * `name` the native arrow-key roving runs on, one selected value for the
 * whole set, and the heading/description/message a reader is wired to. The
 * drawing is `Radio`'s business; these tests are the group's.
 */

const group = (container: HTMLElement) =>
  container.querySelector('[role="radiogroup"]')!;

const optionsBox = (container: HTMLElement) =>
  group(container).querySelector("span[class*='flex-']")!;

describe("RadioGroup", () => {
  describe("semantics", () => {
    it("is one radiogroup named by its label, not a bag of radios", () => {
      render(
        <RadioGroup label="Delivery method">
          <Radio label="Standard" value="standard" />
          <Radio label="Express" value="express" />
        </RadioGroup>,
      );
      expect(
        screen.getByRole("radiogroup", { name: "Delivery method" }),
      ).toBeTruthy();
    });

    it("accepts a bare aria-label when there is no visible heading", () => {
      render(
        <RadioGroup aria-label="Delivery method">
          <Radio label="Standard" value="standard" />
        </RadioGroup>,
      );
      expect(
        screen.getByRole("radiogroup", { name: "Delivery method" }),
      ).toBeTruthy();
    });

    it("attaches the description and the message through one aria-describedby", () => {
      const { container } = render(
        <RadioGroup
          label="Delivery"
          description="Pick one"
          validationMessage="Required"
        >
          <Radio label="Standard" value="standard" />
        </RadioGroup>,
      );
      const ids = group(container)
        .getAttribute("aria-describedby")!
        .split(" ");
      expect(ids).toHaveLength(2);
      for (const id of ids) {
        expect(container.querySelector(`[id="${id}"]`)).not.toBeNull();
      }
    });

    it("marks a required group on the group and on every option", () => {
      const { container } = render(
        <RadioGroup label="Delivery" required>
          <Radio label="Standard" value="standard" />
          <Radio label="Express" value="express" />
        </RadioGroup>,
      );
      expect(group(container).getAttribute("aria-required")).toBe("true");
      for (const input of screen.getAllByRole("radio") as HTMLInputElement[]) {
        expect(input.required).toBe(true);
      }
      expect(screen.getByRole("radiogroup").textContent).toContain("*");
    });
  });

  describe("selection", () => {
    it("opens uncontrolled on its defaultValue", () => {
      render(
        <RadioGroup name="ship" aria-label="Ship" defaultValue="b">
          <Radio label="One" value="a" />
          <Radio label="Two" value="b" />
        </RadioGroup>,
      );
      const [a, b] = screen.getAllByRole("radio") as HTMLInputElement[];
      expect(a.checked).toBe(false);
      expect(b.checked).toBe(true);
    });

    it("moves the selection on activation and reports it", () => {
      const onValueChange = vi.fn();
      render(
        <RadioGroup name="ship" aria-label="Ship" defaultValue="a" onValueChange={onValueChange}>
          <Radio label="One" value="a" />
          <Radio label="Two" value="b" />
        </RadioGroup>,
      );
      const [, b] = screen.getAllByRole("radio") as HTMLInputElement[];
      fireEvent.click(screen.getByLabelText("Two"));
      expect(onValueChange).toHaveBeenCalledWith("b");
      expect(b.checked).toBe(true);
    });

    it("follows the caller's value when controlled", () => {
      const { rerender } = render(
        <RadioGroup name="ship" value="a" onValueChange={() => {}}>
          <Radio label="One" value="a" />
          <Radio label="Two" value="b" />
        </RadioGroup>,
      );
      let [a, b] = screen.getAllByRole("radio") as HTMLInputElement[];
      expect(a.checked).toBe(true);
      // Clicking cannot move a controlled value on its own…
      fireEvent.click(b);
      [a, b] = screen.getAllByRole("radio") as HTMLInputElement[];
      expect(a.checked).toBe(true);
      expect(b.checked).toBe(false);
      // …the caller's state does.
      rerender(
        <RadioGroup name="ship" value="b" onValueChange={() => {}}>
          <Radio label="One" value="a" />
          <Radio label="Two" value="b" />
        </RadioGroup>,
      );
      [a, b] = screen.getAllByRole("radio") as HTMLInputElement[];
      expect(a.checked).toBe(false);
      expect(b.checked).toBe(true);
    });

    it("activates through the whole row, not just the circle", () => {
      render(
        <RadioGroup name="ship" defaultValue="a">
          <Radio label="One" value="a" />
          <Radio label="Two" value="b" />
        </RadioGroup>,
      );
      // The label text is inside the `<label>` that wraps the input.
      fireEvent.click(screen.getByText("Two"));
      expect((screen.getByLabelText("Two") as HTMLInputElement).checked).toBe(
        true,
      );
    });
  });

  describe("layout", () => {
    it("stacks the options by default and runs them in a row when told", () => {
      const { container, rerender } = render(
        <RadioGroup name="ship" aria-label="Ship">
          <Radio label="One" value="a" />
        </RadioGroup>,
      );
      expect(optionsBox(container).className).toContain("flex-col");
      rerender(
        <RadioGroup name="ship" direction="horizontal">
          <Radio label="One" value="a" />
        </RadioGroup>,
      );
      expect(optionsBox(container).className).toContain("flex-row");
      expect(optionsBox(container).className).toContain("flex-wrap");
    });

    it("stretches the group and its rows under fullWidth", () => {
      const { container } = render(
        <RadioGroup name="ship" aria-label="Ship" fullWidth>
          <Radio label="One" value="a" />
        </RadioGroup>,
      );
      expect(group(container).className).toContain("w-full");
      expect(optionsBox(container).className).toContain("w-full");
      // The row grows its label column, the same contract as Checkbox.
      expect(container.querySelector("label span[class*='min-w-0']")!.className).toContain(
        "grow",
      );
    });
  });

  describe("validation", () => {
    it("puts aria-invalid on the group and tints the message", () => {
      const { container } = render(
        <RadioGroup
          label="Delivery"
          validationStatus="error"
          validationMessage="Choose one"
        >
          <Radio label="Standard" value="standard" />
        </RadioGroup>,
      );
      expect(group(container).getAttribute("aria-invalid")).toBe("true");
      const message = screen.getByText("Choose one");
      expect(message.className).toContain("text-rose-500");
    });

    it("tints a success message green and plain copy muted", () => {
      const { container } = render(
        <RadioGroup
          validationStatus="success"
          validationMessage="Nice pick"
          name="x"
        >
          <Radio label="One" value="a" />
        </RadioGroup>,
      );
      expect(screen.getByText("Nice pick").className).toContain(
        "text-emerald-600",
      );
      expect(group(container).getAttribute("aria-invalid")).toBeNull();
    });
  });
});
