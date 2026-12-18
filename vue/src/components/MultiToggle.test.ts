import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";

import MultiToggle from "./MultiToggle.vue";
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

const mountToggle = (props: Record<string, unknown> = {}) =>
  mount(MultiToggle, {
    props: { options: OPTIONS, modelValue: "a", ...props },
    attachTo: document.body,
  });

const radios = (w: ReturnType<typeof mountToggle>) =>
  w.findAll('[role="radio"]');

describe("MultiToggle", () => {
  it("takes every tone from the generated theme tokens, with no drift", () => {
    // The 21-entry local map had `green` painting *emerald* classes and `red`
    // painting *rose* — those two rendered as their neighbours.
    for (const tone of TRUE_COLORS) {
      const w = mountToggle({ tone });
      expect(w.html()).toContain(
        getMultiToggleVariantTokens(tone).activeText.split(" ")[0],
      );
      w.unmount();
    }
  });

  it("resolves `green` to green and `red` to red", () => {
    const green = mountToggle({ tone: "green" });
    expect(green.html()).toContain("text-green-600");
    expect(green.html()).not.toContain("text-emerald-600");
    const red = mountToggle({ tone: "red" });
    expect(red.html()).toContain("text-red-600");
    expect(red.html()).not.toContain("text-rose-600");
  });

  it("still accepts `color` as the old name for `tone`", () => {
    expect(mountToggle({ color: "fuchsia" }).html()).toContain("fuchsia");
  });

  it("takes the Panel surface family, matching Panel at the same tone", () => {
    // The track is a surface, so it belongs to the same family — it used to
    // have a component-local `theme | solid | soft` that described the
    // *indicator* and matched nothing else in the kit.
    for (const variant of SURFACE_VARIANTS) {
      const w = mountToggle({ variant, tone: "violet" });
      for (const cls of getSurfaceVariantClasses(variant, "violet").split(" ")) {
        if (cls) expect(w.element.className).toContain(cls);
      }
      w.unmount();
    }
  });

  it("draws the active segment three ways, independently of the track", () => {
    expect(mountToggle({ indicator: "solid" }).html()).toContain("bg-white");
    expect(mountToggle({ indicator: "soft", tone: "violet" }).html()).toContain(
      "bg-violet-100",
    );
    expect(mountToggle({ indicator: "tonal", tone: "violet" }).html()).toContain(
      "bg-violet-500/15",
    );
  });

  it("gives every indicator a tone-following edge", () => {
    // A white pill on a light track with only a soft shadow was nearly
    // invisible, and `border` with no colour behind it resolves to
    // `currentColor` — a near-black rule around a blue pill.
    for (const indicator of ["solid", "soft", "tonal"] as const) {
      const w = mountToggle({ indicator, tone: "violet" });
      const pill = w.get(".pointer-events-none > span");
      expect(pill.classes().join(" ")).toContain("border");
      expect(pill.classes().join(" ")).toMatch(/border-violet-\d{3}/);
      w.unmount();
    }
  });

  it("takes its copy colour from the surface, so glass stays readable", () => {
    // Was a hardcoded `text-neutral-600 dark:text-neutral-300`.
    expect(mountToggle({ variant: "glass" }).html()).toContain("text-neutral-800");
  });

  it("takes every control size", () => {
    for (const size of CONTROL_SIZES) {
      const w = mountToggle({ size });
      expect(radios(w)).toHaveLength(3);
      w.unmount();
    }
    expect(CONTROL_SIZES).toContain("xs");
    expect(CONTROL_SIZES).toContain("xl");
  });

  it("announces state once, as a radio", () => {
    const w = mountToggle();
    expect(radios(w)[0].attributes("aria-checked")).toBe("true");
    expect(radios(w)[0].attributes("aria-pressed")).toBeUndefined();
  });

  it("moves the selection with the arrow keys", async () => {
    const w = mountToggle({ modelValue: "a" });
    await radios(w)[0].trigger("keydown", { key: "ArrowRight" });
    expect(w.emitted("update:modelValue")?.[0]).toEqual(["b"]);
  });

  it("wraps at both ends, and jumps with Home and End", async () => {
    const w = mountToggle({ modelValue: "a" });
    await radios(w)[0].trigger("keydown", { key: "ArrowLeft" });
    expect(w.emitted("update:modelValue")?.[0]).toEqual(["c"]);

    const w2 = mountToggle({ modelValue: "b" });
    await radios(w2)[1].trigger("keydown", { key: "End" });
    expect(w2.emitted("update:modelValue")?.[0]).toEqual(["c"]);
  });

  it("steps over a disabled option", async () => {
    const w = mountToggle({
      options: [
        { value: "a", label: "A" },
        { value: "b", label: "B", disabled: true },
        { value: "c", label: "C" },
      ],
      modelValue: "a",
    });
    await radios(w)[0].trigger("keydown", { key: "ArrowRight" });
    expect(w.emitted("update:modelValue")?.[0]).toEqual(["c"]);
  });

  it("puts an id on the group, not on every option", () => {
    // Bound to each button, an `id` was duplicated once per option.
    const w = mountToggle({ id: "toggle-1" });
    expect(w.element.getAttribute("id")).toBe("toggle-1");
    expect(w.findAll("#toggle-1")).toHaveLength(1);
  });
});

