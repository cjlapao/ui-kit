import { describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import MultiToggle from "./MultiToggle";
import { MULTI_TOGGLE_INDICATORS } from "./MultiToggle";
import {
  CONTROL_SIZES,
  SURFACE_VARIANTS,
  TRUE_COLORS,
  getMultiToggleVariantTokens,
  getSurfaceVariantClasses,
  getTrueColorDotClass,
} from "../theme/Theme";

const OPTIONS = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
  { value: "c", label: "Gamma" },
];

const setup = (props: Record<string, unknown> = {}) => {
  const onChange = vi.fn();
  const utils = render(
    <MultiToggle
      options={OPTIONS}
      value={(props.value as string) ?? "a"}
      onChange={onChange}
      {...props}
    />,
  );
  return { ...utils, onChange };
};

describe("MultiToggle", () => {
  describe("tones", () => {
    it("takes every tone from the generated theme tokens, with no drift", () => {
      // The 21-entry local map had `green` painting *emerald* classes and
      // `red` painting *rose* — so those two tones rendered as their
      // neighbours while every other tone was correct.
      for (const tone of TRUE_COLORS) {
        const { container, unmount } = setup({ tone });
        const tokens = getMultiToggleVariantTokens(tone);
        expect(container.innerHTML).toContain(tokens.activeText.split(" ")[0]);
        unmount();
      }
    });

    it("resolves `green` to green and `red` to red", () => {
      const { container: green, unmount } = setup({ tone: "green" });
      expect(green.innerHTML).toContain("text-green-600");
      expect(green.innerHTML).not.toContain("text-emerald-600");
      unmount();
      const { container: red } = setup({ tone: "red" });
      expect(red.innerHTML).toContain("text-red-600");
      expect(red.innerHTML).not.toContain("text-rose-600");
    });

    it("still accepts `color` as the old name for `tone`", () => {
      const { container } = setup({ color: "fuchsia" });
      expect(container.innerHTML).toContain("fuchsia");
    });

    it("prefers `tone` when both names are given", () => {
      // The family rule: `color` is the deprecated alias, never a second
      // knob. Both set must not blend into an ambiguous third state.
      const { container } = setup({ tone: "green", color: "red" });
      expect(container.innerHTML).toContain("text-green-600");
      expect(container.innerHTML).not.toContain("text-red-600");
    });

    it("keeps `accentColor` as the old name for `accentTone`", () => {
      // The accent is separate from the tone because the *active label* —
      // not the pill's edge — is what it re-colours.
      const { container } = setup({ accentColor: "orange" });
      const active =
        getMultiToggleVariantTokens("orange").activeText.split(" ")[0];
      expect(container.innerHTML).toContain(active);
    });
  });

  describe("option tone", () => {
    // A per-option `tone` queues what a segment does — green Allow, red Deny,
    // amber Ask — and *owns the active state* while selected: pill, active
    // ink and focus ring follow it; the track and hover stay group-toned.
    const TONED = [
      { value: "a", label: "Alpha" },
      { value: "b", label: "Beta", tone: "green" as const },
      { value: "c", label: "Gamma", tone: "red" as const },
    ];

    it("queues each toned option with a dot and nothing for the tone-less ones", () => {
      const { container } = setup({ options: TONED, tone: "blue" });
      const dots = container.querySelectorAll<HTMLElement>(
        "[data-multi-toggle-dot]",
      );
      expect(dots).toHaveLength(2);
      expect(dots[0].getAttribute("data-multi-toggle-dot")).toBe("green");
      expect(dots[1].getAttribute("data-multi-toggle-dot")).toBe("red");
      // The kit's shared dot vocabulary — 500 light / 400 dark, no halo.
      expect(dots[0].className).toContain(getTrueColorDotClass("green"));
    });

    it("renders no dot at all when no option carries a tone", () => {
      // The byte-identical rule: today's callers must see nothing new.
      const { container } = setup();
      expect(
        container.querySelectorAll("[data-multi-toggle-dot]").length,
      ).toBe(0);
    });

    it("seats the dot as the segment's first child, ahead of icon and label", () => {
      setup({ options: TONED, value: "b" });
      const activeRadio = screen.getAllByRole("radio")[1];
      const dot = activeRadio.querySelector<HTMLElement>(
        "[data-multi-toggle-dot]",
      );
      expect(dot).not.toBeNull();
      expect(dot?.parentElement?.firstElementChild).toBe(dot);
    });

    it("suppresses the queue dot with `showToneDot` while the tone owns the active state", () => {
      const { container } = setup({
        tone: "blue",
        value: "b",
        options: [
          { value: "a", label: "Alpha" },
          { value: "b", label: "Beta", tone: "green", showToneDot: false },
          { value: "c", label: "Gamma", tone: "red" },
        ],
      });
      // The dot is the only thing the switch owns: Beta draws no queue dot,
      // Gamma's dot is untouched, and nothing else about the row shifts.
      const radios = screen.getAllByRole("radio");
      expect(radios[1].querySelector("[data-multi-toggle-dot]")).toBeNull();
      expect(radios[2].querySelector("[data-multi-toggle-dot]")).not.toBeNull();
      // The tone itself is fully alive: the selected Beta still lends it to
      // the pill exactly as it would with the dot on.
      const pill = container.querySelector<HTMLElement>(
        ".pointer-events-none > span",
      )!;
      expect(pill.className).toMatch(/border-green-\d{3}/);
      expect(pill.className).not.toMatch(/border-blue-\d{3}/);
    });

    it("makes `showToneDot: false` a no-op next to no tone", () => {
      // An untoned option has no dot to hide — the switch cannot invent one,
      // and it must not disturb the byte-identical untoned render.
      const { container } = setup({
        options: [{ value: "a", label: "Alpha", showToneDot: false }],
      });
      expect(container.querySelectorAll("[data-multi-toggle-dot]").length).toBe(
        0,
      );
    });

    it("paints every indicator mode with the selected option's own tone", () => {
      for (const indicator of MULTI_TOGGLE_INDICATORS) {
        const { container, unmount } = setup({
          indicator,
          tone: "blue",
          value: "b",
          options: TONED,
        });
        const pill = container.querySelector<HTMLElement>(
          ".pointer-events-none > span",
        )!;
        // The tone swaps in for the group tone; the mode keeps its identity.
        expect(pill.className).toMatch(/border-green-\d{3}/);
        expect(pill.className).not.toMatch(/border-blue-\d{3}/);
        // The fill class is where the colour crossfade hangs (CSS contract).
        expect(pill.className).toContain("multi-toggle-indicator-fill");
        unmount();
      }
    });

    it("follows the option tone into the ink and off the track", () => {
      const { container } = setup({
        tone: "blue",
        value: "b",
        options: TONED,
      });
      // Active ink: the option's green, not the group's blue.
      const greenInk = getMultiToggleVariantTokens("green").activeText.split(
        " ",
      )[0];
      expect(container.innerHTML).toContain(greenInk);
      // Track: still the group's surface classes, untouched by the option.
      const group = container.querySelector<HTMLElement>(
        '[role="radiogroup"]',
      )!;
      for (const cls of getSurfaceVariantClasses("subtle", "blue").split(
        " ",
      )) {
        if (cls) expect(group.className).toContain(cls);
      }
      // Hover stays group-toned too.
      const inactive = screen.getAllByRole("radio")[0];
      expect(inactive.className).toContain(
        getMultiToggleVariantTokens("blue").hover.split(" ")[0],
      );
    });

    it("falls back to the group tone for a tone-less selection or value", () => {
      // Selecting the untone `a` keeps the group's violet pill…
      const { container: untone, unmount } = setup({
        tone: "violet",
        value: "a",
        options: TONED,
      });
      const pill = untone.querySelector<HTMLElement>(
        ".pointer-events-none > span",
      )!;
      expect(pill.className).toMatch(/border-violet-\d{3}/);
      unmount();
      // …and so does a value matching nothing.
      const { container: unmatched } = setup({
        tone: "violet",
        value: "zzz",
        options: TONED,
      });
      const orphan = unmatched.querySelector<HTMLElement>(
        ".pointer-events-none > span",
      )!;
      expect(orphan.className).toMatch(/border-violet-\d{3}/);
    });

    it("lets accentTone win the ink while the option keeps the pill", () => {
      // The documented precedence: an explicit accent still re-colours the
      // active label; the option's tone owns everything else.
      const { container } = setup({
        tone: "blue",
        accentTone: "orange",
        value: "b",
        options: TONED,
      });
      const pill = container.querySelector<HTMLElement>(
        ".pointer-events-none > span",
      )!;
      expect(pill.className).toMatch(/border-green-\d{3}/);
      const orangeInk = getMultiToggleVariantTokens("orange").activeText.split(
        " ",
      )[0];
      const greenInk = getMultiToggleVariantTokens("green").activeText.split(
        " ",
      )[0];
      expect(container.innerHTML).toContain(orangeInk);
      expect(container.innerHTML).not.toContain(greenInk);
    });

    it("ignores tone on separators and drops dots for hidden options", () => {
      const { container } = setup({
        options: [
          { value: "s", type: "separator", tone: "red" } as never,
          { value: "a", label: "Alpha", tone: "green" },
          { value: "b", label: "Beta", tone: "red", hidden: true },
          { value: "c", label: "Gamma" },
        ],
        value: "a",
      });
      const dots = container.querySelectorAll<HTMLElement>(
        "[data-multi-toggle-dot]",
      );
      expect(dots).toHaveLength(1);
      expect(dots[0].getAttribute("data-multi-toggle-dot")).toBe("green");
    });

    it("jumps a toned selection back in already wearing its tone", async () => {
      const options = (hidden: boolean) => [
        { value: "a", label: "Alpha" },
        { value: "b", label: "Beta", tone: "green" as const, hidden },
        { value: "c", label: "Gamma" },
      ];
      const { rerender } = setup({ options: options(true), value: "b" });
      expect(
        document
          .querySelector<HTMLElement>(".multi-toggle-indicator")!
          .style.getPropertyValue("--mt-opacity"),
      ).toBe("0");

      rerender(
        <MultiToggle options={options(false)} value="b" onChange={() => {}} />,
      );
      const restored = document.querySelector<HTMLElement>(
        ".multi-toggle-indicator",
      )!;
      // One jump frame — colour included must not fade across the teleport —
      // and it lands wearing the option's tone, not the group's.
      expect(restored.getAttribute("data-mt-jump")).toBe("");
      expect(restored.style.getPropertyValue("--mt-opacity")).toBe("1");
      expect(restored.firstElementChild?.className).toMatch(
        /border-green-\d{3}/,
      );
      await act(async () => {
        await new Promise((resolve) =>
          window.requestAnimationFrame(() =>
            window.requestAnimationFrame(resolve),
          ),
        );
      });
    });

    it("leaves selection and the keyboard untouched by tones", () => {
      // Geometry, roving tabindex and clicks are tone-blind.
      const { onChange } = setup({ options: TONED, value: "a" });
      const radios = screen.getAllByRole("radio");
      expect(radios.map((r) => r.tabIndex)).toEqual([0, -1, -1]);
      fireEvent.click(radios[1]);
      expect(onChange).toHaveBeenCalledWith("b");
      fireEvent.keyDown(radios[0], { key: "End" });
      expect(onChange).toHaveBeenCalledWith("c");
    });
  });

  describe("variants", () => {
    it("takes the Panel surface family, matching Panel at the same tone", () => {
      // The track is a surface, so it belongs to the same family — it used to
      // have a component-local `theme | solid | soft` that described the
      // *indicator* and matched nothing else in the kit.
      expect(SURFACE_VARIANTS).toContain("glass");
      for (const variant of SURFACE_VARIANTS) {
        const { container, unmount } = setup({ variant, tone: "violet" });
        const track = container.querySelector('[role="radiogroup"]')!;
        // Every class Panel would put on this surface is present.
        for (const cls of getSurfaceVariantClasses(variant, "violet").split(
          " ",
        )) {
          if (cls) expect(track.className).toContain(cls);
        }
        unmount();
      }
    });

    it("draws the active segment three ways, independently of the track", () => {
      const { container: solid, unmount } = setup({ indicator: "solid" });
      expect(solid.innerHTML).toContain("bg-white");
      unmount();
      const { container: soft, unmount: u2 } = setup({
        indicator: "soft",
        tone: "violet",
      });
      expect(soft.innerHTML).toContain("bg-violet-100");
      u2();
      const { container: tonal } = setup({
        indicator: "tonal",
        tone: "violet",
      });
      expect(tonal.innerHTML).toContain("bg-violet-500/15");
    });

    it("gives every indicator a tone-following edge", () => {
      // A white pill on a light track with only a soft shadow was nearly
      // invisible — the selection read as "the blue label" rather than as a
      // moved pill. And `border` with no colour behind it resolves to
      // `currentColor`, which painted a near-black rule around a blue pill.
      for (const indicator of MULTI_TOGGLE_INDICATORS) {
        const { container, unmount } = setup({ indicator, tone: "violet" });
        const pill = container.querySelector<HTMLElement>(
          ".pointer-events-none > span",
        )!;
        expect(pill.className).toContain("border");
        // The colour is always spelled out, never left to currentColor.
        expect(pill.className).toMatch(/border-violet-\d{3}/);
        unmount();
      }
    });

    it("never leaves a border width without a colour", () => {
      // The failure mode this guards: `border` present, `border-{tone}-*`
      // absent, so the rule falls back to the inherited text colour.
      for (const indicator of MULTI_TOGGLE_INDICATORS) {
        for (const tone of ["blue", "red", "emerald"] as const) {
          const { container, unmount } = setup({ indicator, tone });
          const pill = container.querySelector<HTMLElement>(
            ".pointer-events-none > span",
          )!;
          const classes = pill.className.split(" ");
          if (classes.includes("border")) {
            expect(classes.some((c) => c.startsWith(`border-${tone}-`))).toBe(
              true,
            );
          }
          unmount();
        }
      }
    });

    it("takes its copy colour from the surface, so glass stays readable", () => {
      // Was a hardcoded `text-neutral-600 dark:text-neutral-300`, which is
      // unreadable on a glass track over a photo.
      const { container } = setup({ variant: "glass" });
      expect(container.innerHTML).toContain("text-neutral-800");
    });
  });

  describe("sizes", () => {
    it("takes every control size", () => {
      for (const size of CONTROL_SIZES) {
        const { unmount } = setup({ size });
        expect(screen.getAllByRole("radio")).toHaveLength(3);
        unmount();
      }
      expect(CONTROL_SIZES).toContain("xs");
      expect(CONTROL_SIZES).toContain("xl");
    });
  });

  describe("a11y", () => {
    it("has exactly one tab stop — the selected segment", () => {
      // Roving tabindex: Tab reaches the group once, arrows move within.
      // Before the key handlers existed this was one stop for a control
      // that could not be changed from the keyboard at all.
      setup();
      const radios = screen.getAllByRole("radio");
      expect(radios.map((r) => r.tabIndex)).toEqual([0, -1, -1]);
    });

    it("announces state once, as a radio", () => {
      // It carried `aria-checked` *and* `aria-pressed` — a radio's state and a
      // toggle button's state, in two vocabularies, on one element.
      setup();
      const radios = screen.getAllByRole("radio");
      expect(radios[0].getAttribute("aria-checked")).toBe("true");
      expect(radios[0].hasAttribute("aria-pressed")).toBe(false);
    });

    it("moves the selection with the arrow keys", () => {
      // The roving tabindex was already there, but no key handler was — so a
      // keyboard user could focus the group and never change the selection.
      const { onChange } = setup({ value: "a" });
      fireEvent.keyDown(screen.getAllByRole("radio")[0], {
        key: "ArrowRight",
      });
      expect(onChange).toHaveBeenCalledWith("b");
    });

    it("wraps at both ends", () => {
      const { onChange } = setup({ value: "a" });
      fireEvent.keyDown(screen.getAllByRole("radio")[0], { key: "ArrowLeft" });
      expect(onChange).toHaveBeenCalledWith("c");
    });

    it("jumps with Home and End", () => {
      const { onChange } = setup({ value: "b" });
      const radios = screen.getAllByRole("radio");
      fireEvent.keyDown(radios[1], { key: "End" });
      expect(onChange).toHaveBeenCalledWith("c");
      fireEvent.keyDown(radios[1], { key: "Home" });
      expect(onChange).toHaveBeenCalledWith("a");
    });

    it("steps over a disabled option", () => {
      const onChange = vi.fn();
      render(
        <MultiToggle
          options={[
            { value: "a", label: "A" },
            { value: "b", label: "B", disabled: true },
            { value: "c", label: "C" },
          ]}
          value="a"
          onChange={onChange}
        />,
      );
      fireEvent.keyDown(screen.getAllByRole("radio")[0], { key: "ArrowRight" });
      expect(onChange).toHaveBeenCalledWith("c");
    });
  });

  describe("auto width", () => {
    it("allows labels to ellipsize when the parent constrains auto width", () => {
      // The track is an inline-flex that shrink-wraps, and `truncate` was
      // always on — so min-content sizing (an ellipsis) won the shrink-wrap
      // and every label collapsed to "We…". No constraint, no truncation.
      const { container } = setup();
      expect(container.innerHTML).toContain("truncate");
      expect(screen.getAllByRole("radio")[0].className).toContain("flex-initial");
    });

    it("truncates under fullWidth, where segments really are constrained", () => {
      const { container } = setup({ fullWidth: true });
      expect(container.innerHTML).toContain("truncate");
    });

    it("honours an explicit truncateOverflow either way", () => {
      const { container, unmount } = setup({ truncateOverflow: false });
      expect(container.innerHTML).not.toContain("truncate");
      unmount();
    });
  });

  describe("native props", () => {
    it("puts an id on the group, not on every option", () => {
      // Spread onto each button, an `id` was duplicated once per option and a
      // caller's `onClick` replaced each option's own handler.
      const { container } = setup({ id: "toggle-1" });
      expect(container.querySelectorAll("#toggle-1")).toHaveLength(1);
      expect(
        container.querySelector('[role="radiogroup"]')!.getAttribute("id"),
      ).toBe("toggle-1");
    });

    it("keeps each option's own click handler", () => {
      const { onChange } = setup();
      fireEvent.click(screen.getAllByRole("radio")[1]);
      expect(onChange).toHaveBeenCalledWith("b");
    });
  });
});

