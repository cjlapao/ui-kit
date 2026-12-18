import { InputMask } from "@cjlapao/ui-kit";

const FIELDS: { id: string; label: string; mask: string; defaultValue: string }[] = [
  { id: "fmt-phone", label: "Phone", mask: "(999) 999-9999", defaultValue: "5551234567" },
  { id: "fmt-ssn", label: "Social security", mask: "999-99-9999", defaultValue: "123456789" },
  { id: "fmt-serial", label: "Serial", mask: "a*-999-a999", defaultValue: "z9-123-a999" },
];

export default function FormatPatterns() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      {FIELDS.map((field) => (
        <label key={field.id} htmlFor={field.id} className="flex flex-col gap-1 text-sm">
          {field.label}
          <InputMask id={field.id} mask={field.mask} defaultValue={field.defaultValue} />
        </label>
      ))}
    </div>
  );
}
