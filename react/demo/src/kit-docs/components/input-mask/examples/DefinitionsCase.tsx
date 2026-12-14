import { InputMask } from "@cjlapao/ui-kit";

export default function DefinitionsCase() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <InputMask
        mask="#hhhhhh"
        definitions={{ h: "[0-9a-fA-F]" }}
        placeholder="Hex colour"
        aria-label="Hex colour"
      />
      <InputMask
        mask="A*-999-A999"
        caseSensitive
        placeholder="Licence key"
        aria-label="Licence key"
      />
    </div>
  );
}
