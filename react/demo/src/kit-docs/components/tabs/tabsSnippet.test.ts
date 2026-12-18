import { describe, expect, it } from "vitest";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { tabsConfig, tabsCode } from "./tabsPlayground";
import { TABS_PROPS } from "./TabsPage";

/**
 * The Code view is this page’s promise: what it prints is what the bar on screen
 * is, and every attribute it prints is a row of the API table. These tests drive
 * the emitter directly — no DOM — because the promise is about text.
 *
 * Two rules are checked rather than assumed:
 *   • attributes come out in `config.data` order then `config.fields` order,
 *     which is the order the playground prints (the API table keeps the
 *     component’s own declaration order; the two are compared separately);
 *   • a line appears only where the reader deviated from the documented default,
 *     unless the field has its own `emit`, which decides for itself.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of tabsConfig.fields) {
    state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(tabsConfig, state);
  return tabsCode({ state, data: {}, h });
};

/** The `<Tabs … />` tag itself, so the demo wrapper cannot read as its own. */
const openingTag = (code: string): string => {
  const start = code.indexOf("<Tabs");
  expect(start).toBeGreaterThanOrEqual(0);
  const rest = code.slice(start);
  let depth = 0;
  for (let index = "<Tabs".length; index < rest.length; index += 1) {
    const char = rest[index];
    if (char === "{") depth += 1;
    else if (char === "}") depth -= 1;
    else if (char === ">" && depth === 0) return rest.slice(0, index + 1);
  }
  throw new Error(`no closing > in ${rest}`);
};

/** Attribute names on the opening tag, quote- and brace-aware. */
const attributes = (code: string): string[] => {
  const opening = openingTag(code);
  const names: string[] = [];
  let quote = "";
  let token = "";
  let precededBySpace = true;
  const push = () => {
    if (token && precededBySpace && /^[A-Za-z][A-Za-z0-9-]*$/.test(token)) {
      names.push(token);
    }
    token = "";
  };
  for (let index = 0; index < opening.length; index += 1) {
    const char = opening[index];
    if (quote) {
      if (char === quote) quote = "";
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }
    if (char === "{") {
      push();
      continue;
    }
    if (/\s/.test(char)) {
      push();
      precededBySpace = true;
      continue;
    }
    if (char === "=" || char === "/") {
      push();
      precededBySpace = false;
      continue;
    }
    token += char;
  }
  push();
  return names;
};

/** The body of the hoisted `const TAB_ITEMS = …`, comment and semicolon aside. */
const fixtureBody = (code: string): string => {
  const start = code.indexOf("const TAB_ITEMS = ");
  expect(start).toBeGreaterThanOrEqual(0);
  return code.slice(start);
};

const visible = (owner: { when?: (state: PlaygroundState) => boolean }, state: PlaygroundState) =>
  !owner.when || owner.when(state);

const valueOf = (field: PlaygroundField, state: PlaygroundState) =>
  state[field.id] ?? field.default;

/**
 * Which attributes *should* be printed for this state — the emitter’s own rules
 * spelled out, so a field that quietly stops printing is caught rather than
 * admired.
 */
const expectedAttributes = (state: PlaygroundState): string[] => {
  const h = createEmitter(tabsConfig, state);
  const names: string[] = [];
  for (const source of tabsConfig.data ?? []) {
    if (source.prop === null || !visible(source, state)) continue;
    names.push(source.prop ?? source.id);
  }
  for (const field of tabsConfig.fields) {
    if (!visible(field, state)) continue;
    if (field.emit) {
      const printed = field.emit(
        (valueOf(field, state) ?? "") as PlaygroundValue,
        state,
        h,
      );
      if (printed !== null && printed !== undefined) names.push(field.prop ?? field.id);
      continue;
    }
    if (field.prop === null) continue;
    const value = valueOf(field, state);
    if (value === undefined) continue;
    if (!field.alwaysEmit && value === (field.docDefault ?? field.default)) continue;
    names.push(field.prop ?? field.id);
  }
  return names;
};

