import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { Input, PasswordInput } from "@cjlapao/ui-kit";
import { PasswordInputPlayground } from "./PasswordInputPlayground";
import PasswordInputPage from "./PasswordInputPage";
import { passwordInputConfig } from "./passwordInputPlayground";
import {
  CALLER_REPORT,
  EYE_REPORT,
  FIELD_CLASS,
  INPUT_CLASS,
  MASK_REPORT,
  SEED,
  STAGE_CLASS,
  SUBMIT_REPORT,
} from "./passwordInputFixture";

/**
 * The stage is this page's claim about what the component does, so every test here
 * reads what the browser and the component really produced: the `<input>`'s own
 * `type`, whether a `<button>` exists beside it and what it is named, what a real
 * `FormData` carries out of the live form, which element the caller's classes landed
 * on. Nothing trusts the stage's own state — the page asks, the DOM answers, and on
 * this component those two genuinely disagree.
 */

afterEach(cleanup);

type View = ReturnType<typeof render>;

const open = (): View => {
  const view = render(<PasswordInputPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find(
    (node) => (node.textContent ?? "").trim() === "Expand all",
  );
  if (expand) fireEvent.click(expand);
  return view;
};

const stage = (view: View): HTMLElement => {
  const node = view.container.querySelector<HTMLElement>(
    `[data-stage="${STAGE_CLASS}"]`,
  );
  if (!node) throw new Error("no preview stage");
  return node;
};

/** The field box — `className` lands here. */
const box = (view: View): HTMLElement => {
  const node = stage(view).querySelector<HTMLElement>(`[class~="${FIELD_CLASS}"]`);
  if (!node) throw new Error("the stage renders no field box");
  return node;
};

const fieldInput = (view: View): HTMLInputElement => {
  const node = box(view).querySelector<HTMLInputElement>("input");
  if (!node) throw new Error("the field box holds no <input>");
  return node;
};

/** The eye, if the component drew one. */
const eye = (view: View): HTMLButtonElement | null =>
  box(view).querySelector<HTMLButtonElement>("button");

const requireEye = (view: View): HTMLButtonElement => {
  const node = eye(view);
  if (!node) throw new Error("the component drew no eye");
  return node;
};

const halo = (view: View): HTMLElement | null =>
  box(view).parentElement?.querySelector<HTMLElement>('[style*="box-shadow"]') ??
  null;

const token = (node: Element, name: string): boolean =>
  node.className.split(/\s+/).includes(name);

const report = (view: View, name: string): string => {
  const node = stage(view).querySelector<HTMLElement>(`[data-report="${name}"]`);
  if (!node) throw new Error(`no "${name}" report under the stage`);
  return (node.textContent ?? "").trim();
};

const captionOf = (view: View): string =>
  stage(view).querySelector<HTMLElement>("[data-stage-caption]")?.textContent ?? "";

const CONTROL_ROW =
  'select, input, textarea, [role="switch"], [role="radiogroup"], [role="group"]';

const labelOf = (id: string): string => {
  const field = passwordInputConfig.fields.find((each) => each.id === id);
  if (!field) throw new Error(`no field "${id}"`);
  return field.label;
};

const labelBoxes = (view: View, label: string): HTMLElement[] => {
  const seen = new Set<HTMLElement>();
  for (const node of Array.from(view.container.querySelectorAll("span, div"))) {
    if ((node.textContent ?? "").trim() !== label) continue;
    if (node.childElementCount > 0) continue;
    if (node.closest("button") || node.closest("[aria-expanded]")) continue;
    const holder = node.parentElement;
    if (holder) seen.add(holder);
  }
  return Array.from(seen);
};

const fieldBox = (view: View, id: string): HTMLElement => {
  const label = labelOf(id);
  const boxes = labelBoxes(view, label);
  const node = boxes.find((each) => each.querySelector(CONTROL_ROW)) ?? boxes[0];
  if (!node) throw new Error(`no control labelled "${label}" in the controls`);
  return node;
};

const has = (view: View, id: string): boolean =>
  labelBoxes(view, labelOf(id)).length > 0;

const choose = (view: View, id: string, wanted: string): void => {
  const node = fieldBox(view, id);
  const select = node.querySelector("select");
  if (select) {
    const option = Array.from(select.querySelectorAll("option")).find(
      (each) =>
        each.getAttribute("value") === wanted ||
        (each.textContent ?? "").trim().toLowerCase() === wanted.toLowerCase(),
    );
    if (!option) throw new Error(`"${wanted}" is not an option of "${id}"`);
    fireEvent.change(select, {
      target: { value: option.getAttribute("value") ?? wanted },
    });
    return;
  }
  const button = Array.from(node.querySelectorAll("button")).find(
    (each) =>
      (each.textContent ?? "").trim() === wanted ||
      each.getAttribute("aria-label")?.toLowerCase() === wanted.toLowerCase() ||
      each.getAttribute("title")?.toLowerCase() === wanted.toLowerCase(),
  );
  if (!button) throw new Error(`"${wanted}" is not an option of "${id}"`);
  fireEvent.click(button);
};

const flip = (view: View, id: string): void => {
  const node = fieldBox(view, id).querySelector('[role="switch"]');
  if (!node) throw new Error(`no switch for "${id}"`);
  fireEvent.click(node);
};

const write = (view: View, id: string, value: string): void => {
  const node = fieldBox(view, id).querySelector("input, textarea");
  if (!node) throw new Error(`no text box for "${id}"`);
  fireEvent.change(node, { target: { value } });
};

/** A keystroke, as a browser delivers one: the input event, then the change. */
const type = (view: View, value: string): void => {
  const node = fieldInput(view);
  fireEvent.input(node, { target: { value } });
  fireEvent.change(node, { target: { value } });
};

const clickEye = (view: View): void => {
  fireEvent.click(requireEye(view));
};

const focusField = (view: View): void => {
  const node = fieldInput(view);
  act(() => {
    node.focus();
  });
};

// ── The field the stage opens with ───────────────────────────────────────────

describe("the field the stage opens with", () => {
  it("is a named, labelled password input holding the secret", () => {
    const view = open();
    const el = fieldInput(view);
    expect(el.tagName).toBe("INPUT");
    expect(el.type).toBe("password");
    expect(el.value).toBe(SEED);
    expect(el.name).toBe("password");
    expect(el.getAttribute("aria-label")).toBe("Password");
    expect(el.disabled).toBe(false);
    expect(el.readOnly).toBe(false);
  });

  it("offers the eye as a real button that cannot submit", () => {
    const view = open();
    const button = requireEye(view);
    expect(button.tagName).toBe("BUTTON");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("aria-label")).toBe("Show password");
    expect(button.disabled).toBe(false);
    expect(button.tabIndex).toBe(0);
    expect(token(button, "h-5")).toBe(true);
    expect(token(button, "w-5")).toBe(true);
  });

  it("keeps the glyph from adding a second name to the button", () => {
    const view = open();
    const glyph = requireEye(view).querySelector("svg");
    if (!glyph) throw new Error("the eye has no glyph");
    expect(glyph.getAttribute("aria-hidden")).toBe("true");
    expect(glyph.querySelector("title")).toBeNull();
  });

  it("says in its own words what the field reports about itself", () => {
    const view = open();
    expect(report(view, MASK_REPORT)).toContain('type="password"');
    expect(report(view, MASK_REPORT)).toContain(`${SEED.length} characters`);
    expect(report(view, MASK_REPORT)).toContain("the eye carrying its own flag");
  });

  it("reports what a submit would carry, from the live form", () => {
    const view = open();
    expect(report(view, SUBMIT_REPORT)).toBe(
      `a submit would carry ${`password=${SEED}`}`,
    );
  });

  it("reports the eye as the platform element it is", () => {
    const view = open();
    const said = report(view, EYE_REPORT);
    expect(said).toContain('a real button with type="button"');
    expect(said).toContain("“Show password”");
    expect(said).toContain("h-5 w-5");
    expect(said).toContain("can never submit the form");
  });

  it("says the catalogue named the eye when nobody else did", () => {
    const view = open();
    expect(report(view, CALLER_REPORT)).toContain(
      "nobody named it but the catalogue",
    );
    expect(report(view, CALLER_REPORT)).toContain("the caller added no classes");
  });

  it("follows a keystroke into the reports without losing the mask", () => {
    const view = open();
    type(view, "correct horse");
    expect(fieldInput(view).type).toBe("password");
    expect(report(view, SUBMIT_REPORT)).toContain("password=correct horse");
    expect(report(view, MASK_REPORT)).toContain(`${"correct horse".length} characters`);
  });
});

