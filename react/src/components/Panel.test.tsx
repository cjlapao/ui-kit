import { describe, it, expect, vi, beforeEach } from "vitest";
import type { ReactElement } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import Panel, { getPanelEdgeChrome } from "./Panel";
import {
  SURFACE_CORNERS,
  TRUE_COLORS,
  TRUE_COLOR_DOT_CLASSES,
  getPanelToneStyles,
  getSurfaceEdgeAccentWidth,
} from "../../../common/theme/Theme";
import { resetA11yWarned } from "../../../common/a11y/warn";

const panelOf = (container: HTMLElement) => container.querySelector("section")!;

/**
 * The hue a translucent fill paints in, whichever spelling that fill arrived
 * in: any alpha-carrying colour is precomposed into the
 * `--ui-surface-color` / `--ui-surface-alpha` pair (see
 * `getSurfaceTransparencyClasses`), the plain utilities keep their own alpha.
 */
const surfaceColourOf = (cls: string, mode: "light" | "dark") => {
  for (const token of cls.split(/\s+/)) {
    const isDark = token.startsWith("dark:");
    if (mode === "dark" ? !isDark : isDark) continue;
    const match = (isDark ? token.slice(5) : token).match(
      /^\[--ui-surface-color:var\(--color-([a-z]+-\d+|white|neutral-\d+)\)\]$/,
    );
    if (match) return match[1];
  }
  return undefined;
};

describe("Panel — outlined border", () => {
  it("draws a hairline border instead of a currentColor ring", () => {
    const { container } = render(
      <Panel variant="outlined" tone="neutral">
        Body
      </Panel>,
    );
    const panel = panelOf(container);

    expect(panel.className).toContain("border");
    expect(panel.className).toContain("border-neutral-200");
    // `ring-1` with no ring colour resolved to currentColor — a near-black rule.
    expect(panel.className).not.toMatch(/(^|\s)ring-1(\s|$)/);
  });

  it("pairs the light hairline with a low-alpha dark one", () => {
    const { container } = render(
      <Panel variant="outlined" tone="blue">
        Body
      </Panel>,
    );

    expect(panelOf(container).className).toContain("border-blue-200");
    expect(panelOf(container).className).toContain("dark:border-blue-500/25");
  });

  it("still honours an explicit borderColor", () => {
    const { container } = render(
      <Panel variant="outlined" borderColor="rose">
        Body
      </Panel>,
    );

    expect(panelOf(container).className).toContain("border-rose-300");
    expect(panelOf(container).className).not.toContain("border-neutral-200");
  });
});

describe("Panel — tonal border", () => {
  /**
   * The two traps this variant fell into on the way here, checked together: a
   * `border-*` colour with no width in the class list paints nothing, and a
   * bare `border` with no colour falls back to `currentColor`. A tonal card
   * needs both halves at once, for every tone.
   */
  it.each(["blue", "lime", "gray", "indigo", "rose"] as const)(
    "gives a %s card a hairline of its own",
    (tone) => {
      const { container } = render(
        <Panel variant="tonal" tone={tone}>
          Body
        </Panel>,
      );
      const cls = panelOf(container).className;

      expect(cls).toMatch(/(?:^|\s)border(?:\s|$)/);
      expect(cls).toContain(`border-${tone}-300`);
      expect(cls).toContain(`dark:border-${tone}-500/25`);
      // The vestigial ring stays pinned transparent: `ring-1` with no ring
      // colour is the near-black rule this kit keeps re-learning.
      expect(cls).toMatch(/(?:^|\s)ring-transparent(?:\s|$)/);
    },
  );

  it("measures its edge against the fill, not the page", () => {
    const { container } = render(
      <Panel variant="tonal" tone="blue">
        Body
      </Panel>,
    );
    const cls = panelOf(container).className;

    // `palette.border`'s dark rung over a `{c}-500/15` fill measures 1.59:1 —
    // a frame, not an edge — and `outlineBorder`'s light rung would have
    // measured 1.06:1 against the `{c}-200/60` fill, i.e. simply not been
    // there. Both are the rungs this token deliberately declines.
    expect(cls).not.toContain("dark:border-blue-500/50");
    expect(cls).not.toContain("border-blue-200");
  });

  it("still honours an explicit borderColor, width and all", () => {
    const { container } = render(
      <Panel variant="tonal" tone="blue" borderColor="rose">
        Body
      </Panel>,
    );
    const cls = panelOf(container).className;

    expect(cls).toContain("border-rose-300");
    expect(cls).not.toContain("border-blue-300");
    expect(cls).toMatch(/(?:^|\s)border(?:\s|$)/);
  });

  it("gives the untinted card the neutral hairline", () => {
    const { container } = render(
      <Panel variant="tonal" tone="none">
        Body
      </Panel>,
    );
    const cls = panelOf(container).className;

    expect(cls).toContain("border-neutral-200");
    expect(cls).toContain("dark:border-white/10");
  });

  it("hands the Popover arrow the same edge it wears", () => {
    // The arrow is a rotated square drawing two border sides; handed
    // `palette.border` it drew a heavier V than the panel it belongs to.
    const tonalEdge = getPanelEdgeChrome("tonal", "blue");
    expect(tonalEdge.border).toBe(getPanelToneStyles("blue").tonalBorder);

    // `simple` is still the chrome-less sibling: its panel has no edge of its
    // own, so its arrow keeps the tone's stronger one to be visible at all.
    expect(getPanelEdgeChrome("simple", "blue").border).toBe(
      getPanelToneStyles("blue").border,
    );
  });
});

describe("Panel — common-property defaults", () => {
  it("stands on the shared scales: sm padding, medium corner, no tint", () => {
    const { container } = render(<Panel variant="outlined">Body</Panel>);
    const panel = panelOf(container);

    // Padding sm, and the medium corner (DEFAULT_SURFACE_CORNER resolves
    // to `rounded-2xl`).
    expect(panel.className).toContain("p-4 sm:p-5");
    expect(panel.className).toContain("rounded-2xl");
    // Untinted is the default; the outlined hairline stays neutral.
    expect(panel.className).toContain("border-neutral-200");
    expect(panel).toHaveAttribute("data-tone", "none");
  });

  it("honours the deprecated `color` prop as an alias of `tone`", () => {
    const { container } = render(
      <Panel variant="outlined" color="rose">
        Body
      </Panel>,
    );
    expect(panelOf(container).className).toContain("border-rose-200");
    expect(panelOf(container)).toHaveAttribute("data-tone", "rose");
  });

  it("loads with the skeleton by default, like every other loader surface", () => {
    const { container } = render(<Panel loading>Body</Panel>);
    expect(container.querySelector(".animate-pulse")).not.toBeNull();
    expect(screen.queryByText("Body")).not.toBeInTheDocument();
  });
});

describe("Panel — glass variants", () => {
  it("gives liquid-glass a border width so its rim renders", () => {
    const { container } = render(
      <Panel variant="liquid-glass" tone="slate">
        Body
      </Panel>,
    );
    const panel = panelOf(container);

    expect(panel.className).toMatch(/(^|\s)border(\s|$)/);
    expect(panel.className).toContain("border-slate-300/50");
  });

  it("uses a neutral rim rather than a saturated tone edge", () => {
    const { container } = render(
      <Panel variant="glass" tone="blue">
        Body
      </Panel>,
    );
    const panel = panelOf(container);

    expect(panel.className).toContain("border-white/50");
    expect(panel.className).not.toContain("border-blue-500");
  });

  it("renders the specular highlight on every glass variant", () => {
    for (const variant of ["glass", "liquid-glass", "default"] as const) {
      const { container, unmount } = render(
        <Panel variant={variant}>Body</Panel>,
      );
      expect(container.querySelector(".via-white\\/60")).not.toBeNull();
      unmount();
    }
  });

  it("omits the highlight when specularMode is none", () => {
    const { container } = render(
      <Panel variant="glass" specularMode="none">
        Body
      </Panel>,
    );
    expect(container.querySelector(".via-white\\/60")).toBeNull();
  });

  it("draws halo as full-bleed layers, not fixed-size corner boxes", () => {
    const { container } = render(
      <Panel variant="liquid-glass" specularMode="halo">
        Body
      </Panel>,
    );

    // The old implementation used two `w-24 h-12` boxes whose linear gradients
    // cut off hard on the inner edges, reading as grey rectangles.
    expect(container.querySelector(".w-24.h-12")).toBeNull();

    const layers = Array.from(
      container.querySelectorAll<HTMLElement>("[aria-hidden='true']"),
    ).filter((el) => el.style.backgroundImage.includes("radial-gradient"));

    expect(layers.length).toBeGreaterThan(0);
    for (const layer of layers) {
      // Full-bleed, so a layer can never contribute an edge of its own.
      expect(layer.className).toContain("inset-0");
      // Every radial stop must reach zero alpha inside the box. jsdom
      // re-serialises rgba() with spaces, hence the loose match.
      expect(layer.style.backgroundImage).toMatch(
        /rgba\(255,\s*255,\s*255,\s*0\)/,
      );
    }
  });

  it("ships a light and a dark halo layer", () => {
    const { container } = render(
      <Panel variant="glass" specularMode="halo">
        Body
      </Panel>,
    );

    const layers = Array.from(
      container.querySelectorAll<HTMLElement>("[aria-hidden='true']"),
    ).filter((el) => el.style.backgroundImage.includes("radial-gradient"));

    expect(layers).toHaveLength(2);
    expect(layers.some((el) => el.className.includes("dark:hidden"))).toBe(
      true,
    );
    expect(layers.some((el) => el.className.includes("dark:block"))).toBe(true);
  });

  it("gives the default variant a dark-mode background", () => {
    const { container } = render(<Panel variant="default">Body</Panel>);
    expect(panelOf(container)).toHaveClass("ui-surface-transparency-none");
    expect(panelOf(container).className).toContain("dark:[--ui-surface-color:var(--color-neutral-900)]");
  });
});

