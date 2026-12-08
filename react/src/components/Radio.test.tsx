import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import Radio from "./Radio";
import RadioGroup from "./RadioGroup";
import { CONTROL_SIZES, INPUT_VARIANTS, TRUE_COLORS } from "../theme/Theme";

const circle = (container: HTMLElement) =>
  container.querySelector("input")!.nextElementSibling!.className;

const dot = (container: HTMLElement) =>
  container.querySelector("input")!.nextElementSibling!.nextElementSibling!
    .className;

describe("Radio", () => {
  describe("the control is drawn, not native", () => {
    it("hides the native rendering so the circle styling applies", () => {
      // The same lesson Checkbox learned: a native radio keeps
      // `appearance: auto` and ignores every border/radius/background layered
      // on it — measured `border-width: 0`, `border-radius: 0` — so only
      // `accent-color` did anything, and dark mode drew the browser's light
      // widget.
      const { container } = render(<Radio label="t" value="a" />);
      const input = container.querySelector("input")!;
      expect(input.type).toBe("radio");
      expect(input.className).toContain("appearance-none");
      expect(input.className).toContain("opacity-0");
      expect(circle(container)).toContain("border-2");
      expect(circle(container)).toContain("rounded-[inherit]");
    });

    it("puts the box and the dot as siblings of the input", () => {
      // `peer-*` compiles to a general-sibling selector, so a dot nested
      // below the sibling level would never match.
      const { container } = render(<Radio label="t" value="a" />);
      const input = container.querySelector("input")!;
      const siblings = [...input.parentElement!.children].filter(
        (node) => node !== input,
      );
      expect(siblings).toHaveLength(2);
      for (const sibling of siblings) {
        expect(sibling.className).toMatch(/peer-(checked|hover|disabled|focus-visible)/);
      }
    });

    it("draws a circle, not a box", () => {
      const { container } = render(<Radio label="t" value="a" />);
      // The wrapper carries the radius; the box inherits it and the dot is a
      // disc in its own right.
      const wrapper = container.querySelector("input")!.parentElement!;
      expect(wrapper.className).toContain("rounded-full");
      expect(dot(container)).toContain("rounded-full");
    });
  });

  describe("tones", () => {
    it("paints every tone, ring and dot together", () => {
      // Same step Checkbox uses: the dot is a filled graphic that carries
      // meaning, so it sits on the -700 light / -400 dark steps, not the
      // mid-tones that fail 3:1 against white.
      for (const color of TRUE_COLORS) {
        const { container, unmount } = render(
          <Radio color={color} label="t" value="a" />,
        );
        expect(circle(container)).toContain(`peer-checked:border-${color}-700`);
        expect(circle(container)).toContain(
          `dark:peer-checked:border-${color}-400`,
        );
        expect(dot(container)).toContain(`peer-checked:bg-${color}-700`);
        expect(dot(container)).toContain(`dark:peer-checked:bg-${color}-400`);
        expect(circle(container)).toContain(`peer-focus-visible:ring-${color}-500`);
        // The hover rim follows the tone too — and it is the guarded form,
        // never the bare `peer-hover:`, which sorts *after* `peer-checked` in
        // the built stylesheet and would lighten a checked ring on crossing.
        expect(circle(container)).toContain(
          `peer-[:not(:checked):not(:disabled):hover]:border-${color}-500`,
        );
        expect(circle(container)).toContain(
          `dark:peer-[:not(:checked):not(:disabled):hover]:border-${color}-400`,
        );
        expect(circle(container)).not.toMatch(/(^| )peer-hover:border-/);
        unmount();
      }
    });

    it("prefers `tone` over the legacy `color`", () => {
      const { container } = render(
        <Radio tone="emerald" color="rose" label="t" value="a" />,
      );
      expect(dot(container)).toContain("peer-checked:bg-emerald-700");
      expect(dot(container)).not.toContain("rose");
    });
  });

  describe("rest wash and state hues", () => {
    it("washes the resting circle on glass and ghost, and only there", () => {
      // Identity enters the fill on the two quiet surfaces, the way
      // `fieldFillFor` lets a glass field asked for rose stay sheer rose;
      // the four opaque/outline variants keep their own rest paint.
      for (const variant of INPUT_VARIANTS) {
        const { container, unmount } = render(
          <Radio variant={variant} tone="emerald" label="t" value="a" />,
        );
        if (variant === "glass") {
          expect(circle(container)).toContain("bg-emerald-100/45");
          expect(circle(container)).toContain("dark:bg-emerald-500/10");
        } else if (variant === "ghost") {
          expect(circle(container)).toContain("bg-emerald-200");
          expect(circle(container)).toContain("dark:bg-emerald-500/15");
        } else {
          expect(circle(container)).not.toContain("bg-emerald");
        }
        unmount();
      }
    });

    it("keeps the wash through error and disabled — it is identity, not state", () => {
      const { container: errored } = render(
        <Radio
          variant="glass"
          tone="emerald"
          validationStatus="error"
          label="t"
          value="a"
        />,
      );
      expect(circle(errored)).toContain("bg-emerald-100/45");
      // The error border still replaces the variant border outright.
      expect(circle(errored)).toContain("border-rose-400");
      const { container: disabled } = render(
        <Radio variant="ghost" tone="emerald" disabled label="t" value="a" />,
      );
      expect(circle(disabled)).toContain("bg-emerald-200");
    });

    it("checks in `activeColor` while the rest surface keeps the tone", () => {
      const { container } = render(
        <Radio
          variant="glass"
          tone="violet"
          activeColor="emerald"
          label="t"
          value="a"
        />,
      );
      // Frost identity rides the tone; the mark rides the active hue —
      // "violet chip, emerald mark".
      expect(circle(container)).toContain("bg-violet-100/45");
      expect(dot(container)).toContain("peer-checked:bg-emerald-500");
      expect(dot(container)).toContain("dark:peer-checked:bg-emerald-400");
      expect(circle(container)).toContain("peer-focus-visible:ring-emerald-500");
      expect(circle(container)).not.toContain("ring-violet");
      expect(circle(container)).not.toContain("bg-violet-700");
    });

    it("hovers the rim in `hoverColor`, independent of the checked hue", () => {
      const { container } = render(
        <Radio
          tone="violet"
          activeColor="emerald"
          hoverColor="amber"
          label="t"
          value="a"
        />,
      );
      expect(circle(container)).toContain("peer-checked:border-emerald-700");
      expect(dot(container)).toContain("peer-checked:bg-emerald-700");
      expect(circle(container)).toContain(
        "peer-[:not(:checked):not(:disabled):hover]:border-amber-500",
      );
      expect(circle(container)).not.toContain("hover]:border-emerald");
      expect(circle(container)).not.toContain("hover]:border-violet");
    });

    it("defaults both state hues to the accent", () => {
      const { container } = render(<Radio tone="emerald" label="t" value="a" />);
      expect(circle(container)).toContain("peer-checked:border-emerald-700");
      expect(circle(container)).toContain(
        "peer-[:not(:checked):not(:disabled):hover]:border-emerald-500",
      );
    });
  });

  describe("size", () => {
    it("renders a real class at every step", () => {
      // The Checkbox lessons, kept: `text-md` and `mt-0.2` are not Tailwind
      // classes — the shared scale must stay classable at every rung.
      for (const size of CONTROL_SIZES) {
        const { container, unmount } = render(
          <Radio size={size} label="t" description="d" value="a" />,
        );
        expect(container.innerHTML).not.toContain("text-md");
        expect(container.innerHTML).not.toContain("mt-0.2");
        unmount();
      }
    });

    it("scales the circle, the dot and the type together", () => {
      const { container: small } = render(
        <Radio size="xs" label="t" value="a" />,
      );
      const { container: large } = render(
        <Radio size="xl" label="t" value="a" />,
      );
      expect(small.innerHTML).toContain("h-3.5 w-3.5 rounded-full");
      expect(small.innerHTML).toContain("h-1.5 w-1.5");
      expect(small.innerHTML).toContain("text-xs");
      expect(large.innerHTML).toContain("h-7 w-7 rounded-full");
      expect(large.innerHTML).toContain("h-3.5 w-3.5");
      expect(large.innerHTML).toContain("text-xl");
    });
  });

  describe("variant", () => {
    it("offers the same surfaces as Input, SearchBar and Checkbox", () => {
      for (const variant of INPUT_VARIANTS) {
        const { container, unmount } = render(
          <Radio variant={variant} label="t" value="a" />,
        );
        expect(circle(container)).not.toBe("");
        unmount();
      }
    });

    it("makes the see-through variants see-through", () => {
      const { container: flat } = render(
        <Radio variant="flat" label="t" value="a" />,
      );
      const { container: glass } = render(
        <Radio variant="glass" label="t" value="a" />,
      );
      expect(circle(flat)).toContain("bg-white");
      expect(circle(glass)).toContain("backdrop-blur");
      // The frost is achromatic only under `neutral` — the default accent
      // washes it, the way a glass field asked for blue stays sheer blue.
      const { container: neutralGlass } = render(
        <Radio variant="glass" tone="neutral" label="t" value="a" />,
      );
      expect(circle(neutralGlass)).toContain("bg-white/45");
      expect(circle(glass)).toContain("bg-blue-100/45");
      const { container: ghost } = render(
        <Radio variant="ghost" label="t" value="a" />,
      );
      const { container: neutralGhost } = render(
        <Radio variant="ghost" tone="neutral" label="t" value="a" />,
      );
      expect(circle(ghost)).toContain("bg-blue-200");
      expect(circle(neutralGhost)).toContain("bg-neutral-200");
    });

    it("carries no radius on the chrome, so the size token keeps control", () => {
      for (const variant of INPUT_VARIANTS) {
        const { container, unmount } = render(
          <Radio variant={variant} size="xs" label="t" value="a" />,
        );
        expect(circle(container)).not.toMatch(/\brounded-(?!\[inherit\])/);
        unmount();
      }
    });

    it("keeps the frost edge in the glass on-state and lets the dot carry the tone", () => {
      // An opaque ring border would hide the blur; the dot is opaque so it
      // survives being seen *through*, on Toggle's glass step (-500 / -400).
      const { container } = render(
        <Radio variant="glass" tone="emerald" label="t" value="a" />,
      );
      expect(circle(container)).toContain("border-white/50");
      expect(circle(container)).not.toContain("peer-checked:border-emerald-700");
      expect(dot(container)).toContain("peer-checked:bg-emerald-500");
      expect(dot(container)).toContain("dark:peer-checked:bg-emerald-400");
    });

    it("lets the error border replace the variant's, not stack on it", () => {
      const { container } = render(
        <Radio variant="glass" validationStatus="error" label="t" value="a" />,
      );
      const classes = circle(container);
      expect(classes).toContain("border-rose-400");
      expect(classes).not.toContain("border-white/50");
    });

    it("drops the tone hover along with the variant border under error", () => {
      // An invalid option hovers rose, not tone — the rim must not tease the
      // hue the message is already telling you is wrong.
      const { container } = render(
        <Radio tone="emerald" validationStatus="error" label="t" value="a" />,
      );
      const classes = circle(container);
      expect(classes).toContain("border-rose-400");
      expect(classes).not.toContain("hover]:border-emerald");
    });
  });

  describe("validation", () => {
    it("marks an error on the input and the circle", () => {
      const { container } = render(
        <Radio
          label="t"
          value="a"
          validationStatus="error"
          validationMessage="Nope"
        />,
      );
      expect(
        container.querySelector("input")!.getAttribute("aria-invalid"),
      ).toBe("true");
      expect(circle(container)).toContain("border-rose-400");
      expect(screen.getByText("Nope")).toBeTruthy();
    });

    it("points `aria-describedby` at both the description and the message", () => {
      const { container } = render(
        <Radio label="t" value="a" description="Help" validationMessage="Nope" />,
      );
      const input = container.querySelector("input")!;
      const ids = input.getAttribute("aria-describedby")!.split(" ");
      expect(ids).toHaveLength(2);
      for (const id of ids) {
        expect(container.querySelector(`[id="${id}"]`)).not.toBeNull();
      }
    });

    it("marks a required label", () => {
      const { container } = render(<Radio label="Choice" value="a" required />);
      expect(container.querySelector("input")!.required).toBe(true);
      expect(container.textContent).toContain("*");
    });
  });

  describe("disabled", () => {
    it("keeps the checked tokens so the dot stays visible", () => {
      // The Checkbox lesson: a `peer-disabled:bg-neutral-100` on the box beat
      // the checked fill on emission order. Border-only disabling keeps the
      // selected state readable; the row's `opacity-60` says "disabled".
      const { container } = render(
        <Radio label="t" value="a" disabled defaultChecked />,
      );
      expect(circle(container)).toContain("peer-disabled:border-neutral-200");
      expect(circle(container)).not.toContain("peer-disabled:bg-");
      expect(dot(container)).toContain("peer-checked:bg-blue-700");
    });
  });

  describe("behaviour", () => {
    it("toggles through the hidden input when standalone", () => {
      const Harness = () => {
        const [checked, setChecked] = useState(false);
        return (
          <Radio
            label="t"
            value="a"
            name="pair"
            checked={checked}
            onChange={(event) => setChecked(event.target.checked)}
          />
        );
      };
      render(<Harness />);
      const input = screen.getByRole("radio") as HTMLInputElement;
      fireEvent.click(input);
      expect(input.checked).toBe(true);
    });

    it("forwards a ref to the real input", () => {
      const ref = vi.fn();
      render(<Radio label="t" value="a" ref={ref} />);
      expect(ref).toHaveBeenCalledWith(expect.any(HTMLInputElement));
    });

    it("associates the label with the input", () => {
      render(<Radio label="Standard delivery" value="standard" />);
      expect(screen.getByLabelText("Standard delivery")).toBeTruthy();
    });
  });

  describe("inside a RadioGroup", () => {
    const Options = ({
      onValueChange,
      value,
    }: {
      onValueChange?: (value: string) => void;
      value?: string;
    }) => (
      <RadioGroup name="ship" aria-label="Ship" defaultValue="a" value={value} onValueChange={onValueChange}>
        <Radio label="One" value="a" />
        <Radio label="Two" value="b" />
        <Radio label="Three" />
      </RadioGroup>
    );

    it("gives every option the group's name — arrow keys follow the name", () => {
      render(
        <RadioGroup name="ship" aria-label="Ship">
          <Radio label="One" value="a" />
          <Radio label="Two" value="b" />
        </RadioGroup>,
      );
      const [a, b] = screen.getAllByRole("radio") as HTMLInputElement[];
      expect(a.name).toBe("ship");
      expect(b.name).toBe("ship");
    });

    it("generates a name when none is given", () => {
      render(
        <RadioGroup label="Ship">
          <Radio label="One" value="a" />
          <Radio label="Two" value="b" />
        </RadioGroup>,
      );
      const [a, b] = screen.getAllByRole("radio") as HTMLInputElement[];
      expect(a.name).not.toBe("");
      expect(a.name).toBe(b.name);
    });

    it("lets the group own the selection", () => {
      const onValueChange = vi.fn();
      render(<Options onValueChange={onValueChange} />);
      const [a, b] = screen.getAllByRole("radio") as HTMLInputElement[];
      expect(a.checked).toBe(true);
      fireEvent.click(b);
      expect(onValueChange).toHaveBeenCalledWith("b");
      expect(b.checked).toBe(true);
      expect(a.checked).toBe(false);
    });

    it("ignores a stray `checked` on an option — the group's value is the truth", () => {
      render(
        <RadioGroup name="ship" aria-label="Ship" value="a">
          <Radio label="One" value="a" />
          <Radio label="Two" value="b" checked />
        </RadioGroup>,
      );
      const [a, b] = screen.getAllByRole("radio") as HTMLInputElement[];
      expect(a.checked).toBe(true);
      expect(b.checked).toBe(false);
    });

    it("ignores a stray `name` on an option — splitting the name splits the group", () => {
      render(
        <RadioGroup name="ship" aria-label="Ship">
          <Radio label="One" value="a" />
          <Radio label="Two" value="b" name="other" />
        </RadioGroup>,
      );
      const [a, b] = screen.getAllByRole("radio") as HTMLInputElement[];
      expect(a.name).toBe("ship");
      expect(b.name).toBe("ship");
    });

    it("never selects an option that has no value", () => {
      const onValueChange = vi.fn();
      render(
        <RadioGroup name="ship" aria-label="Ship" defaultValue="a" onValueChange={onValueChange}>
          <Radio label="One" value="a" />
          <Radio label="Three" />
        </RadioGroup>,
      );
      const [, valueless] = screen.getAllByRole("radio") as HTMLInputElement[];
      fireEvent.click(valueless);
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it("inherits size, variant and tone from the group, with its own prop winning", () => {
      render(
        <RadioGroup name="ship" aria-label="Ship" size="lg" variant="glass" tone="emerald">
          <Radio label="One" value="a" />
          <Radio label="Two" value="b" size="xs" />
        </RadioGroup>,
      );
      const inputs = screen.getAllByRole("radio") as HTMLInputElement[];
      // The wrapper is the input's parent; the box and dot are its siblings.
      const first = inputs[0].parentElement!;
      expect(first.className).toContain("h-6 w-6");
      // Inherited tone lands on the dot; glass makes it the -500 step so it
      // stays legible through the frost.
      const firstDot = inputs[0].nextElementSibling!.nextElementSibling!;
      expect(firstDot.className).toContain("peer-checked:bg-emerald-500");
      // Inherited glass keeps the frost chrome on the ring.
      const firstBox = inputs[0].nextElementSibling!;
      expect(firstBox.className).toContain("backdrop-blur-md");
      // The option's own `size="xs"` beats the group.
      expect(inputs[1].parentElement!.className).toContain("h-3.5 w-3.5");
    });

    it("supplies `activeColor` and `hoverColor` as defaults, the option winning", () => {
      render(
        <RadioGroup
          name="ship"
          aria-label="Ship"
          variant="glass"
          tone="violet"
          activeColor="emerald"
          hoverColor="amber"
        >
          <Radio label="One" value="a" />
          <Radio label="Two" value="b" activeColor="rose" />
        </RadioGroup>,
      );
      const inputs = screen.getAllByRole("radio") as HTMLInputElement[];
      const firstBox = inputs[0].nextElementSibling!;
      const firstDot = inputs[0].nextElementSibling!.nextElementSibling!;
      // Group defaults: checked family emerald — on glass the dot is the
      // mark (opaque -500 step) and the focus ring follows the same hue —
      // rim amber, rest wash violet.
      expect(firstDot.className).toContain("peer-checked:bg-emerald-500");
      expect(firstBox.className).toContain("peer-focus-visible:ring-emerald-500");
      expect(firstBox.className).toContain(
        "peer-[:not(:checked):not(:disabled):hover]:border-amber-500",
      );
      expect(firstBox.className).toContain("bg-violet-100/45");
      // The option's own `activeColor` beats the group's — and only the
      // checked family, the rim still wears the group default. (Glass drops
      // the checked border, so the focus ring proves the hue.)
      const secondBox = inputs[1].nextElementSibling!;
      const secondDot = inputs[1].nextElementSibling!.nextElementSibling!;
      expect(secondDot.className).toContain("peer-checked:bg-rose-500");
      expect(secondBox.className).toContain("peer-focus-visible:ring-rose-500");
      expect(secondBox.className).toContain(
        "peer-[:not(:checked):not(:disabled):hover]:border-amber-500",
      );
    });

    it("disables every option through the group, and each one through itself", () => {
      render(
        <RadioGroup name="ship" aria-label="Ship" disabled>
          <Radio label="One" value="a" />
          <Radio label="Two" value="b" />
        </RadioGroup>,
      );
      for (const input of screen.getAllByRole("radio") as HTMLInputElement[]) {
        expect(input.disabled).toBe(true);
      }
      const { container } = render(
        <RadioGroup name="other" aria-label="Other">
          <Radio label="One" value="a" disabled />
          <Radio label="Two" value="b" />
        </RadioGroup>,
      );
      const rows = container.querySelectorAll("label");
      expect(rows[0].className).toContain("opacity-60");
      expect(rows[1].className).not.toContain("opacity-60");
    });
  });
});
