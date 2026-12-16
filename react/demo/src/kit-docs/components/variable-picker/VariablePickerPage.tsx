import React from "react";
import { PropsTable } from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { VariablePickerPlayground } from "./VariablePickerPlayground";
import Basics from "./examples/Basics";
import basicsCode from "./examples/Basics.tsx?raw";
import SecretsAndMissing from "./examples/SecretsAndMissing";
import secretsCode from "./examples/SecretsAndMissing.tsx?raw";
import Docked from "./examples/Docked";
import dockedCode from "./examples/Docked.tsx?raw";

export const VariablePickerPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader name="Variable Picker" description="An editable field for a literal value or a variable reference, with a searchable dropdown of variables." />
    <VariablePickerPlayground />
    <PropsTable props={[
      { name: "groups", type: "SmartVariableGroup[]", description: "Variables offered in the dropdown, grouped into tabs." },
      { name: "value / onChange", type: "string / (value: string) => void", description: "The committed literal or variable token and its change callback." },
      { name: "onPlainValueChange", type: "(value: string) => void", description: "Reports the committed value without token delimiters; literals are unchanged." },
      { name: "onSelectVariable", type: "(variable: SmartVariable) => void", description: "Called when a variable reference is committed." },
      { name: "variant / corner / size", type: "InputVariant / SurfaceCorner / ControlSize", description: "Style the editable field. The default variant is flat." },
      { name: "panelVariant / panelCorner / panelTone", type: "SurfaceVariant | auto / SurfaceCorner / SurfaceTone | auto", description: "Style the dropdown independently. Auto panel variant follows the field." },
      { name: "format", type: "ComponentFormat", default: '"desktop"', description: "The theme engine&rsquo;s shared ladder. `desktop` docks the 26rem card beside the caret as always; `tablet` keeps that card and tightens its search row; `mobile` docks the same card to the bottom edge as a sheet — full-bleed, capped at 72% of the viewport, a grabber above the header and thumb-height rows, with the page dimmed behind it. Nothing is dropped on any rung, and `Done` is not among them: the tap that chose a variable already committed it." },
      { name: "tone / inputFillTone / optionHoverTone", type: "TrueColor / TrueColor / OptionRowTone", description: "Set the accent, input fill and menu row hover colours." },
      { name: "resolve", type: "SmartVariableResolver", description: "Provides resolved values; secrets are masked." },
      { name: "loading / disabled", type: "boolean", description: "Show loading state or disable the field." },
      { name: "placeholder / title", type: "string", description: "Override the field placeholder or dropdown title." },
    ]} />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">Examples</h2>
      <ExampleCard title="Basic field" description="Enter a literal value or choose a variable." code={basicsCode} filename="Basics.tsx"><Basics /></ExampleCard>
      <ExampleCard title="Independent surfaces" description="Style the field and dropdown independently." code={dockedCode} filename="Docked.tsx"><Docked /></ExampleCard>
      <ExampleCard title="Resolved values" description="Show resolved values, with secrets masked and missing values marked." code={secretsCode} filename="SecretsAndMissing.tsx"><SecretsAndMissing /></ExampleCard>
    </section>
  </div>
);
export default VariablePickerPage;
