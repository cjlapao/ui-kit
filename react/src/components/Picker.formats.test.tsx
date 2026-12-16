import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Picker from "./Picker";

const ITEMS = [
  { id: "a", title: "Alpha" },
  { id: "b", title: "Beta" },
  { id: "c", title: "Gamma" },
  { id: "d", title: "Delta" },
];

const trigger = () =>
  document.querySelector('button[aria-haspopup="listbox"]') as HTMLButtonElement;
const popup = () =>
  document.body.querySelector<HTMLElement>('[data-slot="picker-popup"]');
const scrim = () =>
  document.body.querySelector<HTMLElement>('[data-slot="picker-scrim"]');
const open = () => fireEvent.click(trigger());
const searchInput = () =>
  popup()!.querySelector("input") as HTMLInputElement;

describe("Picker — mobile format", () => {
  it("opens the popup as a bottom sheet, not an anchored card", () => {
    render(<Picker items={ITEMS} format="mobile" />);
    open();
    const el = popup();
    expect(el).not.toBeNull();
    expect(el!.className).toContain("inset-x-0");
    expect(el!.className).toContain("bottom-0");
    expect(el!.className).toContain("max-h-[72vh]");
    expect(el!.className).toContain("rounded-t-2xl");
    // The anchor hook still supplies the layer; its geometry does not survive.
    expect(el!.style.zIndex).toBe("21");
    expect(el!.style.top).toBe("");
    expect(el!.style.left).toBe("");
    // A sheet is a dialog, and it says what it is for.
    expect(el).toHaveAttribute("role", "dialog");
    expect(el).toHaveAttribute("aria-modal", "true");
    expect(el).toHaveAttribute("aria-label", "Choose options");
  });

  it("dims the page with a sibling scrim on the sheet's own layer", () => {
    render(<Picker items={ITEMS} format="mobile" />);
    open();
    const s = scrim();
    expect(s).not.toBeNull();
    expect(s!.className).toContain("fixed");
    expect(s!.className).toContain("inset-0");
    // The Modal overlay's colour, not a hard black — the kit dims, it does not
    // blackout.
    expect(s!.className).toContain("bg-neutral-900/40");
    expect(s!.style.zIndex).toBe(popup()!.style.zIndex);
    // A sibling of the popup root, never its parent: the click-outside handler
    // already dismisses anything outside the popup, and the scrim is outside.
    expect(s!.parentElement).toBe(popup()!.parentElement);
    expect(s!.contains(popup()!)).toBe(false);
  });

  it("gives the rows a thumb floor and the search input 16px", () => {
    render(
      <Picker
        items={ITEMS}
        format="mobile"
        defaultFilter={{ label: "Active", predicate: () => true }}
      />,
    );
    open();
    expect(screen.getAllByRole("option")[0].className).toContain("min-h-11");
    // Below 16px iOS zooms the viewport when the input takes focus, and the
    // sheet ends up half off-screen.
    expect(searchInput().className).toContain("text-base");
    // The filter chip too: 12px is the smallest thing a finger has to read
    // here, and 10px was chosen for a mouse-driven card.
    expect(screen.getByRole("button", { name: "Active" }).className).toContain(
      "text-xs",
    );
  });

  it("shows one pill before “+N”, and still honours an explicit count", () => {
    const { unmount } = render(
      <Picker multi items={ITEMS} selectedIds={["a", "b", "c"]} format="mobile" />,
    );
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.queryByText("Beta")).toBeNull();
    expect(screen.getByText("+2")).toBeInTheDocument();
    unmount();
    // The rung is a default, not an override: the caller's number wins.
    render(
      <Picker
        multi
        items={ITEMS}
        selectedIds={["a", "b", "c"]}
        maxPillsShown={3}
        format="mobile"
      />,
    );
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.getByText("Gamma")).toBeInTheDocument();
    expect(screen.queryByText("+1")).toBeNull();
  });

  it("puts Clear · count · Done in a footer that only dismisses", () => {
    const onMultiChange = vi.fn();
    render(
      <Picker
        multi
        items={ITEMS}
        selectedIds={["a", "b"]}
        onMultiChange={onMultiChange}
        format="mobile"
      />,
    );
    open();
    expect(screen.getByText("2 selected")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    // Done closes the sheet. It does not commit — the selection has been live
    // and controlled since the first tap.
    expect(popup()).toBeNull();
    expect(onMultiChange).not.toHaveBeenCalled();
  });

  it("clears everything from the footer without closing", () => {
    const onMultiChange = vi.fn();
    render(
      <Picker
        multi
        items={ITEMS}
        selectedIds={["a"]}
        onMultiChange={onMultiChange}
        format="mobile"
      />,
    );
    open();
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onMultiChange).toHaveBeenCalledWith([]);
    expect(popup()).not.toBeNull();
  });

  it("leaves single mode with no footer at all", () => {
    // Single mode commits on the tap that made the choice, so a Done would be
    // a second answer to a question already answered.
    render(<Picker items={ITEMS} format="mobile" />);
    open();
    expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
  });

  it("keeps the list's cap inside the sheet so the footer stays visible", () => {
    render(<Picker items={ITEMS} format="mobile" />);
    open();
    // The cap rides the ScrollArea frame: the list gives way, the sheet's
    // header and footer never do.
    const list = popup()!.querySelector<HTMLElement>(
      '[data-slot="scrollarea"]',
    );
    expect(list!.style.maxHeight).toBe("56vh");
  });
});

describe("Picker — tablet format", () => {
  it("keeps the anchored card and dresses it one notch tighter", () => {
    render(<Picker items={ITEMS} format="tablet" />);
    open();
    const el = popup();
    expect(el!.className).toContain("fixed");
    expect(el!.className).not.toContain("inset-x-0");
    expect(scrim()).toBeNull();
    expect(el).not.toHaveAttribute("role");
    // Tighter chrome, same rows — a subtitle still reads at its own scale.
    const row = screen.getAllByRole("option")[0];
    expect(row.className).not.toContain("min-h-11");
    expect(searchInput().className).toContain("text-sm");
  });

  it("shows two pills before “+N”", () => {
    render(
      <Picker multi items={ITEMS} selectedIds={["a", "b", "c"]} format="tablet" />,
    );
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.getByText("Beta")).toBeInTheDocument();
    expect(screen.queryByText("Gamma")).toBeNull();
    expect(screen.getByText("+1")).toBeInTheDocument();
  });
});

describe("Picker — desktop is what it was", () => {
  // The house guard for "the rung did not move the default view": an explicit
  // `desktop` must render the string the unpinned twin renders.
  it("renders the unpinned twin byte for byte", () => {
    const { unmount } = render(<Picker multi items={ITEMS} selectedIds={["a", "b", "c"]} />);
    const triggerCls = trigger().className;
    unmount();
    render(
      <Picker multi items={ITEMS} selectedIds={["a", "b", "c"]} format="desktop" />,
    );
    expect(trigger().className).toBe(triggerCls);
    open();
    const pinned = popup()!.className;
    expect(pinned).toContain("fixed");
    expect(pinned).not.toContain("inset-x-0");
    expect(scrim()).toBeNull();
    expect(popup()).not.toHaveAttribute("role");
  });

  it("keeps three pills and the anchored card on the default rung", () => {
    render(<Picker multi items={ITEMS} selectedIds={["a", "b", "c"]} />);
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.getByText("Gamma")).toBeInTheDocument();
    open();
    expect(screen.getAllByRole("option")[0].className).not.toContain("min-h-11");
    expect(searchInput().className).toContain("text-sm");
  });
});
