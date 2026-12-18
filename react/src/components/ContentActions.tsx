import { useLayoutEffect, type HTMLAttributes, type ReactNode } from "react";
import classNames from "classnames";
import {
  CONTENT_ACTIONS_ALIGN,
  CONTENT_ACTIONS_GAPS,
  type ContentActionsLayoutProps,
} from "../../../common/components/contentActions";
import {
  ActionsReserveProvider,
  useActionsReserve,
} from "./internal/ActionsReserve";

export interface ContentActionsProps extends HTMLAttributes<HTMLDivElement>, ContentActionsLayoutProps {
  children?: ReactNode;
  actions?: ReactNode;
  /** Reports the measured stable action width in pixels, or zero when disabled. */
  onReservedWidthChange?: (width: number) => void;
}

/** Content yields width to a single row of actions, without wrapping the row. */
export function ContentActions({
  children,
  actions,
  gap = "md",
  align = "start",
  contentClassName,
  actionsClassName,
  actionsWidth = "auto",
  reserveMargin,
  onReservedWidthChange,
  className,
  ...rest
}: ContentActionsProps) {
  const hasActions = actions != null && typeof actions !== "boolean";
  // `stable` keeps the row at the actions' resting width plus the room the widest
  // single reveal costs, so the content beside it never rewraps under the cursor.
  // The actions measure themselves and the row measures its own resting width,
  // which is why the row's element has to be reachable from the hook.
  const { api, style, rowRef, reservedWidth } = useActionsReserve(
    hasActions && actionsWidth === "stable",
    reserveMargin,
  );
  useLayoutEffect(() => {
    onReservedWidthChange?.(reservedWidth);
  }, [onReservedWidthChange, reservedWidth]);
  return (
    <div
      {...rest}
      data-slot="content-actions"
      className={classNames("flex min-w-0 flex-nowrap", CONTENT_ACTIONS_ALIGN[align], CONTENT_ACTIONS_GAPS[gap], className)}
    >
      <div data-slot="content-actions-content" className={classNames("min-w-0 flex-1", contentClassName)}>
        {children}
      </div>
      {hasActions && (
        <div
          ref={(node) => { rowRef.current = node; }}
          data-slot="content-actions-actions"
          data-actions-width={actionsWidth}
          style={style}
          className={classNames(
            "flex min-w-0 flex-initial flex-nowrap items-center overflow-x-auto [&>*]:shrink-0",
            CONTENT_ACTIONS_GAPS[gap],
            actionsClassName,
          )}
        >
          <ActionsReserveProvider api={api}>{actions}</ActionsReserveProvider>
        </div>
      )}
    </div>
  );
}

export default ContentActions;
