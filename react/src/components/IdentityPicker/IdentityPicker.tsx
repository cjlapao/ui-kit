import { getSurfaceAccentColor } from "../../theme/Theme";
import React, { useState } from "react";
import classNames from "classnames";
import Panel, { type PanelProps } from "../Panel";
import MultiToggle, { type MultiToggleVariant } from "../MultiToggle";
import SearchBar from "../SearchBar";
import Input from "../Input";
import Select from "../Select";
import Button from "../Button";
import FileUpload, { type FileRejection } from "../FileUpload";
import { ImagePreview } from "../FileUpload/ImagePreview";
import { getSideMenuItemTokens, getSurfaceCornerClass, getSurfaceTriggerTokens, THIN_SCROLLBAR, type ControlSize, type TrueColor } from "../../theme/Theme";
import { compactIdentitySpacing, identitySizeTokens } from "./sizeTokens";
import { IDENTITY_EMOJIS, type IdentityEmoji } from "./emojis";

export type IdentityValue =
  | { type: "emoji"; emoji: string }
  | { type: "image"; file: File; src?: string }
  | { type: "image"; src: string; file?: never }
  | { type: "monogram"; text: string }
  | null;
/** One of the identity kinds `IdentityPicker` can offer. */
export type IdentityMode = "emoji" | "image" | "monogram";
const ALL_IDENTITY_MODES: IdentityMode[] = ["emoji", "image", "monogram"];
// Verb phrases, joined into the default subtitle so it only advertises offered modes.
const MODE_PHRASES: Record<IdentityMode, string> = {
  emoji: "choose an emoji", image: "upload an image", monogram: "use monogram initials",
};
function describeModes(modes: IdentityMode[]) {
  if (!modes.length) return "";
  const phrases = modes.map(mode => MODE_PHRASES[mode]);
  const sentence = phrases.length === 1 ? phrases[0]
    : phrases.length === 2 ? `${phrases[0]} or ${phrases[1]}`
    : `${phrases.slice(0, -1).join(", ")}, or ${phrases[phrases.length - 1]}`;
  return `${sentence[0].toLocaleUpperCase()}${sentence.slice(1)}.`;
}
export interface IdentityPickerLabels {
  title: string; description: string; reset: string; emoji: string; upload: string; monogram: string;
  search: string; recommended: string; all: string; empty: string; initials: string; automatic: string; preview: string; categories: string;
}
// The default subtitle is composed from the offered modes, so `description` is filled in below.
const defaults: Omit<IdentityPickerLabels, "description"> = {
  title: "Project identity",
  reset: "Reset", emoji: "Emoji picker", upload: "Upload image", monogram: "Monogram",
  search: "Search emoji (e.g. rocket, fire, code)", recommended: "Recommended", all: "All",
  categories: "Emoji categories", empty: "No emoji match your search.", initials: "Initials", automatic: "Use automatic initials", preview: "Identity preview",
};
export interface IdentityPickerProps extends Pick<PanelProps, "variant" | "tone" | "padding" | "corner" | "glassOpacity" | "transparency" | "vibrancy" | "specularMode" | "raisedSurface"> {
  value?: IdentityValue;
  defaultValue?: IdentityValue;
  onChange?: (value: IdentityValue) => void;
  onReject?: (rejections: FileRejection[]) => void;
  /** Source name for automatic initials. */
  name?: string;
  emojis?: IdentityEmoji[];
  /** Font-based emoji/initial rendering; fonts are supplied by the app/platform. */
  fontFamily?: string;
  /** Scales preview, emoji glyphs/tiles, typography, spacing and all controls. */
  size?: ControlSize;
  /**
   * Scales the header preview — the identity avatar holding the emoji, image or
   * monogram — independently of `size`, so a compact `sm` card can wear an `lg`
   * avatar. Box and glyph grow as one step on the same ladder. The emoji tiles,
   * the segmented selector, the fields, the typography and the spacing are the card's furniture
   * and keep following `size`.
   * @default the component `size`
   */
  iconSize?: ControlSize;
  /**
   * Let an image identity sit bare in the header: while the selected value is an image,
   * the preview sheds its `tone` fill and its neutral border. An emoji or monogram keeps
   * both — the tint is what seats a glyph against the card behind it, while an image
   * brings its own edges and its own transparent margins. The corner class and the
   * clipping stay either way, so a square logo still follows `corner`.
   * @default false
   */
  bareImagePreview?: boolean;
  /** Space-saving arrangement. Set false for category chips and stacked fields. @default true */
  compact?: boolean;
  /**
   * The hue the *fields inside the card* wear on their fill — the emoji search, the
   * category select, the initials input — when that should disagree with `tone`. It is
   * not the card's fill: that is `variant`, `tone` and `raisedSurface`, and on everything
   * Panel-shaped `backgroundColor` means the card, so this component needs the two words
   * to mean different things. All three fields take one value because a card whose search
   * box is rose and whose category box is white reads as one control in two states, not
   * as two decisions. Focus border, ring and `ghost`'s hover rim follow `tone` too —
   * or `inputTone`, once the fields are given an accent of their own. The emoji tiles,
   * the category chips and the segmented selector are the card's furniture and always
   * follow `tone`.
   * @default "none" — whatever the variant paints today
   */
  inputFillTone?: TrueColor;
  /**
   * The accent the *fields inside the card* answer for their states — focus border, focus
   * ring, caret, `ghost`'s hover rim — when that should disagree with the card's accent.
   * The two props come apart together: `tone="neutral"` with `inputFillTone="neutral"` and
   * `inputTone="blue"` is a neutral card holding white fields that still focus blue, which
   * is the combination the split exists for. Omit it and the fields follow the card's
   * accent, exactly as they always did. The emoji tiles, the category chips, the segmented
   * selector segments and the preview are the card's furniture: they answer `tone` and never this.
   * @default "auto" — the card's accent
   */
  inputTone?: TrueColor;
  /**
   * The segmented mode selector's track surface, from the Panel family. The
   * track is a surface, so at the card's accent the bar reads as a slice of
   * the card rather than as furniture dropped on it. Only the selector's
   * track is meant here — the fields are `inputFillTone`'s, and the card
   * itself is `variant`.
   * @default "subtle"
   */
  trackVariant?: MultiToggleVariant;
  /**
   * The accent the segmented selector answers — track fill and hover, the
   * sliding indicator, the active label ink and the focus ring — when that
   * should disagree with the card's accent. Omit it and the selector follows
   * the card's `tone`, like the tiles and the chips. The fields inside stay
   * `inputTone`'s, and never come here.
   * @default the card's accent
   */
  trackTone?: TrueColor;
  /**
   * Paints the selector's track at all. `false` drops the surface entirely —
   * no fill, border, shadow or blur — so the segments float on the card, like
   * a filter row on a page header. The geometry and the sliding indicator are
   * untouched.
   * @default true
   */
  trackBackground?: boolean;
  /**
   * Identity kinds to offer, in the order to show them. Unknown names and duplicates are
   * dropped; omit for all three. With one mode the segmented selector disappears and that panel
   * renders on its own, and with none only the preview and reset remain.
   * @default ["emoji", "image", "monogram"]
   */
  modes?: IdentityMode[];
  disabled?: boolean;
  loading?: boolean;
  error?: React.ReactNode;
  maxImageSize?: number;
  labels?: Partial<IdentityPickerLabels>;
  uploadLabels?: React.ComponentProps<typeof FileUpload>["labels"];
  className?: string;
}
function initials(name: string) {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(word => Array.from(word)[0]).join("").toLocaleUpperCase() || "?";
}

