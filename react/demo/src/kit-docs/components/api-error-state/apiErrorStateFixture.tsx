import React from "react";
import { Button } from "@cjlapao/ui-kit";

/**
 * The API Error State playground's fixture.
 *
 * Two rules shape this file. Everything the reader can type or toggle lives in the
 * config, so nothing here is a control; and the one thing the component renders that
 * is *not* a prop — the caller's own action row — is declared once here and reaches
 * both the plate and the Code view from the same element, so a snippet can never
 * describe a button the stage is not showing.
 *
 * The literals the kit authors itself are deliberately not copied here. The `KIT_*`
 * constants only name them; a snippet test reads them out of the component's own
 * source, so this file cannot drift from the code it documents.
 */

/**
 * The stage's only standing caption, kept in one place so a test can assert the
 * frame the page has always had. `isError={false}` returns `null`, so without this
 * line the plate is an empty area with nothing to explain it.
 */
export const STAGE_CAPTION = "Nothing rendered — `isError` is false.";

/** The label the retry carries when the caller says nothing. */
export const KIT_BUTTON_TEXT = "Try Again";

/** The glyph the action carries when the caller says nothing. */
export const KIT_ACTION_ICON = "Restart";

/**
 * The two labels on the demo's own action row. `actions` replaces the generated
 * button entirely, so these are the caller's words, not the kit's.
 */
export const CUSTOM_ACTION_LABELS = ["Open the docs", "Report the issue"] as const;

/** The demo copy for the API code sample. */
export const SCENARIO_TITLE = "The deploy queue is unreachable";
export const SCENARIO_BODY =
  "The request failed three times. Nothing was queued, so nothing needs undoing.";

/** The handler the printed action row carries, in source. */
export const NOOP = "() => undefined";

/** The data source's identity, shared by the config and the tests. */
export const CUSTOM_ACTIONS_ID = "actions";
export const CUSTOM_ACTIONS_CONST = "ERROR_ACTIONS";

/**
 * The action row a caller brings when the generated button is not enough.
 *
 * A fragment rather than a wrapped row, because the card already puts the action
 * area in a `flex flex-wrap justify-center gap-2` container — a second wrapper here
 * is markup the reader would copy and not need. The handlers are real no-ops: the
 * jsx printer only rewrites a prop it can see, so the element the plate mounts has to
 * carry one for `replace` to have anything to print in its place.
 */
export const customActions = (): React.ReactNode => (
  <>
    <Button color="rose" onClick={() => undefined}>
      {CUSTOM_ACTION_LABELS[0]}
    </Button>
    <Button variant="ghost" onClick={() => undefined}>
      {CUSTOM_ACTION_LABELS[1]}
    </Button>
  </>
);

// ── Stage readers ────────────────────────────────────────────────────────────

/** An unset choice on a picker that defers to the kind, or to the tone. */
export const UNSET = "";

export const isOn = (value: unknown): boolean => value === true;

export const textOf = (value: unknown): string =>
  typeof value === "string" ? value : "";

export const choiceOf = (value: unknown): string =>
  typeof value === "string" ? value : UNSET;