describe("MultiToggle label sizing and motion", () => {
  it("fits long labels in auto mode and follows their measured bounds", async () => {
    const w = mountToggle({ options: [
      { value: "a", label: "One step" },
      { value: "b", label: "Repeat for each item" },
    ] });
    const group = w.element;
    const button = radios(w)[1].element;
    Object.defineProperty(group, "clientWidth", { configurable: true, value: 308 });
    Object.defineProperty(button, "offsetWidth", { configurable: true, value: 200 });
    Object.defineProperty(button, "offsetLeft", { configurable: true, value: 104 });
    await w.setProps({ modelValue: "b" });
    expect(radios(w)[1].classes()).toContain("flex-initial");
    expect(w.html()).toContain("truncate");
    const indicator = w.find(".multi-toggle-indicator").element as HTMLElement;
    expect(indicator.style.getPropertyValue("--mt-width")).toBe("198px");
    expect(indicator.style.getPropertyValue("--mt-offset")).toBe("105px");
    w.unmount();
  });

  it("keeps constrained segments equal and accepts spring overrides", () => {
    const w = mountToggle({ fullWidth: true, spring: "snappy", springDuration: 450 });
    expect(radios(w)[0].classes()).toContain("flex-1");
    expect(w.html()).toContain("truncate");
    expect((w.element as HTMLElement).style.getPropertyValue("--mt-spring-duration")).toBe("450ms");
    w.unmount();
  });
});