describe("MultiToggle unequal label geometry", () => {
  it("uses the selected button's measured bounds in auto mode", () => {
    const { container, rerender } = setup({ options: [
      { value: "a", label: "One step" },
      { value: "b", label: "Repeat for each item" },
    ] });
    const group = container.querySelector('[role="radiogroup"]')!;
    const buttons = container.querySelectorAll("button");
    Object.defineProperty(group, "clientWidth", { configurable: true, value: 308 });
    Object.defineProperty(buttons[1], "offsetWidth", { configurable: true, value: 200 });
    Object.defineProperty(buttons[1], "offsetLeft", { configurable: true, value: 104 });
    rerender(<MultiToggle options={[
      { value: "a", label: "One step" },
      { value: "b", label: "Repeat for each item" },
    ]} value="b" onChange={() => {}} />);
    const indicator = container.querySelector<HTMLElement>(".multi-toggle-indicator")!;
    expect(indicator.style.getPropertyValue("--mt-width")).toBe("198px");
    expect(indicator.style.getPropertyValue("--mt-offset")).toBe("105px");
    expect(buttons[1].className).toContain("flex-initial");
  });

  it("keeps equal segments in fullWidth mode and exposes spring tuning", () => {
    const { container } = setup({ fullWidth: true, spring: "snappy", springDuration: 450 });
    expect(screen.getAllByRole("radio")[0].className).toContain("flex-1");
    const group = container.querySelector<HTMLElement>('[role="radiogroup"]')!;
    expect(group.style.getPropertyValue("--mt-spring-duration")).toBe("450ms");
    expect(group.style.getPropertyValue("--mt-spring-easing")).toBe("cubic-bezier(0.22, 1.35, 0.36, 1)");
  });
});

