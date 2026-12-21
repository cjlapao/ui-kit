import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import StatCard, {
  STAT_CARD_LOADERS,
  STAT_CARD_PROGRESS_TYPES,
  type StatCardSize,
} from "./StatCard";
import StatHealthCard from "./StatHealthCard";
import StatTile from "./StatTile";
import StatCountTile from "./StatCountTile";
import StatGraphTile from "./StatGraphTile";
import { SURFACE_PADDINGS } from "../theme/Theme";

describe("StatCard — content", () => {
  it("renders label, value and trend", () => {
    const { container } = render(
      <StatCard
        label="Total balance"
        value="$1.42M"
        trend={{ value: "+12.4%", direction: "up" }}
      />,
    );
    expect(container.textContent).toContain("Total balance");
    expect(container.textContent).toContain("$1.42M");
    expect(container.textContent).toContain("+12.4%");
  });

  it("hides an empty label", () => {
    const { container } = render(<StatCard label="" value="$1.42M" />);
    const labelSpans = [...container.querySelectorAll("span")].filter((el) =>
      el.textContent?.includes("Total balance"),
    );
    expect(labelSpans).toHaveLength(0);
    expect(container.textContent).toContain("$1.42M");
  });

  it("hides an empty value", () => {
    const { container } = render(<StatCard label="Total balance" value="" />);
    expect(container.textContent).not.toContain("$");
    expect(container.textContent).toContain("Total balance");
  });

  it("hides the trend when not provided", () => {
    const { container } = render(<StatCard label="A" value="1" />);
    expect(container.querySelector(".rounded-full")).toBeNull();
  });

  it("shows the trend pill when provided", () => {
    const { container } = render(
      <StatCard label="A" value="1" trend={{ value: "-3.1%", direction: "down" }} />,
    );
    const pill = container.querySelector(".rounded-full");
    expect(pill).not.toBeNull();
    expect(pill!.textContent).toContain("-3.1%");
  });

  it("renders an icon chip when an icon is set", () => {
    const { container } = render(<StatCard value="1" icon="Shop" />);
    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBeGreaterThan(0);
  });

  it("renders no icon svg when icon is omitted", () => {
    const { container } = render(<StatCard value="1" />);
    expect(container.querySelectorAll("svg").length).toBe(0);
  });
});

describe("StatCard — no health strip", () => {
  // The ECG strip used to be a `health` prop on every StatCard. It moved out
  // wholesale into StatHealthCard; the prop is gone, not deprecated, so a card
  // never mounts a canvas of its own.
  it("renders no canvas, whatever it is given", () => {
    const { container } = render(
      <StatCard label="Service health" value="99.98%" icon="HealthCheck" />,
    );
    expect(container.querySelector("canvas")).toBeNull();
  });
});

describe("StatCard — sizing and surface", () => {
  it("steps the value font with size", () => {
    const sizes = { sm: "text-xl", md: "text-3xl", lg: "text-4xl" } as const;
    for (const [size, cls] of Object.entries(sizes)) {
      const { container, unmount } = render(
        <StatCard value="1" size={size as "sm" | "md" | "lg"} />,
      );
      expect(container.querySelector(`.${cls}`)).not.toBeNull();
      unmount();
    }
  });

  it("stays a single panel surface", () => {
    const { container } = render(
      <StatCard label="A" value="1" icon="Shop" trend={{ value: "+1%", direction: "up" }} />,
    );
    expect(container.firstElementChild).not.toBeNull();
    expect(container.firstElementChild!.children.length).toBeLessThanOrEqual(1);
  });

  it("covers the full control scale, xs through xl", () => {
    const values = {
      xs: "text-lg",
      sm: "text-xl",
      md: "text-3xl",
      lg: "text-4xl",
      xl: "text-5xl",
    } as const;
    for (const [size, cls] of Object.entries(values)) {
      const { container, unmount } = render(
        <StatCard value="1" size={size as StatCardSize} />,
      );
      expect(container.querySelector(`.${cls}`)).not.toBeNull();
      unmount();
    }
  });
});

describe("StatCard — children", () => {
  it("renders free-form content in the card", () => {
    const { container } = render(
      <StatCard label="Build pipeline">
        <div data-testid="chart">area chart</div>
      </StatCard>,
    );
    expect(container.querySelector('[data-testid="chart"]')).not.toBeNull();
    expect(container.textContent).toContain("area chart");
  });

  it("keeps the label when children are present", () => {
    const { container } = render(
      <StatCard label="Build pipeline" value="42">
        <div>sparkline</div>
      </StatCard>,
    );
    expect(container.textContent).toContain("Build pipeline");
    expect(container.textContent).toContain("42");
    expect(container.textContent).toContain("sparkline");
  });
});

