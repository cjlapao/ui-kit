import { useState } from "react";
import {
  DropdownButton,
  FilterBar,
  Toggle,
  type DropdownButtonOption,
  type FilterBarProps,
  type FilterBarValue,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type {
  PlaygroundPreviewProps,
  PlaygroundState,
} from "../../shared/playground/schema";
import { Kbd } from "../../shared/A11ySections";
import { filterBarCode, filterBarConfig } from "./filterBarPlayground";
import { stageCaption } from "./filterBarStage";
import {
  COMMIT_REPORT,
  STAGE_CLASS,
  DEVICES,
  RING_OPTIONS,
  RING_VALUE,
  SEARCH_PLACEHOLDER,
  TRAILING_LABEL,
  autoSearchOf,
  chipVariantOf,
  colorOf,
  commitReadout,
  debounceOf,
  filtersFor,
  filtersOverflowOf,
  fullWidthOf,
  hueOf,
  formatOf,
  isControlled,
  isDisabled,
  isLoading,
  itemLabelOf,
  loaderProgressOf,
  loaderTypeOf,
  loadingMessageOf,
  paddingOf,
  resetKeyOf,
  resultsFor,
  searchTextOf,
  seededValueOf,
  showClearAllOf,
  showEmptyStateOf,
  showFilterLabelOf,
  showLeadingOf,
  showMenuCountsOf,
  showResultCountOf,
  showSearchOf,
  showTrailingOf,
  sizeOf,
  springOf,
  toneOf,
  transparencyOf,
  variantOf,
  vibrancyOf,
  glassOpacityOf,
  cornerOf,
  buttonVariantOf,
  buttonDashedOf,
} from "./filterBarFixture";

/* -------------------------------------------------------------------------- *
 * The live stage.
 *
 * The bar filters nothing on its own: the page owns the query, the applied
 * value it mirrors out of `onChange`, and the counts the summary reads. So this
 * file is the small app a reader would write, and the Code view prints the same
 * lines back at them.
 * -------------------------------------------------------------------------- */

type BarProps = FilterBarProps;

const asVariant = (value: string): BarProps["variant"] => value as BarProps["variant"];
const asTone = (value: string | undefined): BarProps["tone"] => value as BarProps["tone"];
const asCorner = (value: string): BarProps["corner"] => value as BarProps["corner"];
const asButtonVariant = (value: string): BarProps["buttonVariant"] =>
  value as BarProps["buttonVariant"];
const asFormat = (value: string): BarProps["format"] => value as BarProps["format"];

/** The treatment props, gathered where the casts can live once. */
const treatmentOf = (state: PlaygroundState): Partial<BarProps> => ({
  // The view first: everything below is a rung's default that the reader may
  // still pin over it, which is exactly why `size` and `showResultCount` are
  // read as *maybe undefined* rather than as a value.
  format: asFormat(formatOf(state)),
  size: sizeOf(state),
  color: colorOf(state),
  variant: asVariant(variantOf(state)),
  tone: asTone(toneOf(state)),
  corner: asCorner(cornerOf(state)),
  padding: paddingOf(state),
  transparency: transparencyOf(state) as BarProps["transparency"],
  glassOpacity: glassOpacityOf(state) as BarProps["glassOpacity"],
  vibrancy: vibrancyOf(state) as BarProps["vibrancy"],
  spring: springOf(state) as BarProps["spring"],
  buttonVariant: asButtonVariant(buttonVariantOf(state)),
  secondaryButtonVariant: asButtonVariant(
    typeof state.secondaryButtonVariant === "string" ? state.secondaryButtonVariant : "ghost",
  ),
  applyButtonVariant: asButtonVariant(
    typeof state.applyButtonVariant === "string" ? state.applyButtonVariant : "solid",
  ),
  searchButtonVariant: asButtonVariant(
    typeof state.searchButtonVariant === "string" ? state.searchButtonVariant : "icon",
  ),
  buttonTone: hueOf(state, "buttonTone"),
  buttonWeight: (typeof state.buttonWeight === "string"
    ? state.buttonWeight
    : "normal") as BarProps["buttonWeight"],
  buttonDashed: buttonDashedOf(state),
  chipVariant: chipVariantOf(state),
  chipTone: hueOf(state, "chipTone"),
  showSearch: showSearchOf(state),
  showFilterLabel: showFilterLabelOf(state),
  showEmptyState: showEmptyStateOf(state),
  showClearAll: showClearAllOf(state),
  showResultCount: showResultCountOf(state),
  showMenuCounts: showMenuCountsOf(state),
  // The one prop here that changes where the chips live rather than what they
  // say: `scroll` holds the strip to a row, `wrap` lets it grow a second one.
  filtersOverflow: filtersOverflowOf(state),
  // ...and how much of the container it lives in: `fit` leaves the bar to grow
  // itself from the width of what it holds.
  fullWidth: fullWidthOf(state),
  loading: isLoading(state),
  loaderType: loaderTypeOf(state),
  loaderProgress: loaderProgressOf(state),
  loadingMessage: loadingMessageOf(state),
  disabled: isDisabled(state),
});

const Specimen: React.FC<{ state: PlaygroundState }> = ({ state }) => {
  const seed = seededValueOf(state);
  const [query, setQuery] = useState(searchTextOf(state));
  const [applied, setApplied] = useState<FilterBarValue | null>(seed);
  const [ring, setRing] = useState(RING_VALUE);
  const [dense, setDense] = useState(false);

  const current = applied ?? {};
  const results = resultsFor(state, query, current);
  const text = searchTextOf(state);
  const debounce = debounceOf(state);

  const searchProps = {
    onSearch: setQuery,
    placeholder: SEARCH_PLACEHOLDER,
    ...(text === "" ? {} : { initialValue: text }),
    ...(debounce === 400 ? {} : { debounceMs: debounce }),
    ...(autoSearchOf(state) ? {} : { autoSearch: false }),
    ...(state.searchBusy === true ? { loading: true } : {}),
  };

  return (
    <>
      <FilterBar
        searchProps={searchProps}
        filters={filtersFor(state)}
        {...(isControlled(state) ? { value: seed } : { defaultValue: seed })}
        onChange={setApplied}
        filteredCount={results.length}
        totalCount={DEVICES.length}
        itemLabel={itemLabelOf(state)}
        leading={
          showLeadingOf(state) ? (
            <DropdownButton
              size={sizeOf(state)}
              variant="outline"
              label={`Ring: ${ring}`}
              options={RING_OPTIONS as DropdownButtonOption[]}
              onOptionSelect={(option) => setRing(option.value)}
            />
          ) : undefined
        }
        trailing={
          showTrailingOf(state) ? (
            <Toggle
              size={sizeOf(state)}
              label={TRAILING_LABEL}
              checked={dense}
              onChange={(event) => setDense(event.target.checked)}
            />
          ) : undefined
        }
        {...treatmentOf(state)}
      />
      <ul className="mt-3 w-full divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-700 dark:border-neutral-700">
        {results.map((device) => (
          <li
            key={device.name}
            className={`flex flex-wrap items-center justify-between gap-2 ${dense ? "p-2" : "p-4"}`}
          >
            <div>
              <strong className="text-sm">{device.name}</strong>
              <p className="text-xs text-neutral-500">
                {device.user} · {device.enrollment}
              </p>
            </div>
            <span className="text-xs text-neutral-500">{device.status}</span>
          </li>
        ))}
        {results.length === 0 && (
          <li className="p-6 text-center text-sm text-neutral-500">No matching devices</li>
        )}
      </ul>
      <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
        <span className="font-medium">Last commit the bar handed over: </span>
        <span data-report={COMMIT_REPORT}>{commitReadout(applied)}</span>
      </p>
    </>
  );
};

const Stage: React.FC<PlaygroundPreviewProps> = ({ state }) => (
  <div className={`${STAGE_CLASS} w-full max-w-3xl`}>
    <Specimen key={resetKeyOf(state)} state={state} />
    <p data-stage-caption className="mt-4 text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">
      {stageCaption(state)}
    </p>
  </div>
);

export function FilterBarPlayground() {
  const playground = usePlayground(filterBarConfig);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={filterBarCode}
      filename="FilterBar.tsx"
      hint={
        <p>
          Open <Kbd>Add filter</Kbd>, drill into a category, then <Kbd>Done</Kbd> —{" "}
          <Kbd>Escape</Kbd> cancels and puts focus back on the trigger, and{" "}
          <Kbd>Tab</Kbd> reaches Clear all and Done.
        </p>
      }
    />
  );
}

export default FilterBarPlayground;
