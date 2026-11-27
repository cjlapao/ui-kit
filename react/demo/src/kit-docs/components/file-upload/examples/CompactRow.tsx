import { FileUpload } from "@cjlapao/ui-kit";

/**
 * Two shapes the drop zone comes in, and the action’s own wear.
 *
 * Compact puts the glyph, the prompt and the action on one line and drops the
 * “No files selected” caption — the row is the caption. Embedded leaves the Panel out
 * entirely, so the uploader sits in a surface the app already drew, and `className`
 * lands on that plain wrapper instead of on a card. And the browse action may wear
 * whatever the card does not: `color` omitted means it keeps following the panel’s
 * tone, which is why a tinted dropzone and its action still agree.
 */
export default function CompactRow() {
  return (
    <div className="w-full max-w-xl space-y-4">
      <FileUpload
        compact
        tone="emerald"
        browseButton={{
          variant: "outline",
          color: "emerald",
          weight: "semibold",
          leadingIcon: "Attached",
          tooltip: "PNG, SVG or PDF",
        }}
        labels={{ title: "Attach the plan", description: "One file, dropped or chosen." }}
      />

      <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-neutral-500">
          Inside a surface the app drew
        </p>
        <FileUpload
          embedded
          compact
          className="kit-docs-embedded-upload"
          labels={{ title: "Attach a scan", browse: "Pick a scan" }}
        />
      </div>
    </div>
  );
}
