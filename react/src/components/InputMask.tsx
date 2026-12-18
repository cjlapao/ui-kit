import {
  forwardRef,
  type ChangeEvent,
  type CompositionEvent,
  type ForwardedRef,
  type KeyboardEvent,
  type FocusEvent,
  type MutableRefObject,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Input, { type InputProps } from "./Input";
import {
  clearBufferRange,
  compileMask,
  emptyBuffer,
  isMaskComplete,
  maskDefinitionsKey,
  maskSeekNext,
  maskSeekPrev,
  revalMask,
  shiftBufferLeft,
  shiftBufferRight,
  unmaskValue,
  type MaskCompileOptions,
} from "../utils/maskUtils";

/**
 * The change event `InputMask` hands `onChange`. `target.value` is the model
 * value — the masked text, or the raw literal-less string when `unmask` is
 * on — never the padded slot view; `nativeEvent` is the underlying DOM event
 * where one exists (null for programmatic re-lays-out like a `mask` change).
 */
export interface InputMaskChangeEvent {
  type: "change";
  target: { value: string };
  nativeEvent: Event | null;
}

/** Both forms of the current entry, PrimeVue's Mask `onChange` payload. */
export interface InputMaskValueDetail {
  /** What the model carries: the masked text, or raw when `unmask`. */
  value: string;
  /** Always the literal-less string the user actually typed. */
  rawValue: string;
}

export interface InputMaskProps
  extends Omit<
    InputProps,
    "onChange" | "value" | "defaultValue" | "type"
  > {
  /**
   * The pattern. `9` digit, `a` letter, `*` alphanumeric, any other
   * character a literal that is auto-filled and skipped; `?` marks
   * everything after it optional — `"(999) 999-9999? x99999"`.
   */
  mask: string;
  /**
   * The character unfilled slots wear while editing. A multi-character
   * value cycles: position *i* wears `slotChar[i]`, later positions reuse
   * `slotChar[0]`.
   * @default "_"
   */
  slotChar?: string;
  /**
   * Blur with the required part incomplete clears the field. `false` keeps
   * the half-typed value visible so the user can come back to it.
   * @default true
   */
  autoClear?: boolean;
  /**
   * The model value carries the raw entry (literals and placeholders
   * dropped) instead of the masked text.
   * @default false
   */
  unmask?: boolean;
  /**
   * Extra — or replacement — slot characters, as regex sources:
   * `{ h: "[0-9a-fA-F]" }` turns `h` into a hex digit, both cases. Keys may
   * also overwrite the defaults `9`, `a`, `*`; an undefined character is an
   * ordinary literal, so new slot letters cost nothing in masks that do not
   * use them. Unusable sources are ignored with a warning.
   */
  definitions?: Record<string, string>;
  /**
   * Match letters by case: `a` takes lowercase only and `A` — otherwise an
   * ordinary literal — becomes an uppercase-only slot. Licence keys and
   * serials use it to insist on the case they are printed in.
   * @default false
   */
  caseSensitive?: boolean;
  /**
   * Controlled model value — the masked text, or the raw string when
   * `unmask` is on. A re-laid-out echo of the last emitted value is not
   * fought over the caret.
   */
  value?: string;
  /** Uncontrolled seed, same acceptance rules as `value`. */
  defaultValue?: string;
  /** Fires whenever the model value changes. */
  onChange?: (event: InputMaskChangeEvent) => void;
  /**
   * PrimeVue's Mask `onChange`: both the model value and the raw entry,
   * whatever `unmask` says the model is.
   */
  onValueChange?: (detail: InputMaskValueDetail) => void;
  /** Fires when the last required slot receives its character. */
  onComplete?: (detail: InputMaskValueDetail) => void;
}

/**
 * A text field that constrains entry to a format — phone numbers, SSNs,
 * card and serial numbers — over the kit's normal `Input`, so it inherits
 * the size scale, tones, variants, glow and validation surfaces unchanged.
 *
 * The pattern language is PrimeVue's: `9` digit, `a` letter, `*`
 * alphanumeric, literals auto-filled and skipped, `?` marking the tail
 * optional. `definitions` extends the dictionary (a hex slot, say) and
 * `caseSensitive` makes the letter slots exact — `a` lowercase, `A`
 * uppercase. The algorithm lives in `common/utils/maskUtils` so every port
 * shares one definition of what a mask means.
 */
const InputMask = forwardRef<HTMLInputElement, InputMaskProps>(
  function InputMask(
    {
      mask,
      slotChar = "_",
      autoClear = true,
      unmask = false,
      definitions,
      caseSensitive = false,
      value,
      defaultValue,
      onChange,
      onValueChange,
      onComplete,
      onFocus,
      onBlur,
      onKeyDown,
      onKeyPress,
      onCompositionEnd,
      readOnly,
      disabled,
      ...rest
    },
    ref: ForwardedRef<HTMLInputElement>,
  ) {
    const definitionsKey = maskDefinitionsKey(definitions, caseSensitive);
    // The dictionary lives in a ref so a recreated object literal — fresh
    // identity, same content — never forces a recompile or a re-layout; the
    // key below is the only thing the memo consults.
    const optionsRef = useRef<MaskCompileOptions>({ definitions, caseSensitive });
    if (
      maskDefinitionsKey(optionsRef.current.definitions, optionsRef.current.caseSensitive) !==
      definitionsKey
    ) {
      optionsRef.current = { definitions, caseSensitive };
    }
    const compiled = useMemo(
      () => compileMask(mask, slotChar, optionsRef.current),
      [mask, slotChar, definitionsKey],
    );
    const maskKey = `${compiled.mask}\u0000${compiled.slotChar}\u0000${definitionsKey}`;

    const inputRef = useRef<HTMLInputElement | null>(null);
    const mergedRef = useCallback(
      (el: HTMLInputElement | null) => {
        inputRef.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) (ref as MutableRefObject<HTMLInputElement | null>).current = el;
      },
      [ref],
    );

    const bufferRef = useRef<string[]>(emptyBuffer(compiled));
    const focusRef = useRef(false);
    const focusTextRef = useRef("");
    const lastEmittedRef = useRef("");
    const modelRef = useRef("");
    const pendingCaretRef = useRef<[number, number] | null>(null);

    const isControlled = value !== undefined;

    // Seed once: the value (masked or raw — reval tells neither apart) laid
    // out over the pattern. Complete values show trimmed, partials padded
    // but never *cleared* — clearing is a blur decision, not a mount one.
    const [display, setDisplay] = useState<string>(() => {
      const seed = (isControlled ? value : defaultValue) ?? "";
      const r = revalMask(compiled, seed, { allowPartial: true });
      bufferRef.current = r.buffer;
      if (r.rawValue === "") {
        // Nothing typed — the field at rest is empty, never the placeholder
        // skeleton. The padded view is the *editing* view, written on the
        // first keystroke.
        return "";
      }
      const shown = r.incomplete
        ? r.buffer.join("")
        : r.buffer.slice(0, r.lastMatch + 1).join("");
      modelRef.current = unmask ? r.rawValue : shown;
      lastEmittedRef.current = modelRef.current;
      return shown;
      // Mount-only seed; later value/mask changes go through the effect.
    });

    // Apply caret moves after the DOM has the new string — selection ranges
    // clamp to the old value if set during the same commit.
    useLayoutEffect(() => {
      const pending = pendingCaretRef.current;
      if (pending && inputRef.current) {
        inputRef.current.setSelectionRange(pending[0], pending[1]);
        pendingCaretRef.current = null;
      }
    }, [display]);

    const setCaret = (begin: number, end: number = begin) => {
      pendingCaretRef.current = [begin, end];
    };
    const getCaret = (): { begin: number; end: number } => {
      const el = inputRef.current;
      if (!el) return { begin: 0, end: 0 };
      return { begin: el.selectionStart ?? 0, end: el.selectionEnd ?? 0 };
    };

    /** Push the whole padded buffer into the field (editing view). */
    const writeBuffer = () => setDisplay(bufferRef.current.join(""));

    /**
     * One place decides what the model says: unmask picks raw, otherwise
     * the masked display; the all-placeholders buffer speaks as `""`, never
     * `___-__-____`. Echo-deduped against the last emission so controlled
     * round-trips stay quiet.
     */
    const emit = (
      buffer: string[],
      shown: string,
      native?: SyntheticEvent,
    ) => {
      const rawValue = unmaskValue(buffer, compiled);
      const candidate = unmask ? rawValue : shown;
      const out =
        candidate === "" || candidate === compiled.defaultBuffer
          ? ""
          : candidate;
      if (lastEmittedRef.current === out) return;
      lastEmittedRef.current = out;
      modelRef.current = out;
      onChange?.({
        type: "change",
        target: { value: out },
        nativeEvent: native?.nativeEvent ?? null,
      });
      onValueChange?.({ value: out, rawValue });
    };

    const editable = !readOnly && !disabled;

    const handleFocus = (event: FocusEvent<HTMLInputElement>) => {
      focusRef.current = true;
      focusTextRef.current = event.target.value;
      const current = event.target.value;
      if (!current || current === compiled.defaultBuffer) {
        window.requestAnimationFrame(() => {
          if (document.activeElement === inputRef.current) setCaret(0, 0);
        });
      } else {
        const r = revalMask(compiled, current, { autoClear });
        bufferRef.current = r.buffer;
        setDisplay(
          r.incomplete ? r.buffer.join("") : r.buffer.slice(0, r.lastMatch + 1).join(""),
        );
        const hasOptional = compiled.partialPosition < compiled.len;
        const selectAll = hasOptional && !r.incomplete;
        window.setTimeout(() => {
          if (document.activeElement !== inputRef.current) return;
          if (selectAll) setCaret(0, compiled.len);
          else setCaret(r.caretPos);
        }, 10);
      }
      onFocus?.(event);
    };

    const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
      focusRef.current = false;
      const r = revalMask(compiled, event.target.value, { autoClear });
      bufferRef.current = r.buffer;
      // Commit view: cleared when incomplete under autoClear, trimmed to the
      // last filled slot otherwise — no trailing placeholders left showing.
      setDisplay(r.modelValue);
      emit(r.buffer, r.modelValue, event);
      onBlur?.(event);
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
      if (editable) {
        const key = event.key;
        if (key === "Backspace" || key === "Delete") {
          const { begin, end } = getCaret();
          let b = begin;
          let e = end;
          if (e - b === 0) {
            if (key !== "Delete") b = maskSeekPrev(compiled, b);
            else e = maskSeekNext(compiled, b - 1);
            if (key === "Delete") e = maskSeekNext(compiled, e);
          }
          // PrimeVue's `begin !== 0` guard: nothing left of the first slot,
          // nothing to delete — let the browser do its no-op.
          if (b >= 0 && e >= b) {
            const buffer = bufferRef.current;
            clearBufferRange(buffer, compiled, b, e);
            const caret = shiftBufferLeft(buffer, compiled, b, e - 1);
            writeBuffer();
            setCaret(caret);
            emit(buffer, buffer.join(""), event);
          }
          event.preventDefault();
        } else if (key === "Enter") {
          // PrimeVue parity: Enter commits by leaving the field; the blur
          // handler runs the commit re-lay-out.
          inputRef.current?.blur();
        } else if (key === "Escape") {
          const r = revalMask(compiled, focusTextRef.current, { autoClear });
          bufferRef.current = r.buffer;
          setDisplay(r.modelValue);
          setCaret(0, r.caretPos);
          emit(r.buffer, r.modelValue, event);
          event.preventDefault();
        }
      }
      onKeyDown?.(event);
    };

    const handleKeyPress = (event: KeyboardEvent<HTMLInputElement>) => {
      if (
        !editable ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.shiftKey ||
        event.key === "CapsLock" ||
        event.key === "Escape" ||
        event.key === "Tab"
      ) {
        onKeyPress?.(event);
        return;
      }
      const char = event.key;
      if (char.length === 1) {
        const { begin, end } = getCaret();
        const p = maskSeekNext(compiled, begin - 1);
        if (p < compiled.len && compiled.slots[p].test?.test(char)) {
          const buffer = bufferRef.current;
          if (end !== begin) {
            clearBufferRange(buffer, compiled, begin, end);
            shiftBufferLeft(buffer, compiled, begin, end - 1);
          }
          shiftBufferRight(buffer, compiled, p);
          buffer[p] = char;
          writeBuffer();
          setCaret(maskSeekNext(compiled, p));
          const rawValue = unmaskValue(buffer, compiled);
          const shown = buffer.join("");
          emit(buffer, shown, event);
          if (
            begin <= compiled.lastRequiredNonMaskPos &&
            isMaskComplete(buffer, compiled)
          ) {
            onComplete?.({ value: unmask ? rawValue : shown, rawValue });
          }
        }
      }
      // Everything except the navigation/shortcut keys above is consumed —
      // valid or not, so an invalid character never reaches the field.
      event.preventDefault();
      onKeyPress?.(event);
    };

    /**
     * The path the browser changes the value outside the key handlers:
     * paste, autofill, mobile keyboards and IME composition-end all land
     * here, and the raw text is re-laid-out through the same placement the
     * typed path uses.
     */
    const relayoutFrom = (raw: string, native?: SyntheticEvent) => {
      const r = revalMask(compiled, raw, { allowPartial: true });
      bufferRef.current = r.buffer;
      const shown = r.buffer.join("");
      setDisplay(shown);
      setCaret(r.caretPos);
      emit(r.buffer, shown, native);
    };

    const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
      if (!editable) return;
      if ((event.nativeEvent as InputEvent | undefined)?.isComposing) return;
      relayoutFrom(event.target.value, event);
      // The kit `onChange` contract is the model value, emitted above.
    };

    const handleCompositionEnd = (event: CompositionEvent<HTMLInputElement>) => {
      if (!editable) return;
      relayoutFrom((event.target as HTMLInputElement).value, event);
      onCompositionEnd?.(event);
    };

    // Re-lay-out when the pattern, the slot char, the unmask rule or the
    // controlled value move. An echo of what we just emitted is skipped so
    // typing does not fight the caret.
    const maskKeyRef = useRef(maskKey);
    useEffect(() => {
      const maskChanged = maskKeyRef.current !== maskKey;
      maskKeyRef.current = maskKey;
      if (isControlled) {
        if (!maskChanged && value === lastEmittedRef.current) return;
        relayoutFrom(value ?? "");
      } else if (maskChanged) {
        relayoutFrom(modelRef.current);
      }
    }, [value, maskKey, isControlled]);

    // unmask flips the model's currency — re-emit so the parent's copy
    // matches the new rule without waiting for the next keystroke.
    const unmaskRef = useRef(unmask);
    useEffect(() => {
      if (unmaskRef.current === unmask) return;
      unmaskRef.current = unmask;
      const rawValue = unmaskValue(bufferRef.current, compiled);
      const shown = bufferRef.current.join("");
      const candidate = unmask ? rawValue : shown;
      const out =
        candidate === "" || candidate === compiled.defaultBuffer ? "" : candidate;
      if (lastEmittedRef.current === out) return;
      lastEmittedRef.current = out;
      modelRef.current = out;
      onChange?.({ type: "change", target: { value: out }, nativeEvent: null });
      onValueChange?.({ value: out, rawValue });
    }, [unmask]);

    return (
      <Input
        {...rest}
        ref={mergedRef}
        type="text"
        value={display}
        readOnly={readOnly}
        disabled={disabled}
        onChange={handleInput}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        onKeyPress={handleKeyPress}
        onCompositionEnd={handleCompositionEnd}
        autoComplete={rest.autoComplete ?? "off"}
      />
    );
  },
);

InputMask.displayName = "InputMask";

export default InputMask;
