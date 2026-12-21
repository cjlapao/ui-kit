import { useState } from "react";
import { Button, Textarea } from "@cjlapao/ui-kit";

/**
 * The composer shape the kit exists for: the field measures itself from one
 * line to four, the page holds the text, and one `send` answers to both the
 * Enter chord and the button. `onSend` receives the raw text; deciding what
 * counts as a message — and clearing the field afterwards — stays here, in
 * the page, where the conversation actually lives.
 */
export default function EnterToSend() {
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<string | null>(null);

  const send = (text: string) => {
    if (text.trim() === "") return;
    setSent(text);
    setDraft("");
  };

  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Textarea
            autoGrow
            rows={1}
            maxRows={4}
            placeholder="Type a message — Enter sends, Shift+Enter drafts"
            aria-label="Message"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onSend={send}
          />
        </div>
        <Button
          variant="solid"
          size="sm"
          leadingIcon="Send"
          disabled={!draft.trim()}
          onClick={() => send(draft)}
        >
          Send
        </Button>
      </div>
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        {sent === null
          ? "Nothing sent yet — type something and press Enter, or draft with Shift+Enter."
          : `Sent: ${sent}`}
      </p>
    </div>
  );
}
