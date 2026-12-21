import { Textarea } from "@cjlapao/ui-kit";

const SEED =
  "Two paragraphs in, this box has taken four lines. Type a third and it " +
  "takes more — nothing was dragged, the kit measured.";

export default function AutoGrow() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-2">
      <Textarea
        autoGrow
        label="Subject"
        placeholder="Starts one line tall, like an input"
      />
      <Textarea
        autoGrow
        label="Story"
        minRows={2}
        maxRows={6}
        defaultValue={SEED}
        helpText="Grows with the text, stops at six rows, and scrolls past them."
      />
    </div>
  );
}
