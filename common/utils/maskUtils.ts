/**
 * Framework-agnostic mask engine shared by every port — the algorithm behind
 * `InputMask`, ported from the vetted PrimeVue InputMask (the jQuery-Mask
 * lineage) so React and Vue cannot invent two subtly different pattern
 * languages.
 *
 * Pattern language: `9` digit, `a` letter, `*` alphanumeric, any other
 * character a literal that is auto-filled and skipped; `?` marks everything
 * after it as optional (`(999) 999-9999? x99999`). `definitions` extends the
 * dictionary with new slot characters (`h` for hex digits), and
 * `caseSensitive` makes the letter slots case-exact — `a` lowercase, `A`
 * uppercase.
 *
 * Nothing here touches the DOM: the component owns the `<input>` element and
 * the caret, the engine owns the buffer.
 */

/** The three definition characters; everything else in a pattern is literal. */
export const MASK_DEFINITIONS: Record<string, string> = {
  "9": "[0-9]",
  a: "[A-Za-z]",
  "*": "[A-Za-z0-9]",
};

/** Knobs that reshape the definition dictionary at compile time. */
export interface MaskCompileOptions {
  /**
   * Extra — or replacement — slot characters, as regex *sources*: `{ h:
   * "[0-9a-fA-F]" }` turns `h` into a hex-digit slot. A key that already names
   * a default (`9`, `a`, `*`) overrides it; a defined character stops being a
   * literal. Entries that are not usable regex sources are ignored, with a
   * warning, and their character stays whatever it would have been.
   */
  definitions?: Record<string, string>;
  /**
   * Match letters by case: `a` then takes lowercase only and `A` takes
   * uppercase only. Off (the default), `a` takes either case and `A` is an
   * ordinary literal.
   * @default false
   */
  caseSensitive?: boolean;
}

/**
 * The dictionary a compile will consult: the defaults, the case-sensitive
 * letter pair when asked for, then the caller's definitions — last word wins.
 * Unusable regex sources are dropped here so every consumer sees a clean map.
 */
export function resolveMaskDefinitions(
  options?: MaskCompileOptions,
): Record<string, string> {
  const resolved: Record<string, string> = { ...MASK_DEFINITIONS };
  if (options?.caseSensitive) {
    resolved.a = "[a-z]";
    resolved.A = "[A-Z]";
  }
  const custom = options?.definitions;
  if (custom) {
    for (const [char, source] of Object.entries(custom)) {
      if (!char) continue;
      try {
        new RegExp(source);
      } catch {
        console.warn(
          `[maskUtils] ignoring definition for "${char}": "${source}" is not a usable regex source`,
        );
        continue;
      }
      resolved[char] = source;
    }
  }
  return resolved;
}

/**
 * Identity of a dictionary, for memo and re-layout keys: the same resolved
 * map always produces the same string, however often the caller re-creates
 * the object literal.
 */
export function maskDefinitionsKey(
  definitions?: Record<string, string>,
  caseSensitive?: boolean,
): string {
  const entries = definitions
    ? Object.entries(definitions).sort((a, b) => (a[0] < b[0] ? -1 : 1))
    : [];
  return `${caseSensitive ? "1" : "0"}\u0000${JSON.stringify(entries)}`;
}

/** One buffer position: a slot with its test, or a fixed literal. */
export interface MaskSlot {
  /** Position in the compiled buffer. */
  index: number;
  /** Test the typed character must pass, or `null` for a literal position. */
  test: RegExp | null;
  /** The literal character rendered at a `null`-test position. */
  literal: string;
  /** True when this slot sits before the `?` boundary and must be filled. */
  required: boolean;
}

/** A pattern compiled once per (`mask`, `slotChar`) change. */
export interface CompiledMask {
  /** The raw pattern this was compiled from. */
  mask: string;
  /** The slot char this was compiled with (multi-char cycles per position). */
  slotChar: string;
  /** Every position, in order. */
  slots: MaskSlot[];
  /** Buffer length — the pattern minus any `?`. */
  len: number;
  /** Buffer index of the `?`; `len` when the pattern has none. */
  partialPosition: number;
  /** Index of the first testable slot, `-1` for a literal-only pattern. */
  firstNonMaskPos: number;
  /** Index of the last *required* testable slot, `-1` when none. */
  lastRequiredNonMaskPos: number;
  /** The empty buffer — every slot wearing its placeholder. */
  defaultBuffer: string;
}

/**
 * Placeholder for position `i`: with a multi-character `slotChar` the first
 * positions wear their own character and the rest reuse the first, matching
 * PrimeVue's `getPlaceholder`.
 */
