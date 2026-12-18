import type { HTMLAttributes, ReactNode } from "react";
import classNames from "classnames";
import type { ComponentFormat } from "../theme/Theme";
import ContentActions from "./ContentActions";
import HelpButton, { type HelpButtonProps } from "./HelpButton";

export interface ContentHeaderProps extends Omit<HTMLAttributes<HTMLElement>, "title" | "children"> {
  /** Main heading text. */
  title: string;
  /** Optional section label, displayed in uppercase. */
  eyebrow?: string;
  /** Plain text spanning the full width beneath the title and actions. */
  description?: string;
  /** Content for the optional HelpButton. */
  help?: HelpButtonProps["content"];
  /** Settings for the help button and its panel. */
  helpProps?: Omit<HelpButtonProps, "content">;
  /** Actions kept on the title row. */
  actions?: ReactNode;
  /** Extra percentage of space reserved for the widest expandable action. */
  reserveMargin?: number;
  /** Heading level to fit the surrounding document. @default 1 */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /**
   * Desktop shows the full composition with generous padding and largest type;
   * tablet retains every part with intermediate spacing and type; mobile retains
   * every part with the tightest spacing and smallest type. Actions remain on
   * the title row and may scroll horizontally in every format.
   * @default "desktop"
   */
  format?: ComponentFormat;
}

const FORMAT_CLASSES: Record<ComponentFormat, { root: string; title: string; description: string; eyebrow: string }> = {
  desktop: { root: "px-8 py-6 gap-4", title: "text-4xl", description: "text-lg", eyebrow: "text-sm" },
  tablet: { root: "px-6 py-5 gap-3", title: "text-3xl", description: "text-base", eyebrow: "text-xs" },
  mobile: { root: "px-4 py-4 gap-2", title: "text-2xl", description: "text-xs", eyebrow: "text-xs" },
};

/** A page content heading with optional help, actions and full-width description. */
export function ContentHeader({ title, eyebrow, description, help, helpProps, actions, reserveMargin, headingLevel = 1, format = "desktop", className, ...rest }: ContentHeaderProps) {
  const Heading = `h${headingLevel}` as const;
  const styles = FORMAT_CLASSES[format];
  return (
    <header {...rest} data-slot="content-header" data-format={format} className={classNames("flex min-w-0 flex-col", styles.root, className)}>
      {eyebrow && <p data-slot="content-header-eyebrow" className={classNames("font-medium uppercase tracking-[0.2em] text-neutral-600 dark:text-neutral-300", styles.eyebrow)}>{eyebrow}</p>}
      <div className="flex min-w-0 flex-col gap-2">
        <ContentActions align="center" actionsWidth="stable" reserveMargin={reserveMargin} actions={actions}>
          <div className="flex min-w-0 items-center gap-2">
            <Heading className={classNames("min-w-0 break-words font-semibold leading-tight text-neutral-900 dark:text-neutral-50", styles.title)}>{title}</Heading>
            {help != null && typeof help !== "boolean" && <HelpButton {...helpProps} content={help} />}
          </div>
        </ContentActions>
        {description && <p data-slot="content-header-description" className={classNames("leading-relaxed text-neutral-600 dark:text-neutral-400", styles.description)}>{description}</p>}
      </div>
    </header>
  );
}

export default ContentHeader;