describe("StatCard — gradient", () => {
  const section = (container: HTMLElement) =>
    container.firstElementChild as HTMLElement;

  const chipOf = (container: HTMLElement) =>
    [...container.querySelectorAll("span")].find((el) =>
      typeof el.className === "string" && el.className.includes("bg-white/20"),
    );

  it("paints a dark diagonal gradient from the tone, 950 to 700 through 800", () => {
    const { container } = render(
      <StatCard value="1" gradient tone="violet" />,
    );
    const background = section(container).style.background;
    expect(background).toContain("linear-gradient(135deg");
    expect(background).toContain("var(--color-violet-950)");
    expect(background).toContain("var(--color-violet-800) 50%");
    expect(background).toContain("var(--color-violet-700)");
    expect(section(container).getAttribute("data-gradient")).toBe("true");
  });

  it("uses a neutral gradient when no tone is given", () => {
    const { container } = render(<StatCard value="1" gradient />);
    expect(section(container).style.background).toContain(
      "var(--color-neutral-950)",
    );
  });

  it("keeps the backdrop visible on translucent variants", () => {
    const { container } = render(
      <StatCard value="1" gradient tone="violet" variant="glass" />,
    );
    const background = section(container).style.background;
    expect(background).toContain(
      "color-mix(in srgb, var(--color-violet-950) 60%, transparent)",
    );
    expect(background).toContain(
      "color-mix(in srgb, var(--color-violet-700) 60%, transparent)",
    );
  });

  it("switches the copy to white", () => {
    const { container } = render(<StatCard label="A" value="1" gradient />);
    const valueEl = container.querySelector(".text-white") as HTMLElement;
    expect(valueEl.textContent).toBe("1");
    expect(container.querySelector(".text-white\\/80")).not.toBeNull();
  });

  it("tints the icon chip as white glass", () => {
    const { container } = render(
      <StatCard value="1" icon="Shop" gradient tone="violet" iconBackground />,
    );
    expect(chipOf(container)).toBeTruthy();
  });

  it("keeps a bare icon white on the wash when there is no chip", () => {
    const { container } = render(<StatCard value="1" icon="Shop" gradient />);
    expect(container.innerHTML).not.toContain("bg-white/20");
    // `CustomIcon` wraps its svg in a span of its own; the tinting span is
    // the one above it.
    const glyph = container.querySelector("svg")!.closest("span")!.parentElement!;
    expect(glyph.className).toContain("text-white");
  });

  it("uses a solid trend pill so it reads on the wash", () => {
    const { container } = render(
      <StatCard value="1" gradient trend={{ value: "+1%", direction: "up" }} />,
    );
    // Solid base is "bg-emerald-500 text-white" — the trailing space keeps
    // this from matching the soft variant's "dark:bg-emerald-500/15".
    expect((container.querySelector(".rounded-full") as HTMLElement).className).toContain(
      "bg-emerald-500 ",
    );

    const { container: plain } = render(
      <StatCard value="1" trend={{ value: "+1%", direction: "up" }} />,
    );
    expect((plain.querySelector(".rounded-full") as HTMLElement).className).not.toContain(
      "bg-emerald-500 ",
    );
  });

  it("leaves the surface untouched when gradient is off", () => {
    const { container } = render(<StatCard value="1" tone="violet" />);
    expect(section(container).style.background).toBe("");
    expect(section(container).hasAttribute("data-gradient")).toBe(false);
  });
});

describe("StatCard — progress", () => {
  const spinner = (container: HTMLElement) =>
    container.querySelector('[role="progressbar"]') as HTMLElement;

  const arcOf = (container: HTMLElement) =>
    container.querySelector("circle.progress-spinner-dash");

  it("renders nothing by default", () => {
    const { container } = render(<StatCard value="1" />);
    expect(spinner(container)).toBeNull();
  });

  it("pins an indeterminate spinner, tinted by the card's tone", () => {
    const { container } = render(
      <StatCard value="1" gradient tone="emerald" progress />,
    );
    const bar = spinner(container);
    expect(bar).toBeTruthy();
    expect(bar.getAttribute("aria-valuenow")).toBeNull();
    expect(arcOf(container)?.getAttribute("stroke")).toBe(
      "var(--color-emerald-400)",
    );
  });

  it("uses a neutral progress accent when the card has no tone", () => {
    const { container } = render(<StatCard value="1" progress />);
    expect(arcOf(container)?.getAttribute("stroke")).toBe(
      "var(--color-neutral-400)",
    );
  });

  it("accepts a determinate value and clamps it like ProgressSpinner", () => {
    const { container } = render(<StatCard value="1" progress={64} />);
    const bar = spinner(container);
    expect(bar.getAttribute("aria-valuenow")).toBe("64");
    expect(bar.getAttribute("aria-valuetext")).toBe("64%");
  });

  it("treats 0 as a determinate value, not as off", () => {
    const { container } = render(<StatCard value="1" progress={0} />);
    expect(spinner(container).getAttribute("aria-valuenow")).toBe("0");
  });

  it("right-aligns a lone spinner in the bottom row", () => {
    const { container } = render(<StatCard value="1" progress />);
    const row = spinner(container).parentElement as HTMLElement;
    expect(row.className).toContain("justify-end");
  });
});

describe("StatCard — tone", () => {
  const softChipOf = (container: HTMLElement, tone: string) =>
    [...container.querySelectorAll("span")].find(
      (el) =>
        typeof el.className === "string" &&
        new RegExp(`bg-${tone}-50\\b`).test(el.className),
    );

  it("tints the icon chip from the card tone when iconBackground is set", () => {
    const { container } = render(
      <StatCard value="1" icon="Shop" tone="violet" iconBackground />,
    );
    expect(softChipOf(container, "violet")).toBeTruthy();
  });

  it("lets iconTone override the card tone", () => {
    const { container } = render(
      <StatCard
        value="1"
        icon="Shop"
        tone="violet"
        iconTone="amber"
        iconBackground
      />,
    );
    expect(softChipOf(container, "amber")).toBeTruthy();
    expect(softChipOf(container, "violet")).toBeUndefined();
  });
});