describe("Panel — skeleton loading", () => {
  it("replaces content with placeholders and skips the loader overlay", () => {
    const { container } = render(
      <Panel loading loaderType="skeleton" title="Real title">
        Real body
      </Panel>,
    );

    expect(container.querySelector(".animate-pulse")).not.toBeNull();
    expect(screen.queryByText("Real title")).not.toBeInTheDocument();
    expect(screen.queryByText("Real body")).not.toBeInTheDocument();
    expect(panelOf(container)).toHaveAttribute("aria-busy", "true");
  });

  it("keeps the spinner overlay for the other loader types", () => {
    render(
      <Panel loading loaderType="spinner" title="Real title">
        Real body
      </Panel>,
    );

    expect(screen.getByText("Real title")).toBeInTheDocument();
  });

  it("only draws bars for the slots that were passed", () => {
    const { container: bare } = render(
      <Panel loading loaderType="skeleton" title="T" />,
    );
    const { container: full } = render(
      <Panel
        loading
        loaderType="skeleton"
        title="T"
        subtitle="S"
        description="D"
        badge="B"
        actions={[{ label: "One" }, { label: "Two" }]}
      >
        Body
      </Panel>,
    );

    expect(full.querySelectorAll("span").length).toBeGreaterThan(
      bare.querySelectorAll("span").length,
    );
  });

  it("gives the skeleton its own inset when the card carries padding none", () => {
    // Accordion/CollapsiblePanel render Panel with padding="none"; without a
    // self-inset the bars run flush with the rounded corners and read as
    // overflow (the bug the playground screenshot showed).
    const { container } = render(
      <Panel loading loaderType="skeleton" padding="none">
        <div>content</div>
      </Panel>,
    );
    const skeleton = container.querySelector(".animate-pulse")!;
    expect(skeleton.className).toContain("px-4");
    expect(skeleton.className).toContain("sm:px-5");
  });

  it("honours skeletonLines", () => {
    const { container: few } = render(
      <Panel loading loaderType="skeleton" skeletonLines={1}>
        Body
      </Panel>,
    );
    const { container: many } = render(
      <Panel loading loaderType="skeleton" skeletonLines={6}>
        Body
      </Panel>,
    );

    expect(many.querySelectorAll("span").length).toBe(
      few.querySelectorAll("span").length + 5,
    );
  });

  it("renders normally when not loading", () => {
    const { container } = render(
      <Panel loaderType="skeleton" title="Real title">
        Real body
      </Panel>,
    );

    expect(screen.getByText("Real title")).toBeInTheDocument();
    expect(container.querySelector(".animate-pulse")).toBeNull();
  });
});

/**
 * A Panel with an `onClick` is a card the user can act on — which means it
 * has to answer two questions the tint never had to: who is this card to a
 * screen reader, and whose click was that.
 */
