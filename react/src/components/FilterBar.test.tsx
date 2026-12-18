import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import FilterBar, { type FilterBarProps } from "./FilterBar";

afterEach(() => { cleanup(); vi.useRealTimers(); });
const filters = [
  { id: "status", label: "Status", options: [{ value: "online", label: "Online", count: 3 }, { value: "offline", label: "Offline", count: 8 }, { value: "disabled", label: "Disabled", disabled: true, count: 0 }] },
  { id: "user", label: "User", options: [{ value: "carlos", label: "Carlos", count: 0 }] },
];
function setup(props: Partial<FilterBarProps> = {}) {
  const onChange = vi.fn();
  const onSearch = vi.fn();
  const result = render(<FilterBar filters={filters} searchProps={{ onSearch }} onChange={onChange} filteredCount={3} totalCount={11} itemLabel="devices" {...props} />);
  return { ...result, onChange, onSearch };
}
function openStatus() {
  fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Status" }));
}

describe("FilterBar", () => {
  it("can hide the add-filter action and close an open menu", () => {
    const { rerender } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    expect(screen.getByRole("menuitem", { name: "Status" })).toBeInTheDocument();
    rerender(<FilterBar filters={filters} searchProps={{ onSearch: vi.fn() }} filteredCount={3} totalCount={11} showAddFilter={false} />);
    expect(screen.queryByRole("button", { name: "Add filter" })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: "Status" })).toBeNull();
  });
  it("shows collapsed search, empty state and caller-owned result counts", () => {
    setup();
    expect(screen.getByRole("button", { name: "Search" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("No filters applied")).toBeInTheDocument();
    // Two polite regions now, both telling you what the row holds: the summary in
    // the actions, the empty message where the chips sit. So the summary is found
    // by what it says rather than by its role.
    expect(screen.getByText("3 of 11 devices")).toHaveAttribute("role", "status");
  });

  /* The bar is condensed by default: what it does not have yet is not advertised.
     The word "Filters", the divider and a painted empty message are what a caller
     buys back with `showFilterLabel`; the glyph arrives on its own once the row
     holds something, and the reader keeps the empty message either way. */
  it("spends no width naming the filters until there are any", () => {
    const { container } = setup();
    expect(screen.queryByText("Filters")).toBeNull();
    expect(container.querySelector(".fb-filters [data-fb-caption]")).toBeNull();
    // The divider separated the search from the filters; with the caption gone
    // there is nothing on its far side to separate.
    expect(container.querySelectorAll(".fb-filters > span[aria-hidden]")).toHaveLength(0);
  });

  it("keeps the empty message for the reader rather than for the eye", () => {
    setup();
    // A live region, because the moment the message is worth hearing is the moment
    // the last chip goes away: the role is what announces it, and `sr-only` — the
    // kit's own class, and jsdom loads no stylesheet — is what costs the bar no
    // width. So the class is the fact asserted here, not a computed style.
    const spoken = screen.getByText("No filters applied");
    expect(spoken).toHaveAttribute("role", "status");
    expect(spoken).toHaveClass("sr-only");
    expect(spoken.closest(".fb-filters")).not.toBeNull();
    const { container } = setup({ showEmptyState: false });
    expect(container.querySelector('[role="status"][class*="sr-only"]')).toBeNull();
  });

  it("brings the glyph, and only the glyph, with the first chip", () => {
    const { container } = setup({ defaultValue: { status: ["online"] } });
    const caption = container.querySelector(".fb-filters [data-fb-caption]");
    expect(caption).not.toBeNull();
    expect(caption?.querySelector("svg")).not.toBeNull();
    // The word is not part of the arrangement: the glyph alone says what the row is.
    expect(caption?.textContent?.trim()).toBe("");
    expect(screen.queryByText("Filters")).toBeNull();
    // …and the divider comes with it, so the search still has something to end at.
    expect(container.querySelectorAll(".fb-filters > span[aria-hidden]")).toHaveLength(1);
  });

  it("marks a row whose only content is a field typed into the bar", () => {
    // An inline field is filter content, so it earns the glyph the way a chip
    // does — the marker follows the row, not the chip count.
    const { container } = setup({ filters: [{ id: "tag", label: "Tag", type: "text", inputProps: { placeholder: "Tag" } }] });
    expect(screen.getByPlaceholderText("Tag")).toBeInTheDocument();
    expect(container.querySelector(".fb-filters [data-fb-caption]")).not.toBeNull();
  });

  /* `fullWidth={false}` is the bar's other footprint: as wide as what it holds,
     the container still the ceiling. jsdom lays nothing out, so what is assertable
     here is the handle the stylesheet hangs the promise on, and the one thing the
     component decides for itself — that a bar two icons wide cannot afford to be
     silent about what it is. */
  it("hands the compact footprint to the stylesheet, and only when asked", () => {
    const { container } = setup();
    // The default is not a rule applied late: it is no rule at all, which is how
    // a bar that has ever been written keeps the width it has always taken.
    expect(container.firstElementChild).not.toHaveAttribute("data-fb-width");
    const { container: fit } = setup({ fullWidth: false });
    expect(fit.firstElementChild).toHaveAttribute("data-fb-width", "fit");
  });

  it("says what it is when it is only two icons wide", () => {
    // Nothing applied, a full-width bar spends no width naming itself. A compact
    // one is the exception, and pays the 18px and the divider: a magnifier beside
    // a dashed button is a toolbar for anything.
    const { container } = setup({ fullWidth: false });
    const caption = container.querySelector(".fb-filters [data-fb-caption]");
    expect(caption).not.toBeNull();
    expect(caption?.querySelector("svg")).not.toBeNull();
    // …and the divider with it, because the search still has to end somewhere.
    expect(container.querySelectorAll(".fb-filters > span[aria-hidden]")).toHaveLength(1);
    // The word is still not part of the arrangement — `showFilterLabel` buys that.
    expect(screen.queryByText("Filters")).toBeNull();
  });

  it("keeps its own comments out of the bar", () => {
    /* A `//` comment written where a child belongs is not a comment: React hands
       it to the DOM as a text node, and the bar shipped three lines of its own
       source as copy — on screen beside the chips, and in one-row mode taking
       their width. Words are never legitimate children of these two nodes, so
       the row is checked for them directly rather than by name. */
    const strayWords = (container: HTMLElement) =>
      [...container.querySelectorAll(".fb-filters, .fb-chip-row")].flatMap(region =>
        [...region.childNodes]
          .filter(node => node.nodeType === Node.TEXT_NODE && (node.textContent ?? "").trim() !== "")
          .map(node => (node.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 32)));
    expect(strayWords(setup().container)).toEqual([]);
    expect(strayWords(setup({ defaultValue: { status: ["online"] } }).container)).toEqual([]);
    expect(strayWords(setup({ filtersOverflow: "scroll" }).container)).toEqual([]);
    // And nothing the bar paints quotes its own stylesheet: the comment that
    // leaked spoke of `sr-only`, which is a class name and nobody's copy.
    const { container } = setup({ showFilterLabel: true, defaultValue: { status: ["online"] } });
    expect(container.querySelector(".kit-filter-bar")?.textContent).not.toMatch(/sr-only|\/\//);
  });

  it("shows the word and the painted message only when the caption is asked for", () => {
    const { container } = setup({ showFilterLabel: true });
    expect(screen.getByText("Filters")).toBeInTheDocument();
    const spoken = screen.getByText("No filters applied");
    expect(spoken).not.toHaveClass("sr-only");
    expect(spoken).toHaveClass("text-neutral-400");
    // Nothing applied, and the divider stands anyway: it belongs to the caption.
    expect(container.querySelectorAll(".fb-filters > span[aria-hidden]")).toHaveLength(1);
  });

  it("styles the search trigger with searchButtonVariant, pinning its icon-only footprint", () => {
    const { container } = setup();
    expect(container.querySelector(".fb-search-trigger")).toHaveAttribute("data-variant", "icon");
    const { container: outlined } = setup({ searchButtonVariant: "outline" });
    const trigger = outlined.querySelector(".fb-search-trigger")!;
    expect(trigger).toHaveAttribute("data-variant", "outline");
    // sizeConfig.iconOnly for the rung's `sm` (2026-12-18) — the treatment changes,
    // the compact footprint does not.
    expect(trigger).toHaveClass("p-2");
  });
  it("stages multiple checkbox selections and commits once on Done", () => {
    const { onChange } = setup(); openStatus();
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Online" }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Offline" }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith({ status: ["online", "offline"] });
    expect(screen.getByRole("button", { name: "Status: Online, Offline" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add filter" })).toHaveFocus();
  });
  it.each(["Back", "Escape", "outside"])("discards drafts on %s", action => {
    const { onChange } = setup(); openStatus();
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Online" }));
    if (action === "Back") fireEvent.click(screen.getByRole("button", { name: "Back" }));
    else if (action === "Escape") fireEvent.keyDown(screen.getByRole("menuitemcheckbox", { name: "Online" }), { key: "Escape" });
    else fireEvent.pointerDown(document.body);
    expect(onChange).not.toHaveBeenCalled();
    if (action === "Back") fireEvent.click(screen.getByRole("menuitem", { name: "Status" }));
    else openStatus();
    expect(screen.getByRole("menuitemcheckbox", { name: "Online" })).toHaveAttribute("aria-checked", "false");
  });
  it("clears a category draft, preserves other categories and removes chips immediately", () => {
    const { onChange } = setup({ defaultValue: { status: ["online"], user: ["carlos"] } });
    fireEvent.click(screen.getByRole("button", { name: "Status: Online" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onChange).toHaveBeenLastCalledWith({ user: ["carlos"] });
    fireEvent.click(screen.getByRole("button", { name: "Remove User: Carlos filter" }));
    expect(onChange).toHaveBeenLastCalledWith({});
  });
  it("keeps controlled chips until caller updates value; normalizes invalid entries", () => {
    const onChange = vi.fn();
    const props = { filters, searchProps: { onSearch: vi.fn() }, filteredCount: 3, totalCount: 11, onChange };
    const { rerender } = render(<FilterBar {...props} value={{ status: ["online", "unknown"], missing: ["x"] }} />);
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith({});
    expect(screen.getByRole("button", { name: "Status: Online" })).toBeInTheDocument();
    rerender(<FilterBar {...props} value={{ user: ["carlos"] }} />);
    expect(screen.getByRole("button", { name: "User: Carlos" })).toBeInTheDocument();
  });
  it("expands, focuses and retains the same SearchBar input and API", () => {
    vi.useFakeTimers();
    const onSearch = vi.fn();
    const { container } = setup({ searchProps: { onSearch, debounceMs: 50, placeholder: "Find devices" } });
    const input = screen.getByPlaceholderText("Find devices");
    expect(input.closest("[inert]")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(input).toHaveFocus();
    fireEvent.change(input, { target: { value: "mac" } });
    act(() => vi.advanceTimersByTime(50));
    expect(onSearch).toHaveBeenLastCalledWith("mac", expect.any(AbortSignal));
    fireEvent.blur(container.querySelector(".fb-search")!, { relatedTarget: document.body });
    expect(input.closest("[inert]")).toBeNull();
    fireEvent.keyDown(input, { key: "Escape" });
    fireEvent.blur(container.querySelector(".fb-search")!, { relatedTarget: document.body });
    expect(input.closest("[inert]")).not.toBeNull();
    expect(container.querySelector("input")).toBe(input);
  });
  it("forwards manual search, loading, clear and external clear without resetting filters", () => {
    const onSearch = vi.fn(); const onClear = vi.fn();
    const props = { filters, defaultValue: { status: ["online"] }, filteredCount: 1, totalCount: 11 };
    const { rerender } = render(<FilterBar {...props} searchProps={{ onSearch, onClear, autoSearch: false, initialValue: "mac", loading: true }} />);
    const input = screen.getByDisplayValue("mac");
    fireEvent.change(input, { target: { value: "server" } });
    expect(onSearch).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSearch).toHaveBeenLastCalledWith("server", expect.any(AbortSignal));
    rerender(<FilterBar {...props} searchProps={{ onSearch, onClear, autoSearch: false, shouldClear: true }} />);
    expect(input).toHaveValue("");
    expect(onClear).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Status: Online" })).toBeInTheDocument();
  });
  it("does not clear search on Clear all", () => {
    setup({ defaultValue: { status: ["online"] }, searchProps: { onSearch: vi.fn(), initialValue: "mac" } });
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(screen.getByDisplayValue("mac")).toBeInTheDocument();
    expect(screen.getByText("No filters applied")).toBeInTheDocument();
  });
  it("disables controls and prevents disabled options from changing", () => {
    const { onChange, unmount } = setup(); openStatus();
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Disabled" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onChange).toHaveBeenLastCalledWith({});
    unmount(); setup({ disabled: true });
    expect(screen.getByRole("button", { name: "Search" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add filter" })).toBeDisabled();
  });
  it("keeps the options open when Tab moves toward Clear and Done", () => {
    setup(); openStatus();
    fireEvent.keyDown(screen.getByRole("menuitemcheckbox", { name: "Online" }), { key: "Tab" });
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("button", { name: "Done" }), { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("button", { name: "Add filter" })).toHaveFocus();
  });
  it("discards the draft when keyboard focus leaves the popup", () => {
    const { onChange } = setup(); openStatus();
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Online" }));
    fireEvent.blur(screen.getByRole("button", { name: "Done" }), { relatedTarget: document.body });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });
  it("allows zero-count options and preserves multiple categories", () => {
    const { onChange } = setup({ defaultValue: { status: ["online"] } });
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "User" }));
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Carlos" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onChange).toHaveBeenLastCalledWith({ status: ["online"], user: ["carlos"] });
  });
  it("supports category IDs that overlap object prototype properties", () => {
    setup({ filters: [{ id: "toString", label: "Custom", options: [{ value: "yes", label: "Yes" }] }] });
    expect(screen.getByText("No filters applied")).toBeInTheDocument();
  });
  it("hides the result summary and its divider without changing applied filters", () => {
    const { onChange } = setup({ showResultCount: false, showClearAll: false, defaultValue: { status: ["online"] } });
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByText("3 of 11 devices")).toBeNull();
    expect(screen.queryByRole("button", { name: "Clear all" })).toBeNull();
    expect(screen.getByRole("button", { name: "Status: Online" })).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Remove Status: Online filter" }));
    expect(onChange).toHaveBeenLastCalledWith({});
  });
  it("preserves the mounted search query while hiding and showing search", () => {
    const props = { filters, searchProps: { onSearch: vi.fn(), initialValue: "mac", autoSearch: false }, filteredCount: 1, totalCount: 11 };
    const { rerender } = render(<FilterBar {...props} />);
    const input = screen.getByDisplayValue("mac");
    fireEvent.change(input, { target: { value: "server" } });
    rerender(<FilterBar {...props} showSearch={false} />);
    expect(input).not.toBeVisible();
    expect(input.closest("[inert]")).not.toBeNull();
    rerender(<FilterBar {...props} showSearch />);
    expect(input).toBeVisible();
    expect(input).toHaveValue("server");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(props.searchProps.onSearch).toHaveBeenLastCalledWith("server", expect.any(AbortSignal));
  });
  it("can hide labels and menu counts while retaining option selection", () => {
    const { onChange } = setup({ showFilterLabel: false, showEmptyState: false, showMenuCounts: false });
    expect(screen.queryByText("Filters")).toBeNull();
    expect(screen.queryByText("No filters applied")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    expect(screen.queryByText("3")).toBeNull();
    fireEvent.click(screen.getByRole("menuitem", { name: "Status" }));
    expect(screen.queryByText("8")).toBeNull();
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Offline" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onChange).toHaveBeenLastCalledWith({ status: ["offline"] });
  });
  it("supports keyboard category navigation and restores focus after cancellation", async () => {
    setup();
    fireEvent.keyDown(screen.getByRole("button", { name: "Add filter" }), { key: "ArrowDown" });
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Status" })).toHaveFocus());
    fireEvent.click(screen.getByRole("menuitem", { name: "Status" }));
    await waitFor(() => expect(screen.getByRole("menuitemcheckbox", { name: "Online" })).toHaveFocus());
    fireEvent.keyDown(screen.getByRole("menuitemcheckbox", { name: "Online" }), { key: "ArrowLeft" });
    expect(screen.getByRole("menu", { name: "Filter by" })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Status" }), { key: "Escape" });
    expect(screen.getByRole("button", { name: "Add filter" })).toHaveFocus();
  });

  /* The format ladder (spec 2026-12-18): three rungs, and a rung moves a
     *default* — it never drops a part. So what is asserted here is the token the
     theme hands that control rung, read off the live DOM, and the two things the
     rung was given an opinion about: how big the bar's controls are, and whether
     the summary is painted. */
  describe("format", () => {
    /* The labelled-control tokens, taken as a set: a rung that emits the padding
       but drops `leading-*` would put a glyph-bearing control taller than its
       neighbour, which is the very fault the theme's note on these tokens warns
       about (Theme.ts, ControlSizeTokens.text). */
    const SM = ["px-3", "py-2", "text-xs", "leading-5"];
    const XS = ["px-2", "py-1", "text-xs", "leading-4"];
    const MD = ["px-3.5", "py-2.5", "text-sm", "leading-6"];
    const LG = ["px-4", "py-2.5", "text-base", "leading-7"];
    /* Menu rowSizes — the popup's own scale, which the rung deliberately does not
       reach. md and the bar's sm share `px-3 py-2`, so the type step is what tells
       a roomy popup from a condensed bar. */
    const ROW_MD = ["px-3", "py-2", "text-sm"];
    const ROW_LG = ["px-4", "py-2.5", "text-base"];

    const addButton = () => screen.getByRole("button", { name: "Add filter" });
    const summary = () => screen.queryByText("3 of 11 devices");
    /** The chip's Badge root — the piece of the row the bar's scale paints. */
    const chipBadge = (container: HTMLElement) => container.querySelector<HTMLElement>(".fb-chip > span");

    it("is the desktop rung by default, at sm, summary painted", () => {
      const { container } = setup({ defaultValue: { status: ["online"] } });
      expect(container.firstElementChild).toHaveAttribute("data-fb-format", "desktop");
      expect(addButton()).toHaveClass(...SM);
      // The collapsed magnifier is an icon-only control, so its rung is the
      // padding — and it reads the same scale as its labelled neighbour beside it.
      expect(container.querySelector(".fb-search-trigger")).toHaveClass("p-2");
      // Badge's own scale: sm is `px-1.5`/`text-[10px]`, xs is `px-1`/`text-[9px]`.
      expect(chipBadge(container)).toHaveClass("px-1.5", "text-[10px]");
      expect(summary()).toBeInTheDocument();
    });

    it("draws tablet exactly what desktop draws", () => {
      /* "The same composition, dressed for tighter widths" is a claim the rung
         makes, and the only honest way to test it is against the other rung:
         byte-identical markup, so a tablet that quietly dropped the summary or
         re-scaled a control is a red test rather than a footnote. */
      const props = { defaultValue: { status: ["online"] }, filteredCount: 3, totalCount: 11, itemLabel: "devices" };
      const roomy = setup({ ...props, format: "desktop" });
      const tighter = setup({ ...props, format: "tablet" });
      // The two renders really did come from different rungs.
      expect(roomy.container.firstElementChild).toHaveAttribute("data-fb-format", "desktop");
      expect(tighter.container.firstElementChild).toHaveAttribute("data-fb-format", "tablet");
      expect(tighter.container.firstElementChild?.className).toBe(roomy.container.firstElementChild?.className);
      /* Two facts must differ between the renders — the rung's own attribute, and
         the ids React minted for the search field in each — so they are normalised
         out and everything else is compared whole. */
      const shape = (html: string) => html
        .replace(/ data-fb-format="[^"]*"/g, "")
        .replace(/_r_[0-9a-z]+/g, "_r_");
      expect(shape(tighter.container.innerHTML)).toBe(shape(roomy.container.innerHTML));
      // Both halves of the claim, read off the tablet render itself: sm controls,
      // summary painted.
      const view = within(tighter.container);
      expect(view.getByRole("button", { name: "Add filter" })).toHaveClass(...SM);
      expect(view.getByText("3 of 11 devices")).toBeInTheDocument();
    });

    it("wears xs on mobile and leaves the total summary out", () => {
      const { container } = setup({ format: "mobile", defaultValue: { status: ["online"] } });
      expect(container.firstElementChild).toHaveAttribute("data-fb-format", "mobile");
      expect(addButton()).toHaveClass(...XS);
      expect(container.querySelector(".fb-search-trigger")).toHaveClass("p-1.5");
      expect(chipBadge(container)).toHaveClass("px-1", "text-[9px]");
      // Gone, not hidden: the rung spends the line's width on the chips.
      expect(summary()).toBeNull();
    });

    it("buys the summary back on mobile with showResultCount", () => {
      setup({ format: "mobile", showResultCount: true });
      expect(summary()).toBeInTheDocument();
    });

    it("leaves the Add-filter popup at the roomy scale the bar goes xs", () => {
      /* The popup is not a bar control: a thumb tapping checkboxes is reading a
         menu, not wearing a strip. The rung stops at the bar's edge. */
      setup({ format: "mobile" });
      fireEvent.click(addButton());
      expect(screen.getByRole("menuitem", { name: "Status" })).toHaveClass(...ROW_MD);
    });

    it("lets a pinned size outrank the rung, in the bar and in the popup", () => {
      const { container } = setup({ format: "mobile", size: "lg", defaultValue: { status: ["online"] } });
      expect(addButton()).toHaveClass(...LG);
      // The chips follow the pinned scale too (`min-h-6` is Badge's lg box):
      // `size` is the bar's one knob, and a caller who turns it turns everything
      // the bar owns.
      expect(chipBadge(container)).toHaveClass("min-h-6", "px-2");
      // And the popup follows a *pinned* scale — it is the rung that cannot shrink it.
      fireEvent.click(addButton());
      expect(screen.getByRole("menuitem", { name: "Status" })).toHaveClass(...ROW_LG);
    });

    it("lets buttonSize move the actions alone", () => {
      const { container } = setup({ format: "mobile", buttonSize: "md", defaultValue: { status: ["online"] } });
      expect(addButton()).toHaveClass(...MD);
      // The chips stay at the rung's xs: buttonSize speaks for the actions.
      expect(chipBadge(container)).toHaveClass("px-1", "text-[9px]");
    });

    it("skeletons at the rung's own height, so nothing jumps when results land", () => {
      const roomy = setup({ loading: true, loaderType: "skeleton" });
      const tall = roomy.container.querySelector(".animate-pulse[aria-hidden='true']");
      expect(tall?.querySelector(".block")).toHaveClass("h-7");
      // Seven bars on a rung that paints a summary.
      expect(tall?.querySelectorAll(".block")).toHaveLength(7);

      const { container } = setup({ loading: true, loaderType: "skeleton", format: "mobile" });
      const low = container.querySelector(".animate-pulse[aria-hidden='true']");
      // 24px controls, so a 28px placeholder would make the strip taller while
      // loading than it is once loaded — and the summary bar has no real
      // counterpart on this rung to grow into.
      expect(low?.querySelector(".block")).toHaveClass("h-6");
      expect(low?.querySelectorAll(".block")).toHaveLength(6);
    });
  });

  describe("loading", () => {
    it("rests quiet by default — no overlay, no busy signal", () => {
      setup();
      expect(screen.queryByRole("status", { name: "Loading" })).toBeNull();
      expect(screen.getByRole("group", { name: "Filters" })).not.toHaveAttribute("aria-busy");
    });
    it("dims the live bar under a labelled status overlay", () => {
      setup({ loading: true, loaderType: "spinner" });
      expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
      expect(screen.getByRole("group", { name: "Filters" })).toHaveAttribute("aria-busy", "true");
      // The controls yield beneath the scrim, they don't vanish — the bar
      // holds its shape from the first frame to the last. (`status` takes
      // its name from the author, so the summary is asserted by text.)
      expect(screen.getByRole("button", { name: "Add filter" })).toBeInTheDocument();
      expect(screen.getByText("3 of 11 devices")).toBeInTheDocument();
    });
    it("names the overlay with loadingMessage", () => {
      setup({ loading: true, loaderType: "spinner", loadingMessage: "Fetching devices" });
      expect(screen.getByRole("status", { name: "Fetching devices" })).toBeInTheDocument();
    });
    it("fills the bar and publishes the value under loaderType=\"progress\"", () => {
      setup({ loading: true, loaderType: "progress", loaderProgress: 40 });
      const bar = within(screen.getByRole("status", { name: "Loading" })).getByRole("progressbar");
      expect(bar).toHaveAttribute("aria-valuenow", "40");
    });
    it("defaults to rewriting the bar's pieces in placeholder ink", () => {
      const { container } = setup({
        loading: true, defaultValue: { status: ["online"] },
        searchProps: { onSearch: vi.fn(), initialValue: "mac", autoSearch: false },
      });
      expect(screen.queryByRole("button", { name: "Add filter" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Search" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Status: Online" })).toBeNull();
      // The skeleton carries no Loader overlay — the placeholders are the signal.
      expect(screen.queryByRole("status")).toBeNull();
      // The query survives the rewrite — the field is hidden, not unmounted,
      // the same contract collapse uses.
      expect(screen.getByDisplayValue("mac")).not.toBeVisible();
      const skeleton = container.querySelector(".animate-pulse[aria-hidden='true']");
      expect(skeleton).not.toBeNull();
      // Search capsule, divider, label bar, two chips, add ring, summary —
      // seven bars; the trailing flex spacer is not one.
      expect(skeleton?.querySelectorAll(".block")).toHaveLength(7);
    });
    it("closes an open popup when the bar goes busy", () => {
      const props = { filters, searchProps: { onSearch: vi.fn() }, filteredCount: 3, totalCount: 11, itemLabel: "devices" };
      const { rerender } = render(<FilterBar {...props} />);
      fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
      fireEvent.click(screen.getByRole("menuitem", { name: "Status" }));
      fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "Online" }));
      rerender(<FilterBar {...props} loading loaderType="spinner" />);
      // The overlay does not reach the portal — the popup cannot float over
      // a busy bar, so the popup state yields with the rest of the controls.
      expect(screen.queryByRole("menuitemcheckbox")).toBeNull();
      // Spinner mode keeps the controls mounted beneath the scrim…
      expect(screen.getByRole("button", { name: "Add filter" })).toBeInTheDocument();
      rerender(<FilterBar {...props} loading loaderType="skeleton" />);
      // …and skeleton replaces them outright.
      expect(screen.queryByRole("button", { name: "Add filter" })).toBeNull();
      rerender(<FilterBar {...props} />);
      expect(screen.getByRole("button", { name: "Add filter" })).toBeInTheDocument();
    });
  });

  const textFilters = [
    { id: "tag", label: "Tag", type: "text" as const, inputProps: { placeholder: "Tag" } },
    { id: "loop", label: "Source loop", type: "text" as const, display: "menu" as const, inputProps: { placeholder: "Source loop slug" } },
  ];
  function setupText(props: Partial<FilterBarProps> = {}, customFilters = textFilters) {
    const onChange = vi.fn();
    const result = render(<FilterBar filters={customFilters} searchProps={{ onSearch: vi.fn() }} onChange={onChange} filteredCount={2} totalCount={5} {...props} />);
    return { ...result, onChange };
  }
  function openLoop() {
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Source loop" }));
  }

  describe("text filters", () => {
    it("renders the inline field, excludes it from the category list, lists the menu one", () => {
      setupText();
      expect(screen.getByPlaceholderText("Tag")).toBeInTheDocument();
      expect(screen.queryByPlaceholderText("Source loop slug")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
      expect(screen.getByRole("menuitem", { name: "Source loop" })).toBeInTheDocument();
      expect(screen.queryByRole("menuitem", { name: "Tag" })).toBeNull();
    });
    it("disables Add filter when only inline text filters exist", () => {
      setupText({}, [textFilters[0]]);
      expect(screen.getByRole("button", { name: "Add filter" })).toBeDisabled();
    });
    it("disables the inline field with the bar", () => {
      setupText({ disabled: true });
      expect(screen.getByPlaceholderText("Tag")).toBeDisabled();
    });
    it("keeps typing local and commits the trimmed term once on Enter", () => {
      const { onChange } = setupText();
      const input = screen.getByPlaceholderText("Tag");
      fireEvent.change(input, { target: { value: "  auth  " } });
      expect(onChange).not.toHaveBeenCalled();
      fireEvent.keyDown(input, { key: "Enter" });
      expect(onChange).toHaveBeenCalledExactlyOnceWith({ tag: ["auth"] });
      expect(screen.getByRole("button", { name: "Tag: auth" })).toBeInTheDocument();
    });
    it("commits on blur and omits the key when the term is blank", () => {
      const { onChange } = setupText({ defaultValue: { tag: ["auth"] } });
      const input = screen.getByPlaceholderText("Tag");
      expect(input).toHaveValue("auth");
      fireEvent.change(input, { target: { value: "   " } });
      fireEvent.blur(input);
      expect(onChange).toHaveBeenLastCalledWith({});
      expect(input).toHaveValue("");
    });
    it("reverts the uncommitted draft on Escape without emitting", () => {
      const { onChange } = setupText({ defaultValue: { tag: ["auth"] } });
      const input = screen.getByPlaceholderText("Tag");
      fireEvent.change(input, { target: { value: "typo" } });
      fireEvent.keyDown(input, { key: "Escape" });
      expect(input).toHaveValue("auth");
      expect(onChange).not.toHaveBeenCalled();
    });
    it("focuses the field from the chip button and removes the value from its ✕", () => {
      const { onChange } = setupText({ defaultValue: { tag: ["auth"] } });
      fireEvent.click(screen.getByRole("button", { name: "Tag: auth" }));
      expect(screen.getByPlaceholderText("Tag")).toHaveFocus();
      fireEvent.click(screen.getByRole("button", { name: "Remove Tag: auth filter" }));
      expect(onChange).toHaveBeenLastCalledWith({});
      expect(screen.getByPlaceholderText("Tag")).toHaveValue("");
    });
    it("Clear all clears text values, chips and fields", () => {
      const { onChange } = setupText({ defaultValue: { tag: ["auth"], loop: ["loop-7"] } });
      fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
      expect(onChange).toHaveBeenCalledExactlyOnceWith({});
      expect(screen.getByPlaceholderText("Tag")).toHaveValue("");
    });
    it("normalizes controlled values to the first term, trimmed; unknown ids drop", () => {
      const onChange = vi.fn();
      render(<FilterBar filters={textFilters} searchProps={{ onSearch: vi.fn() }} onChange={onChange} filteredCount={1} totalCount={5}
        value={{ tag: ["  auth ", "second"], unknown: ["x"] }} />);
      expect(screen.getByPlaceholderText("Tag")).toHaveValue("auth");
      expect(screen.getByRole("button", { name: "Tag: auth" })).toBeInTheDocument();
      expect(onChange).not.toHaveBeenCalled();
    });
    it("drills into a seeded draft field; Done and Enter commit, Escape discards", () => {
      const { onChange } = setupText();
      openLoop();
      const input = screen.getByPlaceholderText("Source loop slug");
      fireEvent.change(input, { target: { value: "loop-7" } });
      fireEvent.click(screen.getByRole("button", { name: "Done" }));
      expect(onChange).toHaveBeenCalledExactlyOnceWith({ loop: ["loop-7"] });
      expect(screen.getByRole("button", { name: "Source loop: loop-7" })).toBeInTheDocument();
      // Reopening seeds the draft from the applied value; Enter commits it.
      openLoop();
      const seeded = screen.getByPlaceholderText("Source loop slug");
      expect(seeded).toHaveValue("loop-7");
      fireEvent.change(seeded, { target: { value: "discarded" } });
      fireEvent.keyDown(seeded, { key: "Escape" });
      expect(onChange).toHaveBeenCalledTimes(1);
      openLoop();
      const again = screen.getByPlaceholderText("Source loop slug");
      expect(again).toHaveValue("loop-7");
      fireEvent.change(again, { target: { value: "loop-8" } });
      fireEvent.keyDown(again, { key: "Enter" });
      expect(onChange).toHaveBeenLastCalledWith({ loop: ["loop-8"] });
    });
    it("empties the draft on Clear; Done then omits the key; ArrowLeft keeps the caret", () => {
      const { onChange } = setupText({ defaultValue: { loop: ["loop-7"] } });
      openLoop();
      const input = screen.getByPlaceholderText("Source loop slug");
      fireEvent.keyDown(input, { key: "ArrowLeft" });
      // The Back shortcut must not steal the caret from a text field.
      expect(screen.getByPlaceholderText("Source loop slug")).toBeInTheDocument();
      fireEvent.change(input, { target: { value: "edited" } });
      fireEvent.click(screen.getByRole("button", { name: "Clear" }));
      expect(input).toHaveValue("");
      fireEvent.click(screen.getByRole("button", { name: "Done" }));
      expect(onChange).toHaveBeenLastCalledWith({});
    });
    it("opens the drill-down from the chip of a menu-mode filter", () => {
      setupText({ defaultValue: { loop: ["loop-7"] } });
      fireEvent.click(screen.getByRole("button", { name: "Source loop: loop-7" }));
      expect(screen.getByPlaceholderText("Source loop slug")).toHaveValue("loop-7");
    });
    it("keeps uncommitted typing mounted, hidden and inert under the skeleton", () => {
      const { rerender } = setupText();
      const input = screen.getByPlaceholderText("Tag");
      fireEvent.change(input, { target: { value: "half-typed" } });
      rerender(<FilterBar filters={textFilters} searchProps={{ onSearch: vi.fn() }} onChange={vi.fn()} filteredCount={2} totalCount={5} loading loaderType="skeleton" />);
      expect(screen.getByPlaceholderText("Tag")).toHaveValue("half-typed");
      expect(input.closest("[hidden]")).not.toBeNull();
      expect(input.closest("[inert]")).not.toBeNull();
    });
  });

  const singleFilters = [
    { id: "status", label: "Status", options: [{ value: "online", label: "Online", count: 3 }, { value: "offline", label: "Offline", count: 8 }] },
    { id: "enrollment", label: "Enrollment", type: "single" as const, options: [{ value: "enabled", label: "Enabled", count: 4 }, { value: "disabled", label: "Disabled", count: 1 }, { value: "unknown", label: "Unknown", disabled: true }] },
  ];
  function setupSingle(props: Partial<FilterBarProps> = {}, customFilters = singleFilters) {
    const onChange = vi.fn();
    const result = render(<FilterBar filters={customFilters} searchProps={{ onSearch: vi.fn() }} onChange={onChange} filteredCount={2} totalCount={5} {...props} />);
    return { ...result, onChange };
  }
  function openEnrollment() {
    fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Enrollment" }));
  }

  describe("single-select filters", () => {
    it("lists the arm in the categories and drills into a radio group without a Done", () => {
      setupSingle();
      openEnrollment();
      expect(screen.getByRole("menuitemradio", { name: "Enabled" })).toHaveAttribute("aria-checked", "false");
      expect(screen.getByRole("button", { name: "Clear" })).toBeInTheDocument();
      // Nothing is staged, so there is nothing for Done to confirm.
      expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
    });
    it("applies the pick in one commit, closes the popup and restores focus", () => {
      const { onChange } = setupSingle();
      openEnrollment();
      fireEvent.click(screen.getByRole("menuitemradio", { name: "Enabled" }));
      expect(onChange).toHaveBeenCalledExactlyOnceWith({ enrollment: ["enabled"] });
      expect(screen.queryByRole("menuitemradio")).toBeNull();
      expect(screen.getByRole("button", { name: "Add filter" })).toHaveFocus();
      expect(screen.getByRole("button", { name: "Enrollment: Enabled" })).toBeInTheDocument();
    });
    it("moves the check to the picked value and keeps every other category", () => {
      const { onChange } = setupSingle({ defaultValue: { enrollment: ["enabled"], status: ["online"] } });
      openEnrollment();
      expect(screen.getByRole("menuitemradio", { name: "Enabled" })).toHaveAttribute("aria-checked", "true");
      expect(screen.getByRole("menuitemradio", { name: "Disabled" })).toHaveAttribute("aria-checked", "false");
      fireEvent.click(screen.getByRole("menuitemradio", { name: "Disabled" }));
      expect(onChange).toHaveBeenCalledExactlyOnceWith({ enrollment: ["disabled"], status: ["online"] });
    });
    it("re-clicking the checked row takes the category back to none", () => {
      const { onChange } = setupSingle({ defaultValue: { enrollment: ["enabled"] } });
      openEnrollment();
      fireEvent.click(screen.getByRole("menuitemradio", { name: "Enabled" }));
      expect(onChange).toHaveBeenCalledExactlyOnceWith({});
      expect(screen.queryByRole("button", { name: "Enrollment: Enabled" })).toBeNull();
    });
    it("Clear removes the value and closes the drill-down", () => {
      const { onChange } = setupSingle({ defaultValue: { enrollment: ["enabled"] } });
      openEnrollment();
      fireEvent.click(screen.getByRole("button", { name: "Clear" }));
      expect(onChange).toHaveBeenCalledExactlyOnceWith({});
      expect(screen.queryByRole("menuitemradio")).toBeNull();
      expect(screen.getByRole("button", { name: "Add filter" })).toHaveFocus();
    });
    it("paints a bare check on the selected row, keeping the checkbox arm's square", () => {
      setupSingle({ defaultValue: { enrollment: ["enabled"] } });
      openEnrollment();
      const gutter = (name: string) => screen.getByRole("menuitemradio", { name }).firstElementChild as HTMLElement;
      // The valueset drops the box: an empty gutter, or the check alone.
      expect(gutter("Enabled")).not.toHaveClass("border");
      expect(gutter("Enabled").firstChild).not.toBeNull();
      expect(gutter("Disabled")).not.toHaveClass("border");
      expect(gutter("Disabled").firstChild).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Back" }));
      fireEvent.click(screen.getByRole("menuitem", { name: "Status" }));
      expect(screen.getByRole("menuitemcheckbox", { name: "Online" }).firstElementChild).toHaveClass("border");
    });
    it("makes each value a real button, so Enter and Space activate it", () => {
      setupSingle();
      openEnrollment();
      expect(screen.getByRole("menuitemradio", { name: "Enabled" }).tagName).toBe("BUTTON");
    });
    it("never activates a disabled option", () => {
      const { onChange } = setupSingle();
      openEnrollment();
      const row = screen.getByRole("menuitemradio", { name: "Unknown" });
      expect(row).toHaveAttribute("aria-disabled", "true");
      fireEvent.click(row);
      expect(onChange).not.toHaveBeenCalled();
    });
    it("hides option counts with showMenuCounts", () => {
      setupSingle({ showMenuCounts: false });
      openEnrollment();
      expect(screen.queryByText("4")).toBeNull();
    });
    it("normalizes a controlled multi-value to the first matching option", () => {
      const onChange = vi.fn();
      render(<FilterBar filters={singleFilters} searchProps={{ onSearch: vi.fn() }} onChange={onChange} filteredCount={1} totalCount={5}
        value={{ enrollment: ["disabled", "enabled"], status: ["ghost"] }} />);
      expect(onChange).not.toHaveBeenCalled();
      // An unknown value drops the category outright; the first supplied
      // value of the valueset wins, not the first option declared.
      expect(screen.queryByRole("button", { name: /^Status:/ })).toBeNull();
      expect(screen.getByRole("button", { name: "Enrollment: Disabled" })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Add filter" }));
      fireEvent.click(screen.getByRole("menuitem", { name: "Enrollment" }));
      // Two values in, one row checked.
      expect(screen.getByRole("menuitemradio", { name: "Disabled" })).toHaveAttribute("aria-checked", "true");
      expect(screen.getByRole("menuitemradio", { name: "Enabled" })).toHaveAttribute("aria-checked", "false");
    });
    it("opens the drill-down from the chip and removes the value from its ✕", () => {
      const { onChange } = setupSingle({ defaultValue: { enrollment: ["enabled"] } });
      fireEvent.click(screen.getByRole("button", { name: "Enrollment: Enabled" }));
      expect(screen.getByRole("menuitemradio", { name: "Enabled" })).toHaveAttribute("aria-checked", "true");
      fireEvent.click(screen.getByRole("button", { name: "Remove Enrollment: Enabled filter" }));
      expect(onChange).toHaveBeenLastCalledWith({});
    });
    it("Back and Escape leave the applied value untouched", () => {
      const { onChange } = setupSingle({ defaultValue: { enrollment: ["enabled"] } });
      openEnrollment();
      fireEvent.click(screen.getByRole("button", { name: "Back" }));
      expect(screen.getByRole("menuitem", { name: "Enrollment" })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("menuitem", { name: "Enrollment" }));
      fireEvent.keyDown(screen.getByRole("menuitemradio", { name: "Disabled" }), { key: "Escape" });
      expect(screen.queryByRole("menuitemradio")).toBeNull();
      expect(onChange).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: "Enrollment: Enabled" })).toBeInTheDocument();
    });
    it("Clear all clears single values alongside the other arms", () => {
      const { onChange } = setupSingle({ defaultValue: { enrollment: ["enabled"], status: ["online"] } });
      fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
      expect(onChange).toHaveBeenCalledExactlyOnceWith({});
    });
    it("closes an open drill-down when the bar goes busy", () => {
      const props = { filters: singleFilters, searchProps: { onSearch: vi.fn() }, filteredCount: 2, totalCount: 5 };
      const { rerender } = render(<FilterBar {...props} />);
      openEnrollment();
      expect(screen.getByRole("menuitemradio", { name: "Enabled" })).toBeInTheDocument();
      rerender(<FilterBar {...props} loading loaderType="spinner" />);
      expect(screen.queryByRole("menuitemradio")).toBeNull();
    });
  });

  describe("leading and trailing slots", () => {
    const slotProps: FilterBarProps = {
      filters: textFilters, searchProps: { onSearch: vi.fn() }, filteredCount: 1, totalCount: 5,
      leading: <button type="button">Provenance: any</button>,
      trailing: <button type="button">Include retracted</button>,
    };
    it("renders at both ends and nothing when omitted", () => {
      const { container } = render(<FilterBar {...slotProps} />);
      expect(screen.getByRole("button", { name: "Provenance: any" })).toBeVisible();
      expect(screen.getByRole("button", { name: "Include retracted" })).toBeVisible();
      const { container: bare } = setupText();
      expect(bare.querySelector(".fb-slot")).toBeNull();
      expect(container.querySelector(".fb-slot")).not.toBeNull();
    });
    it("stays mounted, hidden and inert through the skeleton; visible under the spinner", () => {
      const { rerender, container } = render(<FilterBar {...slotProps} />);
      const prov = screen.getByRole("button", { name: "Provenance: any" });
      rerender(<FilterBar {...slotProps} loading loaderType="skeleton" />);
      expect(screen.queryByRole("button", { name: "Provenance: any" })).toBeNull();
      expect(container.contains(prov)).toBe(true);
      expect(prov.closest("[hidden]")).not.toBeNull();
      expect(prov.closest("[inert]")).not.toBeNull();
      rerender(<FilterBar {...slotProps} loading loaderType="spinner" />);
      expect(screen.getByRole("button", { name: "Provenance: any" })).toBeVisible();
    });
  });

  it("moves a chip once per event: a reflow animates nothing, the exit timer replays nothing", () => {
    // jsdom has no Element.animate and gives every element a zero rect, so both
    // are stubbed: `lefts` is the geometry the FLIP measures and each call's
    // keyframe is what the chip was seen travelling from. The bug this guards:
    // the FLIP measured on *every* render, so an unrelated reflow — and the
    // render the exit timer schedules after any chip change — replayed a slide
    // the row had already made, ~900ms after a chip had arrived.
    const lefts = new Map([["status", 100], ["user", 220]]);
    const rects = Element.prototype.getBoundingClientRect;
    // The FLIP's calls, as seen by the element: which chip, and what it was made
    // to travel from. `keyframes` is typed loosely because it is the DOM's
    // `Keyframe[]`, which jsdom has no opinion about.
    const animated: { chip: string; from: string }[] = [];
    const animate = vi.fn(function (this: HTMLElement, keyframes: unknown) {
      animated.push({ chip: this.dataset.chip ?? "?", from: (keyframes as { transform: string }[])[0].transform });
      return null as unknown as Animation;
    });
    Element.prototype.animate = animate as unknown as typeof Element.prototype.animate;
    Element.prototype.getBoundingClientRect = function () {
      const left = (this as HTMLElement).dataset?.chip ? lefts.get((this as HTMLElement).dataset.chip!) ?? 0 : 0;
      return { left, top: 0, right: left, bottom: 0, width: 0, height: 0, x: left, y: 0, toJSON: () => ({}) } as DOMRect;
    };
    try {
      const element = () => <FilterBar filters={filters} searchProps={{ onSearch: vi.fn() }} onChange={vi.fn()} filteredCount={2} totalCount={11} itemLabel="devices" defaultValue={{ status: ["online"], user: ["carlos"] }} />;
      vi.useFakeTimers();
      const { rerender, container } = render(element());
      expect(animate).not.toHaveBeenCalled();

      // The row slides 48px left with nothing about the chips changed: measuring
      // has to keep up with every frame, but a frame that changed no shape may
      // not move anything.
      lefts.set("status", 52); lefts.set("user", 172);
      rerender(element());
      expect(animate).not.toHaveBeenCalled();

      // Removing a chip *is* a shape change, so the survivor slides into its
      // slot — from the 172 the previous frame actually measured, not from the
      // 220 it mounted at, which is what a gated *measurement* would replay.
      lefts.set("user", 52);
      fireEvent.click(screen.getByRole("button", { name: "Remove Status: Online filter" }));
      expect(animate).toHaveBeenCalledTimes(1);
      expect(animated).toEqual([{ chip: "user", from: "translateX(120px)" }]);

      // The ghost unmounts one motion later and re-renders the row: it is
      // measured again, and measuring is not animating.
      lefts.set("user", 40);
      act(() => vi.advanceTimersByTime(460));
      expect(animate).toHaveBeenCalledTimes(1);
      expect(container.querySelectorAll("[data-chip]")).toHaveLength(1);
    } finally {
      Element.prototype.getBoundingClientRect = rects;
      delete (Element.prototype as unknown as { animate?: unknown }).animate;
    }
  });

  /* The one-row layout. jsdom has no layout engine, so what is proven here is
     the shape of the DOM and the two behaviours that read geometry — the arriving
     chip and the fade's position. The strip's height, the pinned ends and the
     floor belong to .qa/filterbar-overflow-qa.mjs, which measures them in a
     real browser. */
  describe("filtersOverflow=\"scroll\"", () => {
    const bar = (props: Partial<FilterBarProps> = {}) => <FilterBar filters={filters}
      searchProps={{ onSearch: vi.fn() }} filteredCount={3} totalCount={11} itemLabel="devices"
      filtersOverflow="scroll" {...props} />;
    const applied = { status: ["online"], user: ["carlos"] };
    const viewportOf = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-slot="scrollarea-viewport"]')!;
    const box = (left: number, right: number) => ({ left, right, top: 0, bottom: 0, width: right - left, height: 0, x: left, y: 0, toJSON: () => ({}) }) as DOMRect;

    it("leaves the wrapping layout exactly as it was by default", () => {
      const { container } = render(<FilterBar filters={filters} searchProps={{ onSearch: vi.fn() }}
        filteredCount={3} totalCount={11} defaultValue={{ status: ["online"] }} />);
      // No scroller, no row: a consumer who never asked for this pays nothing
      // for it, not even a wrapper that could take a stray flex.
      expect(container.querySelector('[data-slot="scrollarea"]')).toBeNull();
      expect(container.querySelector(".fb-chip-row")).toBeNull();
      expect(container.querySelector(".fb-filters-scroll")).toBeNull();
      expect(screen.getByRole("button", { name: "Status: Online" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Status: Online" }).closest('[data-slot="scrollarea-viewport"]')).toBeNull();
    });

    it("scrolls the chips and the fields, and pins the caption outside the scroller", () => {
      const { container } = render(bar({ defaultValue: applied }));
      const view = viewportOf(container);
      const region = container.querySelector(".fb-filters")!;
      // The chips and the fields are the row's content, so they travel with it;
      // `display: contents` means the DOM nests one level deeper than it looks.
      const chip = screen.getByRole("button", { name: "Status: Online" });
      expect(chip.closest('[data-slot="scrollarea-viewport"]')).toBe(view);
      expect(chip.closest(".fb-chip-row")).not.toBeNull();
      expect(view.querySelector(".fb-text-fields")).not.toBeNull();
      // The divider and the heading are the row's caption: they are never
      // scrolled away, so a row that has scrolled still says what it is.
      expect([...region.children].map(node => node.className).filter(name => !String(name).includes("fb-filters-scroll"))).toHaveLength(2);
      // The marker of the row — the glyph, and the word a caller pays for with
      // `showFilterLabel` — stands beside the divider and never travels.
      expect(region.querySelector("[data-fb-caption]")).not.toBeNull();
      expect(view.querySelector("[data-fb-caption]")).toBeNull();
      expect(view.textContent).not.toContain("Filters");
    });

    it("counts a row by what it paints, not by what it says", () => {
      const { container } = render(bar());
      // The empty message belongs to the row so a reader hears the last chip go
      // where the chips went, but it is `sr-only`: absolute, 1px, out of the flex
      // row's gap and its width. Nothing paintable means nothing to scroll, so the
      // floor stays off — it would read as a 4rem void beside its own caption.
      expect(viewportOf(container)).toHaveTextContent("No filters applied");
      expect(container.querySelector(".fb-filters-scroll")).toHaveAttribute("data-fb-row", "empty");
      const { container: bare } = render(bar({ showEmptyState: false }));
      expect(bare.querySelector(".fb-filters-scroll")).toHaveAttribute("data-fb-row", "empty");
      // Pay for the caption and the message is painted again — now it is content,
      // the row has a width of its own, and the floor comes back.
      const { container: captioned } = render(bar({ showFilterLabel: true }));
      expect(captioned.querySelector(".fb-filters-scroll")).toHaveAttribute("data-fb-row", "content");
    });

    it("stays mounted, hidden and inert through the skeleton", () => {
      const { rerender, container } = render(bar({ defaultValue: applied }));
      const scroller = container.querySelector('[data-slot="scrollarea"]')!;
      rerender(bar({ defaultValue: applied, loading: true, loaderType: "skeleton" }));
      // The row survives the skeleton rather than being rebuilt under it, which
      // is what keeps a scrolled position and a typed field alive across it.
      expect(container.contains(scroller)).toBe(true);
      expect(scroller.closest("[hidden]")).not.toBeNull();
      expect(scroller.closest("[inert]")).not.toBeNull();
    });

    it("brings an arriving chip into view and never moves the row for one leaving", () => {
      const rects = Element.prototype.getBoundingClientRect;
      const scrollTo = vi.fn();
      try {
        const { container, rerender } = render(bar({ value: { status: ["online"] }, onChange: vi.fn() }));
        const view = viewportOf(container);
        view.scrollTo = scrollTo;
        // The row is 100px of viewport; "status" sits inside it, "user" would
        // land 70px past its right edge.
        Element.prototype.getBoundingClientRect = function (this: HTMLElement) {
          if (this.dataset.slot === "scrollarea-viewport") return box(0, 100);
          const chip = this.dataset.chip;
          return chip ? box(chip === "status" ? 10 : 120, chip === "status" ? 60 : 170) : rects.call(this);
        };
        rerender(bar({ value: applied, onChange: vi.fn() }));
        expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ left: 70, behavior: "smooth" });

        // A chip on its way out stays mounted a beat to collapse; it must not
        // drag the row with it. And the bar mounting with filters already
        // applied saw nothing arrive, so it sits where the caller left it.
        scrollTo.mockClear();
        rerender(bar({ value: { status: ["online"] }, onChange: vi.fn() }));
        expect(scrollTo).not.toHaveBeenCalled();
      } finally {
        Element.prototype.getBoundingClientRect = rects;
      }
    });

    it("reads an arriving chip again once it has finished widening", () => {
      const rects = Element.prototype.getBoundingClientRect;
      const scrollTo = vi.fn();
      try {
        const { container, rerender } = render(bar({ value: { status: ["online"] }, onChange: vi.fn() }));
        const view = viewportOf(container);
        view.scrollTo = scrollTo;
        // The stylesheet inserts a chip at `@starting-style`'s collapsed width and
        // transitions it open, so the frame the chip arrives on is the frame it is
        // narrowest: measured then, "user" is still inside the window and the row
        // would never move for it. Widening is the layout's, not the component's,
        // so the row has to look again when it is over.
        let widened = false;
        Element.prototype.getBoundingClientRect = function (this: HTMLElement) {
          if (this.dataset.slot === "scrollarea-viewport") return box(0, 100);
          const chip = this.dataset.chip;
          if (chip === "user") return widened ? box(90, 140) : box(90, 91);
          return chip ? box(10, 60) : rects.call(this);
        };
        rerender(bar({ value: applied, onChange: vi.fn() }));
        expect(scrollTo).not.toHaveBeenCalled();

        widened = true;
        const node = [...container.querySelectorAll<HTMLElement>("[data-chip]")].find((entry) => entry.dataset.chip === "user");
        expect(node).toBeDefined();
        node?.dispatchEvent(new Event("transitionend"));
        expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ left: 40, behavior: "smooth" });
      } finally {
        Element.prototype.getBoundingClientRect = rects;
      }
    });

    it("jumps rather than glides to a new chip under prefers-reduced-motion", () => {
      const rects = Element.prototype.getBoundingClientRect;
      const realMatchMedia = globalThis.matchMedia;
      const scrollTo = vi.fn();
      try {
        const { container, rerender } = render(bar({ value: { status: ["online"] }, onChange: vi.fn() }));
        const view = viewportOf(container);
        view.scrollTo = scrollTo;
        Element.prototype.getBoundingClientRect = function (this: HTMLElement) {
          if (this.dataset.slot === "scrollarea-viewport") return box(0, 100);
          const chip = this.dataset.chip;
          return chip ? box(chip === "status" ? 10 : 120, chip === "status" ? 60 : 170) : rects.call(this);
        };
        globalThis.matchMedia = () => ({ matches: true, media: "", onchange: null, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: false }) as unknown as ReturnType<typeof matchMedia>;
        rerender(bar({ value: applied, onChange: vi.fn() }));
        expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ left: 70, behavior: "auto" });
      } finally {
        Element.prototype.getBoundingClientRect = rects;
        globalThis.matchMedia = realMatchMedia;
      }
    });

    it("reports where the row stands, so only an edge with more content behind it fades", () => {
      const { container } = render(bar({ defaultValue: applied }));
      const view = viewportOf(container);
      expect(view.dataset.fbScroll).toBe("fit"); // nothing overflows: no fade at all
      const geometry = { scrollWidth: 400, clientWidth: 100, scrollLeft: 0 };
      for (const key of ["scrollWidth", "clientWidth", "scrollLeft"] as const) {
        Object.defineProperty(view, key, { configurable: true, get: () => geometry[key] });
      }
      fireEvent.scroll(view);
      expect(view.dataset.fbScroll).toBe("start");
      geometry.scrollLeft = 150;
      fireEvent.scroll(view);
      expect(view.dataset.fbScroll).toBe("both");
      geometry.scrollLeft = 300; // exactly at the end, within the pixel of slack
      fireEvent.scroll(view);
      expect(view.dataset.fbScroll).toBe("end");
    });

    it("measures chips against the scroll content, so scrolling the row animates nothing", () => {
      // Without the `+ scrollLeft`, a row the reader has scrolled reads as every
      // chip having slid, and the next chip change animates chips nobody
      // touched: `left + scrollLeft` is the position that survives a scroll.
      const lefts = new Map([["status", 100]]);
      const rects = Element.prototype.getBoundingClientRect;
      const animate = vi.fn(() => null as unknown as Animation);
      const scrollTo = vi.fn();
      Element.prototype.animate = animate as unknown as typeof Element.prototype.animate;
      Element.prototype.getBoundingClientRect = function (this: HTMLElement) {
        const left = this.dataset.chip ? lefts.get(this.dataset.chip) ?? 0 : 0;
        return { left, top: 0, right: left, bottom: 0, width: 0, height: 0, x: left, y: 0, toJSON: () => ({}) } as DOMRect;
      };
      try {
        const { container, rerender } = render(bar({ value: { status: ["online"] }, onChange: vi.fn() }));
        const view = viewportOf(container);
        view.scrollTo = scrollTo;
        Object.defineProperty(view, "scrollLeft", { configurable: true, get: () => 40 });
        // The reader has just scrolled 40px, so every chip's viewport-relative
        // left moved by −40 with it — and the new chip lands where the row now
        // stands. Compensated, nothing has moved; uncompensated, "status" is
        // billed a 40px slide it never took.
        lefts.set("status", 60);
        lefts.set("user", 180);
        rerender(bar({ value: applied, onChange: vi.fn() }));
        expect(animate).not.toHaveBeenCalled();
      } finally {
        Element.prototype.getBoundingClientRect = rects;
        delete (Element.prototype as unknown as { animate?: unknown }).animate;
      }
    });
  });
});
