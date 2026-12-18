/**
 * Guards for the empty state's Code view.
 *
 * The promise is narrow: the snippet describes the card on the plate, the plate is
 * the component's own defaults until a reader moves something, and nothing prints
 * that the component does not accept. So every emitted snippet is checked three
 * ways — its attributes are members of the real interface, they are rows of this
 * page's own table, and it parses.
 *
 * The parse is not decoration. `transpileModule` reports nothing at all unless
 * `reportDiagnostics` is on, so a snippet with a broken attribute would sail
 * through an assertion that looks like a compile check; a negative control sits
 * beside it for exactly that reason.
 */
import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { createEmitter } from "../../shared/playground";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import {
  EMPTY_STATE_CONFIG,
  EMPTY_STATE_EMITTED_IDS,
  EMPTY_STATE_FIELDS,
  EMPTY_STATE_FIELD_IDS,
  EMPTY_STATE_FILENAME,
  EMPTY_STATE_LEVER_IDS,
  emptyStateCode,
} from "./emptyStatePlayground";
import {
  ACTION_LABEL_TEXT,
  FOOTER_NAMES,
  FOOTER_SOURCE,
  ICON_NAMES,
  SIZE_STYLES_MIRROR,
  SUBTITLE_TEXT,
  TITLE_TEXT,
  UNKNOWN_ICON_NAME,
  footerActions,
} from "./emptyStateFixture";
import { EMPTY_STATE_PROPS, KEYBOARD_BINDINGS } from "./EmptyStatePage";
import type { PlaygroundState } from "../../shared/playground/schema";

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const EMPTY_STATE_SOURCE = read("../../../../../src/components/EmptyState.tsx");
const BUTTON_SOURCE = read("../../../../../src/components/Button.tsx");
const PANEL_SOURCE = read("../../../../../src/components/Panel.tsx");
const THEME_SOURCE = read("../../../../../../common/theme/Theme.ts");
const GLASS_SOURCE = read("../../../../../../common/theme/glass.ts");
const REGISTRY_SOURCE = read("../../../../../src/icons/registry.ts");
const TYPES_SOURCE = read("../../../../../node_modules/@types/react/index.d.ts");
const PAGE_SOURCE = read("./EmptyStatePage.tsx");
const STAGE_SOURCE = read("./EmptyStatePlayground.tsx");
const CONFIG_SOURCE = read("./emptyStatePlayground.ts");
const FIXTURE_SOURCE = read("./emptyStateFixture.tsx");
const EXAMPLES = ["NoResults", "SizeLadder", "VariantGallery", "GlassAndPlain"].map(
  (name) => ({ name, text: read(`./examples/${name}.tsx`) }),
);

/** The opening state, straight out of the field list. */
const baseline = (patch: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of EMPTY_STATE_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  // Assigned, not spread: a patch entry left undefined means "leave that knob on
  // its default", and spreading a `Partial` would put `undefined` in instead.
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) state[key] = value;
  }
  return state;
};

const print = (patch: Partial<PlaygroundState> = {}): string => {
  const state = baseline(patch);
  return emptyStateCode({
    state,
    data: { footer: footerActions() },
    h: createEmitter(EMPTY_STATE_CONFIG, state),
  });
};

/*
 * The element, cut out by a scanner rather than a lazy regex.
 *
 * A lazy `…/>` stops at the first `/>` it likes, which in an example like
 * `actions={<><Button …/><Button …/></>}` is the first footer button: the scan
 * would report the attributes it happened to reach and stay silent about the rest.
 * Tracking brace depth and quotes means the element ends where it really ends.
 */
const elementAt = (text: string, from: number): string => {
  let depth = 0;
  let quote: string | null = null;
  for (let i = from; i < text.length; i++) {
    const char = text[i];
    if (quote) {
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") {
      quote = char;
      continue;
    }
    if (char === "{") depth += 1;
    else if (char === "}") depth -= 1;
    else if (depth === 0 && char === "/" && text[i + 1] === ">")
      return text.slice(from, i + 2);
    else if (depth === 0 && char === ">") return text.slice(from, i + 1);
  }
  throw new Error(`the element opened at ${from} never closed:\n${text}`);
};

const elementOf = (code: string): string => {
  const start = code.indexOf("<EmptyState");
  if (start < 0) throw new Error(`no <EmptyState in:\n${code}`);
  return elementAt(code, start);
};

/** Quoted values gone, so a word inside a value cannot pass for an attribute. */
const withoutQuotes = (text: string): string => text.replace(/"[^"]*"/g, '""');

/** Expressions gone by depth, so a nested element cannot offer its props as ours. */
const withoutBraces = (text: string): string => {
  let out = "";
  let depth = 0;
  for (const char of text) {
    if (char === "{") depth += 1;
    else if (char === "}") depth = Math.max(0, depth - 1);
    if (depth === 0) out += char;
  }
  return out;
};

