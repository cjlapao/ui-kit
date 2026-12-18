import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { VariablePicker } from "./VariablePicker";
import type { SmartVariableGroup } from "../types/Variables";

const GROUPS: SmartVariableGroup[] = [
  {
    id: "app",
    label: "App",
    variables: [
      { key: "REGION", label: "Region", value: "eu-west-1" },
      { key: "KEY", label: "API key", value: "abc", secret: true },
    ],
  },
];

const browse = () => screen.getByRole("button", { name: "Browse variables" });
const open = () => fireEvent.click(browse());
const popup = () =>
  document.body.querySelector<HTMLElement>('[data-slot="variablepicker-popup"]');
const scrim = () =>
  document.body.querySelector<HTMLElement>('[data-slot="variablepicker-scrim"]');
// The card itself, not the wrapper that positions it.
const card = () =>
  popup()!.querySelector("[class*='ui-surface']") as HTMLElement;
// The field's own box — the div the rung's thumb floor lands on.
const box = (container: HTMLElement) =>
  container.querySelector('[class*="min-h-"]') as HTMLElement;

describe("VariablePicker — mobile format", () => {
  it("opens the variable card as a bottom sheet", () => {
    render(<VariablePicker groups={GROUPS} format="mobile" />);
    open();
    const el = popup();
    expect(el).not.toBeNull();
    expect(el!.className).toContain("inset-x-0");
    expect(el!.className).toContain("bottom-0");
    expect(el!.className).toContain("max-h-[72vh]");
    expect(el!.className).toContain("rounded-t-2xl");
    // The 26rem card and its viewport cap are geometry, and geometry is what
    // this rung ignores.
    expect(el!.className).not.toContain("w-[26rem]");
    expect(el!.className).not.toContain("max-w-[calc(100vw-2rem)]");
    expect(el!.style.top).toBe("");
    expect(el).toHaveAttribute("role", "dialog");
    expect(el).toHaveAttribute("aria-modal", "true");
    expect(el).toHaveAttribute("aria-label", "Choose a variable");
  });

  it("makes the card itself full-bleed", () => {
    render(<VariablePicker groups={GROUPS} format="mobile" />);
    open();
    expect(card().className).toContain("w-full");
    expect(card().className).not.toContain("w-[26rem]");
  });

  it("dims the page with a sibling scrim on the sheet's layer", () => {
    render(<VariablePicker groups={GROUPS} format="mobile" />);
    open();
    const s = scrim();
    expect(s).not.toBeNull();
    expect(s!.className).toContain("bg-neutral-900/40");
    expect(s!.style.zIndex).toBe(popup()!.style.zIndex);
    expect(s!.parentElement).toBe(popup()!.parentElement);
  });

  it("puts a grabber over the header and thumb-height on the rows", () => {
    render(<VariablePicker groups={GROUPS} format="mobile" />);
    open();
    // The card's own drag affordance — present because the card is a sheet.
    expect(popup()!.querySelector('[class~="w-9"]')).not.toBeNull();
    expect(screen.getAllByRole("option")[0].className).toContain("min-h-11");
  });

  it("lifts the field to a thumb, and leaves the tall ones alone", () => {
    const md = render(<VariablePicker groups={GROUPS} size="md" format="mobile" />);
    expect(box(md.container).className).toContain("min-h-11");
    expect(box(md.container).className).not.toContain("min-h-[38px]");
    md.unmount();
    const xl = render(<VariablePicker groups={GROUPS} size="xl" format="mobile" />);
    expect(box(xl.container).className).toContain("min-h-[50px]");
    expect(box(xl.container).className).not.toContain("min-h-11");
  });

  it("caps the list to the sheet's share so the header and tabs stay visible", () => {
    render(<VariablePicker groups={GROUPS} format="mobile" />);
    open();
    // The rows' scroll region, not the tab strip's own.
    const list = screen
      .getByRole("listbox")
      .closest<HTMLElement>('[data-slot="scrollarea"]');
    // 56% of the test viewport, in px — the one picker whose list cap is a
    // number rather than a style string.
    expect(list!.style.maxHeight).toBe(`${Math.round((window.innerHeight * 56) / 100)}px`);
  });
});

describe("VariablePicker — tablet format", () => {
  it("keeps the docked 26rem card", () => {
    render(<VariablePicker groups={GROUPS} format="tablet" />);
    open();
    const el = popup();
    expect(el!.className).toContain("w-[26rem]");
    expect(el!.className).not.toContain("inset-x-0");
    expect(scrim()).toBeNull();
    expect(el).not.toHaveAttribute("role");
    expect(popup()!.querySelector('[class~="w-9"]')).toBeNull();
    expect(screen.getAllByRole("option")[0].className).not.toContain("min-h-11");
  });
});

describe("VariablePicker — desktop is what it was", () => {
  it("renders the unpinned twin byte for byte", () => {
    const unpinned = render(<VariablePicker groups={GROUPS} size="md" />);
    const boxCls = box(unpinned.container).className;
    unpinned.unmount();
    const pinned = render(
      <VariablePicker groups={GROUPS} size="md" format="desktop" />,
    );
    expect(box(pinned.container).className).toBe(boxCls);
    expect(boxCls).toContain("min-h-[38px]");
    open();
    const el = popup();
    expect(el!.className).toContain("w-[26rem]");
    expect(el!.className).toContain("max-w-[calc(100vw-2rem)]");
    expect(scrim()).toBeNull();
    expect(el).not.toHaveAttribute("role");
    // No grabber, thumb-height rows untouched — the card SmartInput and
    // MarkdownEditor dock is the card it has always been.
    expect(popup()!.querySelector('[class~="w-9"]')).toBeNull();
    expect(screen.getAllByRole("option")[0].className).not.toContain("min-h-11");
  });
});
