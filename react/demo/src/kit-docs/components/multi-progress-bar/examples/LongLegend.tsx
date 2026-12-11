import { MultiProgressBar } from "@cjlapao/ui-kit";

/**
 * Twelve sources: a four-row window opens on the three pages it can show at
 * once and leaves the rest to the control under it.
 */
const SOURCES = [
  { key: "search", label: "Search", value: 34 },
  { key: "direct", label: "Direct", value: 22 },
  { key: "social", label: "Social", value: 17 },
  { key: "email", label: "Email", value: 13 },
  { key: "referral", label: "Referral", value: 11 },
  { key: "display", label: "Display", value: 9 },
  { key: "video", label: "Video", value: 7 },
  { key: "affiliate", label: "Affiliate", value: 6 },
  { key: "push", label: "Push", value: 5 },
  { key: "sms", label: "SMS", value: 4 },
  { key: "print", label: "Print", value: 2 },
  { key: "radio", label: "Radio", value: 1 },
];

/**
 * A breakdown with more shares than anybody can read at once.
 *
 * `maxVisibleLabels` opens the legend at that many rows and caps the window at
 * the height those rows measured — the four items' own height, which is why
 * the control under the window costs the legend nothing. Each click brings four
 * more, the window never moves, and the control becomes Show less once every
 * row is open.
 *
 * The column on the right is the same idea beside a vertical track: the window
 * sits next to the bar instead of under it, and reads the same way.
 */
export default function LongLegend() {
  return (
    <div className="flex w-full flex-wrap items-start gap-10">
      <div className="w-72">
        <MultiProgressBar
          label="Sessions by source"
          secondaryLabel="twelve sources, four rows open"
          max={131}
          series={SOURCES}
          maxVisibleLabels={4}
          showPercent
        />
      </div>
      <MultiProgressBar
        label="By source, vertically"
        max={131}
        series={SOURCES}
        orientation="vertical"
        height={160}
        barSize={14}
        labelOrientation="vertical"
        maxVisibleLabels={4}
      />
    </div>
  );
}
