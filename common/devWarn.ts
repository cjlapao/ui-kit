// Dev-time prop guidance (2026-12-24 PanelList `infiniteScroll` spec).
//
// The third warn module in `common/`, and the reason it exists: `i18n/warn.ts`
// warns in production too and prints `[ui-kit i18n]`, `a11y/warn.ts` prints
// `[ui-kit a11y]`. A prop-contract warning is neither, and borrowing one of
// their prefixes would tell a reader to go looking in the wrong layer. All
// three keep the same contract — at most one warning per `id`, never throws —
// and their own dedupe sets; nothing migrates between them.

import { isDev } from "./i18n/warn";

const warned = new Set<string>();

/** Warn at most once per `id`, in dev only. Never throws. */
export function devWarnOnce(id: string, message: string): void {
  if (!isDev()) return;
  if (warned.has(id)) return;
  warned.add(id);
  // eslint-disable-next-line no-console
  console.warn(`[ui-kit] ${message}`);
}

/** Test helper: clear the dedupe set between tests. */
export function resetDevWarned(): void {
  warned.clear();
}
