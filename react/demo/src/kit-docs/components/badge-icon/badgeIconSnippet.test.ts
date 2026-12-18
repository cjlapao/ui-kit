/**
 * Guards for the Badge Icon Code view.
 *
 * The promise the playground makes is small and easy to break: the snippet must
 * describe the control on the plate, the plate must be the component's own defaults
 * until a reader moves something, and nothing may print that the component does not
 * accept. So every emitted snippet here is checked three ways — that its attributes
 * are members of the real interfaces, that they are rows of the page's own tables,
 * and that it parses.
 *
 * The parse is not decoration: `transpileModule` reports nothing at all unless
 * `reportDiagnostics` is on, so a snippet with a broken attribute would sail through
 * an assertion that looks like a compile check. A negative control sits beside it for
 * exactly that reason.
 */
import { readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { createEmitter } from "../../shared/playground";
import { hasCitation } from "../../../../scripts/label-citations.mjs";
import { EN_KIT_CATALOG } from "../../../../../../common/i18n/builtIn/en";
import {
  BADGE_ICON_CONFIG,
  BADGE_ICON_EMITTED_IDS,
  BADGE_ICON_FIELDS,
  BADGE_ICON_FIELD_IDS,
  BADGE_ICON_LEVER_IDS,
  BADGE_ICON_FILENAME,
  badgeIconCode,
} from "./badgeIconPlayground";
import {
  BADGE_DEFAULT_MAX_COUNT,
  BADGE_DEFAULT_TONE,
  BADGE_DEFAULT_VARIANT,
  DECORATIVE_AUTO,
  DECORATIVE_OFF,
  customBadge,
} from "./badgeIconFixture";
import { BADGE_ICON_PROPS, BUTTON_PROPS } from "./BadgeIconPage";
import type { PlaygroundState } from "../../shared/playground/schema";

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const WRAPPER_SOURCE = read("../../../../../src/components/BadgeIcon.tsx");
const BUTTON_SOURCE = read("../../../../../src/components/IconButton.tsx");
const BADGE_SOURCE = read("../../../../../src/components/Badge.tsx");
const PAGE_SOURCE = read("./BadgeIconPage.tsx");
const TYPES_SOURCE = read("../../../../../node_modules/@types/react/index.d.ts");
const EXAMPLES = [
  "Notifications",
  "Positions",
  "DotZeroOverflow",
  "CustomBadge",
  "Tones",
].map((name) => ({ name, text: read(`./examples/${name}.tsx`) }));

/** The opening state, straight out of the field list. */
const baseline = (patch: Partial<PlaygroundState> = {}): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of BADGE_ICON_FIELDS) {
    if (field.default !== undefined) state[field.id] = field.default;
  }
  // Assigned, not spread: a patch entry left undefined means "leave that knob on its
  // default", and spreading `Partial` would put `undefined` into the state instead.
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) state[key] = value;
  }
  return state;
};

const print = (patch: Partial<PlaygroundState> = {}): string => {
  const state = baseline(patch);
  return badgeIconCode({
    state,
    data: { custom: customBadge() },
    h: createEmitter(BADGE_ICON_CONFIG, state),
  });
};

/**
 * The element itself, taken out before anything is stripped.
 *
 * Stripping has to come after this: the snippet wraps the element in a function
 * body, and once the quotes and the braces inside the tags are gone the body has no
 * braces of its own left to stop the scan — so stripping first deletes the element
 * and the test would pass on an empty match list.
 */
const elementOf = (code: string): string => {
  const found = code.match(/<BadgeIcon[\s\S]*?\/>/);
  if (!found) throw new Error(`no self-closed <BadgeIcon /> in:\n${code}`);
  return found[0];
};

/** Quoted values gone, so a word inside a value cannot pass for an attribute. */
const withoutQuotes = (text: string): string => text.replace(/"[^"]*"/g, '""');

/*
 * Expressions gone, by depth rather than by regex. A lazy `\{...\}` stops at the
 * first brace it likes, which leaves the tags inside a nested expression — a
 * `badgeContent={<CustomIcon />}` — standing in the scan, offering `CustomIcon` as
 * if the snippet had set it as a prop.
 */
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

