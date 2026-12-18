import { InputMask } from "@cjlapao/ui-kit";

export default function Optional() {
  return (
    <InputMask
      mask="(999) 999-9999? x99999"
      defaultValue="5551234567"
      aria-label="Phone"
    />
  );
}
