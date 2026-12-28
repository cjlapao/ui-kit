import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen, within, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SideMenuLayout, {
  type SideMenuLayoutProps,
} from "./SideMenuLayout";
import type { SideMenuProps } from "./SideMenu";

// DropdownMenu (topItem/footerItem) and Input (search) resolve icons through
// the shared context; a no-op renderer keeps the tests off the real registry.
vi.mock("../contexts/IconContext", () => ({
  useIconRenderer: () => vi.fn(),
}));

// ── Controllable matchMedia ─────────────────────────────────────────────────
let mqlMatches = false;
let mqlListeners: Array<(e: { matches: boolean }) => void> = [];

beforeEach(() => {
  mqlMatches = false;
  mqlListeners = [];
  window.matchMedia = ((query: string) => ({
    get matches() {
      return mqlMatches;
    },
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: (_: string, cb: (e: { matches: boolean }) => void) => {
      mqlListeners.push(cb);
    },
    removeEventListener: (_: string, cb: (e: { matches: boolean }) => void) => {
      mqlListeners = mqlListeners.filter((l) => l !== cb);
    },
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  vi.restoreAllMocks();
});

const setViewportMobile = (mobile: boolean) => {
  mqlMatches = mobile;
  act(() => {
    mqlListeners.forEach((cb) => cb({ matches: mobile }));
  });
};

const MENU_PROPS: SideMenuProps = {
  items: [
    { slug: "dash", label: "Dashboard", path: "/dashboard", icon: "Dashboard" },
  ],
};

const RIGHT_PROPS: SideMenuProps = {
  collapsible: true,
  items: [{ slug: "r1", label: "Right one", path: "/r1", icon: "Info" }],
};

const SECONDARY_PROPS: SideMenuProps = {
  collapsible: true,
  items: [{ slug: "s1", label: "Second", path: "/s1", icon: "Info" }],
};

function renderLayout(props: Partial<SideMenuLayoutProps> = {}) {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <SideMenuLayout
        sideMenuProps={{ ...MENU_PROPS, collapsible: true, title: "Primary" }}
        {...props}
      >
        <p>Body content</p>
      </SideMenuLayout>
    </MemoryRouter>,
  );
}

describe("SideMenuLayout", () => {
  it("joined: keeps its rail and corners when secondary props disappear", () => {
    const view = (secondary?: SideMenuProps) => <MemoryRouter><SideMenuLayout
      sideMenuProps={MENU_PROPS} multiMenuMode="joined" secondarySideMenuProps={secondary}>
      <p>App remains</p>
    </SideMenuLayout></MemoryRouter>;
    const { rerender } = render(view(SECONDARY_PROPS));
    const surface = document.querySelector("[data-joined-surface]");
    const secondary = document.querySelector("[data-joined-secondary]");
    expect(secondary).toHaveStyle({ width: "256px" });
    screen.getByText("Second").closest("a")!.focus();
    rerender(view());
    expect(document.querySelector("[data-joined-surface]")).toBe(surface);
    expect(document.querySelector('[data-joined-role="rail"] aside')).toHaveClass("w-[68px]");
    expect(secondary).toHaveStyle({ width: "0px" });
    expect(secondary).toHaveAttribute("inert");
    expect(screen.getByRole("main")).toHaveFocus();
    expect(screen.getByRole("main").parentElement).toHaveClass("rounded-l-2xl");
    rerender(view(SECONDARY_PROPS));
    expect(secondary).toHaveStyle({ width: "256px" });
    expect(secondary).not.toHaveAttribute("inert");
  });

  it("joined: requests controlled closure with Escape without changing the controlled width", () => {
    const onSecondaryOpenChange = vi.fn();
    renderLayout({ multiMenuMode: "joined", secondarySideMenuProps: SECONDARY_PROPS, secondaryOpen: true, onSecondaryOpenChange });
    fireEvent.keyDown(screen.getByText("Second"), { key: "Escape" });
    expect(onSecondaryOpenChange).toHaveBeenCalledWith(false);
    expect(document.querySelector("[data-joined-secondary]")).toHaveStyle({ width: "256px" });
  });

  it("joined: supports initial closure and uncontrolled Escape closure", () => {
    const { unmount } = renderLayout({ multiMenuMode: "joined", secondarySideMenuProps: SECONDARY_PROPS, defaultSecondaryOpen: false });
    expect(document.querySelector("[data-joined-menu]")).toHaveStyle({ width: "68px" });
    unmount();
    renderLayout({ multiMenuMode: "joined", secondarySideMenuProps: SECONDARY_PROPS });
    fireEvent.keyDown(screen.getByText("Second"), { key: "Escape" });
    expect(document.querySelector("[data-joined-secondary]")).toHaveAttribute("inert");
  });

  it("joined mobile: primary navigation remains available without secondary content", () => {
    setViewportMobile(true);
    renderLayout({ multiMenuMode: "joined" });
    expect(document.querySelector("[data-joined-menu]")).toHaveAttribute("inert");
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(document.querySelector("[data-joined-menu]")).not.toHaveAttribute("inert");
    expect(document.querySelector("[data-joined-secondary]")).toHaveAttribute("inert");
  });
  it("renders the header, body and the primary menu", () => {
    renderLayout({ header: <header>Header bar</header> });
    expect(screen.getByText("Header bar")).toBeInTheDocument();
    expect(screen.getByText("Body content")).toBeInTheDocument();
    expect(screen.getByText("Primary")).toBeInTheDocument();
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
  });

  it("dual: renders a second menu on the right edge", () => {
    renderLayout({ rightSideMenuProps: RIGHT_PROPS });
    expect(screen.getByText("Right one")).toBeInTheDocument();
    expect(document.querySelectorAll("nav")).toHaveLength(2);
    // The right menu's panel is anchored to the right
    const asides = Array.from(document.querySelectorAll("aside"));
    expect(asides).toHaveLength(2);
  });

  it("dual: the right menu keeps its own collapse control", () => {
    renderLayout({ rightSideMenuProps: RIGHT_PROPS });
    // One collapse control per menu
    const collapseButtons = screen.getAllByTitle("Collapse sidebar");
    expect(collapseButtons).toHaveLength(2);
  });

  it("multi: pins the primary to the hover rail, keeps the secondary collapsible", () => {
    renderLayout({ secondarySideMenuProps: SECONDARY_PROPS });
    // The primary (hover rail) has no collapse control; the secondary does.
    const collapseButtons = screen.getAllByTitle("Collapse sidebar");
    expect(collapseButtons).toHaveLength(1);
    expect(screen.getByText("Second")).toBeInTheDocument();
  });

  it("joined: pins both widths, suppresses collapse controls and ignores hover", () => {
    const onToggleCollapse = vi.fn();
    renderLayout({
      multiMenuMode: "joined",
      sideMenuProps: { ...MENU_PROPS, title: "Primary", openOnHover: true, collapsible: "offcanvas", collapsed: false, onToggleCollapse },
      secondarySideMenuProps: { ...SECONDARY_PROPS, collapsed: true, openOnHover: true },
    });
    const rail = document.querySelector('[data-joined-role="rail"] aside')!;
    const panel = document.querySelector('[data-joined-role="panel"] aside')!;
    expect(rail).toHaveClass("w-[68px]");
    expect(panel).toHaveClass("w-full", "rounded-l-2xl");
    expect(screen.queryByTitle("Collapse sidebar")).not.toBeInTheDocument();
    expect(screen.queryByTitle("Expand sidebar")).not.toBeInTheDocument();
    expect(screen.getByTitle("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Second")).toBeVisible();
    fireEvent.mouseEnter(rail);
    expect(rail).toHaveClass("w-[68px]");
    expect(onToggleCollapse).not.toHaveBeenCalled();
  });

  it("joined: routes selection through consumer callbacks and honors active slugs", () => {
    const onItemSelect = vi.fn((_, event) => event.preventDefault());
    renderLayout({
      multiMenuMode: "joined",
      sideMenuProps: { ...MENU_PROPS, activeItemSlug: "dash", onItemSelect },
      secondarySideMenuProps: SECONDARY_PROPS,
    });
    const link = screen.getByTitle("Dashboard");
    expect(link).toHaveAttribute("aria-current", "page");
    fireEvent.click(link);
    expect(onItemSelect).toHaveBeenCalledWith(expect.objectContaining({ slug: "dash" }), expect.anything());
  });

  it("joined: keeps the rail account dropdown interactive", () => {
    const onSelect = vi.fn();
    renderLayout({
      multiMenuMode: "joined",
      sideMenuProps: {
        ...MENU_PROPS,
        footerItem: {
          label: "Account",
          icon: "User",
          menu: [{ label: "Settings", value: "settings" }],
          onSelect,
        },
      },
      secondarySideMenuProps: SECONDARY_PROPS,
    });
    fireEvent.click(screen.getByRole("button", { name: "Account" }));
    fireEvent.click(screen.getByText("Settings"));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ value: "settings" }));
    expect(document.querySelector('[data-joined-role="rail"] aside')).toHaveClass("w-[68px]");
  });

  it("joined mobile: both levels share one drawer; rail selection stays open and secondary selection dismisses", () => {
    setViewportMobile(true);
    renderLayout({ multiMenuMode: "joined", secondarySideMenuProps: SECONDARY_PROPS });
    const drawer = document.querySelector("[data-joined-menu]")!;
    expect(drawer).toHaveAttribute("inert");
    fireEvent.click(screen.getByLabelText("Open menu"));
    expect(drawer).not.toHaveAttribute("inert");
    expect(drawer.querySelectorAll("aside")).toHaveLength(2);
    fireEvent.click(screen.getByTitle("Dashboard"));
    expect(drawer).not.toHaveAttribute("inert");
    fireEvent.click(screen.getByText("Second"));
    expect(drawer).toHaveAttribute("inert");
  });

  it("joined mobile: closes with Escape or the close button and restores desktop composition", () => {
    setViewportMobile(true);
    renderLayout({ multiMenuMode: "joined", secondarySideMenuProps: SECONDARY_PROPS });
    const drawer = document.querySelector("[data-joined-menu]")!;
    fireEvent.click(screen.getByLabelText("Open menu"));
    fireEvent.keyDown(drawer, { key: "Escape" });
    expect(drawer).toHaveAttribute("inert");
    fireEvent.click(screen.getByLabelText("Open menu"));
    fireEvent.click(screen.getByLabelText("Close menu"));
    expect(drawer).toHaveAttribute("inert");
    setViewportMobile(false);
    expect(drawer).not.toHaveAttribute("inert");
    expect(screen.queryByLabelText("Open menu")).not.toBeInTheDocument();
    expect(document.querySelector('[data-joined-role="rail"] aside')).toHaveClass("w-[68px]");
  });

  it("joined mobile: the close button centres over the rail-only drawer and takes the corner once the panel opens", () => {
    setViewportMobile(true);
    const { unmount } = renderLayout({
      multiMenuMode: "joined",
      defaultSecondaryOpen: false,
      secondarySideMenuProps: SECONDARY_PROPS,
    });
    fireEvent.click(screen.getByLabelText("Open menu"));
    const band = screen.getByLabelText("Close menu").parentElement!;
    // Rail-only drawer: the button rides the rail's centre, floating in the
    // middle of its band (symmetric padding, as in the toggle bar).
    expect(band).toHaveClass("justify-center", "px-3", "py-2");
    expect(band).not.toHaveClass("justify-end");
    unmount();

    renderLayout({ multiMenuMode: "joined", secondarySideMenuProps: SECONDARY_PROPS });
    fireEvent.click(screen.getByLabelText("Open menu"));
    const wide = screen.getByLabelText("Close menu").parentElement!;
    // With the secondary panel open it is a drawer corner again.
    expect(wide).toHaveClass("justify-end", "py-2", "px-3");
  });

  it("mobile: the toggle bar appears and opens the primary drawer", () => {
    setViewportMobile(true);
    renderLayout();
    const drawer = document.querySelector("aside") as HTMLElement;
    expect(drawer).toHaveAttribute("inert");

    fireEvent.click(screen.getByLabelText("Open menu"));
    expect(drawer).not.toHaveAttribute("inert");
  });

  it("mobile: shows a right-menu toggle when a right menu exists", () => {
    setViewportMobile(true);
    renderLayout({ rightSideMenuProps: RIGHT_PROPS });
    const asides = Array.from(document.querySelectorAll("aside"));
    expect(asides).toHaveLength(2);

    fireEvent.click(screen.getByLabelText("Open right menu"));
    // The right drawer (last aside) is the one that opened
    expect(asides[1]).not.toHaveAttribute("inert");
    expect(asides[0]).toHaveAttribute("inert");
  });

  it("mobile: the toggle bar parks its buttons right by default; left on request", () => {
    setViewportMobile(true);
    const { unmount } = renderLayout();
    // The buttons' flex parent is the bar itself (buttons are its direct children).
    expect(screen.getByLabelText("Open menu").parentElement).toHaveClass("justify-end");
    unmount();

    renderLayout({ mobileToggleAlign: "left" });
    expect(screen.getByLabelText("Open menu").parentElement).toHaveClass("justify-start");
    expect(screen.getByLabelText("Open menu").parentElement).not.toHaveClass("justify-end");
  });

  it("mobile: the toggle bar sits at the top seam by default and drops below the body on request", () => {
    setViewportMobile(true);
    const { unmount } = renderLayout();
    const bar = screen.getByLabelText("Open menu").parentElement!;
    // The seam is an overlay inside the bar, never a border on it — a border
    // would eat a pixel of the box the buttons centre within.
    expect(bar).not.toHaveClass("border-b", "border-t");
    expect(bar).not.toHaveClass("order-last");
    expect(bar.querySelector("[data-toggle-seam]")).toHaveClass("bottom-0");
    unmount();

    renderLayout({ mobileTogglePosition: "bottom" });
    const dropped = screen.getByLabelText("Open menu").parentElement!;
    expect(dropped).toHaveClass("order-last");
    expect(dropped.querySelector("[data-toggle-seam]")).toHaveClass("top-0");
  });

  it("format=mobile pins the shell on a desktop viewport: bar and drawer without a narrow window", () => {
    renderLayout({ format: "mobile" });
    const open = screen.getByLabelText("Open menu");
    expect(open).toBeInTheDocument();
    const drawer = document.querySelector("aside")!;
    expect(drawer).toHaveAttribute("inert");
    fireEvent.click(open);
    expect(drawer).not.toHaveAttribute("inert");
  });

  it.each(["desktop", "tablet"] as const)(
    "format=%s docks the shell and drops the bar on a mobile viewport",
    (format) => {
      // The docked rungs of the ladder share one composition, so both assert
      // the same thing: no bar, a docked (never inert) aside.
      setViewportMobile(true);
      renderLayout({ format });
      expect(screen.queryByLabelText("Open menu")).not.toBeInTheDocument();
      expect(document.querySelector("aside")).not.toHaveAttribute("inert");
    },
  );
});