export function maskPlaceholderAt(compiled: CompiledMask, i: number): string {
  if (!compiled.slotChar) return " ";
  return i < compiled.slotChar.length
    ? compiled.slotChar.charAt(i)
    : compiled.slotChar.charAt(0);
}

/**
 * Compile a pattern. `?` removes itself from the buffer and sets the optional
 * boundary; every position keeps its test alongside the literal it renders.
 * `options` extends the dictionary — custom slot characters and case-sensitive
 * letters — see {@link resolveMaskDefinitions}.
 */
export function compileMask(
  mask: string,
  slotChar = "_",
  options?: MaskCompileOptions,
): CompiledMask {
  const definitions = resolveMaskDefinitions(options);
  const tokens = mask.split("");
  const tests: (RegExp | null)[] = [];
  const literals: string[] = [];
  let len = tokens.length;
  let partialPosition = len;
  let firstNonMaskPos = -1;
  let lastRequiredNonMaskPos = -1;

  tokens.forEach((c, i) => {
    if (c === "?") {
      len--;
      partialPosition = i;
      return;
    }
    const def = definitions[c];
    if (def) {
      tests.push(new RegExp(def));
      literals.push("");
      if (firstNonMaskPos === -1) firstNonMaskPos = tests.length - 1;
      if (i < partialPosition) lastRequiredNonMaskPos = tests.length - 1;
    } else {
      tests.push(null);
      literals.push(c);
    }
  });

  const slots: MaskSlot[] = tests.map((test, index) => ({
    index,
    test,
    literal: test ? "" : literals[index],
    required: index < partialPosition,
  }));

  const compiled: CompiledMask = {
    mask,
    slotChar,
    slots,
    len,
    partialPosition,
    firstNonMaskPos,
    lastRequiredNonMaskPos,
    defaultBuffer: "",
  };
  compiled.defaultBuffer = slots
    .map((slot) =>
      slot.test ? maskPlaceholderAt(compiled, slot.index) : slot.literal,
    )
    .join("");
  return compiled;
}

/** The buffer of an unfilled mask — every slot wearing its placeholder. */
export function emptyBuffer(compiled: CompiledMask): string[] {
  return compiled.slots.map((slot) =>
    slot.test ? maskPlaceholderAt(compiled, slot.index) : slot.literal,
  );
}

/** Next testable position strictly after `pos`; `len` when none is left. */
export function maskSeekNext(compiled: CompiledMask, pos: number): number {
  let p = pos;
  while (++p < compiled.len && !compiled.slots[p].test);
  return p;
}

/** Previous testable position strictly before `pos`; `-1` when none. */
export function maskSeekPrev(compiled: CompiledMask, pos: number): number {
  let p = pos;
  while (--p >= 0 && !compiled.slots[p].test);
  return p;
}

/** Blank the slots in `[start, end)` back to their placeholders. */
export function clearBufferRange(
  buffer: string[],
  compiled: CompiledMask,
  start: number,
  end: number,
): void {
  for (let i = start; i < end && i < compiled.len; i++) {
    if (compiled.slots[i].test) {
      buffer[i] = maskPlaceholderAt(compiled, i);
    }
  }
}

/**
 * Pull the slots after `end` leftwards into `begin`, compacting the typed
 * input after a deletion. Mutates `buffer`; returns the caret position the
 * caller should restore (PrimeVue's `shiftL` return).
 */
export function shiftBufferLeft(
  buffer: string[],
  compiled: CompiledMask,
  begin: number,
  end: number,
): number {
  if (begin < 0) return Math.max(compiled.firstNonMaskPos, 0);
  for (let i = begin, j = maskSeekNext(compiled, end); i < compiled.len; i++) {
    if (!compiled.slots[i].test) continue;
    if (j < compiled.len && compiled.slots[i].test!.test(buffer[j])) {
      buffer[i] = buffer[j];
      buffer[j] = maskPlaceholderAt(compiled, j);
    } else {
      break;
    }
    j = maskSeekNext(compiled, j);
  }
  return Math.max(compiled.firstNonMaskPos, begin);
}

/**
 * Make room at `pos`: the placeholder walks right, pushing any character that
 * still fits its new slot along, dropping the first that does not. Mutates
 * `buffer`.
 */
export function shiftBufferRight(
  buffer: string[],
  compiled: CompiledMask,
  pos: number,
): void {
  for (
    let i = pos, c = maskPlaceholderAt(compiled, pos);
    i < compiled.len;
    i++
  ) {
    if (!compiled.slots[i].test) continue;
    const j = maskSeekNext(compiled, i);
    const t = buffer[i];
    buffer[i] = c;
    if (j < compiled.len && compiled.slots[j].test!.test(t)) {
      c = t;
    } else {
      break;
    }
  }
}