describe("MultiToggle overflow tooltips", () => {
  it("shows a tooltip on keyboard focus only while the label overflows", async () => {
    const { container } = setup();
    const label = container.querySelector<HTMLElement>("[data-multi-toggle-label]")!;
    Object.defineProperty(label, "scrollWidth", { configurable: true, value: 240 });
    Object.defineProperty(label, "clientWidth", { configurable: true, value: 80 });
    fireEvent(window, new Event("resize"));
    fireEvent.focus(screen.getAllByRole("radio")[0]);
    // The tip waits the kit's 1s default, so the query has to outlast it.
    expect(await screen.findByRole("tooltip", undefined, { timeout: 1500 })).toHaveTextContent("Alpha");
    Object.defineProperty(label, "clientWidth", { configurable: true, value: 240 });
    fireEvent(window, new Event("resize"));
    expect(screen.queryByRole("tooltip")).toBeNull();
    expect(screen.getAllByRole("radio").map((button) => button.tabIndex)).toEqual([0, -1, -1]);
  });
});

describe("MultiToggle hidden options", () => {
  const HIDEABLE = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta", hidden: true },
    { type: "separator" as const, hidden: true },
    { value: "c", label: "Gamma" },
  ];

  it("takes a hidden option out of the track entirely", () => {
    // Hidden means *absent*: no radio, no rule, no tooltip — the segments
    // simply close ranks, exactly as if the option had never been in the
    // array. A raw index that once counted it would desync the pill.
    const { container } = setup({ options: HIDEABLE });
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(screen.queryByRole("radio", { name: "Beta" })).toBeNull();
    expect(container.querySelectorAll('[role="separator"]')).toHaveLength(0);
  });

  it("withdraws the pill when the selected option is hidden, value intact", () => {
    // The old bail-out left the stale pill frozen over the wrong segment.
    // The value is the caller's business: the group keeps it, the pill hides.
    const { onChange } = setup({ options: HIDEABLE, value: "b" });
    const indicator = document.querySelector<HTMLElement>(
      ".multi-toggle-indicator",
    )!;
    expect(indicator.style.getPropertyValue("--mt-opacity")).toBe("0");
    // Nothing *flipped* here — it mounted withdrawn, so no jump frame.
    expect(indicator.hasAttribute("data-mt-jump")).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    const radios = screen.getAllByRole("radio");
    expect(radios.map((r) => r.getAttribute("aria-checked"))).toEqual([
      "false",
      "false",
    ]);
  });

  it("jumps the pill back in when the selected option is un-hidden", async () => {
    const options = (hidden: boolean) => [
      { value: "a", label: "Alpha" },
      { value: "b", label: "Beta", hidden },
      { value: "c", label: "Gamma" },
    ];
    const { rerender } = setup({ options: options(true), value: "b" });
    const withdrawn = document.querySelector<HTMLElement>(
      ".multi-toggle-indicator",
    )!;
    expect(withdrawn.style.getPropertyValue("--mt-opacity")).toBe("0");

    rerender(
      <MultiToggle options={options(false)} value="b" onChange={() => {}} />,
    );
    const restored = document.querySelector<HTMLElement>(
      ".multi-toggle-indicator",
    )!;
    // The flip renders exactly one jump frame: geometry lands instantly…
    expect(restored.getAttribute("data-mt-jump")).toBe("");
    expect(restored.style.getPropertyValue("--mt-opacity")).toBe("1");
    // …and the spring comes back two frames later for the next selection.
    await act(async () => {
      await new Promise((resolve) =>
        window.requestAnimationFrame(() =>
          window.requestAnimationFrame(resolve),
        ),
      );
    });
    expect(
      document
        .querySelector<HTMLElement>(".multi-toggle-indicator")!
        .hasAttribute("data-mt-jump"),
    ).toBe(false);
  });

  it("positions the fullWidth pill by the visible index, not the raw one", () => {
    // Even-segment maths multiplies an index by the segment width — the raw
    // index (1) would put the pill one segment too far right once the first
    // option is hidden and only two remain rendered.
    const { container } = setup({
      options: [
        { value: "a", label: "Alpha", hidden: true },
        { value: "b", label: "Beta" },
        { value: "c", label: "Gamma" },
      ],
      value: "b",
      fullWidth: true,
    });
    const group = container.querySelector<HTMLElement>('[role="radiogroup"]')!;
    Object.defineProperty(group, "clientWidth", {
      configurable: true,
      value: 308,
    });
    fireEvent(window, new Event("resize"));
    const indicator = container.querySelector<HTMLElement>(
      ".multi-toggle-indicator",
    )!;
    // jsdom ships no stylesheet, so the track's `px-1` computes to 0 padding:
    // inner 308 / 2 rendered segments = 154 wide, inset 1 ⇒ offset 1px. The
    // old raw-index maths would have landed it at 155px — one segment too far
    // right, over the segment that closed the gap.
    expect(indicator.style.getPropertyValue("--mt-offset")).toBe("1px");
    expect(indicator.style.getPropertyValue("--mt-width")).toBe("152px");
  });

  it("steps the arrow keys over hidden options", () => {
    const { onChange } = setup({ options: HIDEABLE, value: "a" });
    fireEvent.keyDown(screen.getAllByRole("radio")[0], { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith("c");
    fireEvent.keyDown(screen.getAllByRole("radio")[0], { key: "End" });
    expect(onChange).toHaveBeenCalledWith("c");
    expect(onChange).not.toHaveBeenCalledWith("b");
  });

  it("keeps hidden labels out of the max-width measuring pass", () => {
    // activeWidthStrategy="max" sizes every segment to the widest label —
    // widest among the *rendered* ones, or a hidden long label would stretch
    // the track around a gap where its segment used to be.
    const { container } = setup({
      options: [
        { value: "a", label: "One", width: 60 },
        { value: "b", label: "A hidden label far too long", hidden: true, width: 60 },
        { value: "c", label: "Three" },
      ],
      value: "a",
      activeWidthStrategy: "max",
    });
    const measuring = container.querySelector<HTMLElement>(
      '[aria-hidden="true"]',
    )!;
    expect(measuring).toBeTruthy();
    expect(measuring.querySelectorAll(":scope > div")).toHaveLength(2);
  });
});

describe("MultiToggle separators, gap and background", () => {
  const SEPARATED = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta" },
    { type: "separator" as const },
    { value: "c", label: "Gamma" },
  ];

  it("draws separators as vertical rules that are not radios", () => {
    const { container } = setup({ options: SEPARATED });
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    const rules = container.querySelectorAll('[role="separator"]');
    expect(rules).toHaveLength(1);
    expect(rules[0].getAttribute("aria-orientation")).toBe("vertical");
    // A rule is decoration between groups — never a selectable box.
    expect(rules[0].textContent).toBe("");
  });

  it("steps the arrow keys over separators", () => {
    const { onChange } = setup({ options: SEPARATED, value: "b" });
    fireEvent.keyDown(screen.getByRole("radio", { name: "Beta" }), {
      key: "ArrowRight",
    });
    expect(onChange).toHaveBeenCalledWith("c");
  });

  it("supports any number of separators between any number of segments", () => {
    const { container, onChange } = setup({
      options: [
        { value: "a", label: "Alpha" },
        { value: "b", label: "Beta" },
        { type: "separator" as const },
        { value: "c", label: "Gamma" },
        { value: "d", label: "Delta" },
        { type: "separator" as const },
        { value: "e", label: "Epsilon" },
      ],
      value: "d",
      gap: 10,
    });
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    expect(container.querySelectorAll('[role="separator"]')).toHaveLength(2);
    // Arrow from Delta steps over the second rule straight into Epsilon.
    fireEvent.keyDown(screen.getByRole("radio", { name: "Delta" }), {
      key: "ArrowRight",
    });
    expect(onChange).toHaveBeenCalledWith("e");
    // Both rules cancel the gap on their own flanks, independently.
    const rules = container.querySelectorAll<HTMLElement>('[role="separator"]');
    for (const rule of rules) {
      expect(rule.style.marginLeft).toBe("-10px");
      expect(rule.style.marginRight).toBe("-10px");
    }
  });

  it("applies the gap to the track and cancels it around separators", () => {
    const { container } = setup({ options: SEPARATED, gap: 12 });
    const group = container.querySelector<HTMLElement>(
      '[role="radiogroup"]',
    )!;
    expect(group.style.columnGap).toBe("12px");
    const rule = container.querySelector<HTMLElement>('[role="separator"]')!;
    // The default padding is the only space around the rule — gap never adds.
    expect(rule.style.paddingLeft).toBe("8px");
    expect(rule.style.paddingRight).toBe("8px");
    expect(rule.style.marginLeft).toBe("-12px");
    expect(rule.style.marginRight).toBe("-12px");
  });

  it("lets the separator's own padding define its space", () => {
    const { container } = setup({ options: SEPARATED, separatorPadding: 14 });
    const rule = container.querySelector<HTMLElement>('[role="separator"]')!;
    expect(rule.style.paddingLeft).toBe("14px");
    expect(rule.style.paddingRight).toBe("14px");
    // No item gap means there is nothing to cancel.
    expect(rule.style.marginLeft).toBe("");
  });

  it("paints no track when background is off, and the surface by default", () => {
    const surface = getSurfaceVariantClasses("subtle", "blue");
    const painted = setup();
    const group = painted.container.querySelector<HTMLElement>(
      '[role="radiogroup"]',
    )!;
    for (const cls of surface.split(" ")) {
      if (cls) expect(group.className).toContain(cls);
    }
    painted.unmount();

    const bare = setup({ background: false });
    const bareGroup = bare.container.querySelector<HTMLElement>(
      '[role="radiogroup"]',
    )!;
    for (const cls of surface.split(" ")) {
      if (cls) expect(bareGroup.className).not.toContain(cls);
    }
  });
});

