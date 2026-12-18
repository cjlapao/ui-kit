import { describe, it, expect, vi, afterEach } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { h } from "vue";

import Tooltip from "./Tooltip.vue";
import { TOOLTIP_POSITIONS } from "../../../common/tooltip/placement";

/*
  Every mount is tracked and unmounted in `afterEach`: a component left
  mounted while `document.body.innerHTML = ""` yanks the Teleport's anchor
  out from under it, and the dismissal net's window-level listeners stay
  attached — the next test's event then triggers a patch on that orphan and
  the Vue renderer crashes on the missing container.
*/
const mounts: VueWrapper[] = [];
const track = <T extends VueWrapper>(w: T): T => {
  mounts.push(w);
  return w;
};

const unmountAll = () => {
  while (mounts.length) {
    const w = mounts.pop()!;
    // Tests that unmount themselves are fine — VTU throws on a second
    // unmount, and there is nothing left to clean either way.
    try {
      w.unmount();
    } catch {
      /* already destroyed */
    }
  }
};

const mountTip = (props: Record<string, unknown> = {}) =>
  track(
    mount(Tooltip, {
      props: { text: "Explain", delay: 0, ...props },
      slots: { default: () => h("span", "label") },
      attachTo: document.body,
    }),
  );

const open = async (w: ReturnType<typeof mountTip>) => {
  await w.get("div[tabindex]").trigger("mouseenter");
  await vi.advanceTimersByTimeAsync(10);
  await w.vm.$nextTick();
};

