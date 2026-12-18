/**
 * Guards for the Spinner stage, its plate and the component it mounts.
 *
 * A spinner's whole life is its `class` attribute plus one text node, so this file
 * reads classes off the two spans the kit rendered — the animation, the painted
 * edges, the border width — rather than trusting the playground state that produced
 * them. The expected class strings are parsed out of `Spinner.tsx` itself, so a page
 * that drifted from the component would fail here rather than agree with itself.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { CONTROL_SIZES, Panel, Spinner, TRUE_COLORS } from "@cjlapao/ui-kit";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { SpinnerPlayground } from "./SpinnerPlayground";
import {
  SPINNER_FIELDS,
  SPINNER_FIELD_IDS,
  SPINNER_LEVER_IDS,
  colorOf,
  labelOf,
  sizeOf,
  thicknessOf,
  variantOf,
  COLOR_OPTIONS,
  SIZE_OPTIONS,
  THICKNESS_OPTIONS,
  VARIANT_OPTIONS,
} from "./spinnerPlayground";
import {
  READOUT_ROWS,
  STAGE_CAPTION,
  STAGE_LABEL_NOTE,
  STAGE_READOUT,
  STAGE_SILENT_NOTE,
  STAGE_UNMEASURED,
  measureOf,
} from "./spinnerFixture";

const walkUpForCheckout = (from: string): string | null => {
  let dir = from;
  for (let step = 0; step < 12; step += 1) {
    if (existsSync(join(dir, ".git"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
};

/**
 * The checkout, found by walking up from wherever the runner started. Read by
 * path rather than by `new URL(relative, import.meta.url)`: under this vitest
 * setup that second form reaches `readFileSync` as a non-file URL and throws.
 */
const REPO_ROOT =
  walkUpForCheckout(process.cwd()) ??
  walkUpForCheckout(dirname(new URL(import.meta.url).pathname)) ??
  (() => {
    throw new Error("no git checkout above the test");
  })();

/** Read a file of the checkout by its repo-relative path. */
const repoFile = (relative: string): string => readFileSync(join(REPO_ROOT, relative), "utf8");

const SPINNER_SOURCE = repoFile("react/src/components/Spinner.tsx");
const STYLESHEET = repoFile("react/src/styles.css");

afterEach(cleanup);

/* ── the kit's own tables, parsed out of the component ─────────────────────── */

const sliceBraces = (text: string, from: number): string => {
  let depth = 0;
  let index = text.indexOf("{", from);
  const start = index;
  while (index < text.length) {
    if (text[index] === "{") depth += 1;
    if (text[index] === "}") depth -= 1;
    if (depth === 0) return text.slice(start, index + 1);
    index += 1;
  }
  throw new Error("unbalanced braces in the component's size table");
};

interface SizeRow {
  diameter: string;
  border: Record<string, string>;
}

/** The private `sizeTokens` table, read from the component rather than copied. */
const sizeTable = (): Record<string, SizeRow> => {
  const start = SPINNER_SOURCE.indexOf("const sizeTokens");
  if (start < 0) throw new Error("the size table is not in the component file");
  const out: Record<string, SizeRow> = {};
  for (const size of CONTROL_SIZES) {
    const at = SPINNER_SOURCE.indexOf(`${size}: {`, start);
    if (at < 0) throw new Error(`the table has no row for ${size}`);
    const row = sliceBraces(SPINNER_SOURCE, at);
    const diameter = /diameter:\s*"([^"]+)"/.exec(row)?.[1];
    if (!diameter) throw new Error(`${size} has no diameter`);
    const border: Record<string, string> = {};
    for (const weight of ["thin", "normal", "thick"]) {
      const found = new RegExp(`${weight}:\\s*"([^"]+)"`).exec(row);
      if (!found) throw new Error(`${size} has no ${weight} weight`);
      border[weight] = found[1];
    }
    out[size] = { diameter, border };
  }
  return out;
};

const SIZE_TOKENS = sizeTable();

