import { FormField, FormLayout, FormSection, Input, Button, HelpButton } from "@cjlapao/ui-kit";
import type {
  ControlSize,
  FormFieldLayout,
  FormFieldValidationStatus,
  FormFieldWidth,
  FormLayoutAlign,
  FormLayoutColumns,
  GlassOpacity,
  GlassVibrancy,
  PanelSpecularMode,
  PanelVariant,
  SurfaceCorner,
  SurfaceTone,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundState } from "../../shared/playground/schema";
import { C, Kbd } from "../../shared/A11ySections";
import { formCode, formConfig } from "./formPlayground";
import { stageCaption } from "./formStage";
import {
  alignOf,
  columnsOf,
  cornerOf,
  FIRST_PLACEHOLDER,
  FIELD_HELP,
  FOOTER_CANCEL,
  LABEL_ACTION,
  FOOTER_SAVE,
  GLASS_AUTO,
  GRID_REPORT,
  NOTES_REPORT,
  SECOND_LABEL,
  SECOND_PLACEHOLDER,
  SECTION_CLASS,
  STAGE_CLASS,
  WIRING_REPORT,
  childOf,
  errorOf,
  fieldCount,
  fieldDescriptionOf,
  fieldLayoutOf,
  fieldSizeOf,
  glassOpacityOf,
  gapOf,
  gridReadout,
  helpTextOf,
  hintOf,
  isRequired,
  isWrapped,
  labelForOf,
  labelOf,
  notesReadout,
  onGlassSection,
  optionalLabelOf,
  paddingOf,
  raisesSurface,
  sectionDescriptionOf,
  sectionToneOf,
  sectionVariantOf,
  showError,
  showsFooter,
  showsLabelAction,
  showsFieldHelp,
  specularOf,
  statusChoiceOf,
  titleOf,
  verticalPaddingOf,
  vibrancyOf,
  widthOf,
  wiringReadout,
} from "./formFixture";

/* -------------------------------------------------------------------------- *
 * The live stage.
 *
 * Three components, one of which touches the control. The stage therefore has to
 * be able to fail in the way real forms fail: choose "a div wrapped around it"
 * and FormField clones its id, its descriptions, aria-invalid and aria-required
 * onto the div — the input underneath is left nameless, exactly as it is in the
 * consumer JSX that writes it that way. The readouts under the section say what
 * the wiring claims; the preview tests read what the elements actually carry.
 * -------------------------------------------------------------------------- */

const asVariant = (value: string): PanelVariant => value as PanelVariant;
const asTone = (value: string): SurfaceTone => value as SurfaceTone;
const asCorner = (value: string): SurfaceCorner => value as SurfaceCorner;
const asSize = (value: string): ControlSize => value as ControlSize;
const asColumns = (value: number): FormLayoutColumns => value as FormLayoutColumns;
const asAlign = (value: string): FormLayoutAlign => value as FormLayoutAlign;
const asFieldLayout = (value: string): FormFieldLayout => value as FormFieldLayout;
const asWidth = (value: string): FormFieldWidth => value as FormFieldWidth;
const asStatus = (value: string): FormFieldValidationStatus | undefined =>
  value === "auto" ? undefined : (value as FormFieldValidationStatus);
const asSpecular = (value: string): PanelSpecularMode | undefined =>
  value === GLASS_AUTO ? undefined : (value as PanelSpecularMode);
const asVibrancy = (value: string): GlassVibrancy | undefined =>
  value === GLASS_AUTO ? undefined : (value as GlassVibrancy);
const asOpacity = (value: string): GlassOpacity | undefined =>
  value === GLASS_AUTO ? undefined : (value as GlassOpacity);

/** A glass lever the page never touched reads as Panel's own, off glass too. */
const glassValue = (state: PlaygroundState, read: (s: PlaygroundState) => string): string =>
  onGlassSection(state) ? read(state) : GLASS_AUTO;

