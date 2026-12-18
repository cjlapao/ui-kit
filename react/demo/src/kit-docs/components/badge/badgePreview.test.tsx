/**
 * Guards for the Badge stage.
 *
 * `Badge` is a component whose most important behaviour is invisible in two
 * directions. A count badge is announced and a bare dot is hidden by *one*
 * expression, so the same rule that makes a count readable makes a dot vanish;
 * and a numeric zero removes the element from the tree while the string `"0"`
 * renders it. Assertions here therefore read the attributes the kit really wrote
 * on the span, the class tokens the theme really resolved, and — where a claim
 * cannot be read off the DOM — the kit's own source, which is the only way to know
 * the keyboard table is not inventing keys.
 *
 * Two of the its render `Badge` directly rather than through the stage, because the
 * claim they guard is about a call the playground cannot make: the shipped dots pass
 * `aria-label` as an ordinary attribute, which the component hides behind.
 */
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { Badge } from "@cjlapao/ui-kit";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import { BadgePlayground } from "./BadgePlayground";
import { BADGE_CONFIG, BADGE_EMITTED_IDS, BADGE_FIELDS, BADGE_FIELD_IDS, BADGE_GROUPS, BADGE_LEVER_IDS } from "./badgePlayground";
import {
  CUSTOM_WORD,
  DECORATIVE_AUTO,
  DECORATIVE_OFF,
  DECORATIVE_ON,
  STAGE_CAPTION,
  captionOf,
} from "./badgeFixture";

const kitSource = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const BADGE_SOURCE = kitSource("../../../../../src/components/Badge.tsx");

afterEach(cleanup);

type View = ReturnType<typeof render>;

const settle = async (rounds = 3): Promise<void> => {
  for (let i = 0; i < rounds; i++) {
    await act(async () => {
      await new Promise((done) => setTimeout(done, 20));
    });
  }
};

/** The accordion starts collapsed, so opening means clicking until the last group's control arrives. */
const open = async (): Promise<View> => {
  const view = render(<BadgePlayground />);
  for (let round = 0; round < 8; round++) {
    const expand = Array.from(view.container.querySelectorAll("button")).find(
      (node) => (node.textContent ?? "").trim() === "Expand all",
    );
    if (expand) fireEvent.click(expand);
    await settle(2);
    if (has(view, "onGlass")) break;
  }
  return view;
};

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const fieldOf = (id: string) => {
  const field = BADGE_CONFIG.fields.find((each) => each.id === id);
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

const choose = (view: View, id: string, wanted: string): void => {
  const field = fieldOf(id);
  const option =
    field.kind === "choice"
      ? (field.options ?? []).find((each) => each.value === wanted)
      : undefined;
  if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    const found = Array.from(select.querySelectorAll("option")).find(
      (each) => each.getAttribute("value") === wanted,
    );
    if (!found) throw new Error(`"${wanted}" is not an option of "${id}"`);
    fireEvent.change(select, {
      target: { value: found.getAttribute("value") ?? wanted },
    });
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
  if (!toggle) throw new Error(`"${id}" has no switch to flip`);
  fireEvent.click(toggle);
};

const typeInto = (view: View, id: string, value: string): void => {
  const input = fieldBox(view, id).querySelector<HTMLInputElement>(
    "input:not([type]), input[type='text'], textarea",
  );
  if (!input) throw new Error(`"${id}" has no text input`);
  fireEvent.change(input, { target: { value } });
};

// ── Reading the rendered badge ───────────────────────────────────────────────

const stageOf = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>('[data-badge-stage="true"]');
  if (!node) throw new Error("the stage lost its preview handle");
  return node;
};

/** The span the component returns, or null when it declined to render. */
const badge = (view: View): HTMLElement | null =>
  stageOf(view).firstElementChild as HTMLElement | null;

const on = (view: View): HTMLElement => {
  const node = badge(view);
  if (!node) throw new Error("the badge is not on the page");
  return node;
};

const classes = (view: View): string[] => (on(view).getAttribute("class") ?? "").split(/\s+/);

const countText = (view: View): string => {
  const node = on(view).querySelector<HTMLElement>(".badge-count");
  return (node?.textContent ?? "").trim();
};

const report = (view: View, name: string): string | null => {
  const node = view.container.querySelector<HTMLElement>(`[data-badge-${name}-report]`);
  return node?.getAttribute(`data-badge-${name}-report`) ?? null;
};