describe("Panel — a clickable card", () => {
  it("becomes a button the keyboard can reach when given an onClick", () => {
    const { container } = render(<Panel onClick={vi.fn()}>Body</Panel>);
    const panel = panelOf(container);

    expect(panel).toHaveAttribute("role", "button");
    expect(panel).toHaveAttribute("tabindex", "0");
    // The shared trigger token, whose ring is inset because Panel clips with
    // `overflow: hidden`.
    expect(panel.className).toContain("focus-visible:ring-2");
    expect(panel.className).toContain("focus-visible:ring-inset");
  });

  it("stays out of the tab order when nothing handles the click", () => {
    const { container } = render(<Panel>Body</Panel>);
    const panel = panelOf(container);

    expect(panel.getAttribute("role")).toBeNull();
    expect(panel.getAttribute("tabindex")).toBeNull();
    expect(panel.className).not.toContain("focus-visible:ring-2");
  });

  it("keeps the click but drops the button when clickable is off", () => {
    const onClick = vi.fn();
    const { container } = render(
      <Panel clickable={false} onClick={onClick}>
        Body
      </Panel>,
    );
    const panel = panelOf(container);

    expect(panel.getAttribute("role")).toBeNull();
    expect(panel.getAttribute("tabindex")).toBeNull();
    fireEvent.click(panel);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("lets the caller's own role and tabIndex win", () => {
    const { container } = render(
      <Panel onClick={vi.fn()} role="group" tabIndex={3}>
        Body
      </Panel>,
    );

    expect(panelOf(container)).toHaveAttribute("role", "group");
    expect(panelOf(container)).toHaveAttribute("tabindex", "3");
  });

  it("stops being a control when disabled, without changing shape", () => {
    const onClick = vi.fn();
    const { container } = render(
      <Panel disabled onClick={onClick}>
        Body
      </Panel>,
    );
    const panel = panelOf(container);

    expect(panel).toHaveAttribute("aria-disabled", "true");
    expect(panel).toHaveAttribute("tabindex", "-1");
    fireEvent.click(panel);
    fireEvent.keyDown(panel, { key: "Enter" });
    expect(onClick).not.toHaveBeenCalled();
  });

  it("shows a pointer for either switch, not only the hover one", () => {
    const flat = render(
      <Panel hoverable={false} onClick={vi.fn()}>
        Body
      </Panel>,
    );
    expect(panelOf(flat.container).className).toContain("cursor-pointer");

    // A hoverable-only panel has always shown a pointer; that stays.
    const hoverOnly = render(<Panel hoverable>Body</Panel>);
    expect(panelOf(hoverOnly.container).className).toContain("cursor-pointer");
  });
});

describe("Panel — how a disabled card says so", () => {
  const sheetOf = (ui: ReactElement) =>
    Array.from(render(ui).container.querySelectorAll("div")).filter((el) =>
      el.className.includes("bg-white/70"),
    );

  it("lays the sheet over the body, which is right on a panel with a surface", () => {
    expect(
      sheetOf(
        <Panel disabled variant="elevated" tone="blue">
          Body
        </Panel>,
      ),
    ).toHaveLength(1);
  });

  it("leaves a flat body alone when the caller brings its own disabled language", () => {
    const onClick = vi.fn();
    const { container } = render(
      <Panel disabled disabledVeil={false} variant="tonal" tone="blue" onClick={onClick}>
        Body
      </Panel>,
    );
    const panel = panelOf(container);

    // No second signal on top of the caller's — and the rectangle that signal
    // used to be is exactly what a flat `tonal` body must not show.
    expect(sheetOf(<Panel disabled disabledVeil={false}>Body</Panel>)).toHaveLength(0);
    // The behaviour half of `disabled` is untouched by the opt-out.
    expect(panel).toHaveAttribute("aria-disabled", "true");
    expect(panel).toHaveAttribute("data-disabled", "true");
    expect(panel).toHaveAttribute("tabindex", "-1");
    expect(panel.className).toContain("cursor-not-allowed");
    fireEvent.click(panel);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("says nothing about disabled on a live card", () => {
    const { container } = render(
      <Panel onClick={vi.fn()} variant="tonal" tone="blue">
        Body
      </Panel>,
    );
    expect(panelOf(container)).not.toHaveAttribute("data-disabled");
    expect(panelOf(container)).not.toHaveAttribute("aria-disabled");
  });
});

describe("Panel — whose click was that", () => {
  it("gives the click to a control in the body, not to the card", () => {
    const onCard = vi.fn();
    const onInner = vi.fn();
    const { container } = render(
      <Panel onClick={onCard}>
        <button type="button" onClick={onInner}>
          Delete
        </button>
      </Panel>,
    );

    // Queried by element, not by name: the card is a `role="button"` named
    // after all of its text, which is "Delete" here too — the very collision
    // the dev warning exists to point at.
    fireEvent.click(container.querySelector("button")!);
    expect(onInner).toHaveBeenCalledTimes(1);
    expect(onCard).not.toHaveBeenCalled();
    expect(panelOf(container)).toBeInTheDocument();
  });

  it("counts the control even when the click lands on its inner text", () => {
    const onCard = vi.fn();
    render(
      <Panel onClick={onCard}>
        <button type="button">
          <span>Delete</span>
        </button>
      </Panel>,
    );

    fireEvent.click(screen.getByText("Delete"));
    expect(onCard).not.toHaveBeenCalled();
  });

  it("does not let the card's own actions fire the card", () => {
    const onCard = vi.fn();
    const onAction = vi.fn();
    render(
      <Panel
        title="Report"
        actions={[{ label: "Archive", onClick: onAction }]}
        onClick={onCard}
      >
        Body
      </Panel>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Archive" }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onCard).not.toHaveBeenCalled();
  });

  it("fires for a click on the card itself", () => {
    const onCard = vi.fn();
    const { container } = render(<Panel onClick={onCard}>Body</Panel>);

    fireEvent.click(screen.getByText("Body"));
    expect(onCard).toHaveBeenCalledTimes(1);
    expect(panelOf(container)).toBeInTheDocument();
  });

  it("honours the opt-out for widgets with no semantics", () => {
    const onCard = vi.fn();
    render(
      <Panel onClick={onCard}>
        <div data-panel-no-click role="presentation">
          <span className="fake-toggle">toggle</span>
        </div>
      </Panel>,
    );

    fireEvent.click(screen.getByText("toggle"));
    expect(onCard).not.toHaveBeenCalled();
  });

  it("does not count a drag across the copy as a click on the card", () => {
    const onCard = vi.fn();
    const { container } = render(<Panel onClick={onCard}>Body</Panel>);
    const panel = panelOf(container);

    fireEvent.mouseDown(panel, { clientX: 10, clientY: 10 });
    fireEvent.mouseUp(panel, { clientX: 180, clientY: 12 });
    fireEvent.click(panel);
    expect(onCard).not.toHaveBeenCalled();

    // A press that ends where it began is still a click.
    fireEvent.mouseDown(panel, { clientX: 10, clientY: 10 });
    fireEvent.mouseUp(panel, { clientX: 11, clientY: 10 });
    fireEvent.click(panel);
    expect(onCard).toHaveBeenCalledTimes(1);
  });

  it("still activates from the keyboard while text is selected", () => {
    // The regression this pins. The first cut asked `window.getSelection()`
    // instead of measuring the pointer, and a real browser showed what that
    // meant: drag-select some copy, press Enter on the focused card, and
    // nothing ever happens — a selection the user made two minutes ago, or
    // somewhere else on the page, holds the card hostage.
    const onCard = vi.fn();
    const spy = vi
      .spyOn(window, "getSelection")
      .mockReturnValue({ isCollapsed: false } as unknown as Selection);
    const { container } = render(<Panel onClick={onCard}>Body</Panel>);

    fireEvent.keyDown(panelOf(container), { key: "Enter" });
    expect(onCard).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});

describe("Panel — activating from the keyboard", () => {
  it("activates on Enter and on Space, as a click", () => {
    const onCard = vi.fn();
    const { container } = render(<Panel onClick={onCard}>Body</Panel>);
    const panel = panelOf(container);

    fireEvent.keyDown(panel, { key: "Enter" });
    fireEvent.keyDown(panel, { key: " " });
    expect(onCard).toHaveBeenCalledTimes(2);
    // A native button produces a click, so the handler sees a mouse event.
    expect(onCard.mock.calls[0][0].type).toBe("click");
  });

  it("keeps Space from scrolling the page", () => {
    const { container } = render(<Panel onClick={vi.fn()}>Body</Panel>);

    // `fireEvent` returns false once the event has been cancelled.
    expect(fireEvent.keyDown(panelOf(container), { key: " " })).toBe(false);
  });

  it("leaves Enter alone when it was typed into a control in the card", () => {
    const onCard = vi.fn();
    render(
      <Panel onClick={onCard}>
        <input type="text" aria-label="Note" />
      </Panel>,
    );

    fireEvent.keyDown(screen.getByLabelText("Note"), { key: "Enter" });
    expect(onCard).not.toHaveBeenCalled();
  });

  it("ignores every other key", () => {
    const onCard = vi.fn();
    const { container } = render(<Panel onClick={onCard}>Body</Panel>);

    fireEvent.keyDown(panelOf(container), { key: "a" });
    expect(onCard).not.toHaveBeenCalled();
  });
});

describe("Panel — a clickable card that hosts controls", () => {
  beforeEach(() => resetA11yWarned());

  it("says so once, and says what to do about it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Panel onClick={vi.fn()}>
        <button type="button">Do it</button>
      </Panel>,
    );
    render(
      <Panel onClick={vi.fn()}>
        <button type="button">Also it</button>
      </Panel>,
    );

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain("clickable={false}");
    warn.mockRestore();
  });

  it("stays silent when the only controls are the card's own actions", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Panel
        title="Report"
        actions={[{ label: "Archive", onClick: vi.fn() }]}
        onClick={vi.fn()}
      >
        Body copy with no controls
      </Panel>,
    );

    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("stays silent when the card is not a button", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Panel clickable={false} onClick={vi.fn()}>
        <button type="button">Do it</button>
      </Panel>,
    );

    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});


describe("Panel — untinted surfaces", () => {
  it("keeps elevated as the default and defaults to no tint", () => {
    const { container } = render(<Panel>Body</Panel>);
    expect(panelOf(container)).toHaveAttribute("data-variant", "elevated");
    expect(panelOf(container)).toHaveAttribute("data-tone", "none");
  });

  it("renders none as a layout-only container and preserves content and padding", () => {
    const { container } = render(<Panel variant="none" padding="md" title="Container">Body</Panel>);
    const panel = panelOf(container);
    expect(panel.className.split(/\s+/).filter(token => /^(?:dark:)?(?:bg-|border(?:-|$)|ring-|shadow|backdrop-)/.test(token))).toEqual([]);
    expect(panel.textContent).toContain("Body");
    expect(panel.textContent).toContain("Container");
    expect(panel.className).toContain("p-6");
  });

  it("tints a borderless container only when explicitly requested", () => {
    const { container } = render(<Panel variant="none" tone="rose">Body</Panel>);
    expect(panelOf(container).className).toContain("--color-rose-50");
    expect(panelOf(container).className).not.toMatch(/(?:^|\s)(?:border|ring-1|shadow-xl)(?:\s|$)/);
  });

  it("explicit none overrides the legacy color alias", () => {
    const { container } = render(<Panel variant="tonal" tone="none" color="rose">Body</Panel>);
    expect(panelOf(container)).toHaveAttribute("data-tone", "none");
    expect(panelOf(container).className).not.toContain("bg-rose");
  });
  it("explicit none overrides the legacy hover tint", () => {
    const { container } = render(<Panel variant="glass" tone="none" color="rose" hoverable>Body</Panel>);
    expect(panelOf(container).className).not.toContain("rose");
  });

});

describe("Panel — hover, pressed and rim", () => {
  /**
   * A clickable card's entire affordance is one background step. Panel wrote
   * `hover:bg-{c}-50 dark:hover:bg-{c}-900/20` regardless of the surface it was
   * laying that step on, so a `tonal` card went *paler* under the pointer in
   * light mode, took a darker wash in dark, and — because that dark shape was
   * never declared to the safelist generator — painted nothing at all.
   *
   * The step arrives in two spellings: the plain utility, or the
   * `--ui-surface-color` / `--ui-surface-alpha` pair that
   * `getSurfaceTransparencyClasses` rewrites it into for any panel whose fill
   * carries alpha, which is every tinted variant. These tests assert the step
   * that will *paint*, not the spelling it paints in.
   */
  const stepFor = (
    cls: string,
    mode: "light" | "dark",
    state: "hover" | "pressed",
  ): string | undefined => {
    const want = state === "hover" ? "hover" : "active";
    let colour: string | undefined;
    let alpha: string | undefined;
    for (const token of cls.split(/\s+/)) {
      const isDark = token.startsWith("dark:");
      const afterMode = isDark ? token.slice("dark:".length) : token;
      if (!afterMode.startsWith(`${want}:`)) continue;
      if (mode === "dark" ? !isDark : isDark) continue;
      const rest = afterMode.slice(want.length + 1);
      const utility = rest.match(/^bg-([a-z]+-\d+)(?:\/(\d+))?$/);
      const varColour = rest.match(/^\[--ui-surface-color:var\(--color-([a-z]+-\d+)\)\]$/);
      const varAlpha = rest.match(/^\[--ui-surface-alpha:(\d+)%\]$/);
      if (utility) {
        colour = utility[1];
        alpha = utility[2];
      } else if (varColour) colour = varColour[1];
      else if (varAlpha) alpha = varAlpha[1];
    }
    return colour ? `${colour}${alpha ? `/${alpha}` : ""}` : undefined;
  };

  const classes = (ui: ReactElement) =>
    panelOf(render(ui).container).className;

  /**
   * The `hoverable` contract, in both directions: an `onClick` is enough on its
   * own to make a card answer the pointer, and the only way to stop it is to
   * pass `hoverable={false}` by hand. The opt-out still leaves the pointer
   * cursor on, because that has followed `onClick` since before `hoverable`
   * existed — switching off the tint must not quietly take the cursor with it.
   */
  it("answers the pointer from onClick alone; only an explicit false turns it off", () => {
    const auto = classes(
      <Panel variant="tonal" tone="blue" onClick={vi.fn()}>
        Body
      </Panel>,
    );
    expect(stepFor(auto, "dark", "hover")).toBe("blue-400/25");
    expect(auto).toMatch(/(?:^|\s)group(?:\s|$)/);

    const off = classes(
      <Panel variant="tonal" tone="blue" hoverable={false} onClick={vi.fn()}>
        Body
      </Panel>,
    );
    for (const mode of ["light", "dark"] as const)
      for (const state of ["hover", "pressed"] as const)
        expect(stepFor(off, mode, state)).toBeUndefined();
    expect(off).not.toMatch(/(?:^|\s)(?:dark:)?hover:ring-/);
    expect(off).toMatch(/(?:^|\s)cursor-pointer(?:\s|$)/);
  });

  it("opts an untinted card out of the veil the same way", () => {
    const veilOf = (ui: ReactElement) =>
      Array.from(render(ui).container.querySelectorAll("div")).some((el) =>
        el.className.includes("group-hover:bg-"),
      );
    expect(veilOf(<Panel onClick={vi.fn()}>Body</Panel>)).toBe(true);
    expect(
      veilOf(
        <Panel hoverable={false} onClick={vi.fn()}>
          Body
        </Panel>,
      ),
    ).toBe(false);
  });

  it("steps a tinted variant off its own fill, not off the top of the ramp", () => {
    const cls = classes(
      <Panel variant="tonal" tone="blue" onClick={vi.fn()}>
        Body
      </Panel>,
    );
    // Rest is `blue-200/60` light, `blue-500/15` dark: deeper going in, lighter
    // coming out — which is 1.22:1 and 1.29:1, both measured.
    expect(stepFor(cls, "light", "hover")).toBe("blue-300/70");
    expect(stepFor(cls, "dark", "hover")).toBe("blue-400/25");
    expect(stepFor(cls, "light", "pressed")).toBe("blue-400/70");
    expect(stepFor(cls, "dark", "pressed")).toBe("blue-400/35");
    // The pair that shipped: `-50` is lighter than a `-200/60` card, and
    // `-900/20` is darker than a `-500/15` one.
    expect(cls).not.toMatch(/(?:bg-|--color-)blue-900/);
    expect(cls).not.toMatch(/(?:^|\s)hover:bg-blue-50(?:\s|$)/);
  });

  it("takes the depth from the variant, so sheer surfaces step less", () => {
    const sheer = classes(
      <Panel variant="glass" tone="blue" onClick={vi.fn()}>
        Body
      </Panel>,
    );
    const deep = classes(
      <Panel variant="tonal" tone="blue" onClick={vi.fn()}>
        Body
      </Panel>,
    );
    expect(stepFor(sheer, "light", "hover")).toBe("blue-200/70");
    expect(stepFor(deep, "light", "hover")).toBe("blue-300/70");
  });

  it("presses one step past the hover, and only when it can be pressed", () => {
    const clickable = classes(
      <Panel variant="tonal" tone="blue" onClick={vi.fn()}>
        Body
      </Panel>,
    );
    expect(stepFor(clickable, "dark", "pressed")).toBe("blue-400/35");

    // A card that cannot be pressed must not flinch under a held pointer.
    const hoverOnly = classes(
      <Panel variant="tonal" tone="blue" hoverable clickable={false}>
        Body
      </Panel>,
    );
    expect(stepFor(hoverOnly, "light", "hover")).toBe("blue-300/70");
    expect(stepFor(hoverOnly, "light", "pressed")).toBeUndefined();
    expect(stepFor(hoverOnly, "dark", "pressed")).toBeUndefined();
  });

  it("ignites the rim the variant actually wears", () => {
    // `tonal` rests on a real 1px border now (`palette.tonalBorder`), so the
    // hover has to deepen *that* property — and deepening it one shade is not
    // enough either: the resting edge is `{c}-300`, so an ignition at
    // `{c}-300/70` would leave the edge lighter than it started.
    const tonal = classes(
      <Panel variant="tonal" tone="blue" hoverable>
        Body
      </Panel>,
    );
    expect(tonal).toContain("hover:border-blue-400");
    expect(tonal).toContain("dark:hover:border-blue-400/50");
    expect(tonal).not.toMatch(/(?:^|\s)(?:dark:)?hover:ring-/);

    const border = classes(
      <Panel variant="outlined" tone="blue" hoverable>
        Body
      </Panel>,
    );
    expect(border).toContain("hover:border-blue-300");
    expect(border).toContain("dark:hover:border-blue-500/50");

    // Glass ignites in its own tone, the way the glass controls already do.
    const glass = classes(
      <Panel variant="glass" tone="blue" hoverable>
        Body
      </Panel>,
    );
    expect(glass).toContain("hover:border-blue-500");
    expect(glass).toContain("dark:hover:border-blue-400");
  });

  it("draws a ring rim inside the edge, where a flush scroller cannot clip it", () => {
    // A ring is a box-shadow: outside the border box it is the first thing an
    // ancestor with `overflow` takes, and a content row is flush with whatever
    // scrolls it — an `ActivityFeed` row measures `left: 0, right: 0` against
    // its nearest clipping ancestor, which is how a hover rim came to paint on
    // two edges out of four. Inset is the same answer the focus ring and the
    // selection rim already gave (`focus-visible:ring-inset`,
    // `outline-2 -outline-offset-2`).
    const tinted = classes(
      <Panel variant="simple" tone="blue" hoverable>
        Body
      </Panel>,
    );
    expect(tinted).toContain("hover:ring-1");
    expect(tinted).toContain("hover:ring-inset");
    expect(tinted).toContain("hover:ring-blue-300/70");
    expect(tinted).toContain("dark:hover:ring-blue-500/30");

    // The width and the inset travel together, tinted or not: an untinted card
    // gets the black/white pair, and it is just as flush as a tinted one.
    const flat = classes(
      <Panel variant="simple" tone="none" hoverable>
        Body
      </Panel>,
    );
    expect(flat).toContain("hover:ring-inset");
    expect(flat).toContain("hover:ring-black/10");
    expect(flat).toContain("dark:hover:ring-white/15");
  });

  it("lifts an untinted card with the veil, at a step you can see", () => {
    const { container } = render(
      <Panel hoverable onClick={vi.fn()}>
        Body
      </Panel>,
    );
    const veil = Array.from(container.querySelectorAll("div")).find((el) =>
      el.className.includes("group-hover:bg-"),
    );
    expect(veil).toBeDefined();
    // 4% white on a dark page measured 1.10:1 — a change, not a hover.
    expect(veil!.className).toContain("dark:group-hover:bg-white/10");
    expect(veil!.className).not.toContain("bg-white/[0.04]");
    expect(veil!.className).toContain("group-active:bg-black/[0.07]");
    expect(veil!.className).toContain("dark:group-active:bg-white/[0.16]");
  });

  it("keeps the same step when the transparency path rewrites it", () => {
    // A panel whose fill carries alpha is painted through `ui-surface-fill`, so
    // the hover has to travel with it as variables — a plain utility beside
    // `ui-surface-fill` fights it for `background-color` instead of feeding it.
    const cls = classes(
      <Panel variant="tonal" tone="blue" transparency="none" onClick={vi.fn()}>
        Body
      </Panel>,
    );
    expect(cls).toContain("ui-surface-fill");
    expect(stepFor(cls, "light", "hover")).toBe("blue-300/70");
    expect(stepFor(cls, "dark", "hover")).toBe("blue-400/25");
    expect(stepFor(cls, "dark", "pressed")).toBe("blue-400/35");
  });

  it("goes quiet when it is disabled", () => {
    const cls = classes(
      <Panel variant="tonal" tone="blue" disabled onClick={vi.fn()}>
        Body
      </Panel>,
    );
    for (const mode of ["light", "dark"] as const)
      for (const state of ["hover", "pressed"] as const)
        expect(stepFor(cls, mode, state)).toBeUndefined();
    expect(cls).not.toMatch(/(?:^|\s)dark:hover:ring-/);
    expect(cls).toContain("cursor-not-allowed");
  });

  it("follows hoverColor for the hue and keeps the depth the theme's", () => {
    const cls = classes(
      <Panel variant="glass" tone="blue" hoverColor="rose" onClick={vi.fn()}>
        Body
      </Panel>,
    );
    expect(stepFor(cls, "light", "hover")).toBe("rose-200/70");
    expect(stepFor(cls, "dark", "hover")).toBe("rose-400/20");
    expect(cls).toContain("hover:border-rose-500");
    // The rest fill and the focus ring keep the Panel's own tone; only the
    // pointer states follow `hoverColor`.
    expect(cls).toContain("bg-blue-50/50");
    expect(cls).not.toMatch(/(?:hover|active):bg-blue-/);
  });

  it("eases the wash with one transition list, not two", () => {
    const tinted = classes(
      <Panel variant="tonal" tone="blue" onClick={vi.fn()}>
        Body
      </Panel>,
    );
    expect(tinted).toMatch(/(?:^|\s)transition-colors(?:\s|$)/);

    const both = classes(
      <Panel variant="tonal" tone="blue" hoverShadow onClick={vi.fn()}>
        Body
      </Panel>,
    );
    // Two `transition-*` utilities on one element leave the winner to the
    // stylesheet's order, and the one that loses snaps.
    expect(both).toContain("transition-[background-color,box-shadow,transform]");
    expect(both).not.toMatch(/(?:^|\s)transition-shadow(?:\s|$)/);
    expect(both).toContain("hover:shadow-xl");
  });

  /**
   * The hue the pointer asks for is the hue the card is *chosen* in — but only
   * while it actually is chosen. A selected card that washes in some other hue
   * under the pointer is two opinions about one card; a whole group of
   * *unchosen* cards hovering in the colour of a state they do not have is the
   * same bug wearing a costume, and a group hands its `activeTone` to every card
   * it owns, so the gate belongs here rather than in every caller. `hoverColor`
   * stays the explicit override above it, and the depth of the step stays the
   * theme's.
   */
  it("hovers in the hue the card is chosen in", () => {
    const cls = classes(
      <Panel
        variant="tonal"
        tone="cyan"
        active
        activeTone="amber"
        onClick={vi.fn()}
      >
        Body
      </Panel>,
    );
    expect(stepFor(cls, "light", "hover")).toBe("amber-300/70");
    expect(stepFor(cls, "dark", "hover")).toBe("amber-400/25");
    expect(stepFor(cls, "light", "pressed")).toBe("amber-400/70");
    expect(cls).toContain("hover:border-amber-400");
    expect(cls).toContain("dark:hover:border-amber-400/50");
    // At rest the card is already wearing the selection hue — a tonal fill
    // arrives rewritten into the variable pair, the spelling that paints (see
    // `stepFor`) — and nothing the pointer does goes back to cyan.
    expect(cls).toMatch(/\[--ui-surface-color:var\(--color-amber-/);
    expect(cls).not.toMatch(/hover:\[--ui-surface-color:var\(--color-cyan-/);
    expect(cls).not.toMatch(/(?:hover|active):bg-cyan-/);
  });

  /**
   * The other half of the gate, and the one a group depends on: `activeTone` is
   * handed to every card in a `MultiSelectPanel`, chosen or not, so an unchosen
   * card must keep hovering in its own tone. Without this the whole grid hovers
   * in the colour of a state only one of them has.
   */
  it("leaves an unchosen card hovering in its own tone, activeTone and all", () => {
    const cls = classes(
      <Panel variant="tonal" tone="cyan" activeTone="amber" onClick={vi.fn()}>
        Body
      </Panel>,
    );
    expect(stepFor(cls, "light", "hover")).toBe("cyan-300/70");
    expect(stepFor(cls, "dark", "hover")).toBe("cyan-400/25");
    expect(cls).toContain("hover:border-cyan-400");
    expect(cls).toContain("dark:hover:border-cyan-400/50");
    expect(cls).not.toMatch(/(?:hover|active):bg-amber-/);
    // The hue is still waiting on the card — it just does not speak until the
    // card is the selected one.
    expect(cls).not.toContain("outline-amber-500");
  });

  it("lets an explicit hoverColor overrule the selection hue", () => {
    const cls = classes(
      <Panel
        variant="tonal"
        tone="cyan"
        active
        activeTone="amber"
        hoverColor="rose"
        onClick={vi.fn()}
      >
        Body
      </Panel>,
    );
    expect(stepFor(cls, "light", "hover")).toBe("rose-300/70");
    expect(cls).toContain("hover:border-rose-400");
    // Which is exactly what `hoverColor` is for: the selection keeps its hue and
    // the pointer is pinned somewhere else by hand. Checked on the property the
    // rim ignites now, so the assertion still means something.
    expect(cls).toContain("outline-amber-500");
    expect(cls).not.toMatch(/(?:^|\s)(?:dark:)?hover:border-amber-/);
  });

  /**
   * `borderColor` feeds the selection hue as well, and on `border`-rim variants
   * the hover ignites a border — so this is the seam a future tidy-up would fold
   * into `activeHue`, repainting every neutral hairline in the kit as an accent
   * nobody asked for. It stays out, and this is the test that keeps it out.
   */
  it("does not take its hover hue from borderColor", () => {
    const cls = classes(
      <Panel
        variant="outlined"
        tone="cyan"
        borderColor="neutral"
        onClick={vi.fn()}
      >
        Body
      </Panel>,
    );
    expect(stepFor(cls, "light", "hover")).toMatch(/^cyan-/);
    expect(cls).toContain("hover:border-cyan-300");
    expect(cls).not.toMatch(/(?:hover|active):bg-neutral-/);

    // It does still dress the selection, which is precisely the temptation.
    const selected = classes(
      <Panel
        variant="outlined"
        tone="cyan"
        borderColor="neutral"
        active
        onClick={vi.fn()}
      >
        Body
      </Panel>,
    );
    expect(selected).toContain("outline-neutral-500");
  });

  it("gives a hue to a card that had none, and the veil to one that has none", () => {
    // The side effect worth naming: an untinted panel with a chosen hue now has
    // a hue, so it takes a real tinted step where it used to take the neutral
    // veil. A panel with no opinions at all must keep the veil.
    const hasVeil = (ui: ReactElement) =>
      Array.from(render(ui).container.querySelectorAll("div")).some((el) =>
        el.className.includes("group-hover:bg-"),
      );

    const chosen = (
      <Panel variant="elevated" active activeTone="emerald" onClick={vi.fn()}>
        Body
      </Panel>
    );
    expect(stepFor(classes(chosen), "light", "hover")).toMatch(/^emerald-/);
    expect(hasVeil(chosen)).toBe(false);

    const bare = <Panel onClick={vi.fn()}>Body</Panel>;
    expect(stepFor(classes(bare), "light", "hover")).toBeUndefined();
    expect(hasVeil(bare)).toBe(true);
  });

  it("stays quiet when disabled, chosen hue or not", () => {
    const cls = classes(
      <Panel
        variant="tonal"
        tone="cyan"
        active
        activeTone="amber"
        disabled
        onClick={vi.fn()}
      >
        Body
      </Panel>,
    );
    for (const mode of ["light", "dark"] as const)
      for (const state of ["hover", "pressed"] as const)
        expect(stepFor(cls, mode, state)).toBeUndefined();
    expect(cls).not.toMatch(/(?:^|\s)(?:dark:)?hover:ring-/);
  });
});

describe("Panel — active state", () => {
  /**
   * `active` is sustained selection, not the pointer: a 2px inset outline rim
   * in the active hue plus a light tone-tinted fill on the variant's own fill
   * scale. The rim is an outline — never a second `border`/`ring` — so it
   * cannot fight the variant's resting width classes for one property, and it
   * paints inside the edge instead of being clipped by `overflow-hidden`.
   *
   * Any fill that carries alpha arrives here already rewritten into the
   * `--ui-surface-color` / `--ui-surface-alpha` pair (see
   * `getSurfaceTransparencyClasses`), so the assertions name the hue the fill
   * paints in that spelling, and the plain-utility spelling for the variants
   * that keep their alpha.
   */
  const classesOf = (ui: ReactElement) =>
    panelOf(render(ui).container).className;

  it("is off by default: no rim, no fill, no data-active", () => {
    const cls = classesOf(<Panel>Body</Panel>);
    expect(cls).not.toMatch(/(?:^|\s)outline-2(?:\s|$)/);
    expect(
      panelOf(render(<Panel>Body</Panel>).container),
    ).not.toHaveAttribute("data-active");
  });

  it("draws the inset rim and the tone fill at a tone", () => {
    const { container } = render(
      <Panel variant="elevated" tone="cyan" active>
        Body
      </Panel>,
    );
    const cls = panelOf(container).className;
    expect(cls).toMatch(/(?:^|\s)outline-2(?:\s|$)/);
    expect(cls).toMatch(/(?:^|\s)-outline-offset-2(?:\s|$)/);
    expect(cls).toContain("outline-cyan-500");
    expect(cls).toContain("dark:outline-cyan-400");
    // The elevated fill slot — `subtleBg` — precomposed into the surface pair.
    expect(surfaceColourOf(cls, "light")).toBe("cyan-50");
    expect(surfaceColourOf(cls, "dark")).toBe("cyan-500");
    // ...and the elevated shadow survives the fill swap.
    expect(cls).toContain("shadow-xl");
    expect(panelOf(container)).toHaveAttribute("data-active", "true");
  });

  it("falls to the kit blue when the card carries no hue at all", () => {
    const cls = classesOf(<Panel active>Body</Panel>);
    expect(cls).toContain("outline-blue-500");
    expect(cls).toContain("dark:outline-blue-400");
    expect(surfaceColourOf(cls, "light")).toBe("blue-50");
  });

  it("wears the borderColor hue over the tone hue", () => {
    const cls = classesOf(
      <Panel tone="cyan" borderColor="rose" active>
        Body
      </Panel>,
    );
    expect(cls).toContain("outline-rose-500");
    expect(cls).not.toContain("outline-cyan-500");
    expect(surfaceColourOf(cls, "light")).toBe("rose-50");
  });

  it("fills on each variant's own scale, not one shared wash", () => {
    // tonal deepens on the tonal step
    const tonal = classesOf(
      <Panel variant="tonal" tone="cyan" active>
        Body
      </Panel>,
    );
    expect(surfaceColourOf(tonal, "light")).toBe("cyan-200");
    expect(tonal).toContain("outline-cyan-500");

    // glass stays glass — high transparency keeps the plain alpha utilities
    const glass = classesOf(
      <Panel variant="glass" tone="cyan" active>
        Body
      </Panel>,
    );
    expect(glass).toContain("bg-cyan-50/50");
    expect(glass).toContain("dark:bg-cyan-500/15");

    // liquid-glass keeps its thinner liquid fill
    const liquid = classesOf(
      <Panel variant="liquid-glass" tone="cyan" active>
        Body
      </Panel>,
    );
    expect(liquid).toContain("bg-cyan-50/30");
    expect(liquid).toContain("dark:bg-cyan-500/10");

    // outlined swaps the white fill but keeps the hairline width
    const outlined = classesOf(
      <Panel variant="outlined" tone="cyan" active>
        Body
      </Panel>,
    );
    expect(outlined).toMatch(/(?:^|\s)border(?:\s|$)/);
    expect(outlined).not.toContain("bg-white/90");
    expect(surfaceColourOf(outlined, "light")).toBe("cyan-50");

    // subtle keeps its plain subtle step
    const subtle = classesOf(
      <Panel variant="subtle" tone="cyan" active>
        Body
      </Panel>,
    );
    expect(subtle).toContain("bg-cyan-50/80");
    expect(subtle).toContain("dark:bg-cyan-500/10");
  });

  it("lets an explicit backgroundColor beat the active fill; the rim still ignites", () => {
    const cls = classesOf(
      <Panel tone="cyan" active backgroundColor="rose">
        Body
      </Panel>,
    );
    // Caller's paint wins — `elevated` maps backgroundColor onto the tonal step.
    expect(surfaceColourOf(cls, "light")).toBe("rose-200");
    expect(cls).not.toContain("[--ui-surface-color:var(--color-cyan-50)]");
    // Selection is still legible.
    expect(cls).toContain("outline-cyan-500");
  });

  it("layers under the hover wash and the pressed step instead of blocking them", () => {
    const cls = classesOf(
      <Panel tone="cyan" active onClick={vi.fn()}>
        Body
      </Panel>,
    );
    expect(cls).toMatch(/(?:^|\s)outline-2(?:\s|$)/);
    // The pointer states still arrive, in either spelling.
    expect(cls).toMatch(
      /hover:(?:bg-cyan-|\[--ui-surface-color:var\(--color-cyan-)/,
    );
    expect(cls).toMatch(
      /active:(?:bg-cyan-|\[--ui-surface-color:var\(--color-cyan-)/,
    );
  });

  it("stays legible under the disabled veil", () => {
    const { container } = render(
      <Panel tone="cyan" active disabled onClick={vi.fn()}>
        Body
      </Panel>,
    );
    const panel = panelOf(container);
    expect(panel.className).toContain("outline-cyan-500");
    expect(panel.className).toMatch(/(?:^|\s)outline-2(?:\s|$)/);
    expect(panel).toHaveAttribute("data-active", "true");
  });
});

describe("Panel — attention pulse", () => {
  /**
   * The Pill's attention call at container scale: an inward box-shadow swell
   * from the section's own rim (the `---- Panel attention pulse ----` rules
   * in styles.css; `styles.contract.test.ts` guards the hook's rule). The
   * hue rides inline `--panel-glow`/`--panel-glow-dark` custom properties so
   * the keyframes stay colour-agnostic and the safelist untouched, and the
   * glow touches neither background nor outline properties — the hover wash,
   * the pressed step and the selection rim all still paint beside it.
   */
  const glowOf = (ui: ReactElement) => {
    const panel = panelOf(render(ui).container);
    return {
      cls: panel.className,
      glow: panel.style.getPropertyValue("--panel-glow"),
      glowDark: panel.style.getPropertyValue("--panel-glow-dark"),
    };
  };

  it("is off by default", () => {
    const { cls, glow, glowDark } = glowOf(<Panel>Body</Panel>);
    expect(cls).not.toContain("panel-pulse");
    expect(glow).toBe("");
    expect(glowDark).toBe("");
  });

  it("swells inward in the accent hue", () => {
    const { cls, glow, glowDark } = glowOf(<Panel tone="cyan" pulse>Body</Panel>);
    expect(cls).toContain("panel-pulse");
    // The hue travels as a custom property, not a class shape — the
    // stylesheet stays colour-agnostic and the safelist stays untouched.
    expect(glow).toBe("var(--color-cyan-500)");
    expect(glowDark).toBe("var(--color-cyan-300)");
  });

  it("follows the accent rule: borderColor, then tone, then the blue floor", () => {
    expect(glowOf(<Panel pulse>Body</Panel>).glow).toBe("var(--color-blue-500)");
    expect(
      glowOf(
        <Panel tone="cyan" borderColor="rose" pulse>
          Body
        </Panel>,
      ).glow,
    ).toBe("var(--color-rose-500)");
  });

  it("a disabled card does not call attention", () => {
    // An attention call on a card the app has dimmed is a contradiction —
    // unlike the selection rim, which stays legible under the veil.
    const { cls, glow } = glowOf(<Panel pulse disabled>Body</Panel>);
    expect(cls).not.toContain("panel-pulse");
    expect(glow).toBe("");
  });

  it("coexists with the selection rim — same hue, different paint layer", () => {
    const { cls, glow } = glowOf(<Panel tone="cyan" active pulse>Body</Panel>);
    expect(cls).toMatch(/(?:^|\s)outline-2(?:\s|$)/);
    expect(cls).toContain("panel-pulse");
    expect(glow).toBe("var(--color-cyan-500)");
  });

  it("pulses on glass — the glow is a box-shadow, so translucent fills suit it", () => {
    expect(
      glowOf(<Panel variant="glass" pulse>Body</Panel>).cls,
    ).toContain("panel-pulse");
    expect(
      glowOf(<Panel variant="liquid-glass" pulse>Body</Panel>).cls,
    ).toContain("panel-pulse");
  });

  it("pulses on a clickable card too — the focus ring is intact", () => {
    const { cls } = glowOf(<Panel pulse onClick={vi.fn()}>Body</Panel>);
    expect(cls).toContain("panel-pulse");
    // The keyframes re-composite the Tailwind shadow variables precisely so
    // this inset ring keeps firing; its classes must survive the glow.
    expect(cls).toContain("focus-visible:ring-2");
  });
});

describe("Panel — the hues a panel can wear", () => {
  /**
   * `activeTone` and `pulseTone` let the selected state and the attention call
   * carry hues the card itself does not: an amber selection on a blue card, a
   * rose demand on a brand-cyan one. Both default into the shared accent rule —
   * the selection to `borderColor ?? tone`, the glow to the selection — so a
   * caller with no opinion gets the one-hue card it always got.
   */
  const classesOf = (ui: ReactElement) =>
    panelOf(render(ui).container).className;
  const glowOf = (ui: ReactElement) => {
    const panel = panelOf(render(ui).container);
    return {
      cls: panel.className,
      glow: panel.style.getPropertyValue("--panel-glow"),
      glowDark: panel.style.getPropertyValue("--panel-glow-dark"),
    };
  };

  it("keeps one hue for rim, fill and glow when neither is asked for", () => {
    const { cls, glow } = glowOf(<Panel tone="cyan" active pulse>Body</Panel>);
    expect(cls).toContain("outline-cyan-500");
    expect(surfaceColourOf(cls, "light")).toBe("cyan-50");
    expect(glow).toBe("var(--color-cyan-500)");
  });

  it("dresses the whole selected state in activeTone, rim and wash together", () => {
    const cls = classesOf(
      <Panel variant="elevated" tone="cyan" activeTone="amber" active>
        Body
      </Panel>,
    );
    expect(cls).toContain("outline-amber-500");
    expect(cls).toContain("dark:outline-amber-400");
    expect(cls).not.toContain("outline-cyan-500");
    // The wash moves with the rim: a card selected in amber is one decision,
    // not an amber outline around a fill still wearing the card's hue.
    expect(surfaceColourOf(cls, "light")).toBe("amber-50");
    expect(surfaceColourOf(cls, "dark")).toBe("amber-500");
  });

  it("prefers activeTone to borderColor, and leaves borderColor the border", () => {
    const cls = classesOf(
      <Panel
        variant="outlined"
        tone="cyan"
        borderColor="rose"
        activeTone="amber"
        active
      >
        Body
      </Panel>,
    );
    expect(cls).toContain("outline-amber-500");
    expect(cls).not.toContain("outline-rose-500");
    // The caller's border hue is untouched — the two props answer different
    // questions, and neither one overrules the other's own surface.
    expect(cls).toContain("border-rose-300");
  });

  it("takes the selection hue off the tone, blue floor and all", () => {
    // An untinted card floors to blue only while nobody has named a hue.
    const cls = classesOf(<Panel tone="none" activeTone="emerald" active>Body</Panel>);
    expect(cls).toContain("outline-emerald-500");
  });

  it("lets the glow answer in its own hue while the rim keeps its own", () => {
    const { cls, glow, glowDark } = glowOf(
      <Panel tone="cyan" active activeTone="amber" pulse pulseTone="rose">
        Body
      </Panel>,
    );
    expect(glow).toBe("var(--color-rose-500)");
    expect(glowDark).toBe("var(--color-rose-300)");
    expect(cls).toContain("outline-amber-500");
    expect(cls).not.toContain("outline-rose-500");
  });

  it("follows the selection into the glow when only activeTone is given", () => {
    // The documented agreement: selected *and* pulsing says both things in one
    // colour, until `pulseTone` is the licence to split them.
    const { glow } = glowOf(
      <Panel tone="cyan" activeTone="amber" active pulse>
        Body
      </Panel>,
    );
    expect(glow).toBe("var(--color-amber-500)");
  });

  it("a dimmed card keeps silent whatever hue it was given", () => {
    const { cls, glow, glowDark } = glowOf(
      <Panel pulse pulseTone="rose" disabled>
        Body
      </Panel>,
    );
    expect(cls).not.toContain("panel-pulse");
    expect(glow).toBe("");
    expect(glowDark).toBe("");
  });

  it("a hue of its own costs the selection none of its other signals", () => {
    const { container } = render(
      <Panel tone="cyan" activeTone="amber" active clickable onClick={vi.fn()}>
        Body
      </Panel>,
    );
    const panel = panelOf(container);
    expect(panel).toHaveAttribute("data-active", "true");
    expect(panel.className).toContain("outline-2");
    // An outline, not a colour alone: the state survives a colour-blind eye,
    // and ARIA for it stays the caller's to publish.
    expect(panel.className).toMatch(/(?:^|\s)-outline-offset-2(?:\s|$)/);
  });
});

describe("Panel — the accentBar edge", () => {
  /**
   * `accentBar` is a piece of the card's left edge wearing one of the 21 true
   * colours: a full-height overlay clipped by the corner, weighted by `corner`
   * the way `ActionPanel`'s accent is, painted with the kit's canonical tone
   * fill. Presence is the switch, and the hue is the caller's — unlike the
   * rest of the card, the bar never follows `tone`.
   */
  const barOf = (container: HTMLElement) =>
    container.querySelector<HTMLElement>("[data-accent-bar]");
  const tokens = (el: HTMLElement) => el.className.split(/\s+/);

  it("draws no bar when accentBar is absent, whatever else the card wears", () => {
    for (const ui of [
      <Panel key="plain">Body</Panel>,
      <Panel key="tinted" tone="emerald">Body</Panel>,
      <Panel key="edges" tone="cyan" borderColor="rose" backgroundColor="amber">
        Body
      </Panel>,
      <Panel key="active" tone="blue" active>
        Body
      </Panel>,
      <Panel key="loading" loading>
        Body
      </Panel>,
      <Panel key="glass" variant="glass" tone="teal">
        Body
      </Panel>,
    ]) {
      expect(barOf(render(ui).container)).toBeNull();
    }
  });

  it.each(TRUE_COLORS)("paints the %s bar in the canonical tone fill", (tone) => {
    const { container } = render(<Panel accentBar={tone}>Body</Panel>);
    const bar = barOf(container)!;
    expect(bar).toHaveAttribute("aria-hidden", "true");
    const classes = tokens(bar);
    expect(classes).toContain("pointer-events-none");
    expect(classes).toContain("absolute");
    expect(classes).toContain("inset-y-0");
    expect(classes).toContain("left-0");
    expect(classes).toContain("z-10");
    expect(classes).toContain("rounded-l-[inherit]");
    for (const cls of TRUE_COLOR_DOT_CLASSES[tone].split(/\s+/)) {
      expect(classes).toContain(cls);
    }
  });

  it("takes no part of the layout: nothing is reserved around it", () => {
    const withBar = render(<Panel accentBar="teal">Body</Panel>).container;
    const bare = render(<Panel>Body</Panel>).container;
    // The section's own classes are identical — the bar is a painted edge, not
    // an inset, so `padding` stays the only word on the body's room.
    expect(panelOf(withBar).className).toBe(panelOf(bare).className);
  });

  it.each(SURFACE_CORNERS)("weights the bar for corner %s", (corner) => {
    const { container } = render(
      <Panel corner={corner} accentBar="blue">
        Body
      </Panel>,
    );
    expect(tokens(barOf(container)!)).toContain(
      getSurfaceEdgeAccentWidth(corner),
    );
  });

  it("gives the auto corner the default radius weight", () => {
    const auto = barOf(
      render(<Panel corner="auto" accentBar="blue">Body</Panel>).container,
    )!;
    const md = barOf(
      render(<Panel corner="rounded-md" accentBar="blue">Body</Panel>).container,
    )!;
    expect(tokens(auto)).toEqual(tokens(md));
  });

  it("keeps its own hue beside borderColor, backgroundColor and active", () => {
    const { container } = render(
      <Panel tone="cyan" borderColor="rose" backgroundColor="amber" active accentBar="teal">
        Body
      </Panel>,
    );
    const bar = barOf(container)!;
    for (const cls of TRUE_COLOR_DOT_CLASSES.teal.split(/\s+/)) {
      expect(tokens(bar)).toContain(cls);
    }
    // No other hue the card wears leaks into the bar — and the card still
    // wears its own: the rim took `borderColor`, the fill took `backgroundColor`.
    expect(bar.className).not.toMatch(/cyan|rose|amber/);
    expect(panelOf(container).className).toContain("rose");
    expect(panelOf(container).className).toContain("amber");
  });

  it("keeps the bar while the skeleton is up and while the card is disabled", () => {
    expect(
      barOf(render(<Panel accentBar="teal" loading>Body</Panel>).container),
    ).not.toBeNull();
    expect(
      barOf(render(<Panel accentBar="teal" disabled>Body</Panel>).container),
    ).not.toBeNull();
  });

  it("takes no clicks — the card still answers through its own edge", () => {
    const onClick = vi.fn();
    const { container } = render(
      <Panel accentBar="teal" onClick={onClick}>
        Body
      </Panel>,
    );
    const bar = barOf(container)!;
    expect(tokens(bar)).toContain("pointer-events-none");
    fireEvent.click(bar);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("Panel — kebab menu", () => {
  /** The kit's built-in English is the resting name — `useKitT` resolves to
   * the built-in engine without a provider (`I18nContext.tsx:119-135`), so
   * the name the reader sees is the name the suite can query by. */
  const kebab = () => screen.getByRole("button", { name: "More options" });
  const KEBAB_ABSENT = () =>
    expect(screen.queryByRole("button", { name: "More options" })).toBeNull();
  const ITEMS = [
    { id: "edit", label: "Edit" },
    { id: "divider", type: "separator" as const },
    { id: "delete", label: "Delete", danger: true },
  ];

  it("writes no kebab when the prop is absent", () => {
    render(<Panel title="Card">Body</Panel>);
    KEBAB_ABSENT();
  });

  it("hangs the kebab in the header with Menu's disclosure ARIA", () => {
    render(<Panel title="Card" menu={{ items: ITEMS }}>Body</Panel>);
    const trigger = kebab();
    // Disclosure belongs to Menu (`Menu.tsx:344-348`) — Panel only supplies
    // the trigger; a hand-written aria here would mean the wiring drifted.
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger.closest("div[data-panel-menu]")).not.toBeNull();
  });

  it("shares the title row: copy left, kebab right, one visual line", () => {
    render(<Panel title="Card" menu={{ items: ITEMS }}>Body</Panel>);
    const row = kebab().closest("div[data-panel-menu]")!.parentElement!;
    expect(row.className).toContain("items-start");
    expect(row.className).toContain("justify-between");
    const heading = row.querySelector("h3");
    expect(heading).not.toBeNull();
    expect(heading!.parentElement!.className).toContain("min-w-0");
    expect(heading!.parentElement!.className).toContain("flex-1");
  });

  it("rides the header top when there is no title to share a row with", () => {
    render(<Panel subtitle="A subtitle" menu={{ items: ITEMS }}>Body</Panel>);
    const row = kebab().closest("div[data-panel-menu]")!.parentElement!;
    expect(row.className).toContain("items-start");
    expect(row.className).toContain("justify-between");
    // The copy keeps the left column; the kebab the right one.
    const column = row.firstElementChild!;
    expect(column.className).toContain("min-w-0");
    expect(column.className).toContain("flex-1");
    expect(column.contains(row.querySelector("p")!)).toBe(true);
  });

  it("still draws the kebab alone in the corner with no header at all", () => {
    render(<Panel menu={{ items: ITEMS }}>Body</Panel>);
    const row = kebab().closest("div[data-panel-menu]")!.parentElement!;
    expect(row.className).toContain("justify-between");
  });

  it("opens the popup on click and dismisses on Escape and outside press", () => {
    render(<Panel title="Card" menu={{ items: ITEMS }}>Body</Panel>);
    fireEvent.click(kebab());
    expect(kebab()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menuitem", { name: "Edit" })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Edit" }), {
      key: "Escape",
    });
    expect(screen.queryByRole("menu")).toBeNull();
    fireEvent.click(kebab());
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("routes row activation through onSelect and dismisses a plain row", () => {
    const onSelect = vi.fn();
    render(<Panel title="Card" menu={{ items: ITEMS, onSelect }}>Body</Panel>);
    fireEvent.click(kebab());
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: "delete" }));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("never activates a clickable card through the kebab", () => {
    const onClick = vi.fn();
    render(
      <Panel title="Card" onClick={onClick} menu={{ items: ITEMS }}>
        Body
      </Panel>,
    );
    fireEvent.click(kebab());
    // The click guard (`:798`, descendant-owned) swallows the card's answer;
    // the popup still opens — the two never compete.
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("inerts the kebab with the card", () => {
    render(<Panel title="Card" disabled menu={{ items: ITEMS }}>Body</Panel>);
    const trigger = kebab();
    expect(trigger).toBeDisabled();
    fireEvent.click(trigger);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("omits the kebab from the skeleton and keeps it under the spinner", () => {
    render(<Panel title="Card" loading menu={{ items: ITEMS }}>Body</Panel>);
    // The skeleton replaces the header, kebab included — a placeholder card
    // whose only real control is a menu would invite a press on nothing.
    KEBAB_ABSENT();
    render(
      <Panel title="Card" loading loaderType="spinner" menu={{ items: ITEMS }}>
        Body
      </Panel>,
    );
    expect(kebab()).toBeInTheDocument();
  });

  it("hands triggerProps to the IconButton and keeps Menu's disclosure on top", () => {
    render(
      <Panel
        title="Card"
        menu={{
          items: ITEMS,
          triggerProps: {
            className: "custom-kebab",
            "aria-label": "Card actions",
            tooltip: undefined,
          },
        }}
      >
        Body
      </Panel>,
    );
    const trigger = screen.getByRole("button", { name: "Card actions" });
    expect(trigger.className).toContain("custom-kebab");
    fireEvent.click(trigger);
    // `triggerLabel` is Panel's; disclosure is Menu's and its clone lands
    // last, so a triggerProps of yours can never silence the popup.
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("hands the card's vocabulary to the popup surface", () => {
    render(
      <Panel
        title="Card"
        menu={{ items: ITEMS, variant: "tonal", tone: "blue", padding: "sm" }}
      >
        Body
      </Panel>,
    );
    fireEvent.click(kebab());
    // The popup is a portal on document.body, so `screen` reaches it even
    // though `container` cannot.
    const surface = screen.getByRole("menu").closest("section")!;
    expect(surface).toHaveAttribute("data-variant", "tonal");
    expect(surface).toHaveAttribute("data-tone", "blue");
    // The menu's own inset rides the `data-menu-padding` div the surface
    // puts inside the Panel — the section stays flush (`padding="none"`).
    expect(
      surface.querySelector("div[data-menu-padding]")!.className,
    ).toContain("p-2");
  });

  it("runs the rows at xs, a step under Menu's own md", () => {
    render(<Panel title="Card" menu={{ items: ITEMS }}>Body</Panel>);
    fireEvent.click(kebab());
    // rowSizes.xs is "px-2 py-1 text-xs" (Menu.tsx:24) — Panel's opinion of
    // what header rows are; none of the md set may ride along.
    const row = screen.getByRole("menuitem", { name: "Edit" });
    expect(row.className).toContain("py-1");
    expect(row.className).toContain("text-xs");
    expect(row.className).not.toContain("py-2");
    expect(row.className).not.toContain("text-sm");
  });

  it("lets menu.size overrule the kebab's xs", () => {
    render(
      <Panel title="Card" menu={{ items: ITEMS, size: "md" }}>
        Body
      </Panel>,
    );
    fireEvent.click(kebab());
    const row = screen.getByRole("menuitem", { name: "Edit" });
    expect(row.className).toContain("py-2");
    expect(row.className).toContain("text-sm");
    expect(row.className).not.toContain("py-1");
  });

  it("takes disclosure from the caller when open is controlled", () => {
    render(<Panel title="Card" menu={{ items: ITEMS, open: true }}>Body</Panel>);
    expect(kebab()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menuitem", { name: "Edit" })).toBeInTheDocument();
  });

  it("passes disclosure callbacks through to Menu untouched", () => {
    const onOpenChange = vi.fn();
    render(
      <Panel title="Card" menu={{ items: ITEMS, onOpenChange }}>
        Body
      </Panel>,
    );
    fireEvent.click(kebab());
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });
});

describe("Panel — size", () => {
  const ITEMS = [{ id: "edit", label: "Edit" }];
  const ACTIONS = [
    { id: "save", label: "Save" },
    { id: "quiet", label: "Quiet" },
  ];
  const kebab = () => screen.getByRole("button", { name: "More options" });
  /**
   * The box a control actually rendered with. Both `Button` (:308) and
   * `IconButton` (:257) publish `data-size`, so the assertion names the wiring
   * instead of re-deriving it from a token string.
   */
  const sizeOf = (el: Element | null) => el?.getAttribute("data-size") ?? null;
  /**
   * Menu's row density, as tokens. A className *substring* is worthless here:
   * `"py-1.5"` contains `"py-1"`, so the xs set and the sm set pass each
   * other's checks and a scale check that looks strict is a tautology.
   */
  const rowTokens = (name: string) =>
    screen.getByRole("menuitem", { name }).className.split(" ");

  it("rests the card's own controls at sm", () => {
    // Before this prop existed the actions defaulted to `md` on their own and
    // the kebab was a hardcoded `sm`. Both now read one prop, and its rest is
    // `sm`: the kebab keeps the box it has always worn, and the actions came
    // down to meet it. That is the one deliberate visual change in this
    // feature, so it is pinned as a decision on record rather than left to be
    // rediscovered in a screenshot.
    render(
      <Panel title="Card" actions={ACTIONS} menu={{ items: ITEMS }}>
        Body
      </Panel>,
    );
    expect(sizeOf(screen.getByRole("button", { name: "Save" }))).toBe("sm");
    expect(sizeOf(screen.getByRole("button", { name: "Quiet" }))).toBe("sm");
    expect(sizeOf(kebab())).toBe("sm");
  });

  it("sets the actions and the kebab together", () => {
    // One prop, one measure: the caller does not size a card's controls twice.
    render(
      <Panel title="Card" size="lg" actions={ACTIONS} menu={{ items: ITEMS }}>
        Body
      </Panel>,
    );
    expect(sizeOf(screen.getByRole("button", { name: "Save" }))).toBe("lg");
    expect(sizeOf(screen.getByRole("button", { name: "Quiet" }))).toBe("lg");
    expect(sizeOf(kebab())).toBe("lg");
  });

  it("lets one action step off the card's scale without taking the kebab", () => {
    render(
      <Panel
        title="Card"
        size="lg"
        actions={[
          { id: "save", label: "Save" },
          { id: "quiet", label: "Quiet", size: "xs" },
        ]}
        menu={{ items: ITEMS }}
      >
        Body
      </Panel>,
    );
    expect(sizeOf(screen.getByRole("button", { name: "Save" }))).toBe("lg");
    expect(sizeOf(screen.getByRole("button", { name: "Quiet" }))).toBe("xs");
    expect(sizeOf(kebab())).toBe("lg");
  });

  it("lets menu.triggerSize move the dots alone", () => {
    // The named field for the common ask: same card, smaller handle. The
    // popup's rows are a different case, pinned separately below.
    render(
      <Panel
        title="Card"
        size="lg"
        actions={ACTIONS}
        menu={{ items: ITEMS, triggerSize: "xs" }}
      >
        Body
      </Panel>,
    );
    expect(sizeOf(kebab())).toBe("xs");
    expect(sizeOf(screen.getByRole("button", { name: "Save" }))).toBe("lg");
  });

  it("keeps the trigger ladder: triggerProps beats triggerSize beats the card", () => {
    // `triggerProps` spreads last because it is the general escape hatch;
    // `triggerSize` is the named half of it, and the card's `size` is the floor
    // under that. Lose the order and the escape hatch stops escaping.
    render(
      <Panel
        title="Card"
        size="lg"
        menu={{
          items: ITEMS,
          triggerSize: "xs",
          triggerProps: { size: "md" },
        }}
      >
        Body
      </Panel>,
    );
    expect(sizeOf(kebab())).toBe("md");
  });

  it("leaves the popup's rows the popup's decision", () => {
    // The scale a card's controls take and the density its rows read at are
    // different questions. A 48px drawer handle does not imply 48px rows: the
    // popup keeps Panel's resting corner density until `menu.size` says
    // otherwise (pinned in the kebab suite above).
    render(<Panel title="Card" size="lg" menu={{ items: ITEMS }}>Body</Panel>);
    fireEvent.click(kebab());
    const tokens = rowTokens("Edit");
    expect(tokens).toContain("px-2");
    expect(tokens).toContain("py-1");
    expect(tokens).toContain("text-xs");
    expect(tokens).not.toContain("py-2.5");
    expect(tokens).not.toContain("text-base");
  });

  it("is not a second inset axis", () => {
    // The guard for the three-scales claim in the prop's own JSDoc: naming the
    // controls' measure must not touch the body's inset, which is `padding`'s
    // alone. Compared against the same card with no `size`, so the assertion
    // cannot drift with the padding scale itself — and it is not vacuous,
    // because the same render proves the controls did move.
    const rest = render(
      <Panel title="Card" padding="sm" actions={ACTIONS}>
        Body
      </Panel>,
    );
    const sized = render(
      <Panel title="Card" padding="sm" size="xl" actions={ACTIONS}>
        Body
      </Panel>,
    );
    expect(sized.container.querySelector("section")!.className).toBe(
      rest.container.querySelector("section")!.className,
    );
    // Queried off each container rather than by role: RTL's `getByRole` binds
    // to the document, and this test deliberately holds two cards at once.
    const saveIn = (root: HTMLElement) =>
      Array.from(root.querySelectorAll("button")).find(
        (button) => button.textContent === "Save",
      ) ?? null;
    expect(sizeOf(saveIn(sized.container))).toBe("xl");
    expect(sizeOf(saveIn(rest.container))).toBe("sm");
  });
});
