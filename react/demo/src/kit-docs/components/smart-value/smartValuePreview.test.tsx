/**
 * The Smart Value playground's stage, driven the way a reader drives it: the
 * knobs in the control column and the one button inside the value itself.
 *
 * Three rules hold here. Every sentence under the frame comes from the same
 * `factsOf` the stage calls, so a row cannot repeat a knob back to the reader —
 * the four outcomes are told apart by what the document holds (a dashed rim, an
 * aria-hidden `!`, six middle dots, a pill's colour), not by what the control
 * column claims. The words the badges print are compared against the catalog
 * rather than retyped, so a copy change in `common/i18n` fails this file rather
 * than quietly agreeing with a stale string. And the eye is clicked, not
 * described: `defaultViewMode` seeds a `useState`, so the difference between the
 * prop and the button is something this file has to observe.
 */
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import SmartValuePlayground from "./SmartValuePlayground";
import {
  BADGE_SELECTOR,
  CAPTION_ATTR,
  FACT_ATTR,
  HINT_ATTR,
  ROOT_ATTR,
  STAGE_ATTR,
  STAGE_CLASS,
  STAGE_HINT,
  VALUE_ATTR,
  CALLER_VALUE,
  captionOf,
  factsOf,
  type ValueFacts,
} from "./smartValueFixture";
import {
  FIELDS,
  GROUPS,
  SMART_VALUE_CONFIG,
  smartValueHintFor,
} from "./smartValuePlayground";
import type { PlaygroundField, PlaygroundOption, PlaygroundState } from "../../shared/playground";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";

afterEach(cleanup);

type View = ReturnType<typeof render>;

const settle = async (ms = 20): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
};

const open = (): View => {
  const view = render(<SmartValuePlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const root = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(`[${ROOT_ATTR}]`);
  if (!node) throw new Error("no stage root");
  return node;
};

const stage = (view: View): HTMLElement => {
  const node = root(view).querySelector<HTMLElement>(`[${STAGE_ATTR}]`);
  if (!node) throw new Error("no preview stage");
  return node;
};

const host = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`[${VALUE_ATTR}]`);
  if (!node) throw new Error("no value host");
  return node;
};

const badges = (view: View): HTMLElement[] =>
  Array.from(host(view).querySelectorAll<HTMLElement>(BADGE_SELECTOR));

const eye = (view: View): HTMLButtonElement => {
  const node = host(view).querySelector<HTMLButtonElement>("button");
  if (!node) throw new Error("the value has no eye");
  return node;
};

const facts = (view: View): ValueFacts => factsOf(root(view));

/** The literal runs, the way `factsOf` counts them: the badge row's own children. */
const runsOf = (view: View): (string | null)[] => {
  const first = badges(view)[0]?.parentElement;
  if (!first) return [];
  return Array.from(first.children)
    .filter((node) => node.tagName === "SPAN" && !(node.className ?? "").includes("font-mono"))
    .map((node) => node.textContent);
};

const row = (view: View, which: string): string =>
  root(view)
    .querySelector<HTMLElement>(`[${FACT_ATTR}="${which}"]`)
    ?.querySelector("dd")?.textContent?.trim() ?? "";

const caption = (view: View): string =>
  root(view).querySelector<HTMLElement>(`[${CAPTION_ATTR}]`)?.textContent ?? "";

const hint = (view: View): string =>
  root(view).querySelector<HTMLElement>(`[${HINT_ATTR}]`)?.textContent?.trim() ?? "";

const field = (id: string): PlaygroundField => {
  const found = SMART_VALUE_CONFIG.fields.find((each) => each.id === id);
  if (!found) throw new Error(`no field ${id}`);
  return found;
};

const optionsOf = (each: PlaygroundField): PlaygroundOption[] =>
  each.kind === "choice" ? each.options ?? [] : [];

const holder = (view: View, id: string): HTMLElement => {
  const text = field(id).label;
  for (const node of Array.from(view.container.querySelectorAll("span"))) {
    if ((node.textContent ?? "").trim() !== text) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const found = node.parentElement;
    if (found) return found;
  }
  throw new Error(`no control labelled ${text}`);
};

const flip = async (view: View, id: string): Promise<void> => {
  const node = holder(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`${id} is not a switch`);
  fireEvent.click(node);
  await settle();
};

