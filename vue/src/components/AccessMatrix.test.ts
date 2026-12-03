import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import AccessMatrix from "./AccessMatrix.vue";
import type {
  AccessMatrixProps,
  AccessMatrixPermission,
} from "./AccessMatrix.vue";
import { SURFACE_VARIANTS } from "../theme/Theme";

const PERMS: AccessMatrixPermission[] = [
  { group: "G1", resource: "ResA", action: "View", enabled: true },
  { group: "G1", resource: "ResA", action: "Delete", enabled: false },
  { group: "G1", resource: "ResB", action: "View", enabled: true },
  { group: "G2", resource: "ResA", action: "View", enabled: false },
];

const TEXT_PERMS: AccessMatrixPermission[] = [
  { group: "G1", resource: "ResA", action: "View", enabled: true, value: "Full control" },
  { group: "G1", resource: "ResA", action: "Delete", enabled: false, value: "Never" },
  // whitespace-only is no value at all — this cell must keep its icon
  { group: "G1", resource: "ResB", action: "View", enabled: true, value: "   " },
];

// test-utils cannot infer the SFC's generic parameter from the props
// object, so the component is cast; the props object stays fully typed.
const mountMatrix = (props: Partial<AccessMatrixProps> = {}) =>
  mount(AccessMatrix as any, {
    props: { permissions: PERMS, ...props },
  });

const resACount = (w: ReturnType<typeof mountMatrix>) =>
  w
    .findAll("td")
    .filter((td) => (td.text() ?? "").trim() === "ResA").length;