describe("MultiToggle overflow tooltips", () => {
  it("shows the full label on focus and removes it when the label fits", async () => {
    const w = mountToggle();
    const label = w.find("[data-multi-toggle-label]").element;
    Object.defineProperty(label, "scrollWidth", { configurable: true, value: 240 });
    Object.defineProperty(label, "clientWidth", { configurable: true, value: 80 });
    window.dispatchEvent(new Event("resize"));
    await nextTick();
    await radios(w)[0].trigger("focus");
    // The overflow tip inherits the kit's 1s default delay.
    await new Promise((resolve) => setTimeout(resolve, 1050));
    await nextTick();
    expect(document.querySelector('[role="tooltip"]')?.textContent).toContain("Alpha");
    Object.defineProperty(label, "clientWidth", { configurable: true, value: 240 });
    window.dispatchEvent(new Event("resize"));
    await nextTick();
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    w.unmount();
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
    const w = mountToggle({ options: SEPARATED });
    expect(radios(w)).toHaveLength(3);
    const rule = w.find('[role="separator"]');
    expect(rule.exists()).toBe(true);
    expect(rule.attributes("aria-orientation")).toBe("vertical");
    // A rule is decoration between groups — never a selectable box.
    expect(rule.text()).toBe("");
    w.unmount();
  });

  it("steps the arrow keys over separators", async () => {
    const w = mountToggle({ options: SEPARATED, modelValue: "b" });
    await radios(w)[1].trigger("keydown", { key: "ArrowRight" });
    expect(w.emitted("update:modelValue")?.[0]).toEqual(["c"]);
    w.unmount();
  });

  it("supports any number of separators between any number of segments", async () => {
    const w = mountToggle({
      options: [
        { value: "a", label: "Alpha" },
        { value: "b", label: "Beta" },
        { type: "separator" as const },
        { value: "c", label: "Gamma" },
        { value: "d", label: "Delta" },
        { type: "separator" as const },
        { value: "e", label: "Epsilon" },
      ],
      modelValue: "d",
      gap: 10,
    });
    expect(radios(w)).toHaveLength(5);
    expect(w.findAll('[role="separator"]')).toHaveLength(2);
    // Arrow from Delta steps over the second rule straight into Epsilon.
    await radios(w)[3].trigger("keydown", { key: "ArrowRight" });
    expect(w.emitted("update:modelValue")?.[0]).toEqual(["e"]);
    // Both rules cancel the gap on their own flanks, independently.
    for (const rule of w.findAll('[role="separator"]')) {
      const style = rule.attributes("style") ?? "";
      expect(style).toContain("margin-left: -10px");
      expect(style).toContain("margin-right: -10px");
    }
    w.unmount();
  });

  it("applies the gap to the track and cancels it around separators", () => {
    const w = mountToggle({ options: SEPARATED, gap: 12, separatorPadding: 10 });
    expect((w.element as HTMLElement).style.columnGap).toBe("12px");
    const style = w.find('[role="separator"]').attributes("style") ?? "";
    // The default padding is the only space around the rule — gap never adds.
    expect(style).toContain("padding-left: 10px");
    expect(style).toContain("padding-right: 10px");
    expect(style).toContain("margin-left: -12px");
    expect(style).toContain("margin-right: -12px");
    w.unmount();
  });

  it("lets the separator's own padding define its space", () => {
    const w = mountToggle({ options: SEPARATED, separatorPadding: 14 });
    const style = w.find('[role="separator"]').attributes("style") ?? "";
    expect(style).toContain("padding-left: 14px");
    expect(style).not.toContain("margin-left");
    w.unmount();
  });

  it("paints no track when background is off", () => {
    const w = mountToggle({ background: false });
    for (const cls of getSurfaceVariantClasses("subtle", "blue").split(" ")) {
      if (cls)
        expect((w.element as HTMLElement).className).not.toContain(cls);
    }
    w.unmount();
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
    const w = mountToggle({ options: HIDEABLE });
    expect(radios(w)).toHaveLength(2);
    expect(w.html()).not.toContain("Beta");
    expect(w.findAll('[role="separator"]')).toHaveLength(0);
    w.unmount();
  });

  it("withdraws the pill when the selected option is hidden, value intact", () => {
    // The old bail-out left the stale pill frozen over the wrong segment.
    // The value is the caller's business: the group keeps it, the pill hides.
    const w = mountToggle({ options: HIDEABLE, modelValue: "b" });
    const indicator = w.find(".multi-toggle-indicator").element as HTMLElement;
    expect(indicator.style.getPropertyValue("--mt-opacity")).toBe("0");
    // Nothing *flipped* here — it mounted withdrawn, so no jump frame.
    expect(indicator.hasAttribute("data-mt-jump")).toBe(false);
    expect(w.emitted("update:modelValue")).toBeUndefined();
    expect(radios(w).map((r) => r.attributes("aria-checked"))).toEqual([
      "false",
      "false",
    ]);
    w.unmount();
  });

  it("jumps the pill back in when the selected option is un-hidden", async () => {
    const options = (hidden: boolean) => [
      { value: "a", label: "Alpha" },
      { value: "b", label: "Beta", hidden },
      { value: "c", label: "Gamma" },
    ];
    const w = mountToggle({ options: options(true), modelValue: "b" });
    expect(
      (w.find(".multi-toggle-indicator").element as HTMLElement).style.getPropertyValue(
        "--mt-opacity",
      ),
    ).toBe("0");

    await w.setProps({ options: options(false) });
    const indicator = w.find(".multi-toggle-indicator");
    // The flip renders exactly one jump frame: geometry lands instantly…
    expect(indicator.attributes("data-mt-jump")).toBe("");
    expect(
      (indicator.element as HTMLElement).style.getPropertyValue("--mt-opacity"),
    ).toBe("1");
    // …and the spring comes back two frames later for the next selection.
    await new Promise((resolve) =>
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => resolve(undefined)),
      ),
    );
    await nextTick();
    expect(indicator.attributes("data-mt-jump")).toBeUndefined();
    w.unmount();
  });

  it("positions the fullWidth pill by the visible index, not the raw one", async () => {
    // Even-segment maths multiplies an index by the segment width — the raw
    // index (1) would put the pill one segment too far right once the first
    // option is hidden and only two remain rendered.
    const w = mountToggle({
      options: [
        { value: "a", label: "Alpha", hidden: true },
        { value: "b", label: "Beta" },
        { value: "c", label: "Gamma" },
      ],
      modelValue: "b",
      fullWidth: true,
    });
    Object.defineProperty(w.element, "clientWidth", {
      configurable: true,
      value: 308,
    });
    window.dispatchEvent(new Event("resize"));
    await nextTick();
    const indicator = w.find(".multi-toggle-indicator").element as HTMLElement;
    // jsdom ships no stylesheet, so the track's `px-1` computes to 0 padding:
    // inner 308 / 2 rendered segments = 154 wide, inset 1 ⇒ offset 1px. The
    // old raw-index maths would have landed it at 155px.
    expect(indicator.style.getPropertyValue("--mt-offset")).toBe("1px");
    expect(indicator.style.getPropertyValue("--mt-width")).toBe("152px");
    w.unmount();
  });

  it("steps the arrow keys over hidden options", async () => {
    const w = mountToggle({ options: HIDEABLE, modelValue: "a" });
    await radios(w)[0].trigger("keydown", { key: "ArrowRight" });
    expect(w.emitted("update:modelValue")?.[0]).toEqual(["c"]);
    await radios(w)[0].trigger("keydown", { key: "End" });
    expect(w.emitted("update:modelValue")?.[1]).toEqual(["c"]);
    expect(w.emitted("update:modelValue")).not.toContainEqual(["b"]);
    w.unmount();
  });

  it("keeps hidden labels out of the max-width measuring pass", () => {
    // activeWidthStrategy="max" sizes every segment to the widest label —
    // widest among the *rendered* ones, or a hidden long label would stretch
    // the track around a gap where its segment used to be.
    const w = mountToggle({
      options: [
        { value: "a", label: "One", width: 60 },
        {
          value: "b",
          label: "A hidden label far too long",
          hidden: true,
          width: 60,
        },
        { value: "c", label: "Three" },
      ],
      modelValue: "a",
      activeWidthStrategy: "max",
    });
    const measuring = w.find('[aria-hidden="true"]');
    expect(measuring.exists()).toBe(true);
    expect(measuring.findAll(":scope > div")).toHaveLength(2);
    w.unmount();
  });
});

