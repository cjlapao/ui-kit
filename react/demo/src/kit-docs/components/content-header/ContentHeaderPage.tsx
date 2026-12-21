import { PageHeader } from "../../shared/PageHeader";
import { PropsTable, type PropDoc } from "../../shared/A11ySections";
import { ContentHeaderPlayground } from "./ContentHeaderPlayground";

const props: PropDoc[] = [
  { name: "title", type: "string", description: "Main heading text." },
  { name: "eyebrow", type: "string", description: "Optional uppercase section label." },
  { name: "description", type: "string", description: "Plain text below the title row, spanning its full width." },
  { name: "help", type: "ReactNode", description: "Optional HelpButton content; strings support Markdown." },
  { name: "helpProps", type: 'Omit<HelpButtonProps, "content">', description: "Settings forwarded to HelpButton." },
  { name: "actions", type: "ReactNode", description: "Actions on the title row; expandable actions reserve their widest reveal." },
  { name: "reserveMargin", type: "number", default: "10", description: "Percentage of additional room reserved for expandable actions." },
  { name: "headingLevel", type: "1 | 2 | 3 | 4 | 5 | 6", default: "1", description: "Heading level for the document outline." },
  { name: "size", type: "ControlSize", default: "format default", description: "Overrides title, description and eyebrow font sizes on the xs–xl scale; padding and action sizes are unchanged." },
  { name: "format", type: "ComponentFormat", default: '"desktop"', description: "Desktop: full composition with generous spacing and largest text. Tablet: the same content with intermediate spacing and text. Mobile: the same content with tightest spacing and an extra-small description. Actions move to a row below the title when their reserved width exceeds half the available width; ScrollArea provides horizontal scrolling when needed." },
];

export default function ContentHeaderPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader name="Content Header" description="A title, help and actions on one row, with a full-width description beneath." />
      <ContentHeaderPlayground />
      <PropsTable props={props} />
    </div>
  );
}
