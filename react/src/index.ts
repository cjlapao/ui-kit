// Components
export * from "./components";
export { default as ContentActions, type ContentActionsProps } from "./components/ContentActions";

// Contexts
// Contexts
export * from "./contexts";
export * from "./contexts/BottomSheetContext";

// Hooks
export * from "./hooks";

// I18n (engine in common/i18n; the provider + hooks land in Phase 3)
export * from "./i18n";

// Theme
export * from "./theme";

// Utilities
export * from "./utils";

// Types
export * from "./types";
export * from "./components/MetricBar";

// Controls — types from internal components not yet in the main barrel
export type { KeyValuePair } from "./components/KeyValueArrayField";
export type {
  StepStatus,
  StepperOrientation,
  StepperConnector,
  StepperConnectorAlign,
  StepperProgressBarPosition,
  StepperNodeCorner,
  StepperLoaderType,
} from "./components/Stepper";

// Icons — explicit re-exports of IconName type + iconRegistry (SVG components are re-exported via "./icons" above)
export type { IconName } from "./icons/registry";
export { iconRegistry } from "./icons/registry";
export { registerIcons } from "./icons/customRegistry";
export type { IconComponent } from "./icons/customRegistry";

// Default exports not covered by `export *`
export { default as MultiToggle } from "./components/MultiToggle";
export { default as IconToggleGroup } from "./components/IconToggleGroup";

// Icon components — explicit re-exports for Rollup compatibility
// (these are available via `export * from "./icons"` but Rollup can't
// statically resolve nested `export *` chains, so we list the ones
// consumed by the demo app here)
export { Sun } from "./icons/components/Sun";
export { Moon } from "./icons/components/Moon";
export { ThemeAuto } from "./icons/components/ThemeAuto";
export { Rocket } from "./icons/components/Rocket";
export { ViewGrid } from "./icons/components/ViewGrid";
export { Globe } from "./icons/components/Globe";

export { Inspector } from "./components/Inspector";
export type { InspectorProps } from "./components/Inspector";

export { NetworkGraph, findNetworkPath } from "./components/NetworkGraph";
export type { NetworkGraphNode, NetworkGraphEdge, NetworkGraphCommunity, NetworkGraphViewport, NetworkGraphProps, NetworkGraphSelectionInfo, NetworkGraphInspectorHelpers } from "./components/NetworkGraph";
