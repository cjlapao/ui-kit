import { useState } from "react";
import { FileUpload } from "@cjlapao/ui-kit";
import type {
  FileRejection,
  FileUploadLabels,
  SurfaceCorner,
  SurfacePadding,
  SurfaceTone,
  SurfaceVariant,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type {
  PlaygroundPreviewProps,
  PlaygroundState,
} from "../../shared/playground/schema";
import { Kbd } from "../../shared/A11ySections";
import { fileUploadCode, fileUploadConfig } from "./fileUploadPlayground";
import {
  acceptOf,
  browseSettingsOf,
  describeFiles,
  describeRejections,
  explainRejections,
  filesOf,
  isMultiple,
  labelsOf,
  maxSizeOf,
  resetKeyOf,
} from "./fileUploadFixture";
import {
  READOUT_FILES,
  READOUT_REJECTIONS,
  STAGE_CLASS,
  stageCaption,
} from "./fileUploadStage";

/**
 * The File Upload playground.
 *
 * The specimen is one uploader, mounted the way the snippet mounts it: seeded with
 * `defaultValue`, so the list it shows is the list the Code view prints, and every
 * row, glyph and byte count below it comes from those same `File` objects. What the
 * card hands back — a new `File[]`, or the files it turned away — is written out
 * under it, because that exchange is the whole component.
 */

const flag = (value: unknown): boolean | undefined =>
  value === true ? true : undefined;

const text = (value: unknown): string | undefined => {
  const given = typeof value === "string" ? value.trim() : "";
  return given === "" ? undefined : given;
};

interface SpecimenProps {
  state: PlaygroundState;
}

/** One specimen: the uploader plus the two readouts that report what it handed back. */
function Specimen({ state }: SpecimenProps) {
  const [given, setGiven] = useState<File[] | null>(null);
  const [refused, setRefused] = useState<FileRejection[]>([]);
  const multiple = isMultiple(state);
  const labels = labelsOf(state) as Partial<FileUploadLabels> | undefined;

  return (
    <>
      <FileUpload
        defaultValue={filesOf(state)}
        accept={acceptOf(state)}
        maxSize={maxSizeOf(state)}
        multiple={flag(state.multiple)}
        maxFiles={multiple ? Number(state.maxFiles ?? 20) : undefined}
        compact={flag(state.compact)}
        embedded={flag(state.embedded)}
        preview={state.preview === false ? false : undefined}
        size={(text(state.size) ?? "md") as "xs" | "sm" | "md" | "lg" | "xl"}
        variant={text(state.variant) as SurfaceVariant | undefined}
        tone={
          text(state.tone) && text(state.tone) !== "none"
            ? (text(state.tone) as SurfaceTone)
            : undefined
        }
        padding={text(state.padding) as SurfacePadding | undefined}
        corner={text(state.corner) as SurfaceCorner | undefined}
        raisedSurface={flag(state.raisedSurface)}
        browseButton={browseSettingsOf(state)}
        disabled={flag(state.disabled)}
        loading={flag(state.loading)}
        error={text(state.error)}
        labels={labels}
        rejectionMessage={
          state.rejectionCopy === true ? explainRejections : undefined
        }
        aria-label={text(state.ariaLabel)}
        className={text(state.className)}
        onChange={setGiven}
        onReject={setRefused}
      />
      <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
        <span className="font-medium text-neutral-700 dark:text-neutral-200">
          onChange handed back:{" "}
        </span>
        <span data-report={READOUT_FILES}>
          {given === null
            ? "nothing yet — the card has not been asked to give anything up"
            : describeFiles(given)}
        </span>
      </p>
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        <span className="font-medium text-neutral-700 dark:text-neutral-200">
          onReject was told:{" "}
        </span>
        <span data-report={READOUT_REJECTIONS}>{describeRejections(refused)}</span>
      </p>
    </>
  );
}

function Stage({ state }: PlaygroundPreviewProps) {
  return (
    <div className={`${STAGE_CLASS} w-full max-w-2xl`}>
      <Specimen key={resetKeyOf(state)} state={state} />
      <p
        data-stage-caption
        className="mt-3 max-w-3xl text-xs leading-5 text-neutral-500 dark:text-neutral-400"
      >
        {stageCaption(state)}
      </p>
    </div>
  );
}

export function FileUploadPlayground() {
  const playground = usePlayground(fileUploadConfig);

  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={fileUploadCode}
      filename="FileUpload.tsx"
      hint={
        <p className="text-xs leading-5 text-neutral-500 dark:text-neutral-400">
          The drop zone answers the mouse; the keyboard route is the action beside it.
          Press <Kbd>Tab</Kbd> to reach <Kbd>Choose files</Kbd>, then <Kbd>Enter</Kbd>{" "}
          or <Kbd>Space</Kbd> — the platform’s own picker takes the keys from there, and{" "}
          <Kbd>Esc</Kbd> closes it without choosing. Nothing here uploads: the
          list the card hands back is where the app takes over.
        </p>
      }
    />
  );
}

export default FileUploadPlayground;
