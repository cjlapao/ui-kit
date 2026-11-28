import { DetailItemCard, type DetailItemCardVariant } from "@cjlapao/ui-kit";

/**
 * The same content, the same surface props, four variants.
 *
 * `variant` is the switch that decides whether a `Panel` exists at all: `plain` —
 * the default, because this component is a list row first — returns before `Panel`
 * is rendered, so the corner, the padding, the tint's wash and the glass trio are
 * accepted by the props and then never read. Every other value wraps the row in a
 * Panel wearing them.
 */
const CASES: { variant: DetailItemCardVariant; note: string }[] = [
  { variant: "plain", note: "no Panel: the corner and padding below are ignored" },
  { variant: "outlined", note: "Panel draws the ring" },
  { variant: "elevated", note: "Panel draws the shadow" },
  { variant: "glass", note: "Panel blurs what is behind it" },
];

export default function PlainVersusCard() {
  return (
    <div className="flex w-full flex-col gap-4">
      {CASES.map((one) => (
        <div key={one.variant} className="flex flex-col gap-1">
          <DetailItemCard
            variant={one.variant}
            tone="sky"
            corner="rounded-xl"
            padding="lg"
            title={`${one.variant}-row`}
            subtitle="Given the same corner and padding as its neighbours"
            description="Only the variants that render a Panel can honour them."
            icon="Layers"
            defaultExpanded={one.variant === "elevated"}
          >
            <p>Detail for the {one.variant} case.</p>
          </DetailItemCard>
          <p className="text-xs opacity-70">{one.note}.</p>
        </div>
      ))}
    </div>
  );
}