describe("StatCard — icon treatment", () => {
  const titleOf = (container: HTMLElement) =>
    [...container.querySelectorAll("span")].find(
      (el) =>
        typeof el.className === "string" &&
        el.className.includes("font-medium") &&
        el.textContent === "L",
    )!;

  const glyphWrapOf = (container: HTMLElement) =>
    // `CustomIcon` wraps its svg in a span of its own; the card's tinting
    // span is the one above it.
    container.querySelector("svg")!.closest("span")!.parentElement!;

  it("renders the icon bare by default — no chip, tone tints the glyph", () => {
    const { container } = render(<StatCard label="L" value="1" icon="Shop" tone="violet" />);
    expect(container.innerHTML).not.toContain("bg-violet-50");
    expect(glyphWrapOf(container).className).toContain("text-violet-600");
  });

  it("lets iconTone tint the bare glyph", () => {
    const { container } = render(
      <StatCard label="L" value="1" icon="Shop" tone="violet" iconTone="amber" />,
    );
    expect(glyphWrapOf(container).className).toContain("text-amber-600");
  });

  it("puts the icon before the title by default, centred on it", () => {
    const { container } = render(<StatCard label="L" value="1" icon="Shop" />);
    const title = titleOf(container);
    // Icon and title share one `items-center` row, the icon first — and the
    // title carries no half-leading, so the centring is of the glyphs
    // themselves, true whatever the title or icon size.
    expect(title.parentElement!.className).toContain("items-center");
    expect(title.className).toContain("leading-none");
    expect(title.previousElementSibling!.querySelector("svg")).not.toBeNull();
  });

  it("pins the icon top-right with iconPlacement=\"right\"", () => {
    const { container } = render(
      <StatCard label="L" value="1" icon="Shop" iconPlacement="right" />,
    );
    const title = titleOf(container);
    // The title leads the row; the icon sits in the right-hand cluster.
    expect(title.parentElement!.className).toContain("justify-between");
    const iconCluster = title.nextElementSibling!;
    expect(iconCluster.querySelector("svg")).not.toBeNull();
    // It is not the centred left row — the icon is after the title.
    expect(title.parentElement!.firstElementChild).toBe(title);
  });

  it("keeps actions pinned right beside a left icon", () => {
    const { container } = render(
      <StatCard
        label="L"
        value="1"
        icon="Shop"
        actions={<button type="button">act</button>}
      />,
    );
    const row = titleOf(container).parentElement!.parentElement!;
    expect(row.lastElementChild!.querySelector("button")).not.toBeNull();
    expect(row.querySelector("svg")).not.toBeNull();
  });
});

describe("StatCard — title scale", () => {
  const titleOf = (container: HTMLElement) =>
    [...container.querySelectorAll("span")].find(
      (el) =>
        typeof el.className === "string" &&
        el.className.includes("font-medium") &&
        el.textContent === "L",
    )!;

  it("titles a step above the old copy scale", () => {
    const { container } = render(<StatCard label="L" value="1" size="md" />);
    expect(titleOf(container).className).toContain("text-base");
  });

  it("steps the title with the card size", () => {
    const sizes = { xs: "text-xs", sm: "text-sm", md: "text-base", lg: "text-base", xl: "text-lg" } as const;
    for (const [size, cls] of Object.entries(sizes)) {
      const { container, unmount } = render(
        <StatCard label="L" value="1" size={size as "xs"} />,
      );
      expect(titleOf(container).className).toContain(cls);
      unmount();
    }
  });

  it("lets labelSize override it", () => {
    const { container } = render(<StatCard label="L" value="1" labelSize="xl" />);
    expect(titleOf(container).className).toContain("text-lg");
  });

  it("keeps the subtitle on the copy scale", () => {
    const { container } = render(
      <StatCard label="L" value="1" subtitle="sub" size="md" />,
    );
    const subtitle = [...container.querySelectorAll("div")].find(
      (el) => el.textContent === "sub",
    )!;
    expect(subtitle.className).toContain("text-sm");
    expect(subtitle.className).not.toContain("text-base");
  });
});

describe("StatCard — footer divider follows the surface", () => {
  const stripOf = (container: HTMLElement) =>
    container.querySelector(".border-t") as HTMLElement;

  it("takes the alpha hairline over a toned surface", () => {
    // The opaque `-200/-800` hairline is the same hue as a tonal fill one
    // step off — on a neutral tonal card the line was effectively invisible.
    const { container } = render(
      <StatCard label="L" value="1" variant="tonal" tone="neutral" footer={<span>f</span>} />,
    );
    expect(stripOf(container).className).toContain("border-neutral-400/40");
    expect(stripOf(container).className).toContain("dark:border-neutral-500/40");
  });

  it("carries the hue on every toned variant", () => {
    for (const variant of ["subtle", "glass", "simple", "liquid-glass"] as const) {
      const { container, unmount } = render(
        <StatCard label="L" value="1" variant={variant} tone="violet" meta={[{ text: "m" }]} />,
      );
      expect(stripOf(container).className).toContain("border-violet-400/40");
      unmount();
    }
  });

  it("keeps the opaque hairline on plain surfaces", () => {
    const { container } = render(
      <StatCard label="L" value="1" variant="elevated" tone="violet" footer={<span>f</span>} />,
    );
    expect(stripOf(container).className).toContain("border-violet-200");
    expect(stripOf(container).className).not.toContain("400/40");
  });

  it("stays white glass on a gradient", () => {
    const { container } = render(
      <StatCard label="L" value="1" variant="tonal" tone="violet" gradient footer={<span>f</span>} />,
    );
    expect(stripOf(container).className).toContain("border-white/20");
    expect(stripOf(container).className).not.toContain("400/40");
  });
});

