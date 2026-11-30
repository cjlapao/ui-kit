import { IdentityPicker } from "@cjlapao/ui-kit";

/**
 * One card per arrangement of `modes`, because the prop changes the card’s
 * shape as well as its menu: a single kind drops the segmented selector and
 * renders that panel on its own, and the subtitle stops advertising what is not
 * offered.
 */
export default function OfferedModes() {
  return (
    <div className="w-full max-w-xl space-y-4">
      <IdentityPicker name="Project Atlas" modes={["emoji"]} />

      <IdentityPicker name="Project Atlas" modes={["image", "monogram"]} tone="blue" />

      {/* Nothing offered: the preview and Reset are the whole card, and the
          subtitle has nothing to advertise. */}
      <IdentityPicker name="Project Atlas" modes={[]} />
    </div>
  );
}
