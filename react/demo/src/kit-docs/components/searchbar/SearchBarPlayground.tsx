import { useState } from "react";
import {
  Panel,
  SearchBar,
  type GlassOpacity,
  type GlassVibrancy,
  type GlowIntensity,
  type InputVariant,
  type PanelSpecularMode,
  type SearchBarProps,
  type TrueColor,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundState } from "../../shared/playground/schema";
import { Kbd } from "../../shared/A11ySections";
import { searchBarCode, searchBarConfig } from "./searchBarPlayground";
import { stageCaption } from "./searchBarStage";
import {
  FIRED_REPORT,
  MESSAGES,
  STAGE_CLASS,
  autoSearchOf,
  colorOf,
  debounceOf,
  fillToneOf,
  firedReadout,
  glassOpacityOf,
  glowIntensityOf,
  gradientFromOf,
  gradientToOf,
  initialQueryOf,
  isDisabled,
  isGradient,
  isLoading,
  leadingIconOf,
  linesOf,
  onGlassPanel,
  panelOf,
  PANEL_CLASS,
  placeholderOf,
  resetKeyOf,
  resultsFor,
  shouldClearOf,
  sizeOf,
  specularOf,
  variantOf,
  vibrancyOf,
} from "./searchBarFixture";

/* -------------------------------------------------------------------------- *
 * The live stage.
 *
 * The bar reports a query; the page decides what a query means. So the list
 * under the strip answers `fired` — what the bar handed to `onSearch` — and not
 * the text the field is holding. That gap is the component, and a preview that
 * read the field would hide it.
 * -------------------------------------------------------------------------- */

const asVariant = (value: string): InputVariant => value as InputVariant;
const asSize = (value: string): SearchBarProps["size"] => value as SearchBarProps["size"];
const asGlow = (value: string): GlowIntensity => value as GlowIntensity;
const asSpecular = (value: string): PanelSpecularMode => value as PanelSpecularMode;
const asVibrancy = (value: string): GlassVibrancy => value as GlassVibrancy;
const asOpacity = (value: string): GlassOpacity => value as GlassOpacity;
const asHue = (value: string | undefined): TrueColor | undefined =>
  value === undefined ? undefined : (value as TrueColor);

const Specimen = ({ state }: { state: PlaygroundState }) => {
  // What the bar has reported. Nothing here reads the field, so the list cannot
  // move before the bar says it may.
  const [fired, setFired] = useState<string | null>(null);
  // Every call, counted. The bar reports the empty query twice when the last
  // character is deleted, and a reader can only believe that if they can see it.
  const [calls, setCalls] = useState(0);
  const results = resultsFor(fired);
  const panel = panelOf(state) !== "plain";
  const glass = onGlassPanel(state);

  const bar = (
    <SearchBar
      placeholder={placeholderOf(state) || undefined}
      debounceMs={debounceOf(state)}
      autoSearch={autoSearchOf(state)}
      shouldClear={shouldClearOf(state)}
      initialValue={initialQueryOf(state) || undefined}
      leadingIcon={leadingIconOf(state)}
      variant={asVariant(variantOf(state))}
      size={asSize(sizeOf(state))}
      color={asHue(colorOf(state))}
      fillTone={asHue(fillToneOf(state))}
      lines={linesOf(state)}
      glowIntensity={isGradient(state) ? asGlow(glowIntensityOf(state)) : undefined}
      gradientFrom={gradientFromOf(state)}
      gradientTo={gradientToOf(state)}
      loading={isLoading(state)}
      disabled={isDisabled(state)}
      onSearch={(query) => {
        setCalls((count) => count + 1);
        setFired(query);
      }}
      onClear={() => setFired("")}
    />
  );

  const list = (
    <ul
      className="mt-4 w-full divide-y divide-neutral-200 text-sm dark:divide-neutral-800"
      data-rows
    >
      {results.map((message) => (
        <li key={message.subject} data-row className="flex items-baseline justify-between gap-4 py-2">
          <span className="font-medium">{message.subject}</span>
          <span className="text-neutral-400 dark:text-neutral-500">{message.from}</span>
        </li>
      ))}
      {results.length === 0 && (
        <li className="py-2 text-neutral-400 dark:text-neutral-500">
          Nothing matches the query
        </li>
      )}
    </ul>
  );

  return (
    <div className="flex w-full flex-col">
      {panel ? (
        <Panel
          className={PANEL_CLASS}
          variant={glass ? "liquid-glass" : "outlined"}
          tone={glass ? "slate" : "neutral"}
          corner="rounded-md"
          padding="sm"
          specularMode={glass ? asSpecular(specularOf(state)) : "none"}
          vibrancy={asVibrancy(vibrancyOf(state))}
          glassOpacity={glass ? asOpacity(glassOpacityOf(state)) : undefined}
        >
          {bar}
          {list}
        </Panel>
      ) : (
        <>
          {bar}
          {list}
        </>
      )}
      <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
        Last query the bar fired:{" "}
        <span
          data-report={FIRED_REPORT}
          className="font-medium text-neutral-700 dark:text-neutral-200"
        >
          {firedReadout(fired)}
        </span>
        {" · "}
        <span data-fire-count>
          {calls} {calls === 1 ? "call" : "calls"} to onSearch
        </span>
        {" · "}
        <span data-row-count>
          {results.length} of {MESSAGES.length} messages
        </span>
      </p>
    </div>
  );
};

const Stage = ({ state }: { state: PlaygroundState }) => (
  <div className={`${STAGE_CLASS} w-full max-w-xl`}>
    <Specimen key={resetKeyOf(state)} state={state} />
    <p
      data-stage-caption
      className="mt-4 text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
    >
      {stageCaption(state)}
    </p>
  </div>
);

export function SearchBarPlayground() {
  const playground = usePlayground(searchBarConfig);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={searchBarCode}
      filename="SearchBar.tsx"
      hint={
        <p>
          Type a word and the list waits: the query goes out after the wait you
          set, and <Kbd>Enter</Kbd> takes it now. <Kbd>Escape</Kbd> empties the
          field and calls <Kbd>onClear</Kbd>.
        </p>
      }
    />
  );
}

export default SearchBarPlayground;
