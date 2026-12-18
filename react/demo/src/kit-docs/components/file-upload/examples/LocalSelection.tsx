import { useState } from "react";
import { Button, FileUpload } from "@cjlapao/ui-kit";
import { COVER_IMAGE, NOTES_TEXT, SPEC_PDF } from "../fileUploadFixture";

/**
 * The whole contract is `File[]` in and `File[]` out. This card is controlled: the
 * app holds the list, so the list on screen is the app’s list, and the summary under
 * it is computed from the same bytes the rows show.
 *
 * “Hand over the stand-in batch” is what a picker or a drop would otherwise do — the
 * app pushing files in is as legitimate as pulling them out, and `onChange` only fires
 * for a selection or a removal, never for the app’s own writes.
 */
export default function LocalSelection() {
  const [files, setFiles] = useState<File[]>([]);
  const total = files.reduce((sum, file) => sum + file.size, 0);

  return (
    <div className="w-full max-w-xl">
      <FileUpload
        value={files}
        onChange={setFiles}
        compact
        aria-label="Attachments for this report"
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => setFiles([COVER_IMAGE, SPEC_PDF, NOTES_TEXT])}
        >
          Hand over the stand-in batch
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setFiles([])}>
          Clear
        </Button>
      </div>
      <p
        aria-live="polite"
        className="mt-2 text-xs text-neutral-500 dark:text-neutral-400"
      >
        {files.length === 0
          ? "Nothing picked yet — the app is holding an empty File[]."
          : `${files.length} file${files.length === 1 ? "" : "s"} in the app’s list, ${Math.ceil(
              total / 1024,
            )} KB in total: ${files.map((file) => file.name).join(", ")}.`}
      </p>
    </div>
  );
}
