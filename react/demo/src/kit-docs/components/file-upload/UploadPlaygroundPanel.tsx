import { useState } from "react";
import { FileUpload } from "@cjlapao/ui-kit";
import type {
  ButtonVariant,
  ButtonWeight,
  ControlSize,
  SurfaceCorner,
  SurfacePadding,
  SurfaceTone,
  SurfaceVariant,
  TrueColor,
} from "@cjlapao/ui-kit";
import { SurfaceToneSwatches } from "../../shared/SurfaceToneControl";
import { HueControl } from "../../shared/HueControl";
import { Control, PlaygroundPanel, SelectControl, ToggleRow } from "../../shared/PlaygroundPanel";
import { ControlAccordion } from "../../shared/ControlAccordion";
import { EventLogControl, useEventLog } from "../../shared/EventLog";
import {
  buttonVariantOptions,
  buttonWeightOptions,
  controlSizeOptions,
  panelCornerOptions,
  panelPaddingOptions,
  surfaceVariantOptions,
} from "../../shared/options";

/**
 * File Upload’s legacy panel.
 *
 * It began life shared with Identity Picker, which drew both upload surfaces
 * from one set of controls so the two could be compared on the same scales; the
 * card now has its own playground, so what remains here is the uploader.
 */
export function UploadPlaygroundPanel() {
  const [variant, setVariant] = useState<SurfaceVariant>("outlined");
  const [tone, setTone] = useState<SurfaceTone>("none");
  const [corner, setCorner] = useState<SurfaceCorner>("rounded-md");
  const [padding, setPadding] = useState<SurfacePadding>("sm");
  // The card on a background of its own tint needs the forced first nesting
  // step before the eye can find it.
  const [raisedSurface, setRaisedSurface] = useState(false);
  const [size, setSize] = useState<ControlSize>("md");
  const [compact, setCompact] = useState(true);
  const [disabled, setDisabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [multiple, setMultiple] = useState(false);
  // The browse action's own look. `auto`/undefined are decisions, not blanks: they leave
  // each on FileUpload's default — soft, normal weight, and the card's tone as the accent.
  const [browseVariant, setBrowseVariant] = useState<ButtonVariant | "auto">("auto");
  const [browseWeight, setBrowseWeight] = useState<ButtonWeight | "auto">("auto");
  const [browseColor, setBrowseColor] = useState<TrueColor | undefined>(undefined);
  const [browseFullWidth, setBrowseFullWidth] = useState(false);
  const [accept, setAccept] = useState("all");
  const [files, setFiles] = useState<File[]>([]);
  const [log, pushLog] = useEventLog();

  const surface = {
    variant,
    tone,
    corner,
    padding,
    raisedSurface,
    size,
    compact,
    disabled,
    loading,
    error: error ? "An example validation error. Please choose another file." : undefined,
  };

  return (
    <PlaygroundPanel
      controls={
        <div className="space-y-3">
          <ControlAccordion
            groups={[
              {
                id: "core",
                title: "Core",
                controls: (
                  <>
                    <ToggleRow label="Compact layout" checked={compact} onChange={setCompact} />
                    <SelectControl
                      label="Variant"
                      options={surfaceVariantOptions}
                      value={variant}
                      onChange={(value) => setVariant(value as SurfaceVariant)}
                    />
                    <SelectControl
                      label="Size"
                      options={controlSizeOptions}
                      value={size}
                      onChange={(value) => setSize(value as ControlSize)}
                    />
                    <Control label="Tone">
                      <SurfaceToneSwatches value={tone} onSelect={setTone} />
                    </Control>
                    <SelectControl
                      label="Corner"
                      options={panelCornerOptions}
                      value={corner}
                      onChange={(value) => setCorner(value as SurfaceCorner)}
                    />
                    <SelectControl
                      label="Padding"
                      options={panelPaddingOptions}
                      value={padding}
                      onChange={(value) => setPadding(value as SurfacePadding)}
                    />
                    <ToggleRow label="Raised surface" checked={raisedSurface} onChange={setRaisedSurface} />
                  </>
                ),
              },
              {
                id: "browse",
                title: "Browse button",
                controls: (
                  <>
                    <SelectControl
                      label="Variant"
                      options={[{ label: "Auto — soft", value: "auto" }, ...buttonVariantOptions]}
                      value={browseVariant}
                      onChange={(value) => setBrowseVariant(value as ButtonVariant | "auto")}
                    />
                    <SelectControl
                      label="Weight"
                      options={[{ label: "Auto — normal", value: "auto" }, ...buttonWeightOptions]}
                      value={browseWeight}
                      onChange={(value) => setBrowseWeight(value as ButtonWeight | "auto")}
                    />
                    <HueControl
                      label="Color"
                      value={browseColor}
                      onChange={setBrowseColor}
                      autoLabel="Auto — the card’s tone"
                    />
                    <ToggleRow label="Full width" checked={browseFullWidth} onChange={setBrowseFullWidth} />
                    <p className="text-xs text-neutral-500">
                      Size, the disabled/loading lock and the click that opens the picker stay the
                      component’s own.
                    </p>
                  </>
                ),
              },
              {
                id: "states",
                title: "States",
                controls: (
                  <>
                    <ToggleRow label="Disabled" checked={disabled} onChange={setDisabled} />
                    <ToggleRow label="Loading" checked={loading} onChange={setLoading} />
                    <ToggleRow label="Error" checked={error} onChange={setError} />
                  </>
                ),
              },
              {
                id: "files",
                title: "Files",
                controls: (
                  <>
                    <ToggleRow label="Multiple files" checked={multiple} onChange={setMultiple} />
                    <SelectControl
                      label="Accept"
                      value={accept}
                      onChange={setAccept}
                      options={[
                        { value: "all", label: "Any file" },
                        { value: "image/*", label: "Images" },
                        { value: "application/pdf", label: "PDF" },
                      ]}
                    />
                    <p className="text-xs text-neutral-500">
                      Maximum 5 MB per file and 4 files. Multiple selection appends files.
                    </p>
                  </>
                ),
              },
            ]}
          />
          <p className="text-xs text-neutral-500">
            Selection stays local. The app owns upload requests and persisted values.
          </p>
        </div>
      }
      preview={
        <div className="w-full max-w-2xl space-y-4">
          <FileUpload
            {...surface}
            browseButton={{
              ...(browseVariant === "auto" ? null : { variant: browseVariant }),
              ...(browseWeight === "auto" ? null : { weight: browseWeight }),
              ...(browseColor ? { color: browseColor } : {}),
              fullWidth: browseFullWidth,
            }}
            value={files}
            onChange={(value) => {
              setFiles(value);
              pushLog(`onChange → ${value.map((file) => file.name).join(", ") || "empty"}`);
            }}
            onReject={(value) => pushLog(`onReject → ${value.map((item) => item.code).join(", ")}`)}
            multiple={multiple}
            accept={accept === "all" ? undefined : accept}
            maxSize={5 * 1024 * 1024}
            maxFiles={4}
          />
          <p className="text-xs text-neutral-500">Selected: {files.length} file(s)</p>
          <EventLogControl log={log} />
        </div>
      }
    />
  );
}
