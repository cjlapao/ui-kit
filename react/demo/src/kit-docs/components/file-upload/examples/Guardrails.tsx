import { useState } from "react";
import { FileUpload } from "@cjlapao/ui-kit";
import type { FileRejection } from "@cjlapao/ui-kit";
import { explainRejections } from "../fileUploadFixture";

/**
 * Three guardrails, three codes: a type the file list does not want (`type`), a file
 * over the ceiling (`size`), a batch that has already filled its quota (`count`). The
 * kit’s own sentences for them are English and the card says them in a `role="alert"`
 * box; this app keeps its own list as well, because the codes are structured and only
 * the sentence is English.
 */
export default function Guardrails() {
  const [refused, setRefused] = useState<FileRejection[]>([]);

  return (
    <div className="w-full max-w-xl">
      <FileUpload
        multiple
        maxFiles={3}
        maxSize={5 * 1024 * 1024}
        accept="image/*"
        onReject={setRefused}
        rejectionMessage={explainRejections}
        labels={{ description: "Images only, five megabytes each, three at most." }}
      />
      <ul className="mt-3 space-y-1 text-xs text-neutral-600 dark:text-neutral-300">
        {refused.length === 0 ? (
          <li data-rejection-count>Nothing has been turned away yet.</li>
        ) : (
          refused.map((rejection, index) => (
            <li
              key={`${rejection.file.name}-${index}`}
              data-rejection={rejection.code}
              className="flex items-center gap-2"
            >
              <code className="rounded bg-neutral-100 px-1 font-mono text-[10px] uppercase dark:bg-neutral-800">
                {rejection.code}
              </code>
              {explainRejections(rejection)}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