/** Wherever the kit renders an IdentityPicker-chosen emoji, it renders it with this stack. */
export const IDENTITY_EMOJI_FONT_FAMILY = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

export function IdentityPicker({ value, defaultValue = null, onChange, onReject, name = "", emojis = IDENTITY_EMOJIS,
  fontFamily = IDENTITY_EMOJI_FONT_FAMILY, size = "md", iconSize, compact = true, disabled = false, loading = false, error,
  maxImageSize = 5 * 1024 * 1024, modes, labels: overrides, uploadLabels, className, inputFillTone, inputTone,
  trackVariant = "subtle", trackTone, trackBackground = true, bareImagePreview = false, ...surface }: IdentityPickerProps) {
  const density = identitySizeTokens[size];
  const spacing = compact ? compactIdentitySpacing[size] : density;
  const monogramLayout = compact
    ? classNames("flex flex-wrap items-end gap-2", spacing.panel.split(" ").filter(token => !token.startsWith("space-y-")))
    : spacing.panel;
  // Match SearchBar's line box and override base-select's intrinsic minimum.
  // This keeps both controls vertically aligned in the compact toolbar.
  const categoryLineHeight = size === "xs" || size === "sm" ? "1rem" : size === "md" ? "1.25rem" : "1.5rem";
  const [internal, setInternal] = useState<IdentityValue>(defaultValue);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("recommended");
  const selected = value === undefined ? internal : value;
  const labels = { ...defaults, ...overrides };
  const locked = disabled || loading;
  const tone = getSurfaceAccentColor(surface.tone ?? "none");
  // The fields may answer a different accent from the card they sit in. The card's
  // furniture — tiles, chips, selector segments, preview — is `tone`'s and never comes here.
  const fieldTone = inputTone ?? tone;
  const tokens = getSideMenuItemTokens(tone);
  const automatic = initials(name);
  const change = (next: IdentityValue) => { if (locked) return; if (value === undefined) setInternal(next); onChange?.(next); };
  const categories = Array.from(new Set(emojis.map(emoji => emoji.category)));
  const hasRecommended = emojis.some(item => item.recommended);
  const filtered = emojis.filter(emoji => {
    // Searching covers the entire catalogue, rather than silently hiding matches in other categories.
    if (query.trim()) return [emoji.label, emoji.emoji, ...(emoji.keywords ?? [])].some(value => value.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
    return category === "all" || (category === "recommended" ? (!hasRecommended || emoji.recommended) : emoji.category === category);
  });
  // The avatar answers `iconSize`, not `size`: the preview token bundles box and glyph, so the
  // avatar grows as one step on the same ladder while the card's furniture stays on `size`.
  // The chrome seats a glyph against the card; an image brings its own edges, so the wash
  // behind it and the ring around it both go — a hairline around a bare photo is half a
  // decision. The shape (corner, clipping) stays the component's either way. The gate
  // reads the value's kind, not the active tab, so a persisted `src` is bare before
  // anyone opens the Upload tab and an emoji never goes bare.
  const bareImage = bareImagePreview && selected?.type === "image";
  const previewClass = classNames("flex shrink-0 items-center justify-center overflow-hidden", !bareImage && "border border-neutral-200 dark:border-neutral-600", identitySizeTokens[iconSize ?? size].preview, getSurfaceCornerClass(surface.corner ?? "rounded-md"), !bareImage && tokens.bg);
  const preview = selected?.type === "image" ? <ImagePreview file={selected.file} src={selected.src} alt={labels.preview} className="h-full w-full object-contain" />
    : <span style={{ fontFamily }} aria-hidden="true">{selected?.type === "emoji" ? selected.emoji : selected?.type === "monogram" ? selected.text : automatic}</span>;
  // One entry per identity kind; `modes` decides which of these the app offers.
  // The selector's segments wear the same copy the panels are named by.
  const selectorLabels: Record<IdentityMode, string> = { emoji: labels.emoji, image: labels.upload, monogram: labels.monogram };
  const panels: Record<IdentityMode, React.ReactNode> = {
    emoji: <div className={spacing.panel}>
      {compact ? <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1"><SearchBar onSearch={setQuery} debounceMs={0} placeholder={labels.search} color={fieldTone} size={size} variant="flat" fillTone={inputFillTone} disabled={locked} /></div>
        <div className="w-36 max-w-[45%] shrink-0"><Select aria-label={labels.categories} style={{ lineHeight: categoryLineHeight, height: categoryLineHeight, minHeight: 0, alignItems: "center" }} value={category} onChange={event => setCategory(event.target.value)} size={size} tone={fieldTone} variant="flat" fillTone={inputFillTone} disabled={locked}>
          <option value="recommended">{labels.recommended}</option><option value="all">{labels.all}</option>
          {categories.map(label => <option key={label} value={label}>{label}</option>)}
        </Select></div>
      </div> : <>
        <SearchBar onSearch={setQuery} debounceMs={0} placeholder={labels.search} color={fieldTone} size={size} variant="flat" fillTone={inputFillTone} disabled={locked} />
        <div className="flex flex-wrap gap-1" aria-label={labels.categories}>
          {[{ id: "recommended", label: labels.recommended }, { id: "all", label: labels.all }, ...categories.map(label => ({ id: label, label }))].map(categoryOption => <Button key={categoryOption.id} size={density.action} variant={category === categoryOption.id ? "soft" : "ghost"} color={tone} aria-pressed={category === categoryOption.id} disabled={locked} onClick={() => setCategory(categoryOption.id)}>{categoryOption.label}</Button>)}
        </div>
      </>}
      <div className={classNames("grid grid-cols-4 gap-1 overflow-y-auto p-1 sm:grid-cols-8", spacing.gridHeight, THIN_SCROLLBAR)} aria-label={labels.emoji}>
        {filtered.map(emoji => <button key={emoji.emoji} type="button" title={emoji.label} aria-label={emoji.label} aria-pressed={selected?.type === "emoji" && selected.emoji === emoji.emoji} disabled={locked}
          className={classNames("flex min-w-0 items-center justify-center transition-colors disabled:cursor-not-allowed disabled:opacity-40", density.tile, getSurfaceCornerClass(surface.corner ?? "rounded-sm"), getSurfaceTriggerTokens(tone).focusRing,
            selected?.type === "emoji" && selected.emoji === emoji.emoji ? [tokens.bg, tokens.text, "ring-1 ring-inset ring-current"] : tokens.hoverBg)} style={{ fontFamily }}
          onClick={() => change({ type: "emoji", emoji: emoji.emoji })}
          onKeyDown={event => {
            const keys = ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"];
            if (!keys.includes(event.key)) return;
            event.preventDefault();
            const buttons = Array.from(event.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>("button"));
            const index = buttons.indexOf(event.currentTarget);
            const columns = getComputedStyle(event.currentTarget.parentElement!).gridTemplateColumns.split(" ").filter(Boolean).length || 4;
            const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : event.key === "ArrowDown" ? columns : -columns;
            const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : Math.max(0, Math.min(buttons.length - 1, index + delta));
            buttons[next]?.focus();
          }}>{emoji.emoji}</button>)}
      </div>
      {!filtered.length && <p role="status" className="py-4 text-center text-sm text-neutral-500">{labels.empty}</p>}
    </div>,
    image: <div className={spacing.panel}><FileUpload embedded compact={compact}
      variant={surface.variant} tone={surface.tone ?? "none"} corner={surface.corner} padding="none" size={size} accept="image/png,image/svg+xml" maxSize={maxImageSize}
      disabled={disabled} loading={loading} labels={{ title: "Drop an image here", description: "SVG or PNG · drag and drop, or browse your device", ...uploadLabels }}
      value={selected?.type === "image" && selected.file ? [selected.file] : []} onReject={onReject}
      onChange={files => change(files[0] ? { type: "image", file: files[0] } : null)} /></div>,
    monogram: <div className={monogramLayout}>
      <label className={classNames("block", density.description, compact && "min-w-0 flex-1")}><span className="mb-2 block">{labels.initials}</span><Input aria-label={labels.initials} size={size} tone={fieldTone} fillTone={inputFillTone} disabled={locked}
        value={selected?.type === "monogram" ? selected.text : automatic} maxLength={4} onChange={event => change({ type: "monogram", text: event.target.value.toLocaleUpperCase() })} /></label>
      <Button size={size} variant="soft" color={tone} disabled={locked} onClick={() => change({ type: "monogram", text: automatic })}>{labels.automatic}</Button>
    </div>,
  };

  // An allowlist: only the modes the app supports survive, in the order it asked for.
  const allowed = Array.from(new Set((modes ?? ALL_IDENTITY_MODES).filter(mode => mode in panels)));
  // Composed from the offered modes unless the app supplies its own copy.
  const description = overrides?.description ?? describeModes(allowed);
  // The selector opens on the mode matching the identity's kind and falls back to the
  // first offered one, uncontrolled: a value arriving later for another kind is drawn
  // in the header, it does not move the segments. A kind the app does not offer never
  // owns the selector.
  const [mode, setMode] = useState<IdentityMode>(() => {
    const wanted: IdentityMode = selected?.type === "image" ? "image" : selected?.type === "monogram" ? "monogram" : "emoji";
    return allowed.includes(wanted) ? wanted : allowed[0] ?? "emoji";
  });
  return <Panel {...surface} variant={surface.variant ?? "outlined"} tone={surface.tone ?? "none"} padding={surface.padding ?? (compact ? "xs" : "sm")} className={className} aria-busy={loading || undefined}>
    <div className={classNames("flex items-start", density.headerGap)}>
      <div className={previewClass} role={selected?.type === "image" ? undefined : "img"} aria-label={selected?.type === "image" ? undefined : `${labels.preview}: ${selected?.type === "emoji" ? selected.emoji : selected?.type === "monogram" ? selected.text : automatic}`}>{preview}</div>
      <div className="min-w-0 flex-1"><h3 className={classNames("font-semibold", density.title)}>{labels.title}</h3>{description && <p className={classNames("mt-1 text-neutral-500 dark:text-neutral-400", density.description)}>{description}</p>}</div>
      <Button size={density.action} variant="ghost" color="neutral" disabled={locked} onClick={() => change(null)}>{labels.reset}</Button>
    </div>
    {allowed.length > 1 && <div className={spacing.section}>
      <MultiToggle
        options={allowed.map(segment => ({ value: segment, label: selectorLabels[segment] }))}
        value={mode}
        onChange={next => setMode(next as IdentityMode)}
        size={size}
        fullWidth
        disabled={locked}
        rounded="xl"
        variant={trackVariant}
        tone={trackTone ?? tone}
        background={trackBackground}
      />
    </div>}
    {/* Every offered panel stays mounted; the inactive ones are hidden, exactly as
        Tabs kept them — controls leave the document only when their mode leaves
        `modes`. The orphan tabpanel role is gone: a tabpanel without a tablist
        parent is the ARIA rule axe flags, and the radios own the state now. */}
    {allowed.map(panelMode => <div key={panelMode} className={spacing.section}
      hidden={allowed.length > 1 && panelMode !== mode}
      aria-hidden={allowed.length > 1 && panelMode !== mode || undefined}>{panels[panelMode]}</div>)}
    {error && <div role="alert" className="mt-3 text-sm text-rose-700 dark:text-rose-300">{error}</div>}
  </Panel>;
}
export default IdentityPicker;
