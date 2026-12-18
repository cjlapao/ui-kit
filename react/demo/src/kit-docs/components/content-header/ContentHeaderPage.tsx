import { useState } from "react";
import { COMPONENT_FORMATS, ContentHeader, ExpandableButton, type ComponentFormat } from "@cjlapao/ui-kit";
import { PageHeader } from "../../shared/PageHeader";
import { PropsTable, type PropDoc } from "../../shared/A11ySections";
import { CodeBlock } from "../../shared/CodeBlock";

const props: PropDoc[] = [
  { name: "title", type: "string", description: "Main heading text." },
  { name: "eyebrow", type: "string", description: "Optional uppercase section label." },
  { name: "description", type: "string", description: "Plain text below the title row, spanning its full width." },
  { name: "help", type: "ReactNode", description: "Optional HelpButton content; strings support Markdown." },
  { name: "helpProps", type: 'Omit<HelpButtonProps, "content">', description: "Settings forwarded to HelpButton." },
  { name: "actions", type: "ReactNode", description: "Actions on the title row; expandable actions reserve their widest reveal." },
  { name: "reserveMargin", type: "number", default: "10", description: "Percentage of additional room reserved for expandable actions." },
  { name: "headingLevel", type: "1 | 2 | 3 | 4 | 5 | 6", default: "1", description: "Heading level for the document outline." },
  { name: "format", type: "ComponentFormat", default: '"desktop"', description: "Desktop: full composition with generous spacing and largest text. Tablet: the same content with intermediate spacing and text. Mobile: the same content with tightest spacing and an extra-small description. Actions move to a scrollable row below the title when their reserved width exceeds half the available width." },
];

export default function ContentHeaderPage() {
  const [format, setFormat] = useState<ComponentFormat>("desktop");
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader name="Content Header" description="A title, help and actions on one row, with a full-width description beneath." />
      <section className="flex flex-col gap-4">
        <label className="flex items-center gap-3 text-sm">Format <select value={format} onChange={(event) => setFormat(event.target.value as ComponentFormat)} className="rounded border p-2">{COMPONENT_FORMATS.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <div className="resize-x overflow-auto rounded-lg border border-neutral-300 dark:border-neutral-700">
          <ContentHeader format={format} eyebrow="Agents & access" title="Models" headingLevel={2} help="Learn about the available models." description="The models Aeon can call: what each one is, what it can do, and what it costs." actions={<ExpandableButton icon="Add" label="Add model" />} />
        </div>
        <p className="text-sm text-neutral-500">All three formats retain the full composition. Drag the preview edge to move the actions below the title when their reserved width exceeds half the available width. The action row scrolls when needed; expandable actions reserve room before opening.</p>
      </section>
      <CodeBlock filename="ContentHeaderExample.tsx" code={`import { ContentHeader, ExpandableButton } from "@cjlapao/ui-kit";

<ContentHeader
  eyebrow="Agents & access"
  title="Models"
  help="Learn about the available models."
  description="The models Aeon can call."
  format="desktop"
  actions={<ExpandableButton icon="Add" label="Add model" />}
/>`} />
      <PropsTable props={props} />
    </div>
  );
}