const chooseTo = async (view: View, id: string, value: string): Promise<void> => {
  const picked = field(id);
  if (picked.kind !== "choice") throw new Error(`${id} is not a choice`);
  const node = holder(view, id);
  const select = node.querySelector<HTMLSelectElement>("select");
  if (select) {
    fireEvent.change(select, { target: { value } });
    await settle();
    return;
  }
  const option = optionsOf(picked).find((each) => each.value === value);
  if (!option) throw new Error(`no option ${value} on ${id}`);
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) => (each.textContent ?? "").trim() === option.label,
  );
  if (!button) throw new Error(`no button ${option.label} on ${id}`);
  fireEvent.click(button);
  await settle();
};

const typeInto = async (view: View, id: string, value: string): Promise<void> => {
  const input = holder(view, id).querySelector<HTMLInputElement>("input, textarea");
  if (!input) throw new Error(`${id} has no input`);
  fireEvent.change(input, { target: { value } });
  await settle();
};

const clickEye = async (view: View): Promise<void> => {
  fireEvent.click(eye(view));
  await settle();
};

/** The catalog's own words, so this file never agrees with a stale copy. */
const t = (dotted: string): string =>
  dotted.split(".").reduce<unknown>((node, key) => (node as Record<string, unknown>)?.[key], EN_KIT_CATALOG)
    ?.toString() ?? "";

const EMPTY = t("kit.smartinput.emptyValue");
const NOT_FOUND = t("kit.smartinput.notFound");
const SHOW_VALUES = t("kit.smartinput.showValues");
const SHOW_TOKENS = t("kit.smartinput.showTokens");

/* ---------------------------------------------------- the frame it opens with */

describe("the stage the page opens with", { timeout: 30000 }, () => {
  it("is a bordered box holding the value, not a skeleton of one", () => {
    const view = open();
    const box = stage(view);
    expect(box.className).toContain(STAGE_CLASS);
    expect(box.className).toContain("rounded-lg");
    expect(box.className).toContain("border-dashed");
    expect(host(view).className).toContain("leading-7");
  });

  it("renders the value exactly once, and its eye exactly once", () => {
    const view = open();
    expect(host(view).querySelectorAll(BADGE_SELECTOR)).toHaveLength(6);
    expect(host(view).querySelectorAll("button")).toHaveLength(1);
  });

  it("reports six badges and the six runs of text between them", () => {
    const view = open();
    expect(row(view, "Badges")).toBe("6");
    expect(row(view, "Literal runs")).toBe("6");
    expect(facts(view).labels).toEqual([
      "ENV:REGION",
      "VAR:SECRET",
      "VAR:BOOT",
      "VAR:EMPTY",
      "VAR:TIMEOUT",
      "ENV:NOPE",
    ]);
  });

  it("says so in the caption, in the same numbers the rows carry", () => {
    const view = open();
    expect(caption(view)).toContain("6 badges and 6 runs of literal text");
    expect(caption(view)).toContain(captionOf(facts(view)));
  });

  it("paints the badges with the group's tone and the unknown one with rose", () => {
    const view = open();
    const read = facts(view);
    expect(read.tones.violet).toBe(5);
    expect(read.tones.rose).toBe(1);
    expect(read.tones.emerald).toBe(0);
    expect(read.tones.amber).toBe(0);
  });

  it("gives the token no group has ever declared a dashed rim and one marker", () => {
    const view = open();
    const flagged = badges(view).filter((node) => node.className.includes("border-dashed"));
    expect(flagged).toHaveLength(1);
    expect(flagged[0].textContent).toContain("ENV:NOPE");
    const marker = flagged[0].querySelector('[aria-hidden="true"]');
    expect(marker?.textContent).toBe("!");
    expect(marker?.getAttribute("aria-hidden")).toBe("true");
    expect(row(view, "Dashed and marked")).toBe("1");
  });

  it("keeps the declared-empty token unflagged, because that is a different problem", () => {
    const view = open();
    const empty = badges(view).find((node) => node.textContent?.includes("VAR:EMPTY"));
    if (!empty) throw new Error("no EMPTY badge");
    expect(empty.className).not.toContain("border-dashed");
    expect(empty.querySelector('[aria-hidden="true"]')).toBeNull();
  });

  it("shows the name of a secret in token view and saves the mask for value view", () => {
    const view = open();
    expect(row(view, "Masked")).toBe("0");
    expect(badges(view).some((node) => (node.textContent ?? "").includes("\u2022\u2022\u2022"))).toBe(false);
  });

  it("makes every badge text, never a control", () => {
    const view = open();
    for (const badge of badges(view)) {
      expect(badge.tagName).toBe("SPAN");
      expect(badge.getAttribute("role")).toBeNull();
      expect(badge.tabIndex).toBe(-1);
    }
  });

  it("names the eye for the state it will move to, not the state it is in", () => {
    const view = open();
    const button = eye(view);
    expect(button.getAttribute("aria-label")).toBe(SHOW_VALUES);
    expect(button.getAttribute("type")).toBe("button");
    const spoken = button.querySelector(".sr-only");
    expect(spoken?.textContent).toBe(SHOW_VALUES);
  });

  it("hides the eye with opacity only, so the tab order still holds it", () => {
    const view = open();
    const button = eye(view);
    expect(button.className).toContain("opacity-0");
    expect(button.className).toContain("group-hover:opacity-100");
    expect(button.className).toContain("group-focus-within:opacity-100");
    expect(button.disabled).toBe(false);
    expect(button.tabIndex).toBe(0);
    expect(row(view, "Revealed by")).toBe("hover or focus");
  });

  it("carries the dictionary's sentences in the titles the pointer reads", () => {
    const view = open();
    const titles = badges(view).map((node) => node.getAttribute("title") ?? "");
    expect(titles.filter((each) => each.includes("\u2192"))).toHaveLength(4);
    expect(titles.some((each) => each.includes("{{var::app::EMPTY}} \u2014 no value"))).toBe(true);
    expect(titles.some((each) => each.includes("{{env::app::NOPE}} \u2014 no such variable"))).toBe(
      true,
    );
    for (const title of titles) expect(title.startsWith("{")).toBe(true);
  });

  it("quotes the secret's value in that title, mask or no mask", () => {
    const view = open();
    const secret = badges(view).find((node) => node.textContent?.includes("VAR:SECRET"));
    expect(secret?.getAttribute("title")).toContain("s3cr3t");
  });

  it("prints the fixture's own line about what is and is not a control", () => {
    const view = open();
    expect(hint(view)).toBe(STAGE_HINT);
    expect(hint(view)).toContain("select-none");
  });
});

