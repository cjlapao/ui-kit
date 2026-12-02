import { FieldRow, FormField, IconButton, Input, Select } from "@cjlapao/ui-kit";

export default function RecordFields() {
  return (
    <FieldRow columns="minmax(0, 1fr) 5rem auto" actionAlign="center" gap="sm">
      <FormField label="Record type" width="full">
        <Select defaultValue="goal">
          <option value="goal">Goal</option>
          <option value="task">Task</option>
        </Select>
      </FormField>
      <FormField label="At least" width="full">
        <Input type="number" min={1} defaultValue="1" />
      </FormField>
      <IconButton icon="Delete" size="sm" variant="ghost" aria-label="Delete record" />
    </FieldRow>
  );
}