const caption = (view: View): string => {
  const node = stageOf(view).parentElement?.querySelector("span.text-xs");
  return (node?.textContent ?? "").trim();
};

/** Every class the demo chrome carries, everything outside the element the component returned. */
const chromeClasses = (view: View): string =>
  Array.from(view.container.querySelectorAll("div, section"))
    .filter((node) => !node.closest('[data-badge-stage="true"]'))
    .map((node) => `${node.tagName}:${node.getAttribute("class") ?? ""}`)
    .join("|");

// ── The schema ───────────────────────────────────────────────────────────────

describe("Badge playground — the schema is the prop list", () => {
  it("dumps its ids from the field list", () => {
    expect(BADGE_FIELD_IDS).toEqual(BADGE_FIELDS.map((field) => field.id));
    expect(BADGE_FIELD_IDS).toContain("count");
    expect(BADGE_FIELD_IDS).toContain("maxCount");
  });

  it("keeps the two stage levers out of the code", () => {
    expect([...BADGE_LEVER_IDS].sort()).toEqual(["onGlass", "withCustom"]);
  });

  it("gives only the two composed fields an emit", () => {
    expect([...BADGE_EMITTED_IDS].sort()).toEqual(["count", "decorative"]);
  });

  it("opens every field on the value the component destructures", () => {
    const defaults = Object.fromEntries(
      BADGE_FIELDS.map((field) => [field.id, field.default]),
    );
    expect(defaults).toMatchObject({
      count: "",
      maxCount: 99,
      showZero: false,
      dot: false,
      variant: "solid",
      tone: "neutral",
      size: "sm",
      ring: true,
      pulse: false,
      label: "",
      decorative: DECORATIVE_AUTO,
      withCustom: false,
      onGlass: false,
    });
  });

  it("puts every field in a group that exists", () => {
    const groups = new Set(BADGE_GROUPS.map((group) => group.id));
    for (const field of BADGE_FIELDS) expect(groups.has(field.group)).toBe(true);
  });

  it("keeps every reader-facing string free of a source citation", () => {
    const texts: string[] = [...BADGE_GROUPS.map((group) => group.title)];
    for (const field of BADGE_FIELDS) {
      texts.push(field.label);
      if (field.kind === "choice") texts.push(...field.options.map((option) => option.label));
      if (field.kind === "text" && field.placeholder) texts.push(field.placeholder);
    }
    for (const source of BADGE_CONFIG.data ?? []) {
      texts.push(source.label);
      if (source.note) texts.push(source.note);
    }
    texts.push(STAGE_CAPTION, captionOf({}));
    for (const text of texts) expect(hasCitation(text)).toBe(false);
  });
});

// ── The frame the page has always had ───────────────────────────────────────

describe("Badge playground — the stage frame", () => {
  it("keeps the panel, the badge inside it and the caption beside it", async () => {
    const view = await open();
    expect(view.container.querySelector('[data-badge-stage="true"]')).not.toBeNull();
    expect(view.container.textContent).toContain(STAGE_CAPTION);
    expect(caption(view)).toBe("no count passed");
  });

  it("moves the panel's own fill when the badge goes onto glass, and nothing on the badge", async () => {
    const view = await open();
    typeInto(view, "count", "7");
    await settle();
    const before = on(view).getAttribute("class") ?? "";
    const chrome = chromeClasses(view);
    flip(view, "onGlass");
    await settle();
    expect(on(view).getAttribute("class")).toBe(before);
    expect(chromeClasses(view)).not.toBe(chrome);
  });

  it("renders the custom markup the fixture holds, and says so", async () => {
    const view = await open();
    flip(view, "withCustom");
    await settle();
    expect(countText(view)).toBe(CUSTOM_WORD);
    expect(caption(view)).toBe("custom content");
  });

  it("says dot when the dot is on even if custom content was asked for", async () => {
    const view = await open();
    flip(view, "withCustom");
    flip(view, "dot");
    await settle();
    expect(caption(view)).toBe("dot");
    expect(on(view).textContent).toBe("");
  });
});

// ── The opening state is the component's default ────────────────────────────