/* ---------------------------------------------------------- the one button */

describe("the eye", { timeout: 30000 }, () => {
  it("turns the value over rather than remounting it", async () => {
    const view = open();
    const before = badges(view);
    await clickEye(view);
    expect(badges(view)).toHaveLength(6);
    expect(badges(view)).not.toBe(before);
  });

  it("prints the resolved values once it has been pressed", async () => {
    const view = open();
    await clickEye(view);
    expect(badges(view).map((node) => node.textContent?.replace("!", "").trim())).toEqual([
      "eu-west-1",
      "\u2022\u2022\u2022\u2022\u2022\u2022",
      "[BOOT]",
      EMPTY,
      "30",
      NOT_FOUND,
    ]);
  });

  it("switches the colour rule from the group to the outcome", async () => {
    const view = open();
    await clickEye(view);
    const read = facts(view);
    expect(read.tones).toEqual({ emerald: 3, violet: 1, rose: 1, amber: 1, blue: 0 });
  });

  it("masks the secret and names the mask's own limit", async () => {
    const view = open();
    await clickEye(view);
    expect(row(view, "Masked")).toBe("1");
    expect(badges(view)[1].textContent).toBe("\u2022\u2022\u2022\u2022\u2022\u2022");
  });

  it("renames itself to where it will go next", async () => {
    const view = open();
    await clickEye(view);
    expect(eye(view).getAttribute("aria-label")).toBe(SHOW_TOKENS);
    expect(eye(view).querySelector(".sr-only")?.textContent).toBe(SHOW_TOKENS);
    expect(row(view, "The eye says")).toBe(SHOW_TOKENS);
  });

  it("turns back: the second press restores the tokens", async () => {
    const view = open();
    await clickEye(view);
    await clickEye(view);
    expect(badges(view)[0].textContent).toBe("ENV:REGION");
    expect(eye(view).getAttribute("aria-label")).toBe(SHOW_VALUES);
    expect(facts(view).tones.violet).toBe(5);
  });

  it("leaves the runs of literal text alone, in either view", async () => {
    const view = open();
    const before = runsOf(view);
    await clickEye(view);
    const after = runsOf(view);
    expect(after).toEqual(before);
    expect(before).toContain("deploy ");
  });
});

/* ---------------------------------------------------------------- the knobs */

