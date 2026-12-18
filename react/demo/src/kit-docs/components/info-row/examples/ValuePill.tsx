import { InfoRow, Panel } from "@cjlapao/ui-kit";

/**
 * `showAsPill` frames the value text in a `Pill` — display-only chrome.
 * Copy still writes the raw string ("current", not a styled node), the
 * pill never grows the row (its size follows the row's scale), and the
 * pill's tone paints the text — a `valueClassName` colour still wins.
 */
export default function ValuePill() {
  return (
    <Panel variant="outlined" padding="sm" className="w-full">
      <InfoRow label="State" value="current" showAsPill pillTone="emerald" />
      <InfoRow label="Head" value="wal" showAsPill pillTone="blue" />
      <InfoRow
        label="Sync"
        value="behind"
        showAsPill
        pillTone="amber"
        pillVariant="outline"
      />
      <InfoRow label="Plain row" value="same height as the pill rows" />
    </Panel>
  );
}