describe("MultiToggle — mobile format", () => {
  const track = (props: Record<string, unknown> = {}) =>
    render(
      <MultiToggle options={OPTIONS} value="a" onChange={vi.fn()} {...props} />,
    ).container.querySelector('[role="radiogroup"]')!;

  it("raises a stubby track to the thumb row on mobile", () => {
    // The `lg` row is `h-11 text-base`: 44px and 16px, the floor and the
    // readable label. The rung points at it rather than spelling new classes.
    for (const size of ["xs", "sm", "md"] as const) {
      const mobile = track({ size, format: "mobile" }).className;
      expect(mobile).toContain("h-11");
      expect(mobile).toContain("text-base");
      expect(mobile).not.toContain("text-[11px]");
    }
  });

  it("wears the sm row and up on tablet", () => {
    expect(track({ size: "xs", format: "tablet" }).className).toContain("h-8");
    // Above the floor already — tablet has nothing to say about it.
    expect(track({ size: "md", format: "tablet" }).className).toContain("h-9");
  });

  it("raises a row and never pushes one down", () => {
    for (const size of ["lg", "xl"] as const) {
      const pinned = track({ size }).className;
      expect(track({ size, format: "tablet" }).className).toBe(pinned);
      expect(track({ size, format: "mobile" }).className).toBe(pinned);
    }
  });

  it("is byte-identical to the default treatment when asked for desktop", () => {
    const props = { size: "sm" as const, tone: "blue" as const, fullWidth: true };
    const plain = render(
      <MultiToggle options={OPTIONS} value="a" onChange={vi.fn()} {...props} />,
    );
    const explicit = render(
      <MultiToggle
        options={OPTIONS}
        value="a"
        onChange={vi.fn()}
        {...props}
        format="desktop"
      />,
    );
    expect(explicit.container.innerHTML).toBe(plain.container.innerHTML);
    const mobile = render(
      <MultiToggle
        options={OPTIONS}
        value="a"
        onChange={vi.fn()}
        {...props}
        format="mobile"
      />,
    );
    expect(mobile.container.innerHTML).not.toBe(plain.container.innerHTML);
  });

  it("keeps every part of the group at mobile — the ladder sizes, it does not trim", () => {
    const { container } = render(
      <MultiToggle
        options={[
          { value: "a", label: "Alpha", icon: "Shop", tone: "blue" },
          { value: "b", label: "Beta" },
        ]}
        value="a"
        onChange={vi.fn()}
        format="mobile"
      />,
    );
    expect(container.textContent).toContain("Alpha");
    expect(container.textContent).toContain("Beta");
    // The icon, the tone dot and the sliding pill all survive the rung.
    expect(container.querySelectorAll("svg").length).toBeGreaterThan(0);
    expect(container.querySelector(".multi-toggle-indicator")).not.toBeNull();
  });
});
