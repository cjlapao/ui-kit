import { useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode } from "react";
import classNames from "classnames";
import type { ComponentFormat, ControlSize } from "../theme/Theme";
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
  /** Actions move to their own scrollable row when their reserved width exceeds half the available width. */
  actions?: ReactNode;
  /** Extra percentage of space reserved for the widest expandable action. */
  reserveMargin?: number;
  /** Heading level to fit the surrounding document. @default 1 */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Override title, description and eyebrow font sizes on the shared control scale. Omitted uses the format defaults. */
  size?: ControlSize;
  /**
   * Desktop shows the full composition with generous padding and largest type;
   * tablet retains every part with intermediate spacing and type; mobile retains
   * every part with the tightest spacing and smallest type. In every format,
   * actions move below the title when their reserved width exceeds half of the
   * available width, and scroll horizontally when needed.
   * @default "desktop"
   */
  format?: ComponentFormat;
}

const FORMAT_CLASSES: Record<ComponentFormat, { root: string; title: string; description: string; eyebrow: string }> = {
  desktop: { root: "px-8 py-6 gap-4", title: "text-4xl", description: "text-lg", eyebrow: "text-sm" },
  tablet: { root: "px-6 py-5 gap-3", title: "text-3xl", description: "text-base", eyebrow: "text-xs" },
  mobile: { root: "px-4 py-4 gap-2", title: "text-2xl", description: "text-xs", eyebrow: "text-xs" },
};

const SIZE_CLASSES: Record<ControlSize, { title: string; description: string; eyebrow: string }> = {
  xs: { title: "text-lg", description: "text-xs", eyebrow: "text-[0.625rem]" },
  sm: { title: "text-xl", description: "text-sm", eyebrow: "text-xs" },
  md: { title: "text-2xl", description: "text-base", eyebrow: "text-sm" },
  lg: { title: "text-3xl", description: "text-lg", eyebrow: "text-base" },
  xl: { title: "text-4xl", description: "text-xl", eyebrow: "text-lg" },
};

/** A page content heading with optional help, actions and full-width description. */
export function ContentHeader({ title, eyebrow, description, help, helpProps, actions, reserveMargin, headingLevel = 1, format = "desktop", size, className, ...rest }: ContentHeaderProps) {
  const Heading = `h${headingLevel}` as const;
  const styles = FORMAT_CLASSES[format];
  const typography = size ? SIZE_CLASSES[size] : styles;
  const contentRef = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(0);
  const [reservedWidth, setReservedWidth] = useState(0);
  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return undefined;
    const measure = () => setAvailableWidth(content.getBoundingClientRect().width);
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);
  const stacked = availableWidth > 0 && reservedWidth > availableWidth / 2;
  return (
    <header {...rest} data-slot="content-header" data-format={format} className={classNames("flex min-w-0 flex-col", styles.root, className)}>
      {eyebrow && <p data-slot="content-header-eyebrow" className={classNames("font-medium uppercase tracking-[0.2em] text-neutral-600 dark:text-neutral-300", typography.eyebrow)}>{eyebrow}</p>}
      <div ref={contentRef} className="flex min-w-0 flex-col gap-2">
        <ContentActions align="center" actionsScrollArea actionsWidth="stable" reserveMargin={reserveMargin} actions={actions}
          onReservedWidthChange={setReservedWidth}
          data-actions-layout={stacked ? "stacked" : "inline"}
        >
          <div className="flex min-w-0 items-center gap-2">
            <Heading className={classNames("min-w-0 break-words font-semibold leading-tight text-neutral-900 dark:text-neutral-50", typography.title)}>{title}</Heading>
            {help != null && typeof help !== "boolean" && <HelpButton {...helpProps} content={help} />}
          </div>
        </ContentActions>
        {description && <p data-slot="content-header-description" className={classNames("leading-relaxed text-neutral-600 dark:text-neutral-400", typography.description)}>{description}</p>}
      </div>
    </header>
  );
}

export default ContentHeader;