/** Attribute names the snippet really sets. */
const attributesOf = (code: string): string[] => {
  const head = withoutBraces(withoutQuotes(elementOf(code)));
  const names: string[] = [];
  for (const match of head.matchAll(
    /(?:^|[\s<])((?:aria-[a-z]+|data-[a-z-]+|[a-zA-Z][a-zA-Z0-9]*))(?=[=\s{/>])/g,
  )) {
    if (match[1] !== "EmptyState") names.push(match[1]);
  }
  return names;
};

/** Member names of an exported interface, read out of the source rather than memory. */
const interfaceMembers = (source: string, name: string): string[] => {
  const start = source.indexOf(`export interface ${name}`);
  if (start < 0) throw new Error(`no interface ${name}`);
  const body = source.slice(source.indexOf("{", start));
  const end = body.indexOf("\n}");
  const members: string[] = [];
  for (const match of body.slice(0, end).matchAll(/^\s{2}([A-Za-z_][\w]*)\??:/gm)) {
    members.push(match[1]);
  }
  return members;
};

/**
 * Members of a React attribute interface, followed through its `extends` chain.
 * `EmptyStateProps` extends `Omit<React.HTMLAttributes<HTMLElement>, …>`, so a
 * caller may legitimately write `className` on the card.
 */
const reactMembers = (name: string, seen = new Set<string>()): string[] => {
  if (seen.has(name)) return [];
  seen.add(name);
  const found = TYPES_SOURCE.match(
    new RegExp(`\\n\\s*interface ${name}(?:<[^>]*>)?([^\\n{]*)\\{`),
  );
  if (!found || found.index === undefined) return [];
  const body = TYPES_SOURCE.slice(TYPES_SOURCE.indexOf("{", found.index)).split("\n");
  const own: string[] = [];
  for (const line of body.slice(1)) {
    if (/^\s{4}\}/.test(line)) break;
    const member = line.match(/^\s+([A-Za-z_][\w]*)\??:/);
    if (member) own.push(member[1]);
  }
  const parents = (found[1].match(/extends\s+([^\n{]+)/) ?? [])[1] ?? "";
  return [
    ...own,
    ...parents
      .split(",")
      .flatMap((parent) => reactMembers(parent.trim().replace(/<.*$/, ""), seen)),
  ];
};

const OWN = interfaceMembers(EMPTY_STATE_SOURCE, "EmptyStateProps");

// The three names the interface takes back for itself.
const OMITTED = (
  EMPTY_STATE_SOURCE.match(
    /Omit<\s*React\.HTMLAttributes<HTMLElement>\s*,\s*([^>]+)>/s,
  ) ?? ["", ""]
)[1]
  .split("|")
  .map((name) => name.trim().replace(/["'`\s]/g, ""))
  .filter(Boolean);

const REACT_OWN = ["key", "ref"];

const declaredProps = [
  ...OWN,
  ...reactMembers("HTMLAttributes").filter((name) => !OMITTED.includes(name)),
  ...REACT_OWN,
];

const documentedProps = EMPTY_STATE_PROPS.map((row) => row.name);

/** A field's control is hidden while this is false, so the print must skip it. */
const fieldById = (id: string) => {
  const field = EMPTY_STATE_FIELDS.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field;
};

/** The closed list a choice control offers — and a loud word if the field is not one. */
const optionsOf = (id: string): string[] => {
  const field = fieldById(id);
  if (field.kind !== "choice") throw new Error(`"${id}" is a ${field.kind}, not a list`);
  return (field.options ?? []).map((option) => String(option.value));
};

/** What a knob has to be moved alongside before its own control is even on the plate. */
const prerequisites = (id: string): Record<string, string> => {
  const group = fieldById(id).group;
  if (group === "action") return { actionLabel: ACTION_LABEL_TEXT };
  if (group === "fill") return { variant: "glass" };
  return {};
};

/** Which of those prerequisites themselves reach the printed element. */
const expectedNames = (
  id: string,
  prereqs: Record<string, string>,
): string[] => {
  const names = [id];
  for (const [prereqId, value] of Object.entries(prereqs)) {
    const field = fieldById(prereqId);
    if (field.prop !== null && value !== field.default) names.push(prereqId);
  }
  return [...new Set(names)].sort();
};

// ── The opening snippet ──────────────────────────────────────────────────────

describe("the untouched snippet", () => {
  it("prints a bare element, because every prop sits on its own default", () => {
    expect(attributesOf(print())).toEqual([]);
    expect(print().replace(/\s+/g, " ")).toContain("<EmptyState />");
  });

  it("names the file the reader would write it in", () => {
    expect(EMPTY_STATE_FILENAME).toBe("EmptyState.tsx");
  });

  it("imports the component and hoists nothing it did not use", () => {
    const code = print();
    expect(code).toMatch(
      /import\s*\{\s*EmptyState\s*\}\s*from\s*["']@cjlapao\/ui-kit["']/,
    );
    expect(code).not.toContain("Button");
    expect(code).not.toContain("FOOTER_ACTIONS");
  });

  it("has two hand-emitted lines, and no emit without a field", () => {
    // `onAction` because a handler is not a literal; `actionLabel` because the
    // footer supersedes it, and printing a superseded prop is a lie.
    expect([...EMPTY_STATE_EMITTED_IDS].sort()).toEqual(["actionLabel", "onAction"]);
    for (const field of EMPTY_STATE_FIELDS) {
      expect(field.emit === undefined || typeof field.emit === "function").toBe(true);
    }
  });

  it("keeps the levers out of the code entirely", () => {
    for (const id of EMPTY_STATE_LEVER_IDS) {
      expect(print({ [id]: true })).not.toMatch(new RegExp(`\\s${id}\\b`));
    }
    expect([...EMPTY_STATE_LEVER_IDS].sort()).toEqual(
      ["customFooter", "fillCopy", "onGlass"].sort(),
    );
  });
});

// ── One knob, one line ───────────────────────────────────────────────────────

describe("each control owns exactly one line", () => {
  const moved: { id: string; value: string | boolean }[] = [];
  for (const field of EMPTY_STATE_FIELDS) {
    if (field.prop === null) continue;
    if (field.kind === "toggle") moved.push({ id: field.id, value: !field.default });
    else if (field.kind === "choice") {
      const other = (field.options ?? []).find(
        (option) => option.value !== field.default,
      );
      if (other) moved.push({ id: field.id, value: other.value });
    } else {
      const sample = field.id === "title" ? TITLE_TEXT : "typed value";
      moved.push({ id: field.id, value: sample });
    }
  }

  for (const entry of moved) {
    it(`prints only ${entry.id} when it moves`, () => {
      const prereqs = prerequisites(entry.id);
      const code = print({ ...prereqs, [entry.id]: entry.value });
      expect([...new Set(attributesOf(code))].sort()).toEqual(
        expectedNames(entry.id, prereqs),
      );
    });
  }

  it("leaves a text field out when the reader erased it", () => {
    // Clearing the box puts it back on the component's own default, which is no
    // attribute at all — an empty title is not a title.
    expect(attributesOf(print({ title: "", subtitle: "", actionLabel: "" }))).toEqual(
      [],
    );
  });

  it("prints the strings the plate is holding, not a placeholder", () => {
    const code = print({ title: TITLE_TEXT, subtitle: SUBTITLE_TEXT });
    expect(code).toContain(`title="${TITLE_TEXT}"`);
    expect(code).toContain(`subtitle="${SUBTITLE_TEXT}"`);
    expect(code).not.toContain("undefined");
    expect(code).not.toContain("[object Object]");
  });

  it("prints a hidden prop nowhere, and a shown one where it belongs", () => {
    // `corner` is forwarded to a Panel that the plain branch never renders.
    expect(attributesOf(print({ variant: "plain", corner: "none" }))).toEqual([
      "variant",
    ]);
    expect(attributesOf(print({ corner: "none" }))).toEqual(["corner"]);
    // The see-through props need a variant that can be see-through.
    expect(attributesOf(print({ specularMode: "halo" }))).toEqual([]);
    expect(attributesOf(print({ variant: "glass", specularMode: "halo" })).sort()).toEqual(
      ["specularMode", "variant"],
    );
    // And the action props need the button they belong to.
    expect(attributesOf(print({ actionVariant: "solid" }))).toEqual([]);
    expect(
      [...new Set(attributesOf(print({ actionLabel: ACTION_LABEL_TEXT, actionVariant: "solid" })))].sort(),
    ).toEqual(["actionLabel", "actionVariant"]);
  });

  it("treats an unset colour as no colour, not as the empty string", () => {
    // A choice control hands over strings, so "" is the plate's way of saying
    // "the component's own default" — which is no attribute at all, and never
    // `color=""`, which the component would read as a colour name.
    expect(
      print({ actionLabel: ACTION_LABEL_TEXT, actionColor: "", color: "", iconColor: "" }),
    ).not.toMatch(/(color|actionColor|iconColor)=/);
    expect(print({ actionLabel: ACTION_LABEL_TEXT, actionColor: "amber" })).toContain(
      'actionColor="amber"',
    );
  });
});

// ── The footer the app owns ──────────────────────────────────────────────────

describe("the custom footer", () => {
  it("hoists the array it mounts and prints the const it hoisted", () => {
    const code = print({ customFooter: true });
    expect(code).toContain("const FOOTER_ACTIONS = [");
    expect(code).toContain("actions={FOOTER_ACTIONS}");
    expect(code.match(/FOOTER_ACTIONS/g)?.length).toBeGreaterThanOrEqual(2);
    expect(code).toContain("Import data");
    expect(code).toContain("Read the guide");
  });

  it("imports Button only when the snippet really mounts one", () => {
    // Sorted, the way the emitter prints every import list.
    expect(print({ customFooter: true })).toMatch(
      /import\s*\{\s*Button,\s*EmptyState\s*\}\s*from\s*["']@cjlapao\/ui-kit["']/,
    );
    expect(print()).not.toContain("Button");
    // A footer plus a label still mounts the footer, so the button the label
    // would have produced is not also promised in the source.
    expect(print({ customFooter: true, actionLabel: ACTION_LABEL_TEXT })).not.toContain(
      "actionLabel=",
    );
  });

  it("keeps the fixture's own copy free of scaffolding", () => {
    // The fixture is what the snippet prints verbatim, so anything in it lands in
    // the reader's clipboard: no line references, in the file or in the block.
    expect(hasCitation(FIXTURE_SOURCE)).toBe(false);
    expect(hasCitation(FOOTER_SOURCE)).toBe(false);
    // The block the snippet prints mounts exactly the components the fixture names.
    for (const name of Object.keys(FOOTER_NAMES)) {
      expect(FOOTER_SOURCE).toContain(`<${name} `);
    }
    expect(FOOTER_SOURCE.match(/<Button /g)).toHaveLength(2);
  });

  it("says where the footer came from", () => {
    const source = EMPTY_STATE_CONFIG.data ?? [];
    expect(source).toHaveLength(1);
    const footer = source[0];
    expect(footer.constName).toBe("FOOTER_ACTIONS");
    expect(footer.prop).toBe("actions");
    expect(footer.note).toBeTruthy();
    expect(hasCitation(String(footer.note ?? ""))).toBe(false);
    expect(hasCitation(footer.label)).toBe(false);
    // The printed text and the mounted value are the same footer, not two.
    const code = print({ customFooter: true });
    for (const label of ["Import data", "Read the guide"]) {
      expect(code).toContain(label);
      expect(footer.source?.(baseline({ customFooter: true }), null as never)).toContain(
        label,
      );
    }
  });
});

// ── The handler ──────────────────────────────────────────────────────────────

describe("the action handler", () => {
  it("prints a call site, not a boolean", () => {
    const code = print({ actionLabel: ACTION_LABEL_TEXT, onAction: true });
    expect(code).toContain("onAction={handleAction}");
    expect(code).not.toContain("onAction={true}");
    expect(attributesOf(code).sort()).toEqual(["actionLabel", "onAction"]);
  });

  it("prints nothing while the switch is off", () => {
    expect(print({ actionLabel: ACTION_LABEL_TEXT })).not.toContain("onAction");
  });
});

// ── The table matches the type ───────────────────────────────────────────────

describe("the API table is the interface", () => {
  it("documents every member of EmptyStateProps, and only those", () => {
    expect([...documentedProps].sort()).toEqual([...OWN].sort());
    expect(OWN.length).toBe(33);
  });

  it("never prints an attribute the type would reject", () => {
    const seen = new Set<string>();
    for (const field of EMPTY_STATE_FIELDS) {
      if (field.prop === null) continue;
      const prereqs = prerequisites(field.id);
      const value =
        field.kind === "toggle"
          ? !field.default
          : field.kind === "choice"
            ? (field.options ?? []).find((option) => option.value !== field.default)
                ?.value ?? field.default
            : field.id === "title"
              ? TITLE_TEXT
              : "sample";
      for (const name of attributesOf(print({ ...prereqs, [field.id]: value }))) {
        seen.add(name);
      }
    }
    expect(EMPTY_STATE_EMITTED_IDS.length).toBe(2);
    for (const name of seen) {
      expect(declaredProps, `${name} is not a member of the interface`).toContain(name);
      expect(documentedProps, `${name} prints without a row`).toContain(name);
    }
  });

  it("states a default only where the component really falls back to one", () => {
    const justified: Record<string, { source: string; pattern: RegExp }> = {
      variant: { source: EMPTY_STATE_SOURCE, pattern: /variant = "outlined"/ },
      tone: { source: EMPTY_STATE_SOURCE, pattern: /tone \?\? color \?\? "none"/ },
      corner: {
        source: THEME_SOURCE,
        pattern:
          /export const DEFAULT_SURFACE_CORNER[^=]*=\s*\n\s*"rounded-md"/,
      },
      padding: { source: EMPTY_STATE_SOURCE, pattern: /padding = "lg"/ },
      size: { source: EMPTY_STATE_SOURCE, pattern: /size \?\? textSize \?\? "md"/ },
      dashed: { source: EMPTY_STATE_SOURCE, pattern: /dashed = true/ },
      icon: { source: EMPTY_STATE_SOURCE, pattern: /icon = "Add"/ },
      showIcon: { source: EMPTY_STATE_SOURCE, pattern: /showIcon = true/ },
      iconBackground: { source: EMPTY_STATE_SOURCE, pattern: /iconBackground = true/ },
      actionVariant: { source: EMPTY_STATE_SOURCE, pattern: /\?\? "soft"/ },
      fullWidth: { source: EMPTY_STATE_SOURCE, pattern: /fullWidth = false/ },
      fullHeight: { source: EMPTY_STATE_SOURCE, pattern: /fullHeight = false/ },
      disableBorder: { source: EMPTY_STATE_SOURCE, pattern: /disableBorder = false/ },
      transparentBackground: {
        source: EMPTY_STATE_SOURCE,
        pattern: /transparentBackground = false/,
      },
      raisedSurface: { source: EMPTY_STATE_SOURCE, pattern: /raisedSurface = false/ },
      glassOpacity: { source: PANEL_SOURCE, pattern: /glassOpacity = "frosted"/ },
      vibrancy: { source: PANEL_SOURCE, pattern: /vibrancy = "medium"/ },
    };
    const withDefaults = EMPTY_STATE_PROPS.filter((row) => row.default !== undefined);
    expect(withDefaults.length).toBeGreaterThanOrEqual(15);
    for (const row of withDefaults) {
      const rule = justified[row.name];
      expect(rule, `${row.name} states a default the test cannot check`).toBeTruthy();
      expect(rule.source, `${row.name}'s source is missing`).toMatch(rule.pattern);
      // And the plate's opening value agrees with the table and the component.
      expect(String(fieldById(row.name).default), `${row.name} plate`).toContain(
        String(row.default).replace(/"/g, ""),
      );
    }
  });

  it("catches the JSDoc that promises a tone the card never gets", () => {
    // The interface says `@default "neutral"`; the surface is resolved as
    // `tone ?? color ?? "none"`, and only the accent maps none to neutral.
    expect(EMPTY_STATE_SOURCE).toMatch(/@default "neutral"/);
    expect(EMPTY_STATE_SOURCE).toMatch(/tone \?\? color \?\? "none"/);
    expect(THEME_SOURCE).toMatch(
      /getSurfaceAccentColor = \(tone: SurfaceTone\): TrueColor => tone === "none" \? "neutral" : tone/,
    );
    expect(EMPTY_STATE_PROPS.find((row) => row.name === "tone")?.default).toBe(`"none"`);
    expect(fieldById("tone").default).toBe("none");
  });
});

// ── The vocabularies ─────────────────────────────────────────────────────────

describe("no control offers a value the type rejects", () => {
  const list = (source: string, name: string): string[] => {
    const found = source.match(
      new RegExp(`export const ${name} = \\[([\\s\\S]*?)\\] as const`),
    );
    if (!found) throw new Error(`no const ${name}`);
    return [...found[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
  };

  const TRUE_COLORS = list(THEME_SOURCE, "TRUE_COLORS");
  const SURFACE_TONES = ["none", ...TRUE_COLORS];
  const SURFACE_CORNERS = list(THEME_SOURCE, "SURFACE_CORNERS");
  const SURFACE_PADDINGS = ["none", ...list(THEME_SOURCE, "CONTROL_SIZES")];
  const BUTTON_VARIANTS = list(THEME_SOURCE, "BUTTON_VARIANTS");

  it("offers exactly the ten surfaces the component accepts", () => {
    const variants = optionsOf("variant");
    expect(variants).toEqual([
      "plain",
      ...list(THEME_SOURCE, "SURFACE_VARIANTS"),
    ]);
    expect(variants).toContain("plain");
    expect(variants).toContain("liquid-glass");
  });

  it("offers exactly the tones, corners and paddings the theme defines", () => {
    const tones = optionsOf("tone");
    expect(tones.sort()).toEqual([...SURFACE_TONES].sort());
    const corners = optionsOf("corner");
    expect(corners.sort()).toEqual([...SURFACE_CORNERS].sort());
    const paddings = optionsOf("padding");
    expect(paddings.sort()).toEqual([...SURFACE_PADDINGS].sort());
  });

  it("keeps the button vocabulary on the button side of the boundary", () => {
    const variants = optionsOf("actionVariant");
    expect(variants.sort()).toEqual([...BUTTON_VARIANTS].sort());
    const colours = optionsOf("actionColor");
    expect(colours).toContain("");
    expect(colours.filter(Boolean).sort()).toEqual([...TRUE_COLORS].sort());
    for (const id of ["color", "iconColor"] as const) {
      const values = optionsOf(id);
      expect(values.filter(Boolean).sort()).toEqual([...TRUE_COLORS].sort());
    }
    // …and the alias cannot say what the tone can: `color` is `TrueColor`, not
    // `SurfaceTone`, so "none" is not one of its answers.
    expect(optionsOf("tone")).toContain("none");
    expect(optionsOf("color")).not.toContain("none");
  });

  it("keeps the glass vocabulary on the glass side, with no invented third state", () => {
    expect(optionsOf("specularMode").sort()).toEqual(
      ["", "classic", "halo", "none"],
    );
    expect(GLASS_SOURCE).toMatch(/SpecularMode = "none" \| "classic" \| "halo"/);
    const vibrancy = optionsOf("vibrancy");
    expect(vibrancy.sort()).toEqual(["high", "low", "medium"]);
    const opacity = optionsOf("glassOpacity");
    expect(opacity.sort()).toEqual(["clear", "frosted", "light"]);
    const transparency = optionsOf("transparency");
    expect(transparency.sort()).toEqual(["", "high", "low", "medium"]);
  });

  it("leaves the keyboard free only where the prop really is a string", () => {
    // A typed box can produce `color="banana"`, which the compiler rejects and
    // the reader would have to debug. So the union-typed props are selects, and
    // the only fields left free are the three ReactNode props.
    const free = EMPTY_STATE_FIELDS.filter((field) => field.kind === "text").map(
      (field) => field.id,
    );
    expect(free).toEqual(["title", "subtitle", "actionLabel"]);
    const unions = EMPTY_STATE_FIELDS.filter(
      (field) => field.kind === "choice" && field.prop !== null,
    ).map((field) => field.id);
    for (const id of ["color", "iconColor", "tone", "variant", "actionColor"]) {
      expect(unions, `${id} should be a closed list`).toContain(id);
    }
  });

  it("names icons the registry actually holds, and one it does not", () => {
    for (const name of ICON_NAMES) {
      expect(REGISTRY_SOURCE, `${name} is not a registry key`).toMatch(
        new RegExp(`(^|\\n)\\s*${name}:`),
      );
    }
    expect(REGISTRY_SOURCE).not.toMatch(new RegExp(`(^|\\n)\\s*${UNKNOWN_ICON_NAME}:`));
    const offered = optionsOf("icon");
    expect(offered).toContain(UNKNOWN_ICON_NAME);
    for (const name of ICON_NAMES) expect(offered).toContain(name);
  });

  it("mirrors the private size table rather than paraphrasing it", () => {
    for (const [size, tokens] of Object.entries(SIZE_STYLES_MIRROR)) {
      for (const [key, value] of Object.entries(tokens)) {
        expect(
          EMPTY_STATE_SOURCE,
          `${size}.${key} no longer reads ${String(value)}`,
        ).toContain(`${key}: "${String(value)}"`);
      }
    }
    const ladder = optionsOf("iconSize");
    expect(ladder).toContain("");
    for (const tokens of Object.values(SIZE_STYLES_MIRROR)) {
      expect(ladder).toContain(tokens.icon);
    }
  });
});

// ── The shipped examples stay inside the vocabulary ──────────────────────────

describe("the shipped examples", () => {
  it("are the four the page still advertises", () => {
    expect(EXAMPLES).toHaveLength(4);
    for (const example of EXAMPLES) {
      expect(PAGE_SOURCE).toContain(`filename="${example.name}.tsx"`);
      expect(PAGE_SOURCE).toContain(`import ${example.name} from "./examples/${example.name}"`);
      expect(PAGE_SOURCE).toContain(
        `import ${example.name.charAt(0).toLowerCase()}${example.name.slice(1)}Code from "./examples/${example.name}.tsx?raw"`,
      );
    }
  });

  it("use no prop the interface does not declare", () => {
    for (const example of EXAMPLES) {
      let at = example.text.indexOf("<EmptyState");
      while (at >= 0) {
        const element = elementAt(example.text, at);
        const head = withoutBraces(withoutQuotes(element));
        for (const match of head.matchAll(
          /(?:^|[\s<])((?:[a-zA-Z][\w-]*))(?=[=\s{/>])/g,
        )) {
          if (match[1] === "EmptyState" || REACT_OWN.includes(match[1])) continue;
          expect(declaredProps, `${example.name} uses ${match[1]}`).toContain(match[1]);
        }
        at = example.text.indexOf("<EmptyState", at + 1);
      }
    }
  });

  it("cite no source line in a comment the reader reads", () => {
    for (const example of EXAMPLES) {
      for (const comment of example.text.matchAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g)) {
        expect(hasCitation(comment[0]), `${example.name}: ${comment[0]}`).toBe(false);
      }
    }
  });
});

// ── What the page claims about keys and language ─────────────────────────────

describe("what the page claims about keys and language", () => {
  it("has one keyboard table, and no key the sources do not back", () => {
    expect(PAGE_SOURCE.match(/<KeyboardSupportTable/g) ?? []).toHaveLength(1);
    expect(PAGE_SOURCE.match(/<Kbd\b/g) ?? []).toHaveLength(0);
    const keys = KEYBOARD_BINDINGS.flatMap((binding) => binding.keys);
    expect(keys).toEqual(["Tab", "Enter", "Space", "Any other key"]);
    for (const key of ["Escape", "ArrowDown", "ArrowUp", "ArrowLeft", "Home", "End"]) {
      expect(PAGE_SOURCE).not.toContain(key);
    }
    // The negative the table states: no key handling exists to state.
    for (const source of [EMPTY_STATE_SOURCE, BUTTON_SOURCE]) {
      expect(source).not.toMatch(/onKeyDown|onKeyUp|onKeyPress/);
      expect(source).not.toMatch(/addEventListener\(/);
    }
    expect(EMPTY_STATE_SOURCE).not.toMatch(/tabIndex/);
    expect(EMPTY_STATE_SOURCE).not.toMatch(/\.focus\(/);
    // …and the two facts the Enter/Space row rests on.
    expect(BUTTON_SOURCE).toMatch(/type = "button"/);
    expect(BUTTON_SOURCE).toMatch(/disabled=\{isDisabled \|\| loading\}/);
    expect(BUTTON_SOURCE).toMatch(/aria-busy=\{loading \|\| undefined\}/);
    expect(BUTTON_SOURCE).toMatch(/!loading && "disabled:opacity-50"/);
  });

  it("leaves the words to the app, which is why no locale file holds them", () => {
    // The card does not import a translation hook at all, so every word inside
    // it is the caller's. The panel behind it owns exactly one translated
    // word — the kebab's accessible name — and the card never passes `menu`,
    // so nothing it can reach through the panel is translated either.
    expect(EMPTY_STATE_SOURCE).not.toMatch(/useKitT|useTranslation|translate\(/);
    expect(EMPTY_STATE_SOURCE).not.toMatch(/\bmenu=\{/);
    expect(PANEL_SOURCE).not.toMatch(/useTranslation|translate\(/);
    expect(PANEL_SOURCE).toMatch(/const t = useKitT\(\);/);
    const panelCalls = PANEL_SOURCE.match(/t\("kit\.[^"]*"\)/g) ?? [];
    expect(new Set(panelCalls)).toEqual(new Set(['t("kit.panel.moreOptions")']));
    const catalogue = JSON.stringify(EN_KIT_CATALOG);
    for (const text of [TITLE_TEXT, SUBTITLE_TEXT, ACTION_LABEL_TEXT]) {
      expect(catalogue).not.toContain(text);
    }
    // The catalogue keeps its own inventory of who reads from it, in a header
    // comment. The card's two files are absent from it; the names the page leans
    // on for contrast are present.
    const inventory = read("../../../../../../common/i18n/builtIn/en.ts")
      .slice(0, 3200)
      .split("\n")
      .flatMap((line) => {
        const found = line.match(/^\/\/\s+([a-z]+)\s+\S/);
        return found ? [found[1]] : [];
      });
    expect(inventory.length).toBeGreaterThanOrEqual(20);
    for (const key of ["spinner", "table", "toast", "button"]) {
      expect(inventory, `${key} is the contrast the page draws`).toContain(key);
    }
    // `panel` joined that inventory the day the card grew its own control: the
    // kebab reads `kit.panel.moreOptions` — one word, and the only one. The
    // card itself is still absent from it.
    expect(inventory, "panel reads the catalogue after all — for the kebab alone").toContain("panel");
    expect(inventory, "emptystate is not in it").not.toContain("emptystate");
  });

  it("keeps the one word Button does own out of a card's reach", () => {
    // Button is in that inventory for a last-resort accessible name, and the page
    // says exactly how far that reaches: icon mode only, and a string child beats
    // it. Anything looser and the page's sentence becomes a lie.
    expect(BUTTON_SOURCE).toMatch(/const t = useKitT\(\);/);
    expect(BUTTON_SOURCE).toMatch(/isIconMode = iconOnly \|\| variant === "icon"/);
    expect(BUTTON_SOURCE).toMatch(
      /<span className="sr-only">\{srOnlyContent \|\| t\("kit\.button\.name"\)\}<\/span>/,
    );
    expect(BUTTON_SOURCE).toMatch(/typeof children === "string"\s*\n\s*\? children/);
    // The action the card mounts always hands Button a string child.
    expect(EMPTY_STATE_SOURCE).toMatch(/<Button[\s\S]*?>\s*\{actionLabel\}\s*<\/Button>/);
    // …so the fallback it would have reached is this one string.
    expect((EN_KIT_CATALOG as unknown as { kit: { button: { name: string } } }).kit.button
      .name).toBe("Button");
  });

  it("points the waiting state at a label this tree can never reach", () => {
    const loading = (
      EN_KIT_CATALOG as unknown as { kit: { spinner: { loading: string } } }
    ).kit.spinner.loading;
    expect(loading).toBe("Loading");
    // Button paints its own aria-hidden spinner rather than mounting Spinner, so
    // the translated word is unreachable from an empty state.
    expect(BUTTON_SOURCE).toMatch(
      /const spinner = \(\s*<span[\s\S]*?aria-hidden="true"/,
    );
    expect(BUTTON_SOURCE).not.toMatch(/<Spinner\b/);
    expect(PAGE_SOURCE).toContain("kit.spinner.loading");
  });

  it("cites lines that say what the page says they say", () => {
    // A docs page that points at a line number is making a claim a reader can
    // check, so every one of them is checked here: the quoted statement has to
    // sit on the line it names, and a bare `<C>:412</C>` has to name a line that
    // exists at all.
    const lines = EMPTY_STATE_SOURCE.split("\n");
    // Every `// :373 — …` in the page's own code sample, whether or not it also
    // quotes the statement it names.
    const cited = [...PAGE_SOURCE.matchAll(/^(.*)\/\/\s*:(\d+)\s*—([^\n]*)$/gm)];
    expect(cited.length).toBeGreaterThanOrEqual(4);
    for (const [, before, number] of cited) {
      const statement = before
        // The `A11yCode` opener rides on the first line of the sample.
        .replace(/^[\s`]*code=\{\s*`/, "")
        .trim();
      const target = (lines[Number(number) - 1] ?? "").replace(/\s+/g, " ");
      expect(target, `:${number} names an empty line`).not.toBe("");
      if (statement.startsWith("const ")) {
        expect(
          target,
          `:${number} does not read ${statement}`,
        ).toContain(statement.replace(/\s+/g, " "));
      }
    }
    const bare = [...PAGE_SOURCE.matchAll(/<C>:(\d+)<\/C>/g)];
    expect(bare.length).toBeGreaterThanOrEqual(3);
    for (const [, number] of bare) {
      expect((lines[Number(number) - 1] ?? "").trim(), `:${number} is empty`).not.toBe(
        "",
      );
    }

    // A line number is only worth printing if that line is about the thing being
    // claimed, so each citation in the prose carries the word it has to contain.
    const anchors: Record<string, string> = {
      "34": "EMPTY_STATE_VARIANTS",
      "107": '"title"',
      "253": "actions ??",
      "254": "actionLabel",
      "257": 'actionVariant ?? "soft"',
      "275": "showIcon && icon",
      "373": "tone ?? color",
      "375": "iconColor ?? effectiveTone",
      "376": "size ?? textSize",
      "381": "effectiveVariant",
      "404": "iconSize ?? sizeToken.icon",
      "412": "dashedClass",
      "413": "dashed && !isPlain",
      "423": '"h-full"',
      "428": "...rest",
      "438": '"h-full"',
    };
    for (const [number, anchor] of Object.entries(anchors)) {
      const stillCited =
        PAGE_SOURCE.includes(`<C>:${number}</C>`) ||
        PAGE_SOURCE.includes(`// :${number} —`);
      expect(stillCited, `the page stopped citing :${number}`).toBe(true);
      expect(
        (lines[Number(number) - 1] ?? "").replace(/\s+/g, " "),
        `:${number} is not about "${anchor}"`,
      ).toContain(anchor);
    }
  });

  it("cites the Button lines the language topic leans on", () => {
    const lines = BUTTON_SOURCE.split("\n");
    expect(lines[149]).toContain('isIconMode = iconOnly || variant === "icon"');
    expect(lines[321]).toContain('t("kit.button.name")');
    expect(lines[267]).toContain("const srOnlyContent =");
    expect(lines[249]).toContain("const spinner = (");
  });

  it("keeps source citations out of reader-facing copy", () => {
    for (const field of EMPTY_STATE_FIELDS) {
      expect(hasCitation(field.label), field.label).toBe(false);
    }
    for (const binding of KEYBOARD_BINDINGS) {
      for (const key of binding.keys) expect(hasCitation(key)).toBe(false);
    }
    for (const text of [
      CONFIG_SOURCE.match(/label: "([^"]*)"/g) ?? [],
      STAGE_SOURCE.match(/data-empty-state-readout/g) ?? [],
    ].flat()) {
      expect(hasCitation(text)).toBe(false);
    }
    for (const row of EMPTY_STATE_PROPS) {
      if (typeof row.description === "string") {
        expect(hasCitation(row.description), row.name).toBe(false);
      }
    }
  });

  it("lists the fields the schema declares, in the order the reader meets them", () => {
    expect(EMPTY_STATE_FIELD_IDS).toContain("variant");
    expect(EMPTY_STATE_FIELD_IDS).toContain("raisedSurface");
    expect(EMPTY_STATE_FIELD_IDS.length).toBe(EMPTY_STATE_FIELDS.length);
    expect(EMPTY_STATE_FIELD_IDS).not.toContain("className");
    expect(EMPTY_STATE_FIELD_IDS).not.toContain("children");
  });

  it("does not promise a Panel prop the component never forwards", () => {
    for (const name of ["scrollable", "bodyClassName", "flexBody", "children"]) {
      expect(EMPTY_STATE_FIELD_IDS, `${name} is not the empty state's to set`).not.toContain(
        name,
      );
      expect(print({ [name]: true })).not.toContain(`${name}=`);
    }
  });
});

// ── It has to parse ──────────────────────────────────────────────────────────

describe("every snippet is valid JSX", () => {
  const diagnosticsOf = (code: string): number =>
    ts.transpileModule(code, {
      reportDiagnostics: true,
      compilerOptions: {
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.ESNext,
      },
    }).diagnostics?.length ?? 0;

  it("compiles the untouched view and every single-knob view", () => {
    expect(diagnosticsOf(print())).toBe(0);
    for (const field of EMPTY_STATE_FIELDS) {
      const prereqs = prerequisites(field.id);
      const value =
        field.kind === "toggle"
          ? !field.default
          : field.kind === "choice"
            ? ((field.options ?? []).find((option) => option.value !== field.default)
                ?.value ?? field.default)
            : field.id === "title"
              ? TITLE_TEXT
              : "some text";
      expect(diagnosticsOf(print({ ...prereqs, [field.id]: value })), `${field.id} broke`).toBe(
        0,
      );
    }
  });

  it("compiles the whole card at once", () => {
    expect(
      diagnosticsOf(
        print({
          variant: "glass",
          tone: "blue",
          corner: "rounded-lg",
          padding: "md",
          size: "lg",
          title: TITLE_TEXT,
          subtitle: SUBTITLE_TEXT,
          icon: UNKNOWN_ICON_NAME,
          iconSize: "h-16 w-16",
          iconColor: "amber",
          customFooter: true,
          fullWidth: true,
          fullHeight: true,
          raisedSurface: true,
          vibrancy: "high",
          specularMode: "halo",
          transparency: "low",
        }),
      ),
    ).toBe(0);
  });

  it("would have noticed, which is why reportDiagnostics is on", () => {
    const broken = `<EmptyState title={{ tone: }} dashed={true} />`;
    const unterminated = `<EmptyState title="All caught up"`;
    expect(diagnosticsOf(broken)).toBeGreaterThan(0);
    expect(diagnosticsOf(unterminated)).toBeGreaterThan(0);
  });
});
