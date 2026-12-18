import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import CollapsiblePanel from "./CollapsiblePanel.vue";

describe("CollapsiblePanel enable switch", () => {
  it("restores expansion without toggling the header from the switch", async () => {
    const w = mount(CollapsiblePanel, { props: { title: "Rules", enableToggle: true, defaultExpanded: true }, slots: { default: "Content" } });
    const header = w.get('[role="button"]');
    const toggle = w.get('[role="switch"]');
    expect(header.attributes("aria-expanded")).toBe("false");
    expect(w.find('[data-slot="collapsible-caret"]').exists()).toBe(false);
    await toggle.setValue(true);
    expect(w.emitted("update:enabled")?.[0]).toEqual([true]);
    expect(w.emitted("toggle")).toBeUndefined();
    expect(header.attributes("aria-expanded")).toBe("true");
    expect(w.find('[data-slot="collapsible-caret"]').exists()).toBe(true);
    await toggle.setValue(false);
    expect(header.attributes("aria-expanded")).toBe("false");
    await toggle.setValue(true);
    expect(header.attributes("aria-expanded")).toBe("true");
  });
  it("inherits panel appearance and isolates keyboard events", async () => {
    const w = mount(CollapsiblePanel, { props: { title: "Rules", enableToggle: true, defaultEnabled: true, padding: "lg", tone: "red", variant: "outlined" } });
    expect(w.find('[data-variant="outline"]').exists()).toBe(true);
    expect(w.find(".h-7.w-14").exists()).toBe(true);
    await w.get('[role="switch"]').trigger("keydown", { key: " " });
    expect(w.emitted("toggle")).toBeUndefined();
  });
  it("honours controlled state and overrides", async () => {
    const w = mount(CollapsiblePanel, { props: { title: "Rules", enableToggle: true, enabled: false, toggleSize: "lg", toggleTone: "red", toggleVariant: "outline" } });
    await w.get('[role="switch"]').setValue(true);
    expect(w.emitted("update:enabled")?.[0]).toEqual([true]);
    expect((w.get('[role="switch"]').element as HTMLInputElement).checked).toBe(false);
    expect(w.find('[data-variant="outline"]').exists()).toBe(true);
    expect(w.find(".h-7.w-14").exists()).toBe(true);
    await w.setProps({ enabled: true, disabled: true });
    expect(w.get('[role="switch"]').attributes("disabled")).toBeDefined();
  });
});

describe("expandOnEnable", () => {
  it("opens on enabling and reopens after a manual collapse", async () => {
    const w = mount(CollapsiblePanel, { props: { title: "Rules", enableToggle: true, expandOnEnable: true } });
    const toggle = w.get('[role="switch"]');
    const header = w.get('[role="button"]');
    await toggle.setValue(true);
    expect(header.attributes("aria-expanded")).toBe("true");
    expect(w.emitted("update:expanded")?.[0]).toEqual([true]);
    expect(w.emitted("toggle")?.[0]).toEqual([true]);
    await header.trigger("click");
    expect(header.attributes("aria-expanded")).toBe("false");
    await toggle.setValue(false);
    await toggle.setValue(true);
    expect(header.attributes("aria-expanded")).toBe("true");
  });
  it("waits for controlled enablement and requests controlled expansion once", async () => {
    const w = mount(CollapsiblePanel, { props: { title: "Rules", enableToggle: true, expandOnEnable: true, enabled: false, expanded: false } });
    await w.get('[role="switch"]').setValue(true);
    expect(w.emitted("toggle")).toBeUndefined();
    await w.setProps({ enabled: true });
    expect(w.emitted("update:expanded")).toEqual([[true]]);
    expect(w.emitted("toggle")).toEqual([[true]]);
    expect(w.get('[role="button"]').attributes("aria-expanded")).toBe("false");
    await w.setProps({ expanded: true });
    expect(w.emitted("toggle")).toEqual([[true]]);
  });
  it("does not expand on mount or emit when already expanded", async () => {
    const w = mount(CollapsiblePanel, { props: { title: "Rules", enableToggle: true, expandOnEnable: true, defaultEnabled: true } });
    expect(w.get('[role="button"]').attributes("aria-expanded")).toBe("false");
    expect(w.emitted("toggle")).toBeUndefined();
    await w.setProps({ enabled: false, expanded: true });
    await w.setProps({ enabled: true });
    expect(w.emitted("toggle")).toBeUndefined();
  });
});
