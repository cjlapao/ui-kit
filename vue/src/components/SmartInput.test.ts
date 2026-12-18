import { describe, it, expect, vi } from "vitest";
import { mount } from "@vue/test-utils";
import SmartInput, { type SmartInputProps } from "./SmartInput.vue";

/**
 * The first tests this component had, and they are narrow on purpose: they
 * cover the shared-surface wiring that was changed when `tone` lost its
 * `withDefaults` entry, so the fallback it used to get from Vue is now pinned
 * here rather than by Vue's parameter default.
 *
 * Unlike the sibling tests' `Record<string, unknown>` helpers, this one is
 * typed against `SmartInputProps`: `value` is a required prop, so `mount`
 * will not accept a props bag that omits it even though `withDefaults`
 * supplies `""` at runtime — the helper provides that default itself.
 */
const mountInput = ({
  value = "",
  ...props
}: Partial<SmartInputProps> = {}) =>
  mount(SmartInput, { props: { ...props, value } });

const field = (wrapper: ReturnType<typeof mountInput>) =>
  wrapper.find("div.group").classes().join(" ");

describe("SmartInput — surface", () => {
  it("is the same glass box as the Input beside it", () => {
    const classes = field(mountInput({ variant: "glass" }));
    expect(classes).toContain("bg-white/45");
    expect(classes).toContain("backdrop-blur-md");
    expect(classes).toContain("border-black/15");
  });

  it("tints the glass only when the caller chose a tone", () => {
    expect(field(mountInput({ variant: "glass", tone: "cyan" }))).toContain(
      "bg-cyan-100/45",
    );
    expect(field(mountInput({ variant: "glass", tone: "cyan" }))).not.toContain(
      "bg-white/45",
    );
    expect(field(mountInput({ variant: "glass" }))).toContain("bg-white/45");
  });

  it("still resolves a missing tone to blue", () => {
    // `tone` no longer has a withDefaults entry — the fallback moved into the
    // component so `explicitTone` can tell a choice from a silence. This is
    // what proves the move kept the old default for everything else.
    // Boundary-anchored: `dark:bg-blue-500/10` in the same class list satisfies
    // a loose `toContain("bg-blue-50")` whatever the resting fill is.
    expect(field(mountInput({ variant: "ghost" }))).toMatch(
      /(^|\s)bg-blue-100(\s|$)/,
    );
  });
});


describe("SmartInput dropdown width", () => {
  it("sizes the picker relative to its field and clamps it to the viewport", async () => {
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      x: 900, y: 20, left: 900, right: 1100, top: 20, bottom: 60,
      width: 200, height: 40, toJSON: () => ({}),
    });
    const wrapper = mount(SmartInput, { props: { value: "", dropdownWidth: "120%" }, attachTo: document.body });
    await wrapper.get('[aria-label="Insert variable"]').trigger("click");
    const heading = Array.from(document.querySelectorAll("h3")).find(el => el.textContent?.includes("Insert variable"));
    const popup = heading?.closest(".fixed, [style*=absolute]") as HTMLElement;
    expect(popup.style.width).toBe("240px");
    expect(Number.parseFloat(popup.style.left) + 240).toBeLessThanOrEqual(window.innerWidth - 8);
    wrapper.unmount();
    rect.mockRestore();
  });
});