// ── Clicking the eye ─────────────────────────────────────────────────────────

describe("clicking the eye", () => {
  it("turns the field into a text input and renames the button", () => {
    const view = open();
    clickEye(view);
    expect(fieldInput(view).type).toBe("text");
    expect(requireEye(view).getAttribute("aria-label")).toBe("Hide password");
    expect(report(view, MASK_REPORT)).toContain('type="text"');
    expect(report(view, MASK_REPORT)).toContain("characters are plain text");
    expect(report(view, EYE_REPORT)).toContain("“Hide password”");
  });

  it("puts the mask back on the second click", () => {
    const view = open();
    clickEye(view);
    clickEye(view);
    expect(fieldInput(view).type).toBe("password");
    expect(requireEye(view).getAttribute("aria-label")).toBe("Show password");
  });

  it("swaps the glyph, which is why it is drawn from the registry", () => {
    const view = open();
    const masked = requireEye(view).innerHTML;
    clickEye(view);
    expect(requireEye(view).innerHTML).not.toBe(masked);
  });

  it("leaves focus on the button, which is where the reader put it", () => {
    const view = open();
    const button = requireEye(view);
    act(() => {
      button.focus();
    });
    fireEvent.click(button);
    expect(document.activeElement).toBe(button);
    expect(report(view, EYE_REPORT)).toContain("focus stayed on it");
  });

  it("never submits the form around it", () => {
    const view = open();
    clickEye(view);
    expect(fieldInput(view).value).toBe(SEED);
    expect(report(view, SUBMIT_REPORT)).toContain(`password=${SEED}`);
  });

  it("flips its own flag with no help from the controls", () => {
    const view = open();
    expect(has(view, "revealed")).toBe(false);
    clickEye(view);
    expect(fieldInput(view).type).toBe("text");
    expect(has(view, "revealed")).toBe(false);
  });
});

