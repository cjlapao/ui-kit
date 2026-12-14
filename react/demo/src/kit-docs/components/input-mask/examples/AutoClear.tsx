import { InputMask } from "@cjlapao/ui-kit";

export default function AutoClear() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <label htmlFor="autoclear-default" className="flex flex-col gap-1 text-sm">
        Blur clears an incomplete entry (the default)
        <InputMask id="autoclear-default" mask="(999) 999-9999" />
      </label>
      <label htmlFor="autoclear-keep" className="flex flex-col gap-1 text-sm">
        Blur keeps the half-typed entry to finish later
        <InputMask id="autoclear-keep" mask="(999) 999-9999" autoClear={false} />
      </label>
    </div>
  );
}
