import { useState } from "react";
import classNames from "classnames";
import {
  Button,
  Combobox,
  FieldRow,
  FormField,
  Input,
  Picker,
  Select,
} from "@cjlapao/ui-kit";
import type { FormFieldWidth } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundState } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import { fieldRowCode, fieldRowConfig } from "./fieldRowPlayground";
import { fieldRowCaption } from "./fieldRowStage";
import {
  ACTION_CLASS,
  BANDS_REPORT,
  BUTTON_LABEL,
  CELLS_REPORT,
  COMBO_PLACEHOLDER,
  FIELD_CLASS,
  FILL_REPORT,
  FIRST_WIDTH,
  INPUT_PLACEHOLDER,
  KINDS,
  PLAIN_CLASS,
  REGION_ID,
  ROW_CLASS,
  SECOND_WIDTH,
  SELECT_PLACEHOLDER,
  STAGE_CLASS,
  THIRD_WIDTH,
  WRAP_CLASS,
  bandsReadout,
  cellsReadout,
  descriptionOf,
  fieldCountOf,
  fieldSizeOf,
  fillReadout,
  gapOf,
  hasButtonOf,
  helpTextOf,
  hintOf,
  inRowOf,
  isRequiredOf,
  itemsOf,
  labelOneOf,
  labelThreeOf,
  labelTwoOf,
  rowClassNameOf,
  secondKindOf,
  widthOf,
  wrapsFieldOf,
} from "./fieldRowFixture";

/* -------------------------------------------------------------------------- *
 * The stage.
 *
 * Two fields and a button, written the way the toolbar that motivated the
 * component is written. The page adds only class hooks: nothing here styles the
 * row, and nothing here fixes an alignment the kit does not perform.
 * -------------------------------------------------------------------------- */

const Specimen = ({ state }: { state: PlaygroundState }) => {
  const [region, setRegion] = useState(REGION_ID);
  const [kind, setKind] = useState("");
  const items = itemsOf(state);
  const size = fieldSizeOf(state);
  const width = widthOf(state) as FormFieldWidth;
  const second = secondKindOf(state);

  const secondControl =
    second === "input" ? (
      <Input placeholder={INPUT_PLACEHOLDER} variant="ghost" tone="neutral" />
    ) : second === "select" ? (
      <Select
        value={kind}
        onChange={(event) => setKind(event.target.value)}
        placeholder={SELECT_PLACEHOLDER}
        variant="ghost"
        tone="neutral"
      >
        {KINDS.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </Select>
    ) : (
      <Combobox
        options={KINDS}
        value={kind}
        onChange={setKind}
        placeholder={COMBO_PLACEHOLDER}
        variant="ghost"
        tone="neutral"
      />
    );

  const first = (
    <FormField
      key="region"
      label={labelOneOf(state)}
      description={descriptionOf(state)}
      hint={hintOf(state)}
      size={size}
      width={width}
      required={isRequiredOf(state)}
      className={classNames(FIELD_CLASS, FIRST_WIDTH)}
    >
      <Picker
        items={items}
        selectedId={region}
        onSelect={(item) => setRegion(item.id)}
        variant="ghost"
        tone="neutral"
      />
    </FormField>
  );

  const secondField = (
    <FormField
      key="kind"
      label={labelTwoOf(state)}
      className={classNames(FIELD_CLASS, SECOND_WIDTH)}
    >
      {secondControl}
    </FormField>
  );

  const children: React.ReactNode[] = [first];
  children.push(
    wrapsFieldOf(state) ? (
      <div key="kind" className={classNames(WRAP_CLASS, SECOND_WIDTH)}>
        {secondField}
      </div>
    ) : (
      secondField
    ),
  );
  if (fieldCountOf(state) === 3) {
    children.push(
      <FormField
        key="replicas"
        label={labelThreeOf(state)}
        helpText={helpTextOf(state)}
        className={classNames(FIELD_CLASS, THIRD_WIDTH)}
      >
        <Input defaultValue="2" variant="ghost" tone="neutral" />
      </FormField>,
    );
  }
  if (hasButtonOf(state)) {
    children.push(
      <Button key="action" className={ACTION_CLASS} color="blue" variant="solid" size="sm">
        {BUTTON_LABEL}
      </Button>,
    );
  }

  return inRowOf(state) ? (
    <FieldRow gap={gapOf(state)} className={classNames(ROW_CLASS, rowClassNameOf(state))}>
      {children}
    </FieldRow>
  ) : (
    <div
      className={classNames(PLAIN_CLASS, "flex flex-wrap items-end gap-3", rowClassNameOf(state))}
    >
      {children}
    </div>
  );
};

const Stage: React.FC<{ state: PlaygroundState }> = ({ state }) => (
  <div className={STAGE_CLASS}>
    <Specimen
      key={`${String(inRowOf(state))}|${secondKindOf(state)}|${String(
        fieldCountOf(state),
      )}|${String(wrapsFieldOf(state))}|${String(hasButtonOf(state))}`}
      state={state}
    />
    <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
      <span
        data-report={BANDS_REPORT}
        className="font-medium text-neutral-700 dark:text-neutral-200"
      >
        {bandsReadout(state)}
      </span>
      {" · "}
      <span data-report={CELLS_REPORT}>{cellsReadout(state)}</span>
      {" · "}
      <span data-report={FILL_REPORT}>{fillReadout(state)}</span>
    </p>
    <p
      data-stage-caption
      className="mt-4 text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
    >
      {fieldRowCaption(state)}
    </p>
  </div>
);

export function FieldRowPlayground() {
  const playground = usePlayground(fieldRowConfig);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={fieldRowCode}
      filename="DeployRow.tsx"
      hint={
        <p>
          The row is one line deep: it never wraps, and it has no opinion about
          width — a field that must not be squeezed carries its own{" "}
          <C>className</C>. Take <C>in a FieldRow</C> off to see what the same
          children do with no bands to share.
        </p>
      }
    />
  );
}

export default FieldRowPlayground;