const Specimen = ({ state }: { state: PlaygroundState }) => {
  const control = <Input placeholder={FIRST_PLACEHOLDER} />;
  const first = (
    <FormField
      label={labelOf(state) || undefined}
      labelFor={labelForOf(state) || undefined}
      description={fieldDescriptionOf(state) || undefined}
      hint={hintOf(state) || undefined}
      helpText={helpTextOf(state) || undefined}
      error={errorOf(state) || undefined}
      validationStatus={asStatus(statusChoiceOf(state))}
      required={isRequired(state)}
      optionalLabel={optionalLabelOf(state) || undefined}
      labelAction={
        showsLabelAction(state) || showsFieldHelp(state) ? (
          <div className="flex items-center gap-1">
            {showsFieldHelp(state) && <HelpButton compact title="Field help" content={FIELD_HELP} />}
            {showsLabelAction(state) && (
              <Button variant="ghost" color="neutral" size="xs">
                {LABEL_ACTION}
              </Button>
            )}
          </div>
        ) : undefined
      }
      layout={asFieldLayout(fieldLayoutOf(state))}
      size={asSize(fieldSizeOf(state))}
      width={asWidth(widthOf(state))}
    >
      {isWrapped(state) ? <div>{control}</div> : control}
    </FormField>
  );

  const second = (
    <FormField label={SECOND_LABEL} width="full">
      <Input placeholder={SECOND_PLACEHOLDER} />
    </FormField>
  );

  return (
    <FormSection
      className={SECTION_CLASS}
      title={titleOf(state) || undefined}
      description={sectionDescriptionOf(state) || undefined}
      footer={
        showsFooter(state) ? (
          <div className="flex justify-end gap-2">
            <Button variant="outline" color="neutral" size="sm">
              {FOOTER_CANCEL}
            </Button>
            <Button variant="solid" color="blue" size="sm">
              {FOOTER_SAVE}
            </Button>
          </div>
        ) : undefined
      }
      padding={asSize(paddingOf(state))}
      variant={asVariant(sectionVariantOf(state))}
      tone={asTone(sectionToneOf(state))}
      corner={asCorner(cornerOf(state))}
      raisedSurface={raisesSurface(state)}
      glassOpacity={asOpacity(glassValue(state, glassOpacityOf))}
      vibrancy={asVibrancy(glassValue(state, vibrancyOf))}
      specularMode={asSpecular(glassValue(state, specularOf))}
    >
      <FormLayout
        columns={asColumns(columnsOf(state))}
        align={asAlign(alignOf(state))}
        gap={asSize(gapOf(state))}
        verticalPadding={asSize(verticalPaddingOf(state))}
      >
        {first}
        {fieldCount(state) === 2 ? second : null}
      </FormLayout>
    </FormSection>
  );
};

const Stage = ({ state }: { state: PlaygroundState }) => (
  <div className={`${STAGE_CLASS} w-full max-w-2xl`}>
    <Specimen
      key={`${childOf(state)}|${String(fieldCount(state))}|${labelForOf(state)}|${String(
        showError(state),
      )}`}
      state={state}
    />
    <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
      <span data-report={WIRING_REPORT} className="font-medium text-neutral-700 dark:text-neutral-200">
        {wiringReadout(state)}
      </span>
      {" · "}
      <span data-report={NOTES_REPORT}>{notesReadout(state)}</span>
      {" · "}
      <span data-report={GRID_REPORT}>{gridReadout(state)}</span>
    </p>
    <p
      data-stage-caption
      className="mt-4 text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
    >
      {stageCaption(state)}
    </p>
  </div>
);

export function FormPlayground() {
  const playground = usePlayground(formConfig);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={formCode}
      filename="AccountForm.tsx"
      hint={
        <p>
          <Kbd>Tab</Kbd> reaches the fields in DOM order, which puts a label-row
          action <em>before</em> the field it acts on. Nothing here submits: the
          kit draws no <C>&lt;form&gt;</C>, no submit button and no validation of
          its own.
        </p>
      }
    />
  );
}

export default FormPlayground;