describe("Badge playground — nothing chosen", () => {
  it("opens on the empty pill a bare <Badge /> renders", async () => {
    const view = await open();
    expect(report(view, "rendered")).toBe("mounted");
    expect(report(view, "text")).toBe("empty");
    expect(on(view).tagName).toBe("SPAN");
  });

  it("paints the solid badge token at the opening tone", async () => {
    const view = await open();
    const list = classes(view);
    expect(list).toContain("bg-neutral-500");
    expect(list).toContain("text-white");
    expect(list).toContain("dark:bg-neutral-400");
  });

  it("sizes the box from the sm token", async () => {
    const view = await open();
    const list = classes(view);
    expect(list).toContain("min-h-4.5");
    expect(list).toContain("min-w-4.5");
    expect(list).toContain("text-[10px]");
    expect(list).toContain("px-1.5");
  });

  it("draws the ring by default, in the page background colour", async () => {
    const view = await open();
    const list = classes(view);
    expect(list).toContain("border");
    expect(list).toContain("border-white/80");
    expect(list).toContain("dark:border-neutral-900/60");
  });

  it("writes no aria-hidden attribute on a count badge", async () => {
    const view = await open();
    expect(on(view).hasAttribute("aria-hidden")).toBe(false);
    expect(report(view, "hidden")).toBe("absent");
  });
});

// ── Count, overflow, zero ────────────────────────────────────────────────────

describe("Badge playground — the count", () => {
  it("shows a typed number", async () => {
    const view = await open();
    typeInto(view, "count", "7");
    await settle();
    expect(countText(view)).toBe("7");
    expect(caption(view)).toBe("showing 7");
  });

  it("collapses a count over maxCount to that maximum plus the sign", async () => {
    const view = await open();
    typeInto(view, "count", "150");
    await settle();
    expect(countText(view)).toBe("99+");
  });

  it("collapses at the number the reader set, not at 99", async () => {
    const view = await open();
    const number = fieldBox(view, "maxCount").querySelector<HTMLInputElement>("input[type='number']");
    if (!number) throw new Error("maxCount has no number input");
    fireEvent.change(number, { target: { value: "20" } });
    typeInto(view, "count", "150");
    await settle();
    expect(countText(view)).toBe("20+");
  });

  it("does not collapse a count equal to maxCount", async () => {
    const view = await open();
    const number = fieldBox(view, "maxCount").querySelector<HTMLInputElement>("input[type='number']");
    if (!number) throw new Error("maxCount has no number input");
    fireEvent.change(number, { target: { value: "20" } });
    typeInto(view, "count", "20");
    await settle();
    expect(countText(view)).toBe("20");
  });

  it("passes a non-numeric value straight through", async () => {
    const view = await open();
    typeInto(view, "count", "new");
    await settle();
    expect(countText(view)).toBe("new");
  });

  it("lets a string over the maximum through, because the comparison is numeric", async () => {
    const view = await open();
    typeInto(view, "count", "150 units");
    await settle();
    expect(countText(view)).toBe("150 units");
  });

  it("shows a negative count rather than collapsing it", async () => {
    const view = await open();
    typeInto(view, "count", "-5");
    await settle();
    expect(countText(view)).toBe("-5");
  });

  it("removes the element entirely for the number zero", async () => {
    const view = await open();
    typeInto(view, "count", "0");
    await settle();
    expect(badge(view)).toBeNull();
    expect(report(view, "rendered")).toBe("unmounted");
    expect(caption(view)).toBe("showing nothing — the badge unmounts");
  });

  it("brings the zero back when showZero is asked for", async () => {
    const view = await open();
    typeInto(view, "count", "0");
    await settle();
    flip(view, "showZero");
    await settle();
    expect(badge(view)).not.toBeNull();
    expect(countText(view)).toBe("0");
  });
});

// ── The dot ──────────────────────────────────────────────────────────────────

describe("Badge playground — the dot", () => {
  it("sizes the element itself from the dot token", async () => {
    const view = await open();
    flip(view, "dot");
    await settle();
    const list = classes(view);
    expect(list).toContain("h-2");
    expect(list).toContain("w-2");
    expect(list).not.toContain("min-h-4.5");
  });

  it("hides a bare dot from assistive technology", async () => {
    const view = await open();
    flip(view, "dot");
    await settle();
    expect(on(view).getAttribute("aria-hidden")).toBe("true");
    expect(report(view, "hidden")).toBe("true");
  });

  it("drops the count once the dot is on, because the dot branch renders nothing inside", async () => {
    const view = await open();
    typeInto(view, "count", "7");
    await settle();
    flip(view, "dot");
    await settle();
    expect(on(view).textContent).toBe("");
  });

  it("keeps the dot's own fill from the tone", async () => {
    const view = await open();
    flip(view, "dot");
    choose(view, "tone", "rose");
    await settle();
    expect(classes(view)).toContain("bg-rose-500");
  });

  it("paints a transparent border when the ring is off", async () => {
    const view = await open();
    flip(view, "dot");
    flip(view, "ring");
    await settle();
    expect(classes(view)).toContain("border-transparent");
  });

  it("steps the dot's diameter with the size", async () => {
    const view = await open();
    flip(view, "dot");
    choose(view, "size", "xs");
    await settle();
    expect(classes(view)).toContain("h-1.5");
    choose(view, "size", "xl");
    await settle();
    expect(classes(view)).toContain("h-3.5");
  });
});