/** The four palette entries the theme builds per colour, from the theme's source. */
const THEME_SOURCE = repoFile("common/theme/Theme.ts");
const PALETTE_OPEN = "theme.spinner[color] = [";
const PALETTE_FROM = THEME_SOURCE.indexOf(PALETTE_OPEN) + PALETTE_OPEN.length;
// The bracket of `[color]` is not the end of the array, so the search starts after it.
const PALETTE_BODY = THEME_SOURCE.slice(PALETTE_FROM, THEME_SOURCE.indexOf("]", PALETTE_FROM));
const PALETTE = [...PALETTE_BODY.matchAll(/`([^`]+)`/g)].map((match) => match[1]);

/** One of the theme's four palette entries, painted in `color`. */
const painted = (entry: string, color: string): string =>
  entry.replace(/\$\{color\}/g, color);

/* ── what jsdom does not give the kit ──────────────────────────────────────── */

beforeAll(() => {
  // `Panel` reads the media query when it decides how to paint a translucent
  // surface; jsdom has none, and the plate's glass half of the story depends on it.
  window.matchMedia = ((query: string) => ({
    media: query,
    matches: false,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
});

/* ── the stage's controls ──────────────────────────────────────────────────── */

type View = ReturnType<typeof render>;

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const fieldOf = (id: string) => {
  const field = SPINNER_FIELDS.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field;
};

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const candidate = node.parentElement;
    if (candidate) seen.add(candidate);
  }
  return [...seen];
};

const fieldBox = (view: View, id: string): HTMLElement => {
  const candidate = labelBoxes(view, fieldOf(id).label).find((node) =>
    node.querySelector(CONTROL_ROW),
  );
  if (!candidate) throw new Error(`no control labelled "${fieldOf(id).label}"`);
  return candidate;
};

const has = (view: View, id: string): boolean =>
  labelBoxes(view, fieldOf(id).label).length > 0;

const settle = async (rounds = 2): Promise<void> => {
  for (let round = 0; round < rounds; round++) {
    await act(async () => {
      await new Promise((done) => setTimeout(done, 20));
    });
  }
};

/** The accordion starts collapsed; the controls are only in the DOM once opened. */
const open = async (): Promise<View> => {
  const view = render(<SpinnerPlayground />);
  for (let round = 0; round < 8; round++) {
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    await settle(2);
    if (has(view, "label") && has(view, "color")) break;
  }
  return view;
};

const choose = (view: View, id: string, wanted: string): void => {
  const field = fieldOf(id);
  if (field.kind !== "choice") throw new Error(`"${id}" is not a choice`);
  const option = field.options.find((each) => each.value === wanted);
  if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    fireEvent.change(select, { target: { value: wanted } });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === String(option.label ?? option.value),
  );
  if (!button) throw new Error(`"${wanted}" is not a button of "${id}"`);
  fireEvent.click(button);
};

const flip = (view: View, id: string): void => {
  const node = fieldBox(view, id);
  const toggle =
    node.querySelector<HTMLElement>('[role="switch"]') ??
    node.querySelector<HTMLElement>("input[type='checkbox']");
  if (!toggle) throw new Error(`"${id}" has no switch`);
  fireEvent.click(toggle);
};

const type = (view: View, id: string, value: string): void => {
  const node = fieldBox(view, id);
  const input = node.querySelector<HTMLInputElement>("input:not([type])");
  if (!input) throw new Error(`"${id}" has no text input`);
  fireEvent.change(input, { target: { value } });
};

const plate = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>("[data-spinner-plate]");
  if (!node) throw new Error("no plate on the stage");
  return node;
};

const readoutOf = (view: View, row: string): string => {
  const node = view.container.querySelector(`[data-readout="${row}"]`);
  if (!node) throw new Error(`no readout row "${row}"`);
  return (node.textContent ?? "").trim();
};

const statusOf = (root: HTMLElement): HTMLElement => {
  const node = root.querySelector<HTMLElement>('[role="status"]');
  if (!node) throw new Error("no status region");
  return node;
};

const ringOf = (root: HTMLElement): HTMLElement => {
  const status = statusOf(root);
  const ring = status.firstElementChild;
  if (!(ring instanceof HTMLElement)) throw new Error("the region has no ring");
  return ring;
};

const tokens = (node: HTMLElement): string[] => node.className.split(/\s+/).filter(Boolean);

/** The English string the catalogue answers `kit.spinner.loading` with. Read through a
 *  shape of its own because the catalogue's exported type leaves the leaf as `unknown`. */
const EN_LOADING: string = String(
  (EN_KIT_CATALOG as { kit?: { spinner?: { loading?: string } } }).kit?.spinner?.loading,
);

/**
 * A palette entry is two classes in one string — `border-t-blue-500
 * dark:border-t-blue-300` — so it is matched as a substring of the ring's classes
 * rather than as one of the tokens above.
 */
const classStringOf = (node: HTMLElement): string => node.className;

/* ── the component, mounted directly ───────────────────────────────────────── */

describe("the component's two spans", () => {
  it("wraps a decoration in a status region", () => {
    const { container } = render(<Spinner />);
    const status = statusOf(container);
    expect(status.getAttribute("role")).toBe("status");
    expect(status.children).toHaveLength(2);
    expect(ringOf(container).getAttribute("role")).toBeNull();
    expect(ringOf(container).textContent).toBe("");
  });

  it("announces the catalogue phrase when there is no label", () => {
    const { container } = render(<Spinner />);
    const silent = container.querySelector(".sr-only");
    expect(silent?.textContent).toBe(EN_LOADING);
    expect(statusOf(container).textContent).toBe(EN_LOADING);
    expect(EN_LOADING).toBe("Loading");
  });

  it("drops the silent copy entirely once a label speaks", () => {
    const { container } = render(<Spinner label="Deploying update" />);
    expect(container.querySelector(".sr-only")).toBeNull();
    expect(statusOf(container).textContent).toBe("Deploying update");
    const label = statusOf(container).children[1];
    expect(tokens(label as HTMLElement)).toContain("text-sm");
    expect(tokens(label as HTMLElement)).toContain("font-medium");
  });

  it("takes the label colour from the surface the Panel publishes", () => {
    const solid = render(
      <Panel variant="outlined" tone="neutral" padding="md">
        <Spinner label="Syncing" />
      </Panel>,
    );
    expect(tokens(statusOf(solid.container).children[1] as HTMLElement)).toContain(
      "text-neutral-700",
    );

    const glass = render(
      <Panel variant="liquid-glass" tone="blue" padding="md">
        <Spinner label="Syncing" />
      </Panel>,
    );
    expect(tokens(statusOf(glass.container).children[1] as HTMLElement)).toContain(
      "text-neutral-800",
    );
    expect(glass.container.textContent).toContain("Syncing");
  });

  it("hands the label its colour from a child, because it renders the provider itself", () => {
    // The comment in the component says a component cannot consume a provider it
    // renders; the second child is therefore its own component with its own hook.
    expect(SPINNER_SOURCE).toContain("const SpinnerLabel: React.FC<{ text: string }>");
    expect(SPINNER_SOURCE).toMatch(/const surface = useSurfaceText\(\);/);
  });
});

/* ── what the ring is painted with ─────────────────────────────────────────── */

describe("the ring's classes come from the kit's tables", () => {
  it("makes every side transparent before the colour arrives", () => {
    const { container } = render(<Spinner />);
    const base = tokens(ringOf(container));
    expect(base).toContain("rounded-full");
    expect(base).toContain("border-solid");
    expect(base).toContain("border-transparent");
  });

  it("paints exactly the top edge solid, from the palette tuple's first entry", () => {
    const { container } = render(<Spinner color="emerald" />);
    const classes = tokens(ringOf(container));
    expect(classStringOf(ringOf(container))).toContain(painted(PALETTE[0], "emerald"));
    expect(classes.filter((token) => /^dark:border-[trbl]-/.test(token))).toHaveLength(1);
    for (const side of ["r", "b", "l"]) {
      expect(classes.some((token) => token.includes(`border-${side}-`))).toBe(false);
    }
  });

  it("paints all four edges segments, in the four shades the theme builds", () => {
    const { container } = render(<Spinner variant="segments" color="emerald" />);
    const classes = classStringOf(ringOf(container));
    for (const entry of PALETTE) {
      expect(classes, entry).toContain(painted(entry, "emerald"));
    }
    expect(tokens(ringOf(container)).filter((token) => /^border-[trbl]-/.test(token))).toHaveLength(4);
  });

  it("paints every colour in the catalogue without falling back to blue", () => {
    for (const color of TRUE_COLORS) {
      const { container } = render(<Spinner variant="segments" color={color} />);
      const classes = tokens(ringOf(container));
      expect(classStringOf(ringOf(container)), color).toContain(painted(PALETTE[0], color));
      expect(classes.some((token) => token.includes("-blue-")), color).toBe(
        color === "blue",
      );
    }
  });

  it("chooses the animation by variant, and the same one-second turn either way", () => {
    const solid = render(<Spinner />);
    expect(tokens(ringOf(solid.container))).toContain("animate-spin");
    const segments = render(<Spinner variant="segments" />);
    expect(tokens(ringOf(segments.container))).toContain("animate-[spin_1s_linear_infinite]");

    // Nothing in the kit sets a rate: the only duration class on the element is the
    // 150 ms transition, and there is no speed, rate or period prop to move it.
    expect(SPINNER_SOURCE).toContain('"animate-[spin_1s_linear_infinite]"');
    expect(SPINNER_SOURCE).toContain("animate-spin");
    expect(SPINNER_SOURCE.match(/duration-\d+/g) ?? []).toEqual(["duration-150"]);
    expect(SPINNER_SOURCE).not.toMatch(/\bspeed\b|\bperiod\b|\brate\b|durationMs/);
  });

  it("carries the reduced-motion guard on both variants, because no stylesheet rule does", () => {
    for (const variant of ["solid", "segments"] as const) {
      const { container } = render(<Spinner variant={variant} />);
      expect(tokens(ringOf(container)), variant).toContain("motion-reduce:animate-none");
    }
    // The stylesheet's reduced-motion block names the kit's own animations, never
    // this component's, so the utility on the element is the only thing that stops it.
    const blocks = STYLESHEET.match(/@media \(prefers-reduced-motion: reduce\)[\s\S]*?\n\}/g) ?? [];
    expect(blocks.join("\n")).not.toContain("animate-spin");
    expect(blocks.join("\n")).toContain("progress-shimmer");
  });

  it("follows the size table for the diameter and the weight", () => {
    for (const size of CONTROL_SIZES) {
      for (const weight of ["thin", "normal", "thick"] as const) {
        const { container } = render(<Spinner size={size} thickness={weight} />);
        const classes = tokens(ringOf(container));
        for (const token of SIZE_TOKENS[size].diameter.split(" ")) {
          expect(classes, `${size} ${weight}`).toContain(token);
        }
        expect(classes, `${size} ${weight}`).toContain(SIZE_TOKENS[size].border[weight]);
      }
    }
  });

  it("has no interactive node and no focus handler anywhere", () => {
    const { container } = render(<Spinner label="Deploying update" />);
    expect(container.querySelector("a, button, input, select, textarea, [tabindex]")).toBeNull();
    expect(SPINNER_SOURCE).not.toMatch(/onKeyDown|onKeyUp|onKeyPress|onClick|tabIndex|\.focus\(/);
  });
});

/* ── where the caller's own attributes land ────────────────────────────────── */

describe("the rest spread lands on the ring, not the region", () => {
  it("puts role, aria-label and className on the decoration", () => {
    const { container } = render(
      <Spinner aria-label="Deploying" role="img" id="deploy-ring" className="mt-2" />,
    );
    const ring = ringOf(container);
    const status = statusOf(container);
    expect(ring.getAttribute("aria-label")).toBe("Deploying");
    expect(ring.getAttribute("role")).toBe("img");
    expect(ring.getAttribute("id")).toBe("deploy-ring");
    expect(tokens(ring)).toContain("mt-2");
    expect(tokens(ring)).toContain("animate-spin");

    // The region is unaffected: still a status region, still saying the kit's phrase.
    expect(status.getAttribute("role")).toBe("status");
    expect(status.getAttribute("aria-label")).toBeNull();
    expect(status.getAttribute("id")).toBeNull();
    expect(status.textContent).toBe(EN_LOADING);
  });

  it("appends className to the ring's own classes rather than replacing them", () => {
    const { container } = render(<Spinner className="h-10 w-10" />);
    const classes = tokens(ringOf(container));
    expect(classes).toContain("h-10");
    expect(classes).toContain(SIZE_TOKENS.md.diameter.split(" ")[0]);
  });
});

/* ── the plate ─────────────────────────────────────────────────────────────── */

describe("the plate opens at the component's own defaults", () => {
  it("shows an md solid ring in blue wearing the copy the demo has always shown", async () => {
    const view = await open();
    const ring = ringOf(plate(view));
    const classes = tokens(ring);
    expect(sizeOf({})).toBe("md");
    expect(classes).toContain("animate-spin");
    for (const token of SIZE_TOKENS.md.diameter.split(" ")) {
      expect(classes).toContain(token);
    }
    expect(classes).toContain(SIZE_TOKENS.md.border.normal);
    expect(classStringOf(ring)).toContain(painted(PALETTE[0], "blue"));
    expect(statusOf(plate(view)).textContent).toBe("Deploying update");
    expect(plate(view).querySelector(".sr-only")).toBeNull();
  });

  it("prints the whole readout, and every row is measured", async () => {
    const view = await open();
    for (const row of READOUT_ROWS) {
      const value = readoutOf(view, row);
      expect(value, row).not.toBe(STAGE_UNMEASURED);
      expect(hasCitation(value), row).toBe(false);
    }
    expect(readoutOf(view, "region role")).toBe("status");
    expect(readoutOf(view, "announced as")).toBe("Deploying update");
    expect(readoutOf(view, "animation")).toBe("animate-spin");
    expect(readoutOf(view, "reduced-motion guard")).toBe("motion-reduce:animate-none");
    expect(readoutOf(view, "painted edges")).toBe(
      "border-t-blue-500 dark:border-t-blue-300",
    );
    expect(readoutOf(view, "clear edges")).toBe("right bottom left");
    expect(readoutOf(view, "ring box")).toBe("h-6 w-6 border-[3.5px]");
    expect(readoutOf(view, "label colour")).toBe(
      "text-sm font-medium text-neutral-700 dark:text-neutral-300",
    );
  });

  it("hands the kit's own phrase back as soon as the box is emptied", async () => {
    const view = await open();
    type(view, "label", "");
    expect(statusOf(plate(view)).textContent).toBe(EN_LOADING);
    expect(plate(view).querySelector(".sr-only")?.textContent).toBe(EN_LOADING);
    expect(readoutOf(view, "label colour")).toBe("no visible label");
    expect(view.container.textContent).toContain(STAGE_SILENT_NOTE);
  });

  it("keeps the frame the page has always had", async () => {
    const view = await open();
    const stage = view.container.querySelector<HTMLElement>("[data-spinner-stage]");
    expect(stage).not.toBeNull();
    expect(stage?.className).toContain("w-full");
    const column = plate(view).parentElement;
    expect(column?.className).toContain("max-w-md");
    expect(view.container.textContent).toContain(`${STAGE_CAPTION} · solid · md`);
    expect(view.container.textContent).toContain(STAGE_LABEL_NOTE);
    expect(view.container.textContent).toContain(STAGE_READOUT);
  });
});

/* ── the controls move the ring ────────────────────────────────────────────── */

describe("the controls move the ring and nothing else", () => {
  it("switches the variant in both directions", async () => {
    const view = await open();
    choose(view, "variant", "segments");
    expect(tokens(ringOf(plate(view)))).toContain("animate-[spin_1s_linear_infinite]");
    expect(readoutOf(view, "painted edges")).toContain("border-r-blue-300");
    expect(readoutOf(view, "clear edges")).toBe("all four");

    choose(view, "variant", "solid");
    expect(tokens(ringOf(plate(view)))).toContain("animate-spin");
    expect(readoutOf(view, "clear edges")).toBe("right bottom left");
  });

  it("moves the ring along the shared control scale", async () => {
    const view = await open();
    for (const size of CONTROL_SIZES) {
      choose(view, "size", size);
      const classes = tokens(ringOf(plate(view)));
      for (const token of SIZE_TOKENS[size].diameter.split(" ")) {
        expect(classes, size).toContain(token);
      }
      expect(readoutOf(view, "ring box")).toContain(SIZE_TOKENS[size].diameter);
    }
  });

  it("recolours every edge it paints", async () => {
    const view = await open();
    choose(view, "color", "emerald");
    expect(classStringOf(ringOf(plate(view)))).toContain(painted(PALETTE[0], "emerald"));
    expect(readoutOf(view, "painted edges")).toBe(
      "border-t-emerald-500 dark:border-t-emerald-300",
    );
    choose(view, "variant", "segments");
    expect(readoutOf(view, "painted edges")).toContain("border-l-emerald-100");
  });

  it("weighs the border per size, so xs thick outweighs md thin", async () => {
    const view = await open();
    choose(view, "size", "xs");
    choose(view, "thickness", "thick");
    expect(tokens(ringOf(plate(view)))).toContain(SIZE_TOKENS.xs.border.thick);
    choose(view, "size", "md");
    choose(view, "thickness", "thin");
    expect(tokens(ringOf(plate(view)))).toContain(SIZE_TOKENS.md.border.thin);
    expect(SIZE_TOKENS.xs.border.thick).toBe("border-[4px]");
    expect(SIZE_TOKENS.md.border.thin).toBe("border-3");
  });

  it("replaces the announced phrase with the label the reader typed", async () => {
    const view = await open();
    type(view, "label", "Rolling back the release");
    expect(plate(view).querySelector(".sr-only")).toBeNull();
    expect(statusOf(plate(view)).textContent).toBe("Rolling back the release");
    expect(readoutOf(view, "announced as")).toBe("Rolling back the release");
    expect(readoutOf(view, "label colour")).toContain("text-neutral-700");
    expect(view.container.textContent).toContain(STAGE_LABEL_NOTE);
  });

  it("treats a box of spaces as no label at all", async () => {
    const view = await open();
    type(view, "label", "   ");
    expect(plate(view).querySelector(".sr-only")?.textContent).toBe("Loading");
    expect(readoutOf(view, "announced as")).toBe("Loading");
    expect(readoutOf(view, "label colour")).toBe("no visible label");
  });

  it("moves the label onto the glass palette when the plate turns translucent", async () => {
    const view = await open();
    flip(view, "onGlass");
    expect(readoutOf(view, "label colour")).toContain("text-neutral-800");
    expect(readoutOf(view, "label colour")).not.toContain("text-neutral-700");
    // The ring is the same ring: the lever frames the plate, it does not restyle it.
    expect(tokens(ringOf(plate(view)))).toContain("animate-spin");
    expect(view.container.textContent).toContain("on glass");
  });

  it("keeps the lever out of the ring's attributes", async () => {
    const view = await open();
    flip(view, "onGlass");
    const attributes = Array.from(ringOf(plate(view)).attributes).map((a) => a.name);
    for (const lever of SPINNER_LEVER_IDS) {
      expect(attributes, lever).not.toContain(lever);
      expect(plate(view).innerHTML).not.toContain(lever);
    }
  });

  it("says the truth the hint tells about the announcement", async () => {
    const view = await open();
    expect(view.container.textContent).toContain("There is no speed to set.");
    expect(view.container.textContent).toContain("once a second");
  });
});

/* ── the schema and its dumps ──────────────────────────────────────────────── */

describe("the schema is the component's, not the page's", () => {
  it("binds a control to each declared prop and one lever for the frame", () => {
    expect(SPINNER_FIELD_IDS).toEqual([
      "size",
      "color",
      "variant",
      "thickness",
      "label",
      "onGlass",
    ]);
    expect(SPINNER_LEVER_IDS).toEqual(["onGlass"]);
  });

  it("opens every choice at the value the component destructures", () => {
    const at = (id: string): unknown => fieldOf(id).default;
    expect(at("size")).toBe("md");
    expect(at("color")).toBe("blue");
    expect(at("variant")).toBe("solid");
    expect(at("thickness")).toBe("normal");
    expect(at("label")).toBe("Deploying update");
    expect(at("onGlass")).toBe(false);
    for (const [name, value] of [
      ["size", '"md"'],
      ["color", '"blue"'],
      ["variant", '"solid"'],
      ["thickness", '"normal"'],
    ] as const) {
      expect(SPINNER_SOURCE).toContain(`${name} = ${value},`);
    }
    expect(SPINNER_SOURCE).toContain("label,\n");
    // The one field that opens somewhere the component does not has to say so, so the
    // Code view still opens at the component's real default of no label.
    const labelField = fieldOf("label");
    expect(labelField.docDefault).toBe(labelField.default);
  });

  it("offers exactly the vocabularies the kit publishes", () => {
    expect(SIZE_OPTIONS.map((option) => option.value)).toEqual([...CONTROL_SIZES]);
    expect(COLOR_OPTIONS.map((option) => option.value)).toEqual([...TRUE_COLORS]);
    expect(VARIANT_OPTIONS.map((option) => option.value)).toEqual(["solid", "segments"]);
    expect(THICKNESS_OPTIONS.map((option) => option.value)).toEqual([
      "thin",
      "normal",
      "thick",
    ]);
    for (const option of [...COLOR_OPTIONS, ...SIZE_OPTIONS]) {
      expect(option.label).toBe(String(option.value).charAt(0).toUpperCase() + String(option.value).slice(1));
    }
  });

  it("coerces a control value the field's own option list does not contain", () => {
    expect(sizeOf({ size: "giant" })).toBe("md");
    expect(colorOf({ color: "chartreuse" })).toBe("blue");
    expect(variantOf({ variant: "dashed" })).toBe("solid");
    expect(thicknessOf({ thickness: "hairline" })).toBe("normal");
    expect(labelOf({ label: "  syncing  " })).toBe("  syncing  ");
    expect(labelOf({ label: "   " })).toBeUndefined();
    expect(labelOf({})).toBeUndefined();
  });

  it("measures a node that is not a spinner as nothing", () => {
    expect(measureOf(null)).toBeNull();
    const { container } = render(<div className="text-neutral-700">plain</div>);
    expect(measureOf(container)).toBeNull();
  });
});

/* ── nothing a reader reads carries a citation ─────────────────────────────── */

describe("the stage's own words are citation-free", () => {
  it("keeps the control labels and options clean", () => {
    for (const field of SPINNER_FIELDS) {
      expect(hasCitation(field.label), field.id).toBe(false);
      if (field.kind === "text") {
        expect(hasCitation(field.placeholder ?? ""), field.id).toBe(false);
      }
      if (field.kind === "choice") {
        for (const option of field.options) {
          expect(hasCitation(String(option.label ?? option.value)), option.value).toBe(false);
        }
      }
    }
  });

  it("keeps the captions and notes clean", () => {
    for (const text of [
      STAGE_CAPTION,
      STAGE_READOUT,
      STAGE_UNMEASURED,
      STAGE_LABEL_NOTE,
      STAGE_SILENT_NOTE,
      ...READOUT_ROWS,
    ]) {
      expect(hasCitation(text)).toBe(false);
    }
  });
});

/* ── the guards themselves ─────────────────────────────────────────────────── */

describe("the guards read real files", () => {
  it("found the checkout, the component, the stylesheet and the theme", () => {
    expect(REPO_ROOT.endsWith("ui-kit")).toBe(true);
    expect(SPINNER_SOURCE.length).toBeGreaterThan(2000);
    expect(STYLESHEET).toContain("prefers-reduced-motion");
    expect(THEME_SOURCE.length).toBeGreaterThan(100000);
    expect(PALETTE).toHaveLength(4);
    expect(PALETTE[0]).toBe("border-t-${color}-500 dark:border-t-${color}-300");
    expect(Object.keys(SIZE_TOKENS)).toEqual([...CONTROL_SIZES]);
  });

  it("would have noticed an empty palette or an empty table", () => {
    expect(() => sizeTable()).not.toThrow();
    for (const size of CONTROL_SIZES) {
      expect(Object.keys(SIZE_TOKENS[size].border)).toEqual(["thin", "normal", "thick"]);
    }
  });
});