// ── When the page holds the flag ─────────────────────────────────────────────

describe("when the page holds the flag", () => {
  it("shows the switch only once the page has taken responsibility", () => {
    const view = open();
    expect(has(view, "revealed")).toBe(false);
    choose(view, "holder", "The page holds the flag");
    expect(has(view, "revealed")).toBe(true);
  });

  it("keeps the field masked until the page asks otherwise", () => {
    const view = open();
    choose(view, "holder", "The page holds the flag");
    expect(fieldInput(view).type).toBe("password");
    expect(report(view, MASK_REPORT)).toContain('type="password"');
  });

  it("reveals when the page's switch says so, and says who is holding it", () => {
    const view = open();
    choose(view, "holder", "The page holds the flag");
    flip(view, "revealed");
    expect(fieldInput(view).type).toBe("text");
    expect(report(view, MASK_REPORT)).toContain(
      "the page is the one holding that flag",
    );
  });

  it("still answers the eye, and moves the page's switch with it", () => {
    const view = open();
    choose(view, "holder", "The page holds the flag");
    clickEye(view);
    expect(fieldInput(view).type).toBe("text");
    const switchNode = fieldBox(view, "revealed").querySelector<HTMLInputElement>(
      '[role="switch"]',
    );
    if (!switchNode) throw new Error("no switch to follow");
    expect(switchNode.checked).toBe(true);
  });
});

// ── Who is allowed to reveal ────────────────────────────────────────────────

