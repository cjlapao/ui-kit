import { describe, expect, it } from "vitest";
import { createEmitter } from "../../shared/playground/emit";
import type {
  PlaygroundField,
  PlaygroundState,
  PlaygroundValue,
} from "../../shared/playground/schema";
import { userAvatarConfig, userAvatarCode } from "./userAvatarPlayground";
import { USER_AVATAR_PROPS, USER_AVATAR_USER_PROPS } from "./UserAvatarPage";

/**
 * The Code view is this page’s promise: what it prints is the avatar on screen,
 * and every attribute it prints is a row of the API table. These tests drive the
 * emitter directly — no DOM — because the promise is about text.
 *
 * Three rules are checked rather than assumed:
 *   • attributes come out in `config.data` order then `config.fields` order,
 *     which is the order the playground prints (the API table keeps the
 *     component’s own declaration order; the two are compared separately);
 *   • a line appears only where the reader deviated from the documented default,
 *     unless the field has its own `emit`, which decides for itself;
 *   • the two controls over `size` never both print it.
 */

const seeds = (): PlaygroundState => {
  const state: PlaygroundState = {};
  for (const field of userAvatarConfig.fields) {
    state[field.id] = field.default as PlaygroundValue;
  }
  return state;
};

const snippet = (changes: Partial<PlaygroundState> = {}): string => {
  const state = Object.assign(seeds(), changes) as PlaygroundState;
  const h = createEmitter(userAvatarConfig, state);
  return userAvatarCode({ state, data: {}, h });
};

