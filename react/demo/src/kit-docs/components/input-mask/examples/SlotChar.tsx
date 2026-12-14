import { InputMask } from "@cjlapao/ui-kit";

export default function SlotChar() {
  return (
    <InputMask
      mask="9999 9999 9999 9999"
      slotChar="."
      placeholder="Card number"
      aria-label="Card number"
    />
  );
}