// ── Naming ───────────────────────────────────────────────────────────────────

describe("Badge playground — what a reader hears", () => {
  it("takes its name from its own digits when no label is given", async () => {
    const view = await open();
    typeInto(view, "count", "7");
    await settle();
    expect(on(view).hasAttribute("role")).toBe(false);
    expect(on(view).hasAttribute("aria-label")).toBe(false);
    expect(report(view, "named")).toBe("no name of its own");
    expect(report(view, "text")).toBe("7");
  });

  it("drops the label on a dot, which is decorative before the label is read", async () => {
    const view = await open();
    flip(view, "dot");
    typeInto(view, "label", "Online");
    await settle();
    expect(on(view).getAttribute("aria-hidden")).toBe("true");
    expect(on(view).hasAttribute("role")).toBe(false);
    expect(on(view).hasAttribute("aria-label")).toBe(false);
    expect(report(view, "named")).toBe("no name of its own");
  });

  it("names the dot once the reader also says it is not decoration", async () => {
    const view = await open();
    flip(view, "dot");
    typeInto(view, "label", "Online");
    choose(view, "decorative", DECORATIVE_OFF);
    await settle();
    expect(on(view).hasAttribute("aria-hidden")).toBe(false);
    expect(on(view).getAttribute("role")).toBe("img");
    expect(on(view).getAttribute("aria-label")).toBe("Online");
  });

  it("replaces the digits with the label and hides them so they are read once", async () => {
    const view = await open();
    typeInto(view, "count", "7");
    typeInto(view, "label", "seven unread");
    await settle();
    expect(on(view).getAttribute("role")).toBe("img");
    expect(on(view).getAttribute("aria-label")).toBe("seven unread");
    expect(on(view).querySelector(".badge-count")?.getAttribute("aria-hidden")).toBe("true");
    expect(report(view, "named")).toBe("seven unread");
  });

  it("keeps the digits announced when the label box is cleared again", async () => {
    const view = await open();
    typeInto(view, "count", "7");
    typeInto(view, "label", "seven unread");
    await settle();
    typeInto(view, "label", "");
    await settle();
    expect(on(view).hasAttribute("role")).toBe(false);
    expect(on(view).querySelector(".badge-count")?.hasAttribute("aria-hidden")).toBe(false);
  });

  it("hides a count badge when the reader forces it decorative", async () => {
    const view = await open();
    typeInto(view, "count", "7");
    choose(view, "decorative", DECORATIVE_ON);
    await settle();
    expect(on(view).getAttribute("aria-hidden")).toBe("true");
    expect(on(view).hasAttribute("role")).toBe(false);
  });

  it("announces a dot forced non-decorative, with nothing to announce", async () => {
    const view = await open();
    flip(view, "dot");
    choose(view, "decorative", DECORATIVE_OFF);
    await settle();
    expect(on(view).hasAttribute("aria-hidden")).toBe(false);
    expect(on(view).textContent).toBe("");
    expect(report(view, "text")).toBe("empty");
  });

  it("leaves the choice unset until the reader moves it", async () => {
    const view = await open();
    expect(report(view, "hidden")).toBe("absent");
    choose(view, "decorative", DECORATIVE_AUTO);
    await settle();
    expect(on(view).hasAttribute("aria-hidden")).toBe(false);
  });
});