describe("AccessMatrix", () => {
  it("renders group headers, rows, and one column per unique action", () => {
    const w = mountMatrix();
    expect(w.text()).toContain("G1");
    expect(w.text()).toContain("G2");
    expect(resACount(w)).toBe(2);
    expect(w.text()).toContain("View");
    expect(w.text()).toContain("Delete");
    expect(w.find("section").exists()).toBe(true);
  });

  it("renders every surface variant and forwards it to the panel", () => {
    for (const variant of SURFACE_VARIANTS) {
      const w = mountMatrix({ variant });
      expect(
        w.find("section").attributes("data-variant"),
      ).toBe(variant);
    }
  });

  it("forwards tone to the panel", () => {
    const w = mountMatrix({ tone: "blue" });
    expect(w.find("section").attributes("data-tone")).toBe("blue");
  });

  it("defaults to the outlined panel surface (in step with React)", () => {
    expect(
      mountMatrix().find("section").attributes("data-variant"),
    ).toBe("outlined");
  });

  it("collapses a group when its header is clicked, and expands again", async () => {
    const w = mountMatrix();
    expect(resACount(w)).toBe(2);
    const g1 = w
      .findAll("span")
      .find((s) => (s.text() ?? "").trim() === "G1")!;
    await g1.trigger("click");
    expect(resACount(w)).toBe(1);
    await g1.trigger("click");
    expect(resACount(w)).toBe(2);
  });

  it("limits visible groups and reveals the rest via the Show more button", async () => {
    const w = mountMatrix({ limit: 1 });
    expect(w.text()).toContain("G1");
    expect(w.text()).not.toContain("G2");
    const btn = w
      .findAll("button")
      .find((b) => (b.text() ?? "").includes("Show 1 more group"))!;
    await btn.trigger("click");
    expect(w.text()).toContain("G2");
  });

  it("shows the empty state when there are no permissions", () => {
    const w = mountMatrix({ permissions: [] });
    expect(w.text()).toContain("No permissions to display");
  });

  it("applies the stickyBackground prop to normal-row sticky cells (regression)", () => {
    const w = mountMatrix({ stickyBackground: "bg-fuchsia-100" });
    const normalCell = w
      .findAll("td")
      .find((td) => (td.text() ?? "").trim() === "ResA")!;
    expect(normalCell.classes()).toContain("bg-fuchsia-100");
    const headerCell = w
      .findAll("td")
      .find((td) => (td.text() ?? "").includes("G1"))!;
    expect(headerCell.classes()).not.toContain("bg-fuchsia-100");
  });

  it("accepts density, bordered, corner, and loading without crashing", () => {
    const w = mountMatrix({
      density: "compact",
      bordered: true,
      corner: "rounded-lg",
      loading: true,
      loadingMessage: "Loading matrix…",
    });
    expect(w.find("section").exists()).toBe(true);
    expect(w.text()).toContain("Loading matrix…");
  });

  it("lets the checkmark disagree with the card", () => {
    const w = mountMatrix({ tone: "rose", checkTone: "emerald" });
    const tick = w.find('[aria-label="Enabled"] svg');
    expect(tick.attributes("class")).toContain("text-emerald-500");
    expect(tick.attributes("class")).toContain("dark:text-emerald-400");
    // the card still answers in rose (the Vue group band is the kit's own
    // neutral treatment — it never took the tone, and this change leaves it)
    expect(w.find("section").attributes("data-tone")).toBe("rose");
  });

  it("keeps the checkmark on the surface accent when it is not given a tone", () => {
    const w = mountMatrix({ tone: "rose" });
    const tick = w.find('[aria-label="Enabled"] svg');
    expect(tick.attributes("class")).toContain("text-rose-500");
    expect(tick.attributes("class")).not.toContain("emerald");
  });

  it("resolves an explicit checkTone of \"none\" to the neutral accent", () => {
    const w = mountMatrix({ tone: "rose", checkTone: "none" });
    const tick = w.find('[aria-label="Enabled"] svg');
    expect(tick.attributes("class")).toContain("text-neutral-500");
  });

  it("recolours the disabled dash without touching its label", () => {
    const w = mountMatrix({ dashTone: "violet" });
    const dash = w.find('[aria-label="Disabled"] svg');
    expect(dash.attributes("class")).toContain("text-violet-300");
    expect(dash.attributes("class")).toContain("dark:text-violet-600");
    // still announced as the refused state, colour or no colour
    expect(w.find('[aria-label="Disabled"]').exists()).toBe(true);
  });

  it("keeps the dash in its shipped slate when no dashTone is given", () => {
    // even when the tick has been made to disagree — two separate knobs
    const w = mountMatrix({ tone: "rose", checkTone: "emerald" });
    const dash = w.find('[aria-label="Disabled"] svg');
    expect(dash.attributes("class")).toContain("text-slate-300");
    expect(dash.attributes("class")).toContain("dark:text-slate-600");
  });

  it("stands a value's word in for the icons, and blanks for none", () => {
    const w = mount(AccessMatrix as any, { props: { permissions: TEXT_PERMS } });
    const texted = w.findAll('[data-access-cell="value"]');
    expect(texted).toHaveLength(2); // the blank value is no value at all
    expect(texted[0].text()).toBe("Full control");
    expect(texted[1].text()).toBe("Never");
    // the blank-value cell kept its tick; the word cells themselves publish no icon
    expect(w.findAll('[aria-label="Enabled"]')).toHaveLength(1);
    for (const cell of w.findAll('[data-access-cell="value"]')) {
      expect(cell.find("[aria-label]").exists()).toBe(false);
    }
  });

  it("tints a granted word one rung heavier than the tick, by checkTone", () => {
    const w = mount(AccessMatrix as any, {
      props: { permissions: TEXT_PERMS, tone: "rose", checkTone: "emerald" },
    });
    const word = w.find('[data-access-cell="value"] span');
    expect(word.attributes("class")).toContain("text-emerald-600");
    expect(word.attributes("class")).toContain("dark:text-emerald-400");
    expect(word.attributes("class")).not.toContain("500");
  });

  it("keeps a refused word legibly muted, unless dashTone says otherwise", () => {
    const w = mount(AccessMatrix as any, { props: { permissions: TEXT_PERMS } });
    const words = w.findAll('[data-access-cell="value"] span');
    expect(words[1].text()).toBe("Never");
    // no dashTone: the kit's standard muted text, not the dash icon's faint 300
    expect(words[1].attributes("class")).toContain("text-neutral-500");
    expect(words[1].attributes("class")).toContain("dark:text-neutral-400");

    const tinted = mount(AccessMatrix as any, {
      props: { permissions: TEXT_PERMS, dashTone: "violet" },
    });
    const tintedWords = tinted.findAll('[data-access-cell="value"] span');
    expect(tintedWords[1].attributes("class")).toContain("text-violet-500");
    expect(tintedWords[1].attributes("class")).toContain("dark:text-violet-400");
  });

  it("keeps a clipped word whole as a tooltip and off the column's back", () => {
    const w = mount(AccessMatrix as any, { props: { permissions: TEXT_PERMS } });
    const word = w.find('[data-access-cell="value"] span');
    expect(word.attributes("title")).toBe("Full control");
    const cls = word.attributes("class") ?? "";
    expect(cls).toContain("max-w-40");
    expect(cls).toContain("truncate");
    expect(cls).toContain("text-sm");
  });
});