describe("MultiToggle option tone", () => {
  // A per-option `tone` queues what a segment does — green Allow, red Deny,
  // amber Ask — and *owns the active state* while selected: pill, active
  // ink and focus ring follow it; the track and hover stay group-toned.
  const TONED = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta", tone: "green" as const },
    { value: "c", label: "Gamma", tone: "red" as const },
  ];

  it("queues each toned option with a dot and nothing for the tone-less ones", () => {
    const w = mountToggle({ options: TONED, tone: "blue" });
    const dots = w.findAll("[data-multi-toggle-dot]");
    expect(dots).toHaveLength(2);
    expect(dots[0].attributes("data-multi-toggle-dot")).toBe("green");
    expect(dots[1].attributes("data-multi-toggle-dot")).toBe("red");
    // The kit's shared dot vocabulary — 500 light / 400 dark, no halo.
    expect(dots[0].classes().join(" ")).toContain(getTrueColorDotClass("green"));
    w.unmount();
  });

  it("renders no dot at all when no option carries a tone", () => {
    // The byte-identical rule: today's callers must see nothing new.
    const w = mountToggle();
    expect(w.findAll("[data-multi-toggle-dot]")).toHaveLength(0);
    w.unmount();
  });

  it("seats the dot as the segment's first child, ahead of icon and label", () => {
    const w = mountToggle({ options: TONED, modelValue: "b" });
    const button = radios(w)[1].element as HTMLElement;
    const dot = button.querySelector<HTMLElement>("[data-multi-toggle-dot]");
    expect(dot).not.toBeNull();
    expect(dot?.parentElement?.firstElementChild).toBe(dot);
    w.unmount();
  });

  it("suppresses the queue dot with `showToneDot` while the tone owns the active state", () => {
    const w = mountToggle({
      tone: "blue",
      modelValue: "b",
      options: [
        { value: "a", label: "Alpha" },
        { value: "b", label: "Beta", tone: "green", showToneDot: false },
        { value: "c", label: "Gamma", tone: "red" },
      ],
    });
    // The dot is the only thing the switch owns: Beta draws no queue dot,
    // Gamma's dot is untouched.
    const buttons = radios(w);
    expect(
      (buttons[1].element as HTMLElement).querySelector("[data-multi-toggle-dot]"),
    ).toBeNull();
    expect(
      (buttons[2].element as HTMLElement).querySelector("[data-multi-toggle-dot]"),
    ).not.toBeNull();
    // The tone itself is fully alive: the selected Beta still lends it to
    // the pill exactly as it would with the dot on.
    const pill = w.get(".pointer-events-none > span").classes().join(" ");
    expect(pill).toMatch(/border-green-\d{3}/);
    expect(pill).not.toMatch(/border-blue-\d{3}/);
    w.unmount();
  });

  it("makes `showToneDot: false` a no-op next to no tone", () => {
    // An untoned option has no dot to hide — the switch cannot invent one.
    const w = mountToggle({
      options: [{ value: "a", label: "Alpha", showToneDot: false }],
    });
    expect(w.findAll("[data-multi-toggle-dot]")).toHaveLength(0);
    w.unmount();
  });

  it("paints every indicator mode with the selected option's own tone", () => {
    for (const indicator of ["solid", "soft", "tonal"] as const) {
      const w = mountToggle({
        indicator,
        tone: "blue",
        modelValue: "b",
        options: TONED,
      });
      const pill = w.get(".pointer-events-none > span").classes().join(" ");
      // The tone swaps in for the group tone; the mode keeps its identity.
      expect(pill).toMatch(/border-green-\d{3}/);
      expect(pill).not.toMatch(/border-blue-\d{3}/);
      // The fill class is where the colour crossfade hangs (CSS contract).
      expect(pill).toContain("multi-toggle-indicator-fill");
      w.unmount();
    }
  });

  it("follows the option tone into the ink and off the track", () => {
    const w = mountToggle({ tone: "blue", modelValue: "b", options: TONED });
    // Active ink: the option's green, not the group's blue.
    const greenInk = getMultiToggleVariantTokens("green").activeText.split(
      " ",
    )[0];
    expect(w.html()).toContain(greenInk);
    // Track: still the group's surface classes, untouched by the option.
    for (const cls of getSurfaceVariantClasses("subtle", "blue").split(" ")) {
      if (cls) expect(w.element.className).toContain(cls);
    }
    // Hover stays group-toned too.
    expect(radios(w)[0].classes()).toContain(
      getMultiToggleVariantTokens("blue").hover.split(" ")[0],
    );
    w.unmount();
  });

  it("falls back to the group tone for a tone-less selection or value", () => {
    // Selecting the untone `a` keeps the group's violet pill…
    const untone = mountToggle({ tone: "violet", modelValue: "a", options: TONED });
    expect(
      untone.get(".pointer-events-none > span").classes().join(" "),
    ).toMatch(/border-violet-\d{3}/);
    untone.unmount();
    // …and so does a value matching nothing.
    const unmatched = mountToggle({
      tone: "violet",
      modelValue: "zzz",
      options: TONED,
    });
    expect(
      unmatched.get(".pointer-events-none > span").classes().join(" "),
    ).toMatch(/border-violet-\d{3}/);
    unmatched.unmount();
  });

  it("lets accentTone win the ink while the option keeps the pill", () => {
    // The documented precedence: an explicit accent still re-colours the
    // active label; the option's tone owns everything else.
    const w = mountToggle({
      tone: "blue",
      accentTone: "orange",
      modelValue: "b",
      options: TONED,
    });
    expect(
      w.get(".pointer-events-none > span").classes().join(" "),
    ).toMatch(/border-green-\d{3}/);
    const orangeInk = getMultiToggleVariantTokens("orange").activeText.split(
      " ",
    )[0];
    const greenInk = getMultiToggleVariantTokens("green").activeText.split(
      " ",
    )[0];
    expect(w.html()).toContain(orangeInk);
    expect(w.html()).not.toContain(greenInk);
    w.unmount();
  });

  it("ignores tone on separators and drops dots for hidden options", () => {
    const w = mountToggle({
      options: [
        { value: "s", type: "separator", tone: "red" } as never,
        { value: "a", label: "Alpha", tone: "green" },
        { value: "b", label: "Beta", tone: "red", hidden: true },
        { value: "c", label: "Gamma" },
      ],
      modelValue: "a",
    });
    const dots = w.findAll("[data-multi-toggle-dot]");
    expect(dots).toHaveLength(1);
    expect(dots[0].attributes("data-multi-toggle-dot")).toBe("green");
    w.unmount();
  });

  it("jumps a toned selection back in already wearing its tone", async () => {
    const options = (hidden: boolean) => [
      { value: "a", label: "Alpha" },
      { value: "b", label: "Beta", tone: "green" as const, hidden },
      { value: "c", label: "Gamma" },
    ];
    const w = mountToggle({ options: options(true), modelValue: "b" });
    const indicator = w.find(".multi-toggle-indicator").element as HTMLElement;
    expect(indicator.style.getPropertyValue("--mt-opacity")).toBe("0");

    await w.setProps({ options: options(false) });
    // One jump frame — colour included must not fade across the teleport —
    // and it lands wearing the option's tone, not the group's.
    expect(indicator.getAttribute("data-mt-jump")).toBe("");
    expect(indicator.style.getPropertyValue("--mt-opacity")).toBe("1");
    expect((indicator.firstElementChild as HTMLElement).className).toMatch(
      /border-green-\d{3}/,
    );
    await new Promise((resolve) =>
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => resolve(undefined)),
      ),
    );
    w.unmount();
  });

  it("leaves selection and the keyboard untouched by tones", async () => {
    // Geometry, roving tabindex and clicks are tone-blind.
    const w = mountToggle({ options: TONED, modelValue: "a" });
    expect(radios(w).map((r) => r.attributes("tabindex"))).toEqual([
      "0",
      "-1",
      "-1",
    ]);
    await radios(w)[1].trigger("click");
    expect(w.emitted("update:modelValue")?.[0]).toEqual(["b"]);
    await radios(w)[0].trigger("keydown", { key: "End" });
    expect(w.emitted("update:modelValue")?.[1]).toEqual(["c"]);
    w.unmount();
  });
});