describe("StatCard — the revamp", () => {
  it("takes every surface padding", () => {
    for (const padding of SURFACE_PADDINGS) {
      const { container, unmount } = render(
        <StatCard label="L" value={1} padding={padding} />,
      );
      expect(container.firstElementChild).not.toBeNull();
      unmount();
    }
  });

  describe("label and value have their own tone and scale", () => {
    it("tints them independently", () => {
      // `valueTone` used to tint both, so a card could not have a muted label
      // over a coloured figure.
      const { container } = render(
        <StatCard label="L" value={1} labelTone="sky" valueTone="rose" />,
      );
      expect(container.innerHTML).toContain("text-sky-600");
      expect(container.innerHTML).toContain("text-rose-700");
    });

    it("sizes them independently, falling back to the card's size", () => {
      const { container: split, unmount } = render(
        <StatCard label="L" value={1} size="md" valueSize="xl" labelSize="xs" />,
      );
      expect(split.innerHTML).toContain("text-5xl");
      unmount();
      // No override → both follow `size`.
      const { container: inherited } = render(
        <StatCard label="L" value={1} size="xl" />,
      );
      expect(inherited.innerHTML).toContain("text-5xl");
    });
  });

  describe("progress", () => {
    it("offers a spinner and a full-width bar", () => {
      expect(STAT_CARD_PROGRESS_TYPES).toEqual(["spinner", "bar"]);
      const { unmount } = render(
        <StatCard label="L" value={1} progress={60} progressType="bar" />,
      );
      const bar = screen.getByRole("progressbar");
      expect(bar.getAttribute("aria-valuenow")).toBe("60");
      // The bar rendering spans the card and pins to the bottom.
      expect(screen.getByText("Progress")).toBeTruthy();
      unmount();

      render(<StatCard label="L" value={1} progress={60} />);
      // A determinate ProgressSpinner is itself a progressbar, so the two are
      // told apart by the bar's caption — the spinner has none.
      expect(screen.queryByText("Progress")).toBeNull();
    });

    it("syncs the bar to the card's own value", () => {
      // A percentage metric should not have to be written twice.
      render(
        <StatCard label="Quota" value={72} progressType="bar" syncValueToProgress />,
      );
      expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
        "72",
      );
    });

    it("reads a percentage out of a string value too", () => {
      render(
        <StatCard label="Quota" value="72%" progressType="bar" syncValueToProgress />,
      );
      expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
        "72",
      );
    });

    it("ignores a non-numeric value and uses `progress` as given", () => {
      render(
        <StatCard
          label="Region"
          value="eu-west-1"
          progress={30}
          progressType="bar"
          syncValueToProgress
        />,
      );
      expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
        "30",
      );
    });
  });

  describe("loading", () => {
    it("offers the kit's three loaders, skeleton by default", () => {
      expect(STAT_CARD_LOADERS).toEqual(["skeleton", "spinner", "progress"]);
      const { container } = render(<StatCard label="L" value={1} loading />);
      expect(container.innerHTML).toContain("animate-pulse");
      // The skeleton replaces the content rather than covering it.
      expect(container.textContent).not.toContain("L");
    });

    it("still covers the card for the spinner and progress types", () => {
      const { container } = render(
        <StatCard label="L" value={1} loading loaderType="spinner" />,
      );
      expect(container.innerHTML).not.toContain("animate-pulse");
      expect(screen.getAllByRole("status").length).toBeGreaterThan(0);
    });

    it("covers the whole card, not just its padded body", () => {
      // The overlay used to be a child of Panel's *inner content* div, so
      // `absolute inset-0` filled that box — inset by the padding — and
      // `rounded-[inherit]` inherited no radius: a square overlay floating
      // inside a rounded card. It is Panel's own loader now, rendered at the
      // card's level.
      for (const loaderType of ["spinner", "progress"] as const) {
        const { container, unmount } = render(
          <StatCard label="L" value={1} padding="xl" loading loaderType={loaderType} />,
        );
        const overlay = container.querySelector(".absolute.inset-0.z-50");
        expect(overlay).not.toBeNull();
        // A direct child of the card, not buried inside the padded content.
        expect(overlay!.closest("section")).toBe(container.firstElementChild);
        expect(overlay!.className).toContain("rounded-[inherit]");
        unmount();
      }
    });
  });

  describe("readable on a gradient", () => {
    it("gives the progress bar caption the gradient's copy colour", () => {
      // The default neutral caption vanished into the wash — the label and
      // percentage were dark grey on a saturated blue card.
      const { container } = render(
        <StatCard
          label="Quota"
          value={72}
          gradient
          tone="blue"
          progress={72}
          progressType="bar"
        />,
      );
      const caption = screen.getByText("Progress");
      expect(caption.className).toContain("text-white");
      expect(container.innerHTML).toContain("text-white/80");
    });

    it("gives the spinner readout the gradient's copy colour", () => {
      render(
        <StatCard label="Quota" value={72} gradient tone="violet" progress={72} />,
      );
      expect(screen.getByText("72%").className).toContain("text-white");
    });

    it("leaves the neutral copy alone off a gradient", () => {
      render(<StatCard label="Quota" value={72} progress={72} progressType="bar" />);
      expect(screen.getByText("Progress").className).toContain("text-neutral-700");
    });
  });

  describe("decoration", () => {
    it("uses Panel's decoration, not a hand-rolled quarter circle", () => {
      // Was a hard `rounded-bl-[100px]` wash pinned to the corner, silently
      // implied by `icon`.
      const { container } = render(
        <StatCard label="L" value={1} icon="Rocket" decoration="shapes" />,
      );
      expect(container.innerHTML).not.toContain("rounded-bl-[100px]");
    });

    it("is off unless asked, even with an icon", () => {
      const { container } = render(<StatCard label="L" value={1} icon="Rocket" />);
      expect(container.innerHTML).not.toContain("rounded-bl-[100px]");
    });
  });

  describe("health moved to StatHealthCard", () => {
    it("renders the ECG as the card's body", () => {
      const { container } = render(
        <StatHealthCard label="API" state="healthy" bpm={72} />,
      );
      expect(container.querySelector("canvas")).not.toBeNull();
      expect(screen.getByText("API")).toBeTruthy();
    });

    it("still takes everything StatCard takes", () => {
      const { container } = render(
        <StatHealthCard
          label="API"
          state="unhealthy"
          variant="outlined"
          tone="rose"
          padding="lg"
          size="lg"
        />,
      );
      expect(container.innerHTML).toContain("rose");
    });
  });
});