const documented = new Set(TABS_PROPS.map((prop) => prop.name));

describe("Tabs snippet — the tag at rest", () => {
  it("prints only the items it cannot do without", () => {
    const code = snippet();
    expect(openingTag(code)).toContain("items={TAB_ITEMS}");
    expect(attributes(code)).toEqual(["items"]);
  });

  it("wraps the tag in a component the reader can paste", () => {
    const code = snippet();
    expect(code).toContain('import { Tabs } from "@cjlapao/ui-kit";');
    expect(code).toContain("export default function Demo() {");
    expect(code).toContain("<Tabs");
    // Uncontrolled, the pattern needs no state — so no `useState` line either.
    expect(code).not.toContain("useState");
  });

  it("declares the fixture with the how-was-this-made line", () => {
    const code = snippet();
    expect(code).toContain(
      "// Four tabs, built from the Content knobs — keys a knob turns off are left undefined,",
    );
    expect(code).toContain("const TAB_ITEMS = [");
  });

  it("prints no attribute the API table does not list", () => {
    const code = snippet({
      variant: "glass",
      size: "lg",
      color: "rose",
      orientation: "vertical",
      justify: "between",
      fullWidth: true,
      mode: "controlled",
      value: "alerts",
      allowReselect: true,
      vibrancy: "high",
      glassOpacity: "light",
      specularMode: "classic",
      radius: "full",
      actionsColor: "emerald",
      panelIdPrefix: "pane",
      className: "shadow-sm",
      listClassName: "gap-4",
      containerClassName: "rounded-2xl",
      panelClassName: "p-6",
    });
    for (const name of attributes(code)) {
      expect(documented.has(name), `${name} is printed but undocumented`).toBe(true);
    }
  });

  it("documents every prop the playground can print", () => {
    for (const field of tabsConfig.fields) {
      if (field.prop === null) continue;
      // The emitter prints `field.prop ?? field.id`, so that is the name the API
      // table has to carry.
      const printed = field.prop ?? field.id;
      expect(documented.has(printed), `${printed} has a control but no row`).toBe(
        true,
      );
    }
    expect(documented.has("items")).toBe(true);
  });
});

describe("Tabs snippet — print order and suppression", () => {
  const states: Array<[string, Partial<PlaygroundState>]> = [
    ["at rest", {}],
    ["soft and wide", { variant: "soft", fullWidth: true }],
    [
      "controlled glass, vertical",
      {
        variant: "liquid-glass",
        mode: "controlled",
        value: "analytics",
        orientation: "vertical",
        radius: "full",
      },
    ],
    [
      "every hook filled",
      {
        color: "amber",
        allowReselect: true,
        actionsColor: "rose",
        panelIdPrefix: "sheet",
        className: "ring-1",
        listClassName: "p-1",
        containerClassName: "bg-white/50",
        panelClassName: "prose",
      },
    ],
    [
      "uncontrolled on the third tab",
      { mode: "uncontrolled", defaultValue: "alerts", showDividers: true },
    ],
  ];

  for (const [name, changes] of states) {
    it(`prints the visible, non-default attributes in config order — ${name}`, () => {
      const state = Object.assign(seeds(), changes) as PlaygroundState;
      expect(attributes(snippet(changes))).toEqual(expectedAttributes(state));
    });
  }

  it("keeps documented defaults out of the tag", () => {
    // The component's own defaults (:363-387), spelled explicitly by the reader.
    const code = snippet({
      variant: "underline",
      size: "md",
      color: "blue",
      orientation: "horizontal",
      justify: "start",
      fullWidth: false,
      allowReselect: false,
      panelIdPrefix: "tab-panel",
      actionsColor: "auto",
      vibrancy: "medium",
      glassOpacity: "frosted",
      specularMode: "none",
      radius: "md",
    });
    expect(attributes(code)).toEqual(["items"]);
  });

  it("prints a class hook only once it has text in it", () => {
    expect(attributes(snippet({ className: "" }))).toEqual(["items"]);
    expect(openingTag(snippet({ className: "border-b" }))).toContain(
      'className="border-b"',
    );
  });
});