describe("Tooltip", () => {
  afterEach(() => {
    unmountAll();
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("renders the slot untouched when there is no text", () => {
    const w = track(mount(Tooltip, { slots: { default: () => h("b", "hi") } }));
    expect(w.find("b").exists()).toBe(true);
    expect(w.find("div[tabindex]").exists()).toBe(false);
  });

  it("shows on hover after the delay, teleported to the body", async () => {
    vi.useFakeTimers();
    const w = mountTip();
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    await open(w);
    const tip = document.querySelector('[role="tooltip"]');
    expect(tip).not.toBeNull();
    expect(tip!.textContent).toContain("Explain");
  });

  it("waits a full second before appearing by default", async () => {
    // Same 1s default as the React kit: a pointer crossing the page should not
    // summon a tip by accident.
    vi.useFakeTimers();
    const w = track(
      mount(Tooltip, {
        props: { text: "Explain" },
        slots: { default: () => h("span", "label") },
        attachTo: document.body,
      }),
    );
    await w.get("div[tabindex]").trigger("mouseenter");
    await vi.advanceTimersByTimeAsync(999);
    await w.vm.$nextTick();
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    await w.vm.$nextTick();
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
  });

  it("opens on keyboard focus, not only on hover", async () => {
    vi.useFakeTimers();
    const w = mountTip();
    const trigger = w.get("div[tabindex]");
    expect(trigger.attributes("tabindex")).toBe("0");
    await trigger.trigger("focus");
    await vi.advanceTimersByTimeAsync(10);
    await w.vm.$nextTick();
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
  });

  it("has a light look and a dark look, not one dark look for both", async () => {
    // It used to be `bg-neutral-900 … dark:bg-neutral-700` — dark in both
    // themes, with no light appearance at all.
    vi.useFakeTimers();
    const w = mountTip();
    await open(w);
    const tip = document.querySelector('[role="tooltip"]')!;
    expect(tip.className).toContain("bg-white");
    expect(tip.className).toContain("dark:bg-neutral-800");
  });

  it("offers an inverted variant for the classic contrast look", async () => {
    vi.useFakeTimers();
    const w = mountTip({ variant: "inverted" });
    await open(w);
    const tip = document.querySelector('[role="tooltip"]')!;
    expect(tip.className).toContain("bg-neutral-900");
    expect(tip.className).toContain("dark:bg-white");
  });

  it("accepts all four sides and publishes the one it used", async () => {
    expect(TOOLTIP_POSITIONS).toEqual(["top", "bottom", "left", "right"]);
    for (const position of TOOLTIP_POSITIONS) {
      vi.useFakeTimers();
      const w = mountTip({ position });
      await open(w);
      const tip = document.querySelector('[role="tooltip"]')!;
      expect(TOOLTIP_POSITIONS).toContain(tip.getAttribute("data-side"));
      w.unmount();
      document.body.innerHTML = "";
      vi.useRealTimers();
    }
  });

  it("hides again on leave", async () => {
    vi.useFakeTimers();
    const w = mountTip();
    await open(w);
    expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
    await w.get("div[tabindex]").trigger("mouseleave");
    await w.vm.$nextTick();
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  });

  describe("dismissal net", () => {
    /*
      The stuck-tooltip regressions, mirroring the React kit: every scenario
      leaves the pointer on the trigger, so no `mouseleave` will arrive and
      the old mouse-event-only dismissal kept the tip up forever.
    */
    it("dismisses when the window loses focus — the alt-tab repro", async () => {
      vi.useFakeTimers();
      const w = mountTip();
      await open(w);
      expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
      window.dispatchEvent(new Event("blur"));
      await w.vm.$nextTick();
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      w.unmount();
    });

    it("dismisses when the tab goes hidden", async () => {
      vi.useFakeTimers();
      const w = mountTip();
      await open(w);
      Object.defineProperty(document, "hidden", {
        configurable: true,
        get: () => true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
      await w.vm.$nextTick();
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      delete (document as unknown as Record<string, unknown>).hidden;
      w.unmount();
    });

    it("dismisses on Escape even while the trigger holds focus", async () => {
      vi.useFakeTimers();
      const w = mountTip();
      await w.get("div[tabindex]").trigger("focus");
      await vi.advanceTimersByTimeAsync(10);
      await w.vm.$nextTick();
      expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
      await w.vm.$nextTick();
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      w.unmount();
    });

    it("dismisses on a click, wherever it lands", async () => {
      vi.useFakeTimers();
      const w = mountTip();
      await open(w);
      await w.get("div[tabindex]").trigger("pointerdown");
      await w.vm.$nextTick();
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      w.unmount();
    });

    it("never opens on touch — a tap only activates", async () => {
      // The tap's real event, then the mouse sequence some engines synthesise
      // up to ~300 ms after it.
      vi.useFakeTimers();
      const w = mountTip();
      await w.get("div[tabindex]").trigger("pointerdown", {
        pointerType: "touch",
      });
      await w.get("div[tabindex]").trigger("mouseenter");
      await vi.advanceTimersByTimeAsync(100);
      await w.vm.$nextTick();
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      w.unmount();
    });

    it("does not let the click's focus re-open the tip it just dismissed", async () => {
      vi.useFakeTimers();
      const w = mountTip();
      await open(w);
      await w.get("div[tabindex]").trigger("pointerdown");
      await w.vm.$nextTick();
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      await w.get("div[tabindex]").trigger("focus");
      await vi.advanceTimersByTimeAsync(100);
      await w.vm.$nextTick();
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      w.unmount();
    });

    it("keeps a keyboard-opened tip up when the mouse passes over and leaves", async () => {
      vi.useFakeTimers();
      const w = mountTip();
      await w.get("div[tabindex]").trigger("focus");
      await vi.advanceTimersByTimeAsync(10);
      await w.vm.$nextTick();
      expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
      await w.get("div[tabindex]").trigger("mouseenter");
      await w.get("div[tabindex]").trigger("mouseleave");
      await w.vm.$nextTick();
      expect(document.querySelector('[role="tooltip"]')).not.toBeNull();
      await w.get("div[tabindex]").trigger("blur");
      await w.vm.$nextTick();
      expect(document.querySelector('[role="tooltip"]')).toBeNull();
      w.unmount();
    });
  });
});
