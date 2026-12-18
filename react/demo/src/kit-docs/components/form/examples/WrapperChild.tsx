import { FormField, FormLayout, Input } from "@cjlapao/ui-kit";

export default function WrapperChild() {
  return (
    <FormLayout columns={2} gap="lg">
      <FormField label="Nickname" hint="The clone reaches the element that takes the typing.">
        <Input defaultValue="Ada" />
      </FormField>
      <FormField label="Team" hint="The same field with one div in the way.">
        <div>
          <Input defaultValue="Design" />
        </div>
      </FormField>
    </FormLayout>
  );
}