/**
 * `active`, `pulse` and their two hue overrides are `Panel`'s own vocabulary,
 * forwarded and not recomputed: the card already hands the surface its `tone`,
 * so the selection's `borderColor ?? tone` chain, the kit's blue floor and the
 * glow's habit of following the selection all arrive for free. A metric card
 * and a bare panel answering the same four props must look the same at the
 * surface, which is the point of resolving the hues in exactly one place.
 */
describe("StatCard — the hues a card can wear", () => {
  const cardOf = (ui: ReactElement) =>
    render(ui).container.querySelector("section")!;

  const surfaceOf = (ui: ReactElement) => {
    const card = cardOf(ui);
    return {
      cls: card.className,
      glow: card.style.getPropertyValue("--panel-glow"),
      glowDark: card.style.getPropertyValue("--panel-glow-dark"),
      active: card.getAttribute("data-active"),
    };
  };

  /** The hue of the active wash, in the same spelling `Panel`'s tests read. */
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

  it("wears neither rim nor glow until it is asked to", () => {
    const { cls, glow, glowDark, active } = surfaceOf(
      <StatCard label="Revenue" value="$1.42M" tone="cyan" />,
    );
    expect(cls).not.toContain("panel-pulse");
    expect(cls).not.toContain("outline-");
    expect(glow).toBe("");
    expect(glowDark).toBe("");
    expect(active).toBeNull();
  });

  it("breathes the glow in the card's own hue", () => {
    const { cls, glow, glowDark } = surfaceOf(
      <StatCard label="Live users" value="1,204" tone="cyan" pulse />,
    );
    expect(cls).toContain("panel-pulse");
    expect(glow).toBe("var(--color-cyan-500)");
    expect(glowDark).toBe("var(--color-cyan-300)");
  });

  it("lets the glow disagree with the card while the rim keeps its hue", () => {
    const { cls, glow, glowDark } = surfaceOf(
      <StatCard
        label="Failed jobs"
        value="7"
        tone="cyan"
        active
        activeTone="amber"
        pulse
        pulseTone="rose"
      />,
    );
    expect(glow).toBe("var(--color-rose-500)");
    expect(glowDark).toBe("var(--color-rose-300)");
    expect(cls).toContain("outline-amber-500");
    expect(cls).not.toContain("outline-rose-500");
  });

  it("dresses the whole selected state in activeTone, rim and wash together", () => {
    const { cls, active } = surfaceOf(
      <StatCard label="Revenue" value="$1.42M" tone="cyan" activeTone="amber" active />,
    );
    expect(active).toBeDefined();
    expect(cls).toContain("outline-amber-500");
    expect(cls).toContain("dark:outline-amber-400");
    expect(cls).not.toContain("outline-cyan-500");
    expect(surfaceColourOf(cls, "light")).toBe("amber-50");
    expect(surfaceColourOf(cls, "dark")).toBe("amber-500");
  });

  it("selects in the card's own hue when no opinion is given", () => {
    const { cls } = surfaceOf(
      <StatCard label="Revenue" value="$1.42M" tone="cyan" active />,
    );
    expect(cls).toContain("outline-cyan-500");
    expect(surfaceColourOf(cls, "light")).toBe("cyan-50");
  });

  it("floors an untoned card to blue, rim and glow alike", () => {
    const { cls, glow } = surfaceOf(
      <StatCard label="Sessions" value="12" tone="none" active pulse />,
    );
    expect(cls).toContain("outline-blue-500");
    expect(glow).toBe("var(--color-blue-500)");
  });

  it("follows the selection into the glow when only activeTone is given", () => {
    // Selected *and* pulsing says both things in one colour, until `pulseTone`
    // is the licence to split them.
    const { glow } = surfaceOf(
      <StatCard label="Revenue" value="$1.42M" tone="cyan" activeTone="amber" active pulse />,
    );
    expect(glow).toBe("var(--color-amber-500)");
  });

  it("carries the state into every tile that wraps it", () => {
    // `StatGraphTile` forwards with a wholesale `{...props}`, the shape most
    // likely to be tidied into an enumerated list and quietly drop a prop.
    const tiles: ReactElement[] = [
      <StatTile key="tile" label="Revenue" value="$1.42M" tone="cyan" active activeTone="amber" pulse pulseTone="rose" />,
      <StatCountTile key="count" label="Signups" value={12} tone="cyan" active activeTone="amber" pulse pulseTone="rose" />,
      <StatGraphTile
        key="graph"
        label="Traffic"
        data={[{ day: "Mon", views: 12 }]}
        series={[{ key: "views", label: "Views" }]}
        tone="cyan"
        active
        activeTone="amber"
        pulse
        pulseTone="rose"
      />,
    ];
    for (const tile of tiles) {
      const { cls, glow } = surfaceOf(tile);
      expect(cls).toContain("outline-amber-500");
      expect(cls).toContain("panel-pulse");
      expect(glow).toBe("var(--color-rose-500)");
    }
  });

  /** The hue of the hover wash, in either of the two spellings `Panel` writes. */
  const hoverHueOf = (cls: string): string | undefined => {
    for (const token of cls.split(/\s+/)) {
      const utility = token.match(/^hover:bg-([a-z]+)-\d+/);
      const variable = token.match(
        /^hover:\[--ui-surface-color:var\(--color-([a-z]+)-\d+\)\]$/,
      );
      const hue = utility?.[1] ?? variable?.[1];
      if (hue) return hue;
    }
    return undefined;
  };

  /**
   * The pointer asks the selection what to wear, but only the card that *is*
   * selected: a KPI chosen in amber answers the hover in amber too, while its
   * unselected neighbours in the same dashboard keep hovering in their own tone.
   * `hoverColor` remains the way back for a card that should keep hovering in its
   * brand hue.
   */
  it("hovers in the hue the card is chosen in", () => {
    const { cls } = surfaceOf(
      <StatCard
        label="Revenue"
        value="$1.42M"
        tone="cyan"
        active
        activeTone="amber"
        onClick={() => {}}
      />,
    );
    expect(hoverHueOf(cls)).toBe("amber");
    expect(cls).toContain("hover:ring-amber-300/70");
    // The card is still its own hue at rest.
    expect(cls).not.toMatch(/(?:hover|active):bg-cyan-/);

    // The same card with the selection taken away hovers in its own hue again —
    // the follow is the state's, not the hue's, and a grid of neighbours that
    // were all handed the group's `activeTone` depends on that.
    const neighbour = surfaceOf(
      <StatCard
        label="Revenue"
        value="$1.42M"
        tone="cyan"
        activeTone="amber"
        onClick={() => {}}
      />,
    );
    expect(hoverHueOf(neighbour.cls)).toBe("cyan");
    expect(neighbour.cls).not.toContain("hover:ring-amber-300/70");
  });

  it("answers the pointer without being clickable, and only when asked", () => {
    const lifted = cardOf(
      <StatCard label="Revenue" value="$1.42M" tone="cyan" hoverable />,
    );
    expect(hoverHueOf(lifted.className)).toBe("cyan");
    expect(lifted.className).toContain("cursor-pointer");
    // A card nobody clicks stays a card: the hover is an answer to the pointer,
    // not a claim to be a control.
    expect(lifted.getAttribute("role")).toBeNull();

    const still = cardOf(
      <StatCard label="Revenue" value="$1.42M" tone="cyan" />,
    );
    expect(hoverHueOf(still.className)).toBeUndefined();
  });

  it("lets hoverColor overrule the chosen hue, on a card and on a tile", () => {
    const { cls } = surfaceOf(
      <StatCard
        label="Revenue"
        value="$1.42M"
        tone="cyan"
        active
        activeTone="amber"
        hoverColor="rose"
        onClick={() => {}}
      />,
    );
    expect(hoverHueOf(cls)).toBe("rose");
    expect(cls).toContain("outline-amber-500");

    const tile = surfaceOf(
      <StatTile
        label="Revenue"
        value="$1.42M"
        tone="cyan"
        active
        activeTone="amber"
        hoverColor="rose"
        onClick={() => {}}
      />,
    );
    expect(hoverHueOf(tile.cls)).toBe("rose");
    expect(tile.cls).toContain("outline-amber-500");
  });
});

