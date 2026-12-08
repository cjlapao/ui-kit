import { Radio, TRUE_COLORS } from "@cjlapao/ui-kit";

/**
 * All 21 true colours, on an opaque circle and on glass. The dot is the
 * legibility test: `-700` light / `-400` dark against white, and the full
 * `-500` / `-400` step through the frost.
 */
export default function EveryTone() {
  return (
    <div className="grid gap-x-6 gap-y-2 md:grid-cols-2 xl:grid-cols-3">
      {TRUE_COLORS.map((each) => (
        <div key={each} className="flex items-center gap-4">
          <Radio
            tone={each}
            name={`tone-${each}`}
            defaultChecked
            label={each}
          />
          <Radio
            tone={each}
            variant="glass"
            name={`glass-${each}`}
            defaultChecked
            aria-label={`${each} on glass`}
          />
        </div>
      ))}
    </div>
  );
}