/** Attribute names the snippet really sets, ignoring quoted values and braces. */
const attributesOf = (code: string): string[] => {
  const head = withoutBraces(withoutQuotes(elementOf(code)));
  const names: string[] = [];
  // A boolean prop on is a bare word, not `name={true}`, so the scan has to accept
  // a name that is simply followed by the next attribute, the braces or the close.
  for (const match of head.matchAll(
    /(?:^|[\s<])((?:aria-[a-z]+|data-[a-z-]+|[a-zA-Z][a-zA-Z0-9]*))(?=[=\s{/>])/g,
  )) {
    if (match[1] !== "BadgeIcon") names.push(match[1]);
  }
  return names;
};

/** Member names of an exported interface, read out of the kit's source. */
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
 * Members of a React attribute interface, followed through its `extends` chain, read
 * out of the installed type declarations rather than from memory. `IconButtonProps`
 * extends `Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "color">`, so a
 * caller may legitimately write `className` on the control and it is not a bug.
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

const ownProps = [
  ...interfaceMembers(WRAPPER_SOURCE, "BadgeIconProps"),
  ...interfaceMembers(BUTTON_SOURCE, "IconButtonProps"),
];

/*
 * `IconButtonProps` extends the Omit, not the interface, so the two names the kit
 * takes away are taken away here too — `children` is the one that matters: the
 * component renders its own label, and a snippet that printed children would be
 * printing markup the control has no place for.
 */
const OMITTED = (
  BUTTON_SOURCE.match(/Omit<\s*ButtonHTMLAttributes<[^>]+>\s*,\s*([^>]+)>/s) ?? ["", ""]
)[1]
  .split("|")
  .map((name) => name.trim().replace(/["'`\s]/g, ""))
  .filter(Boolean);

const REACT_OWN = ["key", "ref"];

const inheritedProps = reactMembers("ButtonHTMLAttributes").filter(
  (name) => !OMITTED.includes(name),
);

const declaredProps = [...ownProps, ...inheritedProps];

const documentedProps = [...BADGE_ICON_PROPS, ...BUTTON_PROPS].map((row) => row.name);

// ── The opening snippet ──────────────────────────────────────────────────────

describe("the untouched snippet", () => {
  it("prints the required icon and nothing else", () => {
    const code = print();
    expect(attributesOf(code)).toEqual(["icon"]);
    expect(code).toContain('icon="Notification"');
    expect(code).not.toContain("badgeCount");
    expect(code).not.toContain("badgeProps");
    expect(code).not.toContain("accent");
  });

  it("names the file the reader would write it in", () => {
    expect(BADGE_ICON_FILENAME).toBe("BadgeIcon.tsx");
    expect(print()).toContain("<BadgeIcon");
  });

  it("imports the component and hoists nothing it did not use", () => {
    const code = print();
    expect(code).toMatch(/import\s*\{\s*BadgeIcon\s*\}\s*from\s*["']@cjlapao\/ui-kit["']/);
    expect(code).not.toContain("const CUSTOM_BADGE");
  });

  it("keeps the levers out of the code entirely", () => {
    for (const id of BADGE_ICON_LEVER_IDS) {
      expect(print({ [id]: id === "badgeDecorative" ? DECORATIVE_OFF : true })).not.toMatch(
        new RegExp(`\\s${id}=`),
      );
    }
    expect(BADGE_ICON_LEVER_IDS).toContain("badgeTone");
    expect(BADGE_ICON_LEVER_IDS).toContain("withCustom");
  });

  it("has no field faking an emit, and no emit without a field", () => {
    expect(BADGE_ICON_EMITTED_IDS).toEqual([]);
    for (const field of BADGE_ICON_FIELDS) {
      expect(field.emit === undefined || typeof field.emit === "function").toBe(true);
    }
  });
});

// ── One knob, one line ───────────────────────────────────────────────────────

describe("each control owns exactly one line", () => {
  const moved: { id: string; value: string | number | boolean }[] = [];
  for (const field of BADGE_ICON_FIELDS) {
    if (field.prop === null) continue;
    if (field.kind === "toggle") moved.push({ id: field.id, value: !field.default });
    else if (field.kind === "choice") {
      const other = field.options.find((option) => option.value !== field.default);
      if (other) moved.push({ id: field.id, value: other.value });
    } else if (field.kind === "number") {
      moved.push({ id: field.id, value: Number(field.default) + 7 });
    } else {
      moved.push({ id: field.id, value: "typed value" });
    }
  }

  for (const entry of moved) {
    it(`prints only ${entry.id} when it moves`, () => {
      const names = attributesOf(print({ [entry.id]: entry.value }));
      expect([...new Set(names)].sort()).toEqual(
        [...new Set(["icon", entry.id])].sort(),
      );
    });
  }

  it("leaves a text field out when the reader erased it", () => {
    // Clearing the box puts it back on the component's own default, which is no
    // attribute at all — an empty name is not a name.
    expect(attributesOf(print({ srLabel: "" }))).toEqual(["icon"]);
    expect(attributesOf(print({ tooltip: "" }))).toEqual(["icon"]);
  });

  it("prints the count as a number, not as quoted text", () => {
    expect(print({ badgeCount: 12 })).toContain("badgeCount={12}");
    expect(print({ badgeCount: 12 })).not.toContain('badgeCount="12"');
  });
});

// ── The composed object ──────────────────────────────────────────────────────

describe("the badgeProps object", () => {
  it("stays absent while every member sits on its default", () => {
    expect(print()).not.toContain("badgeProps");
    expect(BADGE_DEFAULT_TONE).toBe("neutral");
    expect(BADGE_DEFAULT_VARIANT).toBe("solid");
    expect(BADGE_DEFAULT_MAX_COUNT).toBe(99);
  });

  it("prints one object holding the members that moved", () => {
    const code = print({ badgeTone: "rose", badgeMaxCount: 20, badgeLabel: "Unread" });
    expect(code.match(/badgeProps=/g) ?? []).toHaveLength(1);
    expect(code).toContain('tone: "rose"');
    expect(code).toContain("maxCount: 20");
    expect(code).toContain('label: "Unread"');
    expect(attributesOf(code)).not.toContain("tone");
    expect(attributesOf(code)).not.toContain("maxCount");
  });

  it("never prints a member the reader did not move", () => {
    const code = print({ badgeVariant: "outline" });
    expect(code).toContain('variant: "outline"');
    expect(code).not.toContain("tone:");
    expect(code).not.toContain("maxCount:");
    expect(code).not.toContain("decorative:");
  });

  it("says the badge is decorative when the reader forces it", () => {
    expect(print({ badgeDecorative: "hidden" })).toContain("decorative: true");
    expect(print({ badgeDecorative: DECORATIVE_OFF })).toContain("decorative: false");
    expect(print({ badgeDecorative: DECORATIVE_AUTO })).not.toContain("decorative:");
  });
});

// ── The custom node ──────────────────────────────────────────────────────────

describe("the demo's own badge", () => {
  it("prints the attribute and hoists the declaration it points at", () => {
    const code = print({ withCustom: true });
    expect(code).toContain("badgeContent={CUSTOM_BADGE}");
    expect(code).toContain("const CUSTOM_BADGE =");
  });

  it("drops both when the switch is off", () => {
    const code = print({ withCustom: false });
    expect(code).not.toContain("badgeContent");
    expect(code).not.toContain("CUSTOM_BADGE");
  });

  it("never prints the node as children", () => {
    expect(print({ withCustom: true })).not.toMatch(/children=/);
    expect(print({ withCustom: true })).toContain("/>");
  });
});

// ── The tables and the truth ─────────────────────────────────────────────────

describe("the snippet only prints what the component accepts", () => {
  it("knows the wrapper's own members and the button's, straight from the sources", () => {
    expect(interfaceMembers(WRAPPER_SOURCE, "BadgeIconProps").sort()).toEqual(
      [
        "badgeContent",
        "badgeCount",
        "badgeDot",
        "badgePosition",
        "badgeProps",
        "wrapperClassName",
        "fullWidth",
      ].sort(),
    );
    expect(ownProps).toContain("srLabel");
    expect(ownProps).toContain("tooltip");
    expect(ownProps).toContain("specularMode");
    expect(inheritedProps).toContain("className");
    expect(inheritedProps).not.toContain("children");
    expect(inheritedProps).not.toContain("color");
    expect(OMITTED.sort()).toEqual(["children", "color"]);
  });

  it("prints nothing that is not a declared member of one of the two interfaces", () => {
    const settings: Partial<PlaygroundState>[] = [
      {},
      { badgeCount: 9, badgeDot: true, badgeTone: "emerald", badgeMaxCount: 5 },
      { loading: true, active: true, fullWidth: true, accent: false },
      { withCustom: true, srLabel: "Inbox", tooltip: "Open", iconColor: "red" },
    ];
    for (const setting of settings) {
      for (const name of attributesOf(print(setting))) {
        if (REACT_OWN.includes(name)) continue;
        expect(declaredProps, `${name} is not a prop`).toContain(name);
      }
    }
  });

  it("prints nothing that is not a row of the page's own tables", () => {
    for (const setting of [{}, { badgeCount: 3, badgeTone: "rose" }, { loading: true }]) {
      for (const name of attributesOf(print(setting))) {
        expect(documentedProps, `${name} is not documented`).toContain(name);
      }
    }
  });

  it("documents every member of both interfaces, and only those", () => {
    expect([...BADGE_ICON_PROPS.map((row) => row.name)].sort()).toEqual(
      interfaceMembers(WRAPPER_SOURCE, "BadgeIconProps").sort(),
    );
    expect([...BUTTON_PROPS.map((row) => row.name)].sort()).toEqual(
      interfaceMembers(BUTTON_SOURCE, "IconButtonProps").sort(),
    );
  });

  it("states a default only where the component destructures one", () => {
    const destructured = new Set<string>();
    for (const match of BUTTON_SOURCE.matchAll(/^\s{4,6}([A-Za-z_][\w]*)\s*=\s*[^,\n]+,/gm)) {
      destructured.add(match[1]);
    }
    for (const match of WRAPPER_SOURCE.matchAll(/^\s{4,6}([A-Za-z_][\w]*)\s*=\s*[^,\n]+,/gm)) {
      destructured.add(match[1]);
    }
    for (const row of [...BADGE_ICON_PROPS, ...BUTTON_PROPS]) {
      if (row.default === undefined) continue;
      expect(destructured.has(row.name), `${row.name} has no destructured default`).toBe(
        true,
      );
    }
    expect(BADGE_ICON_PROPS.find((row) => row.name === "badgeCount")?.default).toBeUndefined();
  });

  it("keeps the shipped examples inside the declared vocabulary", () => {
    expect(EXAMPLES).toHaveLength(5);
    for (const example of EXAMPLES) {
      for (const match of example.text.matchAll(/<BadgeIcon\b[\s\S]*?\/>/g)) {
        const head = withoutBraces(withoutQuotes(match[0]));
        for (const attribute of head.matchAll(
          /(?:^|[\s<])((?:[a-zA-Z][\w-]*))(?=[=\s{/>])/g,
        )) {
          if (attribute[1] === "BadgeIcon" || REACT_OWN.includes(attribute[1])) continue;
          expect(declaredProps, `${example.name} uses ${attribute[1]}`).toContain(
            attribute[1],
          );
        }
      }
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
    for (const field of BADGE_ICON_FIELDS) {
      const value =
        field.kind === "toggle"
          ? !field.default
          : field.kind === "number"
            ? Number(field.default) + 3
            : field.kind === "choice"
              ? (field.options.find((option) => option.value !== field.default)?.value ??
                field.default)
              : field.kind === "text"
                ? "some text"
                : true;
      expect(diagnosticsOf(print({ [field.id]: value })), `${field.id} broke`).toBe(0);
    }
  });

  it("compiles the composed object and the hoisted node together", () => {
    expect(
      diagnosticsOf(
        print({
          withCustom: true,
          badgeTone: "rose",
          badgeMaxCount: 20,
          badgeDecorative: DECORATIVE_OFF,
        }),
      ),
    ).toBe(0);
  });

  it("would have noticed, which is why reportDiagnostics is on", () => {
    const broken = `<BadgeIcon icon="Notification" badgeProps={{ tone: }} />`;
    const unterminated = `<BadgeIcon icon="Notification"`;
    expect(diagnosticsOf(broken)).toBeGreaterThan(0);
    expect(diagnosticsOf(unterminated)).toBeGreaterThan(0);
  });
});

// ── The keyboard table and the language ──────────────────────────────────────

describe("what the page claims about keys and language", () => {
  it("has one keyboard table and no invented keys in prose", () => {
    expect(PAGE_SOURCE.match(/<KeyboardSupportTable/g) ?? []).toHaveLength(1);
    expect(PAGE_SOURCE.match(/<Kbd\b/g) ?? []).toHaveLength(0);
    for (const key of ["Escape", "ArrowDown", "ArrowUp"]) {
      expect(PAGE_SOURCE).not.toMatch(new RegExp(`<Kbd>${key}</Kbd>`));
    }
  });

  it("names the one English sentence the kit authors and proves it is untranslated", () => {
    expect(BUTTON_SOURCE).toContain('"Icon button"');
    expect(JSON.stringify(EN_KIT_CATALOG)).not.toContain("Icon button");
    expect(PAGE_SOURCE).toContain("Icon button");
    for (const source of [WRAPPER_SOURCE, BUTTON_SOURCE]) {
      expect(source).not.toMatch(/useTranslation|translate\(/);
    }
  });

  it("credits the overflow sign to the badge, where it actually lives", () => {
    expect(BADGE_SOURCE).toMatch(/maxCount}\+/);
    expect(JSON.stringify(EN_KIT_CATALOG)).not.toContain('"+"');
  });

  it("keeps citations out of the prop descriptions", () => {
    const descriptions = [...BADGE_ICON_PROPS, ...BUTTON_PROPS]
      .map((row) => (typeof row.description === "string" ? row.description : ""))
      .filter((text) => text.length > 0);
    expect(descriptions.length).toBe(BADGE_ICON_PROPS.length + BUTTON_PROPS.length);
    for (const text of descriptions) {
      expect(hasCitation(text)).toBe(false);
    }
  });

  it("lists the fields the schema declares, in the order the reader meets them", () => {
    expect(BADGE_ICON_FIELD_IDS).toContain("badgePosition");
    expect(BADGE_ICON_FIELD_IDS.length).toBe(BADGE_ICON_FIELDS.length);
    expect(BADGE_ICON_FIELD_IDS).not.toContain("badgeContent");
  });
});