describe("what the knobs do to the document", { timeout: 30000 }, () => {
  it("returns one plain span when the string holds no token", async () => {
    const view = open();
    await typeInto(view, "value", "just a string");
    expect(facts(view).plain).toBe(true);
    expect(badges(view)).toHaveLength(0);
    expect(host(view).querySelectorAll("button")).toHaveLength(0);
    expect(host(view).textContent).toBe("just a string");
    expect(row(view, "Badges")).toBe("0");
    expect(row(view, "The eye says")).toBe("there is no eye");
    expect(row(view, "Plain span")).toBe("yes — no tokens");
    expect(caption(view)).toContain("one plain span");
  });

  it("returns an empty span, and still no eye, for an empty string", async () => {
    const view = open();
    await typeInto(view, "value", "");
    expect(facts(view).badges).toBe(0);
    expect(host(view).querySelectorAll("button")).toHaveLength(0);
    expect(caption(view)).toContain("no badges");
  });

  it("takes the fallback blue when nothing is passed to look tokens up in", async () => {
    const view = open();
    await flip(view, "groupsOn");
    const read = facts(view);
    expect(read.tones.blue).toBe(6);
    expect(read.tones.violet).toBe(0);
    expect(read.flagged).toBe(0);
    expect(read.markers).toBe(0);
  });

  it("calls every token empty rather than not found once the group is gone", async () => {
    const view = open();
    await flip(view, "groupsOn");
    await clickEye(view);
    expect(facts(view).tones.amber).toBe(6);
    expect(facts(view).labels.every((each) => each === EMPTY)).toBe(true);
  });

  it("keeps the case-insensitive match finding Timeout while the lever allows it", async () => {
    const view = open();
    expect(row(view, "Dashed and marked")).toBe("1");
    await flip(view, "wrongCase");
    expect(row(view, "Dashed and marked")).toBe("2");
    expect(facts(view).tones.rose).toBe(2);
    expect(facts(view).markers).toBe(2);
  });

  it("turns an undeclared runtime value into another miss when BOOT is withdrawn", async () => {
    const view = open();
    await flip(view, "hasBoot");
    expect(row(view, "Dashed and marked")).toBe("2");
    expect(badges(view).some((node) => node.textContent?.includes("VAR:BOOT"))).toBe(true);
  });

  it("leaves the rose pill and the sentence when the marker is switched off", async () => {
    const view = open();
    await flip(view, "flagMissing");
    const read = facts(view);
    expect(read.flagged).toBe(0);
    expect(read.markers).toBe(0);
    expect(read.tones.rose).toBe(1);
    expect(
      badges(view)
        .find((node) => node.textContent?.includes("ENV:NOPE"))
        ?.getAttribute("title"),
    ).toContain("no such variable");
  });

  it("colours the eye without touching the badges' colours", async () => {
    const view = open();
    const before = facts(view).tones;
    await chooseTo(view, "tone", "violet");
    expect(eye(view).className).toContain("text-violet-700");
    expect(eye(view).getAttribute("data-color")).toBe("violet");
    expect(facts(view).tones).toEqual(before);
  });

  it("takes the group's tone away from the badges when the group's own tone changes", async () => {
    const view = open();
    await chooseTo(view, "groupTone", "emerald");
    expect(facts(view).tones.emerald).toBe(5);
    expect(facts(view).tones.violet).toBe(0);
    expect(facts(view).tones.rose).toBe(1);
  });

  it("shows the eye on its own when the row must not wait for a pointer", async () => {
    const view = open();
    await flip(view, "alwaysShowToggle");
    expect(eye(view).className).not.toContain("opacity-0");
    expect(row(view, "Revealed by")).toBe("always shown");
  });

  it("opens on the values when the picker says so, without a click", async () => {
    const view = open();
    await chooseTo(view, "defaultViewMode", "value");
    expect(eye(view).getAttribute("aria-label")).toBe(SHOW_TOKENS);
    expect(row(view, "Masked")).toBe("1");
    expect(facts(view).tones.emerald).toBe(3);
  });

  it("lets the page answer for every token once a resolver is handed in", async () => {
    const view = open();
    await flip(view, "customResolve");
    await clickEye(view);
    expect(row(view, "Masked")).toBe("1");
    expect(facts(view).tones.violet).toBe(4);
    expect(facts(view).titles[0]).toContain(CALLER_VALUE);
  });

  it("follows the answer the resolver is set to give", async () => {
    const view = open();
    await flip(view, "customResolve");
    await clickEye(view);
    await chooseTo(view, "resolveState", "resolved");
    expect(facts(view).tones.emerald).toBe(5);
    // Five badges resolve; only four print the value, because the secret one is
    // masked even though the answer it resolved to is the same string.
    expect(facts(view).labels.filter((each) => each === CALLER_VALUE)).toHaveLength(4);
    expect(facts(view).masked).toBe(1);
    await chooseTo(view, "resolveState", "missing");
    expect(facts(view).labels.filter((each) => each === EMPTY)).toHaveLength(4);
    expect(facts(view).tones.amber).toBe(4);
  });

  it("still calls an undeclared token unknown while the page answers for the rest", async () => {
    const view = open();
    await flip(view, "customResolve");
    await clickEye(view);
    await chooseTo(view, "resolveState", "resolved");
    expect(facts(view).labels[5]).toBe(NOT_FOUND);
    expect(facts(view).tones.rose).toBe(1);
    expect(row(view, "Dashed and marked")).toBe("1");
  });

  it("does not offer a lever the state has no use for", async () => {
    const view = open();
    const absent = (): boolean => {
      try {
        holder(view, "resolveState");
        return true;
      } catch {
        return false;
      }
    };
    expect(absent()).toBe(false);
    await flip(view, "customResolve");
    expect(absent()).toBe(true);
  });

  it("prints, under the controls, the line that fits the state it is in", async () => {
    const view = open();
    const mirror: PlaygroundState = {};
    for (const each of FIELDS) {
      if (each.default !== undefined) mirror[each.id] = each.default as PlaygroundState[string];
    }

    /** The engine prints the page's hint as a paragraph under the column. */
    const printed = (): boolean => {
      const wanted = smartValueHintFor({ ...mirror });
      if (!wanted) throw new Error("no hint for this state");
      return Array.from(view.container.querySelectorAll("p")).some(
        (node) => (node.textContent ?? "").trim() === wanted.trim() && !root(view).contains(node),
      );
    };

    expect(printed()).toBe(true);

    await typeInto(view, "value", "no tokens at all");
    mirror.value = "no tokens at all";
    expect(printed()).toBe(true);
    expect(smartValueHintFor({ ...mirror })).toContain("holds no token");

    await typeInto(view, "value", "deploy {{env::app::REGION}}");
    mirror.value = "deploy {{env::app::REGION}}";

    await flip(view, "groupsOn");
    mirror.groupsOn = false;
    expect(printed()).toBe(true);
    expect(smartValueHintFor({ ...mirror })).toContain("fallback blue");

    await flip(view, "groupsOn");
    mirror.groupsOn = true;

    await flip(view, "customResolve");
    mirror.customResolve = true;
    expect(printed()).toBe(true);
    expect(smartValueHintFor({ ...mirror })).toContain("REGION is answered by the page");

    await flip(view, "customResolve");
    mirror.customResolve = false;

    await flip(view, "flagMissing");
    mirror.flagMissing = false;
    expect(printed()).toBe(true);
    expect(smartValueHintFor({ ...mirror })).toContain("dashed rim");

    await flip(view, "flagMissing");
    mirror.flagMissing = true;

    await flip(view, "wrongCase");
    mirror.wrongCase = false;
    expect(printed()).toBe(true);
    expect(smartValueHintFor({ ...mirror })).toContain("case-insensitive");
  });
});