describe("who is allowed to reveal", () => {
  it("draws no eye at all on a disabled field", () => {
    const view = open();
    flip(view, "disabled");
    expect(eye(view)).toBeNull();
    expect(fieldInput(view).disabled).toBe(true);
    expect(fieldInput(view).type).toBe("password");
    expect(report(view, EYE_REPORT)).toContain("no eye is drawn");
    expect(report(view, EYE_REPORT)).toContain("disabled=true");
  });

  it("refuses to reveal a disabled field even when the page insists", () => {
    const view = open();
    choose(view, "holder", "The page holds the flag");
    flip(view, "revealed");
    expect(fieldInput(view).type).toBe("text");
    flip(view, "disabled");
    expect(fieldInput(view).type).toBe("password");
    expect(eye(view)).toBeNull();
    expect(report(view, MASK_REPORT)).toContain("the component refused");
  });

  it("draws no eye on a read-only field either, and keeps its value", () => {
    const view = open();
    flip(view, "readOnly");
    expect(eye(view)).toBeNull();
    expect(fieldInput(view).readOnly).toBe(true);
    expect(fieldInput(view).type).toBe("password");
    expect(report(view, EYE_REPORT)).toContain("readOnly=true");
    expect(report(view, SUBMIT_REPORT)).toContain(`password=${SEED}`);
    expect(report(view, SUBMIT_REPORT)).toContain("read-only though the field is");
  });

  it("withdraws the eye with revealable while leaving the field editable", () => {
    const view = open();
    flip(view, "revealable");
    expect(eye(view)).toBeNull();
    const el = fieldInput(view);
    expect(el.disabled).toBe(false);
    expect(el.readOnly).toBe(false);
    expect(el.type).toBe("password");
  });

  it("keeps the caption and the DOM telling the same story", () => {
    const view = open();
    expect(captionOf(view)).toContain("the eye is offered");
    flip(view, "revealable");
    expect(captionOf(view)).toContain("no eye is offered — revealable is off");
    expect(eye(view)).toBeNull();

    flip(view, "revealable");
    flip(view, "readOnly");
    expect(captionOf(view)).toContain("the field is read-only");
    expect(eye(view)).toBeNull();
  });

  it("leaves an unnamed field out of the submit entirely", () => {
    const view = open();
    write(view, "name", "");
    expect(report(view, SUBMIT_REPORT)).toContain("carries nothing at all");
    expect(report(view, SUBMIT_REPORT)).toContain("no name");
    expect(fieldInput(view).name).toBe("");
  });

  it("drops a disabled field's value from the submit", () => {
    const view = open();
    flip(view, "disabled");
    expect(report(view, SUBMIT_REPORT)).toContain("carries nothing at all");
    expect(report(view, SUBMIT_REPORT)).toContain("the field is disabled");
  });
});

// ── The field it forwards to ─────────────────────────────────────────────────