describe("Tabs snippet — who owns the selection", () => {
  it("prints the state a controlled bar reads its index from", () => {
    const code = snippet({ mode: "controlled", value: "analytics" });
    expect(code).toContain('import { useState } from "react";');
    expect(code).toContain('const [active, setActive] = useState("analytics");');
    expect(openingTag(code)).toContain("value={active}");
    expect(openingTag(code)).toContain("onChange={(id) => setActive(id)}");
    // The picker's string never reaches the tag; the state does.
    expect(openingTag(code)).not.toContain('value="analytics"');
  });

  it("leaves the handler out when the reader turns it off", () => {
    const code = snippet({ mode: "controlled", value: "alerts", onChange: false });
    expect(openingTag(code)).toContain("value={active}");
    expect(openingTag(code)).not.toContain("onChange");
    expect(code).toContain("useState");
  });

  it("prints defaultValue for the uncontrolled bar and no state at all", () => {
    const code = snippet({ mode: "uncontrolled", defaultValue: "alerts" });
    expect(openingTag(code)).toContain('defaultValue="alerts"');
    expect(code).not.toContain("useState");
    expect(openingTag(code)).not.toContain("value=");
  });

  it("prints nothing for the first tab, which is where the bar starts anyway", () => {
    const code = snippet({ mode: "uncontrolled", defaultValue: "" });
    expect(openingTag(code)).not.toContain("defaultValue");
  });

  it("hides whichever ownership prop does not apply", () => {
    expect(attributes(snippet({ mode: "controlled", value: "alerts", defaultValue: "analytics" }))).not.toContain(
      "defaultValue",
    );
    expect(attributes(snippet({ mode: "uncontrolled", value: "alerts" }))).not.toContain(
      "value",
    );
  });

  it("prints a boolean as the bare attribute the component expects", () => {
    expect(openingTag(snippet({ allowReselect: true }))).toContain("allowReselect");
    expect(openingTag(snippet({ allowReselect: true }))).not.toContain("allowReselect={true}");
  });
});

describe("Tabs snippet — the fixture is the bar", () => {
  it("prints the strings, numbers and markup the preview mounts", () => {
    const body = fixtureBody(snippet());
    expect(body).toContain('id: "deployments"');
    expect(body).toContain('label: "Deployments"');
    expect(body).toContain('icon: "Rocket"');
    expect(body).toContain('description: "Requests per minute"');
    expect(body).toContain("badge: 12"); // a number stays a number
    expect(body).toContain('badgeColor: "amber"');
    expect(body).toContain("<p className=\"text-sm text-neutral-600 dark:text-neutral-300\">");
    expect(body).toContain("actions: [");
    expect(body).toContain('icon: "Add"');
  });

  it("removes a key when its knob is off, rather than printing undefined", () => {
    const body = fixtureBody(
      snippet({
        withIcons: false,
        withDescriptions: false,
        withBadges: false,
        withPanels: false,
      }),
    );
    // Four spaces is a tab’s own keys; the action entries sit deeper, and their
    // `icon:` belongs to the action, not to the tab.
    expect(body).not.toMatch(/^ {4}icon:/m);
    expect(body).not.toMatch(/^ {4}description:/m);
    expect(body).not.toMatch(/^ {4}badge/m);
    expect(body).not.toMatch(/^ {4}panel:/m);
    expect(body).not.toContain("undefined");
  });

  it("marks the disabled tab and no other", () => {
    const body = fixtureBody(snippet({ disabledAt: "alerts" }));
    expect(body).toContain("disabled: true");
    expect(body.match(/disabled:/g)).toHaveLength(1);
  });

  it("keeps a no-op action honest — no handler it does not have", () => {
    const body = fixtureBody(snippet({ actions: "icon" }));
    expect(body).not.toContain("onClick");
    expect(body).not.toContain("() =>");
  });

  it("prints the pressed action's aria-pressed source", () => {
    const body = fixtureBody(snippet({ actions: "icon", actionPressed: true }));
    expect(body).toContain("active: true");
  });

  it("prints a custom node verbatim, without the icon it does not use", () => {
    const body = fixtureBody(snippet({ actions: "node" }));
    expect(body).toContain("node: <span");
    expect(body).toContain("Failing only");
    // The action carries no icon and no handler: `node` replaces both (:52).
    expect(body).not.toContain('icon: "Add"');
    expect(body).not.toContain('icon: "Reset"');
  });

  it("names the Badge a trailing chip mounts", () => {
    const body = fixtureBody(snippet({ withTrailing: true }));
    expect(body).toContain("trailingAction: <Badge count=\"Draft\" tone=\"amber\" />");
  });

  it("mounts nothing for a tab with no panel — and prints the same", () => {
    const body = fixtureBody(snippet({ withPanels: false }));
    expect(body).not.toContain("panel:");
  });
});

