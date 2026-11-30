import { IdentityPicker } from "@cjlapao/ui-kit";
import { LOGO_SRC } from "../identityPickerFixture";

/**
 * The same persisted mark, twice.
 *
 * The first card wears the tone wash and the hairline around the avatar — the
 * chrome that seats an emoji or a monogram against the card. The second sheds
 * both, so a logo drawn with transparent margins sits as it was drawn. The
 * corner class and the clipping stay either way, and because the gate reads the
 * value’s kind, the mark is bare before anyone switches to the Upload segment.
 */
export default function BareLogo() {
  return (
    <div className="w-full max-w-xl space-y-4">
      <IdentityPicker
        name="Project Atlas"
        modes={["image"]}
        defaultValue={{ type: "image", src: LOGO_SRC }}
        tone="blue"
      />

      <IdentityPicker
        name="Project Atlas"
        modes={["image"]}
        defaultValue={{ type: "image", src: LOGO_SRC }}
        tone="blue"
        bareImagePreview
      />
    </div>
  );
}