/* ------------------------------------------------------ what it never prints */

describe("the reader-facing text", { timeout: 30000 }, () => {
  const states: Partial<PlaygroundState>[] = [
    {},
    { groupsOn: false },
    { customResolve: true, resolveState: "missing" },
    { flagMissing: false },
    { value: "no token here" },
    { alwaysShowToggle: true, defaultViewMode: "value" },
  ];

  it("keeps every source citation out of the controls, the caption and the hint", () => {
    const lines: string[] = [];
    for (const each of FIELDS) {
      lines.push(each.label);
      if (each.kind === "choice") {
        for (const option of each.options ?? []) lines.push(option.label);
      }
      if (each.kind === "text" && typeof each.placeholder === "string") {
        lines.push(each.placeholder);
      }
    }
    for (const group of GROUPS) lines.push(group.title);
    for (const change of states) {
      lines.push(smartValueHintFor({ ...change } as PlaygroundState));
    }
    lines.push(STAGE_HINT);
    const reading = factsOfOfDefault();
    for (const sample of [
      reading,
      { ...reading, plain: true },
      { ...reading, badges: 0, runs: 0, toggle: null },
    ]) {
      lines.push(captionOf(sample as ValueFacts));
    }
    expect(lines.filter((line) => hasCitation(line))).toEqual([]);
  });
});

/** One reading of the default document, for the caption's own guard. */
function factsOfOfDefault(): ValueFacts {
  const view = render(<SmartValuePlayground />);
  const read = factsOf(root(view));
  cleanup();
  return read;
}