describe("Badge itself — the name a caller passes is not the name the kit uses", () => {
  it("leaves a dot hidden when the caller only passed aria-label", () => {
    const view = render(<Badge dot aria-label="Online" tone="emerald" />);
    const node = view.container.querySelector("span") as HTMLElement;
    expect(node.getAttribute("aria-hidden")).toBe("true");
    expect(node.getAttribute("aria-label")).toBe("Online");
    expect(node.hasAttribute("role")).toBe(false);
  });

  it("still hides a dot that was given a label, and names one that was also un-decorated", () => {
    const alone = render(<Badge dot label="Online" tone="emerald" />);
    const hidden = alone.container.querySelector("span") as HTMLElement;
    expect(hidden.getAttribute("aria-hidden")).toBe("true");
    expect(hidden.hasAttribute("role")).toBe(false);
    expect(hidden.hasAttribute("aria-label")).toBe(false);

    const named = render(<Badge dot decorative={false} label="Online" tone="emerald" />);
    const node = named.container.querySelector("span") as HTMLElement;
    expect(node.getAttribute("role")).toBe("img");
    expect(node.getAttribute("aria-label")).toBe("Online");
    expect(node.hasAttribute("aria-hidden")).toBe(false);
  });

  it("has no second copy of the count anywhere in the tree", () => {
    const view = render(<Badge count={7} />);
    expect(view.container.querySelectorAll(".badge-count").length).toBe(1);
    expect(view.container.querySelector("span")?.textContent).toBe("7");
  });

  it("renders the string zero and unmounts the number zero, which is the difference the page leans on", () => {
    const text = render(<Badge count="0" />);
    expect(text.container.querySelector("span")?.textContent).toBe("0");
    const numeric = render(<Badge count={0} />);
    expect(numeric.container.querySelector("span")).toBeNull();
  });

  it("collapses a numeric string over the maximum too, because that comparison coerces", () => {
    const over = render(<Badge count={150} maxCount={20} />);
    expect(over.container.querySelector("span")?.textContent).toBe("20+");
    const text = render(<Badge count="150" maxCount={20} />);
    expect(text.container.querySelector("span")?.textContent).toBe("20+");
    const words = render(<Badge count="fifteen dozen" maxCount={20} />);
    expect(words.container.querySelector("span")?.textContent).toBe("fifteen dozen");
  });

  it("drops children in the dot branch, where nothing is rendered inside the element", () => {
    const view = render(
      <Badge dot count={4}>
        {CUSTOM_WORD}
      </Badge>,
    );
    expect(view.container.querySelector("span")?.textContent).toBe("");
  });
});

// ── Pulse ────────────────────────────────────────────────────────────────────

describe("Badge playground — the pulse", () => {
  it("adds a pinging halo that is decoration and carries the badge's own fill", async () => {
    const view = await open();
    typeInto(view, "count", "7");
    flip(view, "pulse");
    await settle();
    const halo = on(view).firstElementChild as HTMLElement;
    const list = (halo.getAttribute("class") ?? "").split(/\s+/);
    expect(halo.getAttribute("aria-hidden")).toBe("true");
    expect(list).toContain("animate-ping");
    expect(list).toContain("opacity-60");
    expect(list).toContain("bg-neutral-500");
  });

  it("gives the halo a reduced-motion step that stops it", async () => {
    const view = await open();
    flip(view, "pulse");
    await settle();
    const halo = on(view).firstElementChild as HTMLElement;
    expect(halo.getAttribute("class") ?? "").toContain("motion-reduce:animate-none");
    expect(report(view, "motion")).toContain("stills under reduced motion");
  });

  it("adds nothing when the switch is off", async () => {
    const view = await open();
    expect(report(view, "motion")).toBe("still");
    flip(view, "pulse");
    await settle();
    expect(report(view, "motion")).toContain("ping");
    flip(view, "pulse");
    await settle();
    expect(on(view).firstElementChild?.className ?? "").not.toContain("animate-ping");
  });

  it("pings behind a dot too", async () => {
    const view = await open();
    flip(view, "dot");
    flip(view, "pulse");
    await settle();
    const halo = on(view).firstElementChild as HTMLElement;
    expect(halo.getAttribute("class") ?? "").toContain("animate-ping");
  });
});

// ── Variants and tones ───────────────────────────────────────────────────────