describe("Tabs snippet — controls that only exist for some settings", () => {
  it("offers the glass props to the glass variants only", () => {
    expect(attributes(snippet({ variant: "soft", vibrancy: "high", radius: "full" }))).not.toContain(
      "vibrancy",
    );
    expect(openingTag(snippet({ variant: "glass", vibrancy: "high" }))).toContain(
      'vibrancy="high"',
    );
    expect(openingTag(snippet({ variant: "liquid-glass", radius: "full" }))).toContain(
      'radius="full"',
    );
  });

  it("offers dividers to the two variants that paint them", () => {
    expect(attributes(snippet({ variant: "soft", showDividers: true }))).not.toContain(
      "showDividers",
    );
    expect(openingTag(snippet({ variant: "minimal", showDividers: true }))).toContain(
      "showDividers",
    );
  });

  it("withdraws the baseline switch once a container is supplied", () => {
    expect(
      attributes(snippet({ variant: "underline", hideUnderlineContainer: true, containerClassName: "border" })),
    ).not.toContain("hideUnderlineContainer");
    expect(openingTag(snippet({ variant: "underline", hideUnderlineContainer: true }))).toContain(
      "hideUnderlineContainer",
    );
  });

  it("keeps justify on the horizontal bar", () => {
    expect(attributes(snippet({ orientation: "vertical", justify: "between" }))).not.toContain(
      "justify",
    );
    expect(openingTag(snippet({ orientation: "horizontal", justify: "between" }))).toContain(
      'justify="between"',
    );
  });

  it("lets the tone swatch speak for itself", () => {
    expect(attributes(snippet({ color: "blue" }))).not.toContain("color");
    expect(openingTag(snippet({ color: "emerald" }))).toContain('color="emerald"');
  });

  it("prints the responsive menu setting without the preview-only width", () => {
    expect(openingTag(snippet({ overflow: "menu", previewWidth: 240 }))).toContain('overflow="menu"');
    expect(openingTag(snippet({ overflow: "menu", previewWidth: 240 }))).not.toContain("previewWidth");
  });

  it("prints the customized overflow menu only when the menu is enabled", () => {
    const code = openingTag(snippet({ overflow: "menu", menuTone: "rose", menuCorner: "none", menuPadding: "lg", menuMaxWidth: 320, washSelected: true }));
    expect(code).toContain('menuTone: "rose"');
    expect(code).toContain('menuCorner: "none"');
    expect(code).toContain('menuPadding: "lg"');
    expect(code).toContain("menuMaxWidth: 320");
    expect(code).toContain("washSelected: true");
    expect(openingTag(snippet({ overflow: "scroll", menuTone: "rose" }))).not.toContain("overflowMenuProps");
  });
});