describe("the field underneath the mask", () => {
  it("grows the eye with the field, because the glyph comes from the registry", () => {
    const view = open();
    expect(token(requireEye(view), "h-5")).toBe(true);
    choose(view, "size", "xl");
    const button = requireEye(view);
    expect(token(button, "h-6")).toBe(true);
    expect(token(button, "w-6")).toBe(true);
    expect(token(box(view), "px-5")).toBe(true);
    expect(report(view, EYE_REPORT)).toContain("h-6 w-6");
  });

  it("paints the edge with the tone and the fill with fillTone alone", () => {
    const view = open();
    choose(view, "tone", "emerald");
    expect(box(view).className).toContain("emerald");
    choose(view, "fillTone", "rose");
    const painted = box(view).className;
    expect(painted).toContain("rose");
    // The focus answer still follows the tone, so a rose field focuses emerald.
    expect(painted).toContain("emerald");
  });

  it("swaps the resting edge for the validation verdict", () => {
    const view = open();
    const before = box(view).className;
    choose(view, "validationStatus", "Error");
    const after = box(view).className;
    expect(after).not.toBe(before);
    expect(after).toContain("rose");
    expect(fieldInput(view).getAttribute("aria-invalid")).toBe("true");
  });

  it("draws a leading glyph beside the value, not over it", () => {
    const view = open();
    // One glyph at rest: the eye's. A second one is the leading icon.
    expect(box(view).querySelectorAll("svg")).toHaveLength(1);
    choose(view, "leadingIcon", "Key");
    const glyphs = Array.from(box(view).querySelectorAll("svg"));
    expect(glyphs).toHaveLength(2);
    const leading = glyphs.find((each) => each !== requireEye(view).querySelector("svg"));
    if (!leading) throw new Error("no leading glyph appeared");
    expect(box(view).contains(fieldInput(view))).toBe(true);
    // DOCUMENT_POSITION_FOLLOWING: the glyph sits before the value, not over it.
    expect(leading.compareDocumentPosition(fieldInput(view)) & 4).toBe(4);
  });

  it("lights a halo only on the gradient surface, and only on focus", () => {
    const view = open();
    expect(halo(view)).toBeNull();

    choose(view, "variant", "gradient");
    const glow = halo(view);
    if (!glow) throw new Error("the gradient surface drew no halo");
    expect(glow.getAttribute("aria-hidden")).not.toBeNull();
    expect(glow.style.opacity).toBe("0.1");
    expect(glow.style.boxShadow).toContain("var(--color-blue-600)");

    focusField(view);
    expect(halo(view)?.style.opacity).toBe("0.22");
  });

  it("lets the caller colour the gradient and keep the mask", () => {
    const view = open();
    choose(view, "variant", "gradient");
    write(view, "gradientFrom", "red");
    write(view, "gradientTo", "blue");
    const shadow = halo(view)?.style.boxShadow ?? "";
    expect(shadow).toContain("red");
    expect(shadow).toContain("blue");
    expect(fieldInput(view).type).toBe("password");
  });

  it("keeps the mask through every surface the field can wear", () => {
    const view = open();
    for (const surface of ["elevated", "ghost", "underline", "glass", "gradient"]) {
      choose(view, "variant", surface);
      expect(fieldInput(view).type, `${surface} unmasked the field`).toBe(
        "password",
      );
      const button = eye(view);
      if (button) expect(button.getAttribute("type")).toBe("button");
    }
  });

  it("puts the caller's classes on the box and the input separately", () => {
    const view = open();
    write(view, "className", "mt-4");
    write(view, "inputClassName", "text-base");
    expect(token(box(view), "mt-4")).toBe(true);
    expect(token(box(view), FIELD_CLASS)).toBe(true);
    expect(token(fieldInput(view), "text-base")).toBe(true);
    expect(token(fieldInput(view), INPUT_CLASS)).toBe(true);
    expect(report(view, CALLER_REPORT)).toContain("mt-4 sits on the box");
    expect(report(view, CALLER_REPORT)).toContain("text-base sits on the <input>");
  });

  it("is the same field a bare Input renders at the same settings", () => {
    // What `AsInput.tsx` promises, checked rather than asserted: at identical
    // settings the only differences are the mask and the eye.
    const shared = {
      variant: "flat",
      size: "md",
      tone: "blue",
      name: "pw",
      placeholder: "Your password",
      defaultValue: SEED,
    } as const;
    const plain = render(<Input {...shared} />);
    const guarded = render(<PasswordInput {...shared} />);

    const plainBox = plain.container.querySelector("span");
    const guardedBox = guarded.container.querySelector("span");
    if (!plainBox || !guardedBox) throw new Error("no box to compare");

    expect(Array.from(guardedBox.classList).sort()).toEqual(
      Array.from(plainBox.classList).sort(),
    );

    const attributesOf = (node: HTMLInputElement): string[] =>
      Array.from(node.attributes)
        .map((each) => `${each.name}=${each.value}`)
        .filter((each) => !each.startsWith("type="))
        .sort();

    const plainInput = plainBox.querySelector("input");
    const guardedInput = guardedBox.querySelector("input");
    if (!plainInput || !guardedInput) throw new Error("no input to compare");
    expect(plainInput.type).toBe("text");
    expect(guardedInput.type).toBe("password");
    expect(attributesOf(guardedInput)).toEqual(attributesOf(plainInput));
    expect(guardedInput.value).toBe(plainInput.value);

    // The two extra nodes on the guarded side are the eye and nothing else.
    expect(plainBox.children).toHaveLength(1);
    expect(guardedBox.children).toHaveLength(2);
    expect(guardedBox.lastElementChild?.tagName).toBe("BUTTON");
  });
});

// ── What the caller asked for versus what it gets ────────────────────────────

describe("what the caller asked for", () => {
  it("overrules the label the caller puts on the eye", () => {
    const view = open();
    write(view, "eyeLabel", "Reveal it");
    expect(requireEye(view).getAttribute("aria-label")).toBe("Show password");
    const said = report(view, CALLER_REPORT);
    expect(said).toContain("the caller asked for “Reveal it”");
    expect(said).toContain("the button still says “Show password”");
    expect(said).toContain("kit’s catalogue");
  });

  it("names the field with the aria-label the caller supplied", () => {
    const view = open();
    write(view, "ariaLabel", "Your secret");
    expect(fieldInput(view).getAttribute("aria-label")).toBe("Your secret");
    expect(captionOf(view)).toContain("called “Your secret”");
  });

  it("shows a placeholder without letting it become the field's name", () => {
    const view = open();
    write(view, "ariaLabel", "");
    write(view, "placeholder", "At least 12 characters");
    expect(fieldInput(view).placeholder).toBe("At least 12 characters");
    expect(fieldInput(view).getAttribute("aria-label")).toBeNull();
    expect(captionOf(view)).toContain("nothing but a placeholder names it");
  });
});