describe("Badge playground — the three paints", () => {
  it("takes solid from the badge token and soft from the pill token", async () => {
    const view = await open();
    expect(classes(view)).toContain("bg-neutral-500");
    choose(view, "variant", "soft");
    await settle();
    const list = classes(view);
    expect(list).toContain("bg-neutral-50");
    expect(list).toContain("text-neutral-700");
  });

  it("paints no fill at all for outline", async () => {
    const view = await open();
    choose(view, "variant", "outline");
    await settle();
    const list = classes(view);
    expect(list.some((token) => token.startsWith("bg-"))).toBe(false);
    expect(list).toContain("text-neutral-600");
    expect(list).toContain("border-neutral-200");
  });

  it("carries the ring's border colour alongside the outline's own rim", async () => {
    const view = await open();
    choose(view, "variant", "outline");
    await settle();
    const list = classes(view);
    const colours = list.filter((token) => /^(dark:)?border-(white|neutral|\w+-\d)/.test(token));
    expect(colours).toContain("border-neutral-200");
    expect(colours).toContain("border-white/80");
    expect(colours.length).toBeGreaterThan(1);
  });

  it("follows the tone across the token tables", async () => {
    const view = await open();
    choose(view, "tone", "rose");
    await settle();
    expect(classes(view)).toContain("bg-rose-500");
    choose(view, "variant", "soft");
    await settle();
    expect(classes(view)).toContain("bg-rose-50");
  });

  it("steps the box through every size", async () => {
    const view = await open();
    const boxes: Record<string, string> = {
      xs: "min-h-3.5",
      sm: "min-h-4.5",
      md: "min-h-5",
      lg: "min-h-6",
      xl: "min-h-7",
    };
    for (const [size, token] of Object.entries(boxes)) {
      choose(view, "size", size);
      await settle();
      expect(classes(view)).toContain(token);
    }
  });
});

// ── The readout cannot drift ─────────────────────────────────────────────────

describe("Badge playground — the readout reports the node, not the state", () => {
  const states: Array<[string, (view: View) => Promise<void>]> = [
    ["empty pill", async () => undefined],
    ["a count", async (view) => { typeInto(view, "count", "12"); await settle(); }],
    ["an overflow", async (view) => { typeInto(view, "count", "400"); await settle(); }],
    ["a dot", async (view) => { flip(view, "dot"); await settle(); }],
    ["a labelled dot", async (view) => { flip(view, "dot"); typeInto(view, "label", "Online"); await settle(); }],
    ["a hidden count", async (view) => { typeInto(view, "count", "3"); choose(view, "decorative", DECORATIVE_ON); await settle(); }],
    ["a pinging count", async (view) => { typeInto(view, "count", "3"); flip(view, "pulse"); await settle(); }],
  ];

  for (const [name, apply] of states) {
    it(`reports ${name} the way the DOM carries it`, async () => {
      const view = await open();
      await apply(view);
      const node = badge(view);
      if (!node) {
        expect(report(view, "rendered")).toBe("unmounted");
        return;
      }
      expect(report(view, "rendered")).toBe("mounted");
      expect(report(view, "role")).toBe(node.getAttribute("role") ?? "none");
      expect(report(view, "hidden")).toBe(node.getAttribute("aria-hidden") ?? "absent");
      expect(report(view, "named")).toBe(node.getAttribute("aria-label") ?? "no name of its own");
      expect(report(view, "text")).toBe(
        (node.textContent ?? "").trim() === "" ? "empty" : (node.textContent ?? "").trim(),
      );
      const list = (node.getAttribute("class") ?? "").split(/\s+/);
      for (const token of ["bg-neutral-500", "min-h-4.5"]) {
        if (list.includes(token)) expect(report(view, token === "bg-neutral-500" ? "fill" : "box")).toContain(token);
      }
    });
  }
});

// ── What the page claims about keys and language ─────────────────────────────

describe("Badge page — the claims the sources have to carry", () => {
  it("has no key handler, no click handler and no tabIndex in the component", () => {
    expect(BADGE_SOURCE).not.toMatch(/onKeyDown|onKeyUp|onKeyPress|\.focus\(|tabIndex/);
  });

  it("imports nothing from the i18n layer", () => {
    expect(BADGE_SOURCE).not.toMatch(
      /useTranslation|from "[^"]*i18n|formatMessage|t\("kit\./,
    );
  });

  it("writes the overflow sign itself, and no other word a reader hears", () => {
    expect(BADGE_SOURCE).toMatch(/`\$\{maxCount\}\+`/);
    // The name always comes from `label`; the component never invents one.
    expect(BADGE_SOURCE).not.toMatch(/aria-label="[^"]/);
    expect(BADGE_SOURCE).not.toMatch(/role="(alert|status|img)"/);
  });

  it("has no entry anywhere in the built-in catalogue for that sign", () => {
    const values: string[] = [];
    const walk = (node: unknown): void => {
      if (typeof node === "string") values.push(node);
      else if (Array.isArray(node)) node.forEach(walk);
      else if (node && typeof node === "object") Object.values(node).forEach(walk);
    };
    walk(EN_KIT_CATALOG);
    expect(values.includes("+")).toBe(false);
    expect(values.includes("99+")).toBe(false);
  });
});
