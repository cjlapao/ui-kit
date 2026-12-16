import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import TagPicker, { type TagPickerItem } from "./TagPicker";

const ITEMS: TagPickerItem[] = [
  { id: "a", label: "Alpha" },
  { id: "b", label: "Beta" },
  { id: "c", label: "Gamma" },
  { id: "d", label: "Delta" },
];

// The field's own container — the plain div the chips sit in, and the element
// the rung's thumb floor lands on.
const field = (container: HTMLElement) =>
  container.querySelector('[class*="flex-wrap"]') as HTMLElement;
const popup = () =>
  document.body.querySelector<HTMLElement>('[data-slot="tagpicker-popup"]');
const scrim = () =>
  document.body.querySelector<HTMLElement>('[data-slot="tagpicker-scrim"]');
const open = () =>
  fireEvent.click(screen.getByRole("button", { name: "Toggle options" }));
const searchInput = () => popup()!.querySelector("input") as HTMLInputElement;

describe("TagPicker — mobile format", () => {
  it("opens the popup as a bottom sheet", () => {
    render(<TagPicker onChange={vi.fn()} items={ITEMS} value={[]} format="mobile" />);
    open();
    const el = popup();
    expect(el).not.toBeNull();
    expect(el!.className).toContain("inset-x-0");
    expect(el!.className).toContain("bottom-0");
    expect(el!.className).toContain("max-h-[72vh]");
    expect(el!.className).toContain("rounded-t-2xl");
    expect(el!.style.top).toBe("");
    expect(el!.style.zIndex).toBe("21");
    expect(el).toHaveAttribute("role", "dialog");
    expect(el).toHaveAttribute("aria-modal", "true");
    expect(el).toHaveAttribute("aria-label", "Choose options");
  });

  it("dims the page with a sibling scrim", () => {
    render(<TagPicker onChange={vi.fn()} items={ITEMS} value={[]} format="mobile" />);
    open();
    const s = scrim();
    expect(s).not.toBeNull();
    expect(s!.className).toContain("bg-neutral-900/40");
    expect(s!.style.zIndex).toBe(popup()!.style.zIndex);
    expect(s!.parentElement).toBe(popup()!.parentElement);
  });

  it("lifts the field to a thumb, the rows too, and the search to 16px", () => {
    const md = render(
      <TagPicker onChange={vi.fn()} items={ITEMS} value={[]} size="md" format="mobile" />,
    );
    expect(field(md.container).className).toContain("min-h-11");
    expect(field(md.container).className).not.toContain("min-h-[38px]");
    md.unmount();
    // `xl` is already 50px; a floor would shrink it, which is not what a rung
    // is for.
    const xl = render(
      <TagPicker onChange={vi.fn()} items={ITEMS} value={[]} size="xl" format="mobile" />,
    );
    expect(field(xl.container).className).toContain("min-h-[50px]");
    expect(field(xl.container).className).not.toContain("min-h-11");
    xl.unmount();
    render(<TagPicker onChange={vi.fn()} items={ITEMS} value={[]} size="md" format="mobile" />);
    open();
    expect(screen.getAllByRole("option")[0].className).toContain("min-h-11");
    expect(searchInput().className).toContain("text-base");
  });

  it("shows one tag before “+N”", () => {
    render(<TagPicker onChange={vi.fn()} multi items={ITEMS} value={["a", "b", "c"]} format="mobile" />);
    expect(screen.getByRole("button", { name: "Remove Alpha" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove Beta" })).toBeNull();
    expect(screen.getByRole("button", { name: "Show 2 more tags" })).toBeInTheDocument();
  });

  it("gives multi a Done that only dismisses — and no Clear it never had", () => {
    const onChange = vi.fn();
    render(
      <TagPicker multi items={ITEMS} value={["a", "b"]} onChange={onChange} format="mobile" />,
    );
    open();
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(popup()).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
    // TagPicker has no bulk-clear affordance on any rung, and a rung is
    // dressing, not a feature the desktop card never had.
    open();
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
  });

  it("leaves single mode with no footer at all", () => {
    // A tap in single mode already commits and closes, so a Done would be a
    // lie — and `multi` is TagPicker's default, so single is the opt-in.
    render(<TagPicker onChange={vi.fn()} items={ITEMS} value={[]} multi={false} format="mobile" />);
    open();
    expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
  });

  it("caps the list inside the sheet", () => {
    render(<TagPicker onChange={vi.fn()} items={ITEMS} value={[]} format="mobile" />);
    open();
    expect(
      popup()!.querySelector<HTMLElement>('[data-slot="scrollarea"]')!.style.maxHeight,
    ).toBe("56vh");
  });
});

describe("TagPicker — tablet format", () => {
  it("keeps the anchored card, tightens the search row, shows two tags", () => {
    render(<TagPicker onChange={vi.fn()} multi items={ITEMS} value={["a", "b", "c"]} format="tablet" />);
    expect(screen.getByRole("button", { name: "Remove Beta" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove Gamma" })).toBeNull();
    open();
    const el = popup();
    expect(el!.className).toContain("fixed");
    expect(el!.className).not.toContain("inset-x-0");
    expect(scrim()).toBeNull();
    expect(el).not.toHaveAttribute("role");
    expect(popup()!.querySelector('[class~="py-1.5"]')).not.toBeNull();
    expect(screen.getAllByRole("option")[0].className).not.toContain("min-h-11");
  });

  it("still honours an explicit tagLimit over the rung", () => {
    render(
      <TagPicker
        onChange={vi.fn()}
        multi
        items={ITEMS}
        value={["a", "b", "c"]}
        tagLimit={1}
        format="tablet"
      />,
    );
    expect(screen.getByRole("button", { name: "Remove Alpha" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove Beta" })).toBeNull();
    expect(screen.getByRole("button", { name: "Show 2 more tags" })).toBeInTheDocument();
  });
});

describe("TagPicker — desktop is what it was", () => {
  it("renders the unpinned twin byte for byte", () => {
    const unpinned = render(
      <TagPicker onChange={vi.fn()} multi items={ITEMS} value={["a", "b", "c"]} size="md" />,
    );
    const triggerCls = field(unpinned.container).className;
    unpinned.unmount();
    const pinned = render(
      <TagPicker
        onChange={vi.fn()}
        multi
        items={ITEMS}
        value={["a", "b", "c"]}
        size="md"
        format="desktop"
      />,
    );
    expect(field(pinned.container).className).toBe(triggerCls);
    expect(triggerCls).toContain("min-h-[38px]");
    open();
    const el = popup();
    expect(el!.className).toContain("fixed");
    expect(el!.className).not.toContain("inset-x-0");
    expect(scrim()).toBeNull();
    expect(el).not.toHaveAttribute("role");
    expect(popup()!.querySelector('[class~="py-2"]')).not.toBeNull();
    expect(screen.getAllByRole("option")[0].className).not.toContain("min-h-11");
  });
});