// ── The caption ──────────────────────────────────────────────────────────────

describe("the caption", () => {
  it("says who holds the flag, what it wears and what a reader is told", () => {
    const view = open();
    const atRest = captionOf(view);
    expect(atRest).toContain("the eye carries its own flag");
    expect(atRest).toContain("the flat surface at the md step in the blue tone");
    expect(atRest).toContain('submits under “password”');
    expect(atRest).toContain('called “Password”');

    choose(view, "holder", "The page holds the flag");
    expect(captionOf(view)).toContain("the page says it is masked");

    choose(view, "size", "lg");
    expect(captionOf(view)).toContain("the lg step");

    choose(view, "leadingIcon", "Shield");
    expect(captionOf(view)).toContain("“Shield” leading it");
  });

  it("keeps source line numbers out of the reader's copy", () => {
    const view = open();
    choose(view, "variant", "gradient");
    choose(view, "holder", "The page holds the flag");
    const citation = /\(:\s*\d|[A-Za-z0-9_.-]+\.tsx?:\d|:\d+\s*[-–]\s*:?\d+/;
    expect(citation.test(captionOf(view))).toBe(false);
    for (const reportName of [SUBMIT_REPORT, MASK_REPORT, EYE_REPORT, CALLER_REPORT]) {
      expect(citation.test(report(view, reportName))).toBe(false);
    }
  });
});

// ── The page's own account of itself ─────────────────────────────────────────

describe("the page's own account of itself", () => {
  it("promises exactly three topics", () => {
    const view = render(<PasswordInputPage />);
    const titles = Array.from(view.container.querySelectorAll("h3")).map((node) =>
      (node.textContent ?? "").trim(),
    );
    // ExampleCard titles are h3 too; the topics close the page.
    expect(titles.slice(-3)).toEqual([
      "Screen reader",
      "Keyboard support",
      "Internationalization",
    ]);
    view.unmount();
  });

  it("claims only the keys the two real elements already answer to", () => {
    const view = render(<PasswordInputPage />);
    const keys = Array.from(view.container.querySelectorAll("table"))
      .filter(
        (table) => (table.querySelector("th")?.textContent ?? "").trim() === "Key",
      )
      .flatMap((table) =>
        Array.from(table.querySelectorAll("tbody tr")).map((tr) =>
          (tr.querySelector("td")?.textContent ?? "").trim(),
        ),
      );
    expect(keys).toEqual(["Tab", "Enter", "Space"]);
    // Neither the component nor Input looks at a key on this path.
    for (const absent of ["Escape", "ArrowDown", "Ctrl", "Caps Lock"]) {
      expect(keys.join(" "), `the table invents ${absent}`).not.toContain(absent);
    }
    view.unmount();
  });

  it("documents every prop its controls can print", () => {
    const view = render(<PasswordInputPage />);
    const documented = Array.from(view.container.querySelectorAll("table"))
      .map((table) => table.textContent ?? "")
      .join(" ");
    for (const field of passwordInputConfig.fields) {
      if (field.prop === null || field.prop === undefined) continue;
      expect(
        documented.includes(field.prop),
        `the props tables never name "${field.prop}"`,
      ).toBe(true);
    }
    for (const extra of [
      "revealed",
      "onRevealedChange",
      "type",
      "trailingIcon",
      "onTrailingIconClick",
      "ref",
    ]) {
      expect(documented, `the props tables never name "${extra}"`).toContain(extra);
    }
    view.unmount();
  });

  it("quotes the reveal button's name in all five catalogues", () => {
    const view = render(<PasswordInputPage />);
    const text = view.container.textContent ?? "";
    for (const key of ["kit.passwordinput.show", "kit.passwordinput.hide"]) {
      expect(text, `the page never names ${key}`).toContain(key);
    }
    for (const phrase of [
      "Show password",
      "Hide password",
      "Passwort anzeigen",
      "Afficher le mot de passe",
      "Mostrar contraseña",
      "Mostrar senha",
    ]) {
      expect(text, `the page never quotes ${phrase}`).toContain(phrase);
    }
    view.unmount();
  });
});