describe("StatCard — mobile format", () => {
  /** Everything the desktop stack draws besides the row's own three parts. */
  const extras = {
    subtitle: "across 3 regions",
    trend: { value: "+12%", direction: "up" as const, label: "vs. last week" },
    meta: [{ text: "updated now" }],
    footer: "Updated just now",
    progress: 40,
    actions: <button type="button">do-it</button>,
    body: <span>body-content</span>,
  };

  const cardOf = (ui: ReactElement) =>
    render(ui).container.querySelector("section")!;

  /**
   * The row when it is drawing two lines. Panel's own body is a column too, so
   * the match needs the row's own `min-w-0` — the thing that lets its word
   * truncate at all.
   */
  const stackedRowOf = (root: HTMLElement | null) =>
    root?.querySelector('[class*="flex min-w-0"][class*="flex-col"]') ?? null;

  it("draws one line — glyph, figure, word — and mounts none of the stack", () => {
    const { container } = render(
      <StatCard format="mobile" icon="Shop" label="Active" value={0} {...extras}>
        child-content
      </StatCard>,
    );
    // The row's own three parts. `0` is a real figure, not emptiness.
    expect(container.textContent).toContain("Active");
    expect(container.textContent).toContain("0");
    expect(container.querySelectorAll("svg").length).toBeGreaterThan(0);
    // Everything else is never mounted — not hidden, absent.
    for (const gone of [
      "across 3 regions",
      "+12%",
      "vs. last week",
      "updated now",
      "Updated just now",
      "do-it",
      "body-content",
      "child-content",
    ]) {
      expect(container.textContent).not.toContain(gone);
    }
    expect(container.querySelector('[role="progressbar"]')).toBeNull();
    expect(container.querySelector('[aria-label="Previous page"]')).toBeNull();
  });

  it("is byte-identical to the default treatment when asked for desktop", () => {
    const props = {
      label: "Total balance",
      value: "$1.42M",
      icon: "Shop",
      tone: "blue" as const,
      trend: { value: "+12%", direction: "up" as const },
      pages: [{ value: 1 }, { value: 2 }],
    };
    const plain = render(<StatCard {...props} />);
    const explicit = render(<StatCard {...props} format="desktop" />);
    expect(explicit.container.innerHTML).toBe(plain.container.innerHTML);
    const mobile = render(<StatCard {...props} format="mobile" />);
    expect(mobile.container.innerHTML).not.toBe(plain.container.innerHTML);
    // The row still reads the page's data — only the arrows disappear.
    expect(mobile.container.textContent).toContain("1");
    expect(mobile.container.querySelector('[aria-label="Previous page"]')).toBeNull();
  });

  it("fills the whole item with the card's tone", () => {
    const card = cardOf(
      <StatCard format="mobile" label="Needs you" value={2} tone="amber" />,
    );
    // The wash arrives through Panel's fill-swap doors, not a loose `bg-*`
    // class, so it *replaces* the variant's white instead of racing it.
    expect(card.className).toMatch(/amber/);
    expect(card.className).toContain("border-amber-300");
    // `elevated` carries the colour without a width; the row adds the width.
    expect(card.classList.contains("border")).toBe(true);
  });

  it("lets the gradient outrank the tone fill", () => {
    const card = cardOf(
      <StatCard format="mobile" label="Uptime" value="99.9%" tone="emerald" gradient />,
    );
    expect(card.style.background).toContain("linear-gradient");
    expect(card.className).not.toContain("border-emerald-300");
    expect(card.classList.contains("border")).toBe(false);
  });

  it("draws the row's own skeleton, not the stacked one", () => {
    const { container } = render(
      <StatCard format="mobile" label="Active" value={7} icon="Shop" loading />,
    );
    expect(container.textContent).not.toContain("Active");
    expect(container.textContent).not.toContain("7");
    const row = container.querySelector('[aria-hidden="true"]');
    expect(row).not.toBeNull();
    // dot, figure bar, word bar — the row's own order, pulsing.
    expect(row!.querySelectorAll(".animate-pulse").length).toBe(3);
  });

  it("keeps the row's shape on failure — message and retry, nothing else", () => {
    const onRetry = vi.fn();
    const { container } = render(
      <StatCard
        format="mobile"
        label="Active"
        value={7}
        icon="Shop"
        error={{ message: "Registry unreachable", onRetry }}
      />,
    );
    expect(container.textContent).toContain("Registry unreachable");
    expect(container.textContent).not.toContain("Active");
    expect(container.textContent).not.toContain("7");
    const retry = [...container.querySelectorAll("button")].find((b) =>
      b.textContent?.includes("Try Again"),
    );
    expect(retry).toBeDefined();
    retry!.click();
    expect(onRetry).toHaveBeenCalled();
  });

  it("keeps the compact chip scale on the row", () => {
    const card = cardOf(
      <StatCard format="mobile" size="sm" icon="Shop" iconBackground value="1" />,
    );
    // `sm` means `h-6` on the row; the stack's `h-8` must not leak in.
    expect(card.querySelector('[class*="h-6"]')).not.toBeNull();
    expect(card.querySelector('[class*="h-8"]')).toBeNull();
  });

  it("dresses the row tighter by default", () => {
    const props = { label: "A", value: "1" };
    // The row's own default is what pinning `xs` / `rounded-sm` draws.
    const auto = render(<StatCard {...props} format="mobile" />);
    const pinned = render(
      <StatCard {...props} format="mobile" padding="xs" corner="rounded-sm" />,
    );
    expect(pinned.container.innerHTML).toBe(auto.container.innerHTML);
    // The stack keeps its roomier default either way.
    const desktop = render(<StatCard {...props} />);
    const desktopPinned = render(<StatCard {...props} padding="md" corner="rounded-lg" />);
    expect(desktopPinned.container.innerHTML).toBe(desktop.container.innerHTML);
    // A caller who pins their own keeps it, on either format.
    const own = render(<StatCard {...props} format="mobile" padding="lg" corner="rounded-xl" />);
    expect(own.container.innerHTML).not.toBe(auto.container.innerHTML);
  });

  it("is still a button when the row has a job", () => {
    render(<StatCard format="mobile" label="A" value="1" onClick={() => {}} />);
    const card = screen.getByRole("button");
    expect(card.tagName).toBe("SECTION");
  });

  /**
   * The row's second shape: the word takes the line below so it reads against
   * the whole card instead of what the glyph and the figure leave.
   */
  it("gives the word the line below, flush with the glyph", () => {
    const card = cardOf(
      <StatCard
        format="mobile"
        icon="Shop"
        label="Blocked loops"
        value={1}
        labelLayout="stacked"
      />,
    );
    const column = stackedRowOf(card);
    expect(column).not.toBeNull();
    // The pair's rhythm: 4 px, because both lines carry `leading-none`.
    expect(column!.className).toContain("gap-1");

    const [figureLine, word] = [...column!.children] as HTMLElement[];
    expect(word.tagName).toBe("SPAN");
    expect(word.textContent).toBe("Blocked loops");
    // The word still stops at an edge — it only moved to a wider one. Same
    // scale, same colour rules as the row beside the figure.
    expect(word.className).toContain("truncate");
    expect(word.className).toContain("text-sm");

    // The first line kept the glyph and the figure; only the word left.
    expect(figureLine.className).toContain("items-center");
    expect(figureLine.querySelector("svg")).not.toBeNull();
    expect(figureLine.textContent).toBe("1");
  });

  it("draws one line until the second one is asked for", () => {
    const props = {
      format: "mobile" as const,
      icon: "Shop" as const,
      label: "Active",
      value: 3,
    };
    // `inline` is the row the card has always drawn, spelled out or not.
    const auto = render(<StatCard {...props} />);
    const inline = render(<StatCard {...props} labelLayout="inline" />);
    expect(inline.container.innerHTML).toBe(auto.container.innerHTML);
    // And the knob really does draw: the stacked row is another tree.
    const stacked = render(<StatCard {...props} labelLayout="stacked" />);
    expect(stacked.container.innerHTML).not.toBe(auto.container.innerHTML);
  });

  it("is ignored by the stack, whose title already has its own line", () => {
    const props = {
      label: "Total balance",
      value: "$1.42M",
      icon: "Shop" as const,
      subtitle: "across 3 regions",
      trend: { value: "+12%", direction: "up" as const },
    };
    for (const format of ["desktop", "tablet"] as const) {
      const plain = render(<StatCard {...props} format={format} />);
      const asked = render(
        <StatCard {...props} format={format} labelLayout="stacked" />,
      );
      expect(asked.container.innerHTML, `${format} drew a second line`).toBe(
        plain.container.innerHTML,
      );
    }
  });

  it("placeholders the shape it is about to become", () => {
    const { container } = render(
      <StatCard
        format="mobile"
        label="Blocked loops"
        value={1}
        icon="Shop"
        loading
        labelLayout="stacked"
      />,
    );
    const row = container.querySelector<HTMLElement>('[aria-hidden="true"]');
    expect(row).not.toBeNull();
    expect(row!.className).toContain("flex-col");
    expect(stackedRowOf(container)).toBe(row);
    // Still dot, figure bar, word bar — just arranged as the card will be.
    expect(row!.querySelectorAll(".animate-pulse").length).toBe(3);
    const [firstLine, wordBar] = [...row!.children] as HTMLElement[];
    expect(firstLine.querySelectorAll(".animate-pulse").length).toBe(2);
    // The word bar is the second line itself, not something inside it.
    expect(wordBar.classList.contains("animate-pulse")).toBe(true);
  });

  it("keeps the failure on one line, where there is no word to place", () => {
    const { container } = render(
      <StatCard
        format="mobile"
        label="Active"
        value={7}
        icon="Shop"
        labelLayout="stacked"
        error={{ message: "Registry unreachable" }}
      />,
    );
    // The message replaces the row's content, so there is nothing to stack:
    // one line, glyph-free, holding the message alone.
    expect(stackedRowOf(container)).toBeNull();
    expect(container.textContent).toContain("Registry unreachable");
    expect(container.textContent).not.toContain("Active");
  });
});