describe("toggle bar icons", () => {
  it("carries tagged rows to the bar, badge and all", () => {
    setViewportMobile(true);
    renderLayout({
      sideMenuProps: {
        items: [
          { slug: "dash", label: "Dashboard", path: "/dashboard", icon: "Dashboard" },
          {
            slug: "jobs",
            label: "Jobs",
            path: "/jobs",
            icon: "Jobs",
            badge: 7,
            toggleBar: true,
          },
          {
            slug: "ghost",
            label: "Ghost",
            path: "/ghost",
            icon: "Info",
            toggleBar: true,
            hidden: true,
          },
          {
            slug: "secret",
            label: "Secret",
            path: "/secret",
            icon: "Info",
            toggleBar: true,
            guards: [{ type: "claim", claim: "nope" }],
          },
        ],
        guardEvaluator: () => false,
      },
    });
    // Scope to the bar: the drawer's rows wear the same labels.
    const bar = document.querySelector("[data-toggle-bar]") as HTMLElement;
    const tile = within(bar).getByRole("link", { name: "Jobs" });
    expect(tile).toHaveAttribute("href", "/jobs");
    expect(within(tile).getByText("7")).toBeInTheDocument();
    // Hidden and guarded rows stay out of the bar, untagged rows never join.
    expect(within(bar).queryByRole("link", { name: "Ghost" })).toBeNull();
    expect(within(bar).queryByRole("link", { name: "Secret" })).toBeNull();
    expect(within(bar).queryByRole("link", { name: "Dashboard" })).toBeNull();
  });

  it("marks the tile of the route you are on", () => {
    setViewportMobile(true);
    render(
      <MemoryRouter initialEntries={["/jobs"]}>
        <SideMenuLayout
          sideMenuProps={{
            items: [
              { slug: "jobs", label: "Jobs", path: "/jobs", icon: "Jobs", toggleBar: true },
            ],
          }}
        >
          <p>Body</p>
        </SideMenuLayout>
      </MemoryRouter>,
    );
    const bar = document.querySelector("[data-toggle-bar]") as HTMLElement;
    expect(within(bar).getByRole("link", { name: "Jobs" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("says nothing when no row asks", () => {
    setViewportMobile(true);
    renderLayout();
    // The centred group only mounts for tagged rows.
    expect(document.querySelector("[data-toggle-bar]")).toBeNull();
  });

  it("spaces the tiles by mobileToggleGap", () => {
    setViewportMobile(true);
    renderLayout({
      sideMenuProps: {
        items: [
          { slug: "a", label: "A", path: "/a", icon: "Info", toggleBar: true },
          { slug: "b", label: "B", path: "/b", icon: "Info", toggleBar: true },
        ],
      },
      mobileToggleGap: 16,
    });
    expect(document.querySelector("[data-toggle-bar]")).toHaveStyle({ gap: "16px" });
  });

  it("defaults the tiles to eight pixels apart", () => {
    setViewportMobile(true);
    renderLayout({
      sideMenuProps: {
        items: [
          { slug: "a", label: "A", path: "/a", icon: "Info", toggleBar: true },
          { slug: "b", label: "B", path: "/b", icon: "Info", toggleBar: true },
        ],
      },
    });
    expect(document.querySelector("[data-toggle-bar]")).toHaveStyle({ gap: "8px" });
  });

  it("floats the bar at mobileToggleHeight", () => {
    setViewportMobile(true);
    renderLayout({
      sideMenuProps: {
        items: [
          { slug: "a", label: "A", path: "/a", icon: "Info", toggleBar: true },
        ],
      },
      mobileToggleHeight: 64,
    });
    const group = document.querySelector("[data-toggle-bar]") as HTMLElement;
    expect(group.parentElement).toHaveStyle({ height: "64px" });
  });

  it("defaults the bar to forty-four pixels tall", () => {
    setViewportMobile(true);
    renderLayout({
      sideMenuProps: {
        items: [
          { slug: "a", label: "A", path: "/a", icon: "Info", toggleBar: true },
        ],
      },
    });
    const group = document.querySelector("[data-toggle-bar]") as HTMLElement;
    expect(group.parentElement).toHaveStyle({ height: "44px" });
  });
});