/**
 * Drop the placeholder-filled slots and every literal — the value the model
 * carries when `unmask` is on.
 */
export function unmaskValue(
  buffer: string[],
  compiled: CompiledMask,
): string {
  const out: string[] = [];
  for (let i = 0; i < compiled.len; i++) {
    const c = buffer[i];
    if (compiled.slots[i].test && c !== maskPlaceholderAt(compiled, i)) {
      out.push(c);
    }
  }
  return out.join("");
}

/** Every required slot holds a real character. */
export function isMaskComplete(
  buffer: string[],
  compiled: CompiledMask,
): boolean {
  if (compiled.firstNonMaskPos === -1) return true;
  for (let i = compiled.firstNonMaskPos; i <= compiled.lastRequiredNonMaskPos; i++) {
    if (compiled.slots[i].test && buffer[i] === maskPlaceholderAt(compiled, i)) {
      return false;
    }
  }
  return true;
}

/** Outcome of re-laying-out a free-form value over the mask. */
export interface MaskRevalResult {
  /** The re-laid-out buffer (full length, slots blanked past the input). */
  buffer: string[];
  /** Index just past the last slot that received a character. */
  lastMatch: number;
  /** `unmaskValue(buffer)` — the same raw string both ways, for convenience. */
  rawValue: string;
  /** True while the required part is not fully filled. */
  incomplete: boolean;
  /** The value to hand the model: trimmed when complete, `""` when cleared. */
  modelValue: string;
  /** The caret position the caller should restore on focus/blur. */
  caretPos: number;
}

/**
 * Try to place every character of `value` where the mask wants it, like
 * PrimeVue's `checkVal`. Literals consume their own characters from the
 * input, so `"5551234567"` and `"(555) 123-4567"` re-lay-out identically over
 * `(999) 999-9999`.
 *
 * `allowPartial` is the typing/paste mode: the padded buffer stays visible
 * and the model keeps the padded text. Without it (blur), an incomplete
 * required part is either cleared (`autoClear`, the default) or kept visible
 * for the user to fix, and a complete value trims its trailing placeholders
 * off the model.
 */
export function revalMask(
  compiled: CompiledMask,
  value: string,
  options: { allowPartial?: boolean; autoClear?: boolean } = {},
): MaskRevalResult {
  const { allowPartial = false, autoClear = true } = options;
  const buffer = emptyBuffer(compiled);
  let lastMatch = -1;

  for (let i = 0, pos = 0; i < compiled.len; i++) {
    const slot = compiled.slots[i];
    if (slot.test) {
      buffer[i] = maskPlaceholderAt(compiled, i);
      while (pos++ < value.length) {
        const c = value.charAt(pos - 1);
        if (slot.test.test(c)) {
          buffer[i] = c;
          lastMatch = i;
          break;
        }
      }
      if (pos > value.length) {
        clearBufferRange(buffer, compiled, i + 1, compiled.len);
        break;
      }
    } else {
      if (buffer[i] === value.charAt(pos)) pos++;
      if (i < compiled.partialPosition) lastMatch = Math.max(lastMatch, i);
    }
  }

  let rawValue = unmaskValue(buffer, compiled);
  const incomplete = lastMatch + 1 < compiled.partialPosition;
  let modelValue: string;
  let caretPos: number;

  if (allowPartial) {
    modelValue = buffer.join("");
    caretPos = maskSeekNext(compiled, lastMatch === -1 ? -1 : lastMatch);
    if (caretPos > compiled.len) caretPos = compiled.len;
  } else if (incomplete) {
    if (autoClear || rawValue === "") {
      clearBufferRange(buffer, compiled, 0, compiled.len);
      modelValue = "";
      rawValue = "";
      caretPos = compiled.firstNonMaskPos === -1 ? 0 : compiled.firstNonMaskPos;
    } else {
      // Keep the half-typed value visible so the user can fix it.
      modelValue = buffer.join("");
      caretPos = lastMatch + 1;
    }
  } else {
    // Complete: the model and display trim the trailing placeholders.
    modelValue = buffer.slice(0, lastMatch + 1).join("");
    caretPos = compiled.partialPosition
      ? compiled.slots.length
      : compiled.firstNonMaskPos === -1
        ? 0
        : compiled.firstNonMaskPos;
  }

  return { buffer, lastMatch, rawValue, incomplete, modelValue, caretPos };
}

/**
 * Format a raw (literal-less) value for display, for callers that store raw
 * values and hand them back through `unmask`. Goes through the same
 * re-lay-out as typing, so the result is exactly what the field would show.
 */
export function formatMaskValue(
  compiled: CompiledMask,
  rawValue: string,
): string {
  return revalMask(compiled, rawValue, { allowPartial: true }).modelValue;
}