describe("StatCard — tablet format", () => {
  /** The full desktop composition, in the mobile suite's own shape. */
  const stack = {
    label: "Active",
    value: 0,
    icon: "Shop",
    subtitle: "across 3 regions",
    trend: { value: "+12%", direction: "up" as const, label: "vs. last week" },
    meta: [{ text: "updated now" }],
    footer: "Updated just now",
    progress: 40,
    actions: <button type="button">do-it</button>,
    pages: [{ value: 1 }, { value: 2 }],
  };

  it("wears the whole desktop composition — nothing dropped", () => {
    const { container } = render(
      <StatCard format="tablet" {...stack}>
        child-content
      </StatCard>,
    );
    // Everything the mobile row leaves unmounted is here, mounted.
    for (const present of [
      "Active",
      "across 3 regions",
      "+12%",
      "vs. last week",
      "updated now",
      "Updated just now",
      "do-it",
      "child-content",
    ]) {
      expect(container.textContent).toContain(present);
    }
    expect(container.querySelector('[role="progressbar"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Previous page"]')).not.toBeNull();
  });

  it("dresses the rung tighter by default", () => {
    const props = { label: "A", value: "1" };
    // The rung's own default is what pinning `sm` / `rounded-md` draws.
    const auto = render(<StatCard {...props} format="tablet" />);
    const pinned = render(
      <StatCard {...props} format="tablet" padding="sm" corner="rounded-md" />,
    );
    expect(pinned.container.innerHTML).toBe(auto.container.innerHTML);
    // Genuinely its own rung: neither the row's dressing nor the stack's.
    const mobile = render(<StatCard {...props} format="mobile" />);
    const desktop = render(<StatCard {...props} />);
    expect(mobile.container.innerHTML).not.toBe(auto.container.innerHTML);
    expect(desktop.container.innerHTML).not.toBe(auto.container.innerHTML);
    // A caller who pins their own keeps it, on any rung.
    const own = render(
      <StatCard {...props} format="tablet" padding="lg" corner="rounded-xl" />,
    );
    expect(own.container.innerHTML).not.toBe(auto.container.innerHTML);
  });

  it("left the two older rungs byte-for-byte as they were", () => {
    const props = {
      label: "Total balance",
      value: "$1.42M",
      icon: "Shop",
      tone: "blue" as const,
    };
    // The ladder widening touched the accepted values, not the renders:
    // each older rung still matches its own pinned-dressing twin.
    const plain = render(<StatCard {...props} />);
    const desktop = render(<StatCard {...props} format="desktop" />);
    expect(desktop.container.innerHTML).toBe(plain.container.innerHTML);
    const desktopPinned = render(<StatCard {...props} padding="md" corner="rounded-lg" />);
    expect(desktopPinned.container.innerHTML).toBe(plain.container.innerHTML);
    const mobile = render(<StatCard {...props} format="mobile" />);
    const mobilePinned = render(
      <StatCard {...props} format="mobile" padding="xs" corner="rounded-sm" />,
    );
    expect(mobilePinned.container.innerHTML).toBe(mobile.container.innerHTML);
  });
});