/** The `<UserAvatar …>` tag itself, so the demo wrapper cannot read as its own. */
const openingTag = (code: string): string => {
  const start = code.indexOf("<UserAvatar");
  expect(start).toBeGreaterThanOrEqual(0);
  const rest = code.slice(start);
  let depth = 0;
  for (let index = "<UserAvatar".length; index < rest.length; index += 1) {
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

/** The body of the hoisted `const USER = …`, comment and semicolon aside. */
const fixtureBody = (code: string): string => {
  const start = code.indexOf("const USER = ");
  expect(start).toBeGreaterThanOrEqual(0);
  return code.slice(start);
};

const visible = (
  owner: { when?: (state: PlaygroundState) => boolean },
  state: PlaygroundState,
) => !owner.when || owner.when(state);

const valueOf = (field: PlaygroundField, state: PlaygroundState) =>
  state[field.id] ?? field.default;

/**
 * Which attributes *should* be printed for this state — the emitter’s own rules
 * spelled out, so a field that quietly stops printing is caught rather than
 * admired.
 */
const expectedAttributes = (state: PlaygroundState): string[] => {
  const h = createEmitter(userAvatarConfig, state);
  const names: string[] = [];
  for (const source of userAvatarConfig.data ?? []) {
    if (source.prop === null || !visible(source, state)) continue;
    names.push(source.prop ?? source.id);
  }
  for (const field of userAvatarConfig.fields) {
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

const documented = new Set(
  [...USER_AVATAR_PROPS, ...USER_AVATAR_USER_PROPS].map((prop) => prop.name),
);

describe("User Avatar snippet — the tag at rest", () => {
  it("prints only the person it cannot do without", () => {
    const code = snippet();
    expect(openingTag(code)).toContain("user={USER}");
    expect(attributes(code)).toEqual(["user"]);
  });

  it("wraps the tag in a component the reader can paste", () => {
    const code = snippet();
    expect(code).toContain('import { UserAvatar } from "@cjlapao/ui-kit";');
    expect(code).toContain("export default function Demo() {");
    expect(code).toContain("<UserAvatar");
    // Nothing is clickable, so there is nothing to hold — no `useState` line.
    expect(code).not.toContain("useState");
  });

  it("declares the person with the how-was-this-made line", () => {
    const code = snippet();
    expect(code).toContain("// The person — picked from the Person control");
    expect(code).toContain("const USER = {");
  });

  it("prints no attribute the API table does not list", () => {
    const code = snippet({
      person: "handle",
      size: "lg",
      tone: "rose",
      shape: "square",
      variant: "rounded",
      label: "AR",
      icon: "Settings",
      onClick: true,
      disabled: true,
      picture: "broken",
      className: "ring-1 ring-black/10",
      ariaLabel: "Profile of Grace",
      title: "Open Grace’s profile",
    });
    for (const name of attributes(code)) {
      expect(documented.has(name), `${name} is printed but undocumented`).toBe(true);
    }
  });

  it("documents every prop the playground can print", () => {
    for (const field of userAvatarConfig.fields) {
      if (field.prop === null) continue;
      // The emitter prints `field.prop ?? field.id`, so that is the name the API
      // table has to carry.
      const printed = field.prop ?? field.id;
      expect(documented.has(printed), `${printed} has no row`).toBe(true);
    }
    for (const source of userAvatarConfig.data ?? []) {
      if (source.prop === null) continue;
      expect(documented.has(source.prop ?? source.id)).toBe(true);
    }
  });
});

describe("User Avatar snippet — the attributes it prints", () => {
  it("keeps the printed order the order the props are declared", () => {
    const state = Object.assign(seeds(), {
      person: "named",
      size: "xl",
      tone: "emerald",
      shape: "rounded",
      variant: "square",
      label: "AL",
      icon: "Users",
      onClick: true,
      disabled: true,
      picture: "portrait",
      template: true,
      className: "shadow",
      ariaLabel: "Ada",
      title: "Ada",
    }) as PlaygroundState;
    const h = createEmitter(userAvatarConfig, state);
    const code = userAvatarCode({ state, data: {}, h });
    expect(attributes(code)).toEqual(expectedAttributes(state));
    expect(attributes(code)).toEqual([
      "user",
      "size",
      "tone",
      "shape",
      "variant",
      "label",
      "icon",
      "onClick",
      "disabled",
      "image",
      "className",
      "aria-label",
      "title",
    ]);
    expect(h.props()).toContain("user={USER}");
  });

  it("leaves a documented default out of the source", () => {
    const code = snippet({ size: "md", shape: "circle", tone: "neutral" });
    expect(openingTag(code)).not.toMatch(/\bsize=/);
    expect(openingTag(code)).not.toMatch(/\bshape=/);
    expect(openingTag(code)).not.toMatch(/\btone=/);
    expect(openingTag(code)).not.toMatch(/\bdisabled\b/);
  });

  it("prints the ladder name, the PrimeVue name, or the number — never two", () => {
    expect(snippet({ size: "lg" })).toContain('size="lg"');
    expect(snippet({ size: "xlarge" })).toContain('size="xlarge"');
    const exact = snippet({ size: "lg", exactPx: 72 });
    expect(exact).toContain("size={72}");
    // The number wins in the component (:118), so the ladder name is not printed
    // beside it: one `size=`, and it is the number.
    expect(exact.match(/\bsize=/g)).toHaveLength(1);
    expect(exact).not.toContain('size="lg"');
  });

  it("prints the empty-string image as an empty string, not as nothing", () => {
    const code = snippet({ picture: "empty" });
    expect(openingTag(code)).toContain('image=""');
    expect(attributes(code)).toContain("image");
  });

  it("names the picture constants it uses instead of inlining a data URI", () => {
    const portrait = snippet({ picture: "portrait" });
    expect(portrait).toContain("image={PORTRAIT}");
    expect(portrait).toContain("const PORTRAIT = ");
    // Declared before `USER`, which points at it.
    expect(portrait.indexOf("const PORTRAIT")).toBeLessThan(
      portrait.indexOf("const USER"),
    );
    expect(snippet({ picture: "broken" })).toContain("image={BROKEN}");
    // Nothing to print when the person’s own portrait is what is showing.
    expect(snippet({ picture: "user" })).not.toContain("image=");
  });

  it("hoists the portrait for the person’s own avatarUrl, too", () => {
    const code = snippet({ person: "named" });
    expect(fixtureBody(code)).toContain("avatarUrl: PORTRAIT");
    expect(code).toContain("const PORTRAIT = ");
    // The 250-character URI is declared once, above, and never inlined into the
    // object the reader has to read.
    expect(fixtureBody(code)).not.toMatch(/data:image/);
  });

  it("prints the icon as a name, as an element, or not at all", () => {
    expect(snippet({ icon: "Users" })).toContain('icon="Users"');
    expect(snippet({ icon: "element" })).toContain("icon={<GlyphMark />}");
    expect(snippet({ icon: "none" })).not.toMatch(/\bicon=/);
  });

  it("prints children as markup, not as an attribute", () => {
    const code = snippet({ template: true });
    expect(openingTag(code)).not.toMatch(/\bchildren=/);
    expect(code).toContain("</UserAvatar>");
    expect(code).toContain("🎨");
    // The same element the stage mounts, printed rather than retyped.
    expect(code).toContain('<span className="text-lg" aria-hidden="true">');
  });

  it("gives a clickable avatar somewhere for its click to go", () => {
    const code = snippet({ onClick: true });
    expect(code).toContain('import { useState } from "react";');
    expect(code).toContain("const [profileOpen, setProfileOpen] = useState(false);");
    expect(openingTag(code)).toContain("onClick={() => setProfileOpen(true)}");
  });

  it("keeps disabled with the button that can carry it", () => {
    // No handler, no button, no `disabled`: the switch is not even offered, and
    // printing it would describe a prop the component drops (:144,:231,:239).
    const without = snippet({ disabled: true });
    expect(without).not.toMatch(/\bdisabled\b/);
    expect(without).not.toContain("onClick");

    const withButton = snippet({ disabled: true, onClick: true });
    expect(openingTag(withButton)).toContain("disabled");
    expect(attributes(withButton)).toContain("disabled");
  });

  it("prints the deprecated variant only when the reader reaches for it", () => {
    expect(snippet()).not.toMatch(/\bvariant=/);
    expect(snippet({ variant: "square" })).toContain('variant="square"');
    // Both can be printed at once, which is the precedence the page explains
    // (:164): `shape` wins, and the snippet says so rather than hiding it.
    const both = snippet({ variant: "square", shape: "rounded" });
    expect(both).toContain('shape="rounded"');
    expect(both).toContain('variant="square"');
  });

  it("prints the standard props under the names the component reads", () => {
    const code = snippet({
      className: "shadow",
      ariaLabel: "Profile of Ada",
      title: "Open Ada",
    });
    expect(openingTag(code)).toContain('className="shadow"');
    expect(openingTag(code)).toContain('aria-label="Profile of Ada"');
    expect(openingTag(code)).toContain('title="Open Ada"');
  });

  it("prints every person as the object the specimen mounts", () => {
    expect(fixtureBody(snippet({ person: "none" }))).toContain("const USER = null");
    const handle = fixtureBody(snippet({ person: "handle" }));
    expect(handle).toContain('username: "ghopper"');
    expect(handle).not.toMatch(/\bname:/);
    const mail = fixtureBody(snippet({ person: "mail" }));
    expect(mail).toContain('email: "katherine@nasa.gov"');
    expect(mail).not.toMatch(/\busername:/);
    expect(mail).not.toMatch(/\bavatarUrl:/);
  });

  it("never prints a second copy of a prop", () => {
    const code = snippet({
      person: "named",
      size: "sm",
      exactPx: 44,
      tone: "sky",
      shape: "square",
      variant: "circle",
      label: "KJ",
      icon: "Star",
      onClick: true,
      disabled: true,
      picture: "broken",
      template: true,
      className: "shadow",
      ariaLabel: "Katherine",
      title: "Katherine",
    });
    const names = attributes(code);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe("User Avatar snippet — the tables agree with the config", () => {
  it("lists the props in the order the source declares them", () => {
    // `UserAvatarProps` (:32-79) is the order; the spread props are grouped at
    // the end because they are not declared there.
    expect(USER_AVATAR_PROPS.map((prop) => prop.name).slice(0, 12)).toEqual([
      "user",
      "size",
      "tone",
      "shape",
      "variant",
      "label",
      "icon",
      "onClick",
      "disabled",
      "image",
      "children",
      "className",
    ]);
    expect(USER_AVATAR_USER_PROPS.map((prop) => prop.name)).toEqual([
      "name",
      "username",
      "email",
      "avatarUrl",
    ]);
  });

  it("gives every documented prop a type", () => {
    for (const prop of [...USER_AVATAR_PROPS, ...USER_AVATAR_USER_PROPS]) {
      expect(prop.type, `${prop.name} has no type`).toBeTruthy();
      expect(prop.description, `${prop.name} has no description`).toBeTruthy();
    }
  });
});
