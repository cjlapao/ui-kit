import { useState } from "react";
import { AiRobot, ColorSwatches, type AiRobotIdentity, type AiRobotSize, type AiRobotVariant, type TrueColor } from "@cjlapao/ui-kit";
import { Control, PlaygroundPanel, SelectControl, ToggleRow } from "../../shared/PlaygroundPanel";
import { ControlAccordion } from "../../shared/ControlAccordion";
import { controlSizeOptions, trueColorOptions } from "../../shared/options";

const activeToneOptions = [{ value: "inherit", label: "Match tone" }, ...trueColorOptions];

export function AiRobotPlayground() {
  const [size, setSize] = useState<AiRobotSize>("xl");
  const [tone, setTone] = useState<TrueColor>("blue");
  const [identity, setIdentity] = useState<AiRobotIdentity>("bop");
  const [variant, setVariant] = useState<AiRobotVariant>("outline");
  const [paused, setPaused] = useState(false);
  const [hoverable, setHoverable] = useState(true);
  const [active, setActive] = useState(false);
  const [activeTone, setActiveTone] = useState<TrueColor>();
  return <PlaygroundPanel controls={<ControlAccordion groups={[
    { id: "appearance", title: "Appearance", controls: <>
      <SelectControl label="Identity" value={identity} options={[{ value: "bop", label: "Bop" }, { value: "bip", label: "Bip" }, { value: "bit", label: "Bit" }, { value: "hex", label: "Hex" }, { value: "io", label: "Io" }, { value: "andy", label: "Andy" }, { value: "spark", label: "Spark" }, ...["pixel", "orbit", "nova", "echo", "dash", "mochi", "gizmo", "maestro", "switch", "relay", "scout", "merit", "routing"].map(value => ({ value, label: value[0].toUpperCase() + value.slice(1) }))]} onChange={value => setIdentity(value as AiRobotIdentity)} />
      <SelectControl label="Size" value={size} options={controlSizeOptions} onChange={value => setSize(value as AiRobotSize)} />
      <SelectControl label="Variant" value={variant} options={[{ value: "outline", label: "Outline" }, { value: "solid", label: "Solid" }]} onChange={value => setVariant(value as AiRobotVariant)} />
      <Control label="Tone"><ColorSwatches selectable size="sm" value={tone} onSelect={setTone} defaultExpanded /></Control>
    </> },
    { id: "interaction", title: "Interaction", controls: <>
      <ToggleRow label="Change color on hover" checked={hoverable} onChange={setHoverable} />
      <ToggleRow label="Active" checked={active} onChange={setActive} />
      <SelectControl label="Active tone" value={activeTone ?? "inherit"} options={activeToneOptions} onChange={value => setActiveTone(value === "inherit" ? undefined : value as TrueColor)} />
    </> },
    { id: "motion", title: "Motion", controls: <ToggleRow label="Pause animation" checked={paused} onChange={setPaused} /> },
  ]} />} preview={<div className="flex min-h-64 flex-col items-center justify-center gap-4 py-8">
    <AiRobot identity={identity} size={size} tone={tone} variant={variant} hoverable={hoverable} active={active} activeTone={activeTone} paused={paused} label={`${identity[0].toUpperCase() + identity.slice(1)} AI assistant`} />
    <p className="text-sm text-neutral-500">{paused ? "Paused" : "Animated"}</p>
  </div>} />;
}
