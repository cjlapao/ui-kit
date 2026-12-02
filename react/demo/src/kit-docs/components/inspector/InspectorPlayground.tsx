import { useState } from "react";
import {
  Button,
  IconButton,
  Inspector,
  type PanelVariant,
  type SurfacePadding,
  type SurfaceTone,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground";
import { defaultDeclarations, usePlayground } from "../../shared/playground";
import type {
  PlaygroundCodeContext,
  PlaygroundPreviewProps,
} from "../../shared/playground/schema";
import { ORDERS, STATUS_TONE, type Order } from "./inspectorFixture";
import { inspectorConfig } from "./inspectorPlayground";

/**
 * The playground itself.
 *
 * `open` is the host's, so the stage keeps its own copy seeded from the
 * Code view — the way a parent doing its job looks from the reader's side —
 * and clicking a row re-opens the dock just like the real component. The
 * printed decisions (`longDetails`, the mode of the dock chrome) remount the
 * stage, because they change what the snippet, and only the snippet, decides.
 */

const defined = <T,>(value: unknown): T | undefined =>
  value === undefined || value === null || value === "auto"
    ? undefined
    : (value as T);

const StageBody: React.FC<PlaygroundPreviewProps> = ({ state }) => {
  const [selected, setSelected] = useState<Order | null>(ORDERS[0]);
  const [open, setOpen] = useState(state.open !== false);
  const [reported, setReported] = useState<number | null>(null);
  const title = String(state.inspectorTitle ?? "").trim();
  const long = state.longDetails === true;
  const resizable = state.inspectorResizable === true;
  return (
    <div className="w-full" style={state.fullHeight === true ? { height: 320 } : undefined}>
      <Inspector
        open={open}
        onClose={() => setOpen(false)}
        bodyAriaLabel="Orders"
        stackBelow={Number(state.stackBelow ?? 480)}
        fullHeight={state.fullHeight === true}
        fullWidth={state.fullWidth !== false}
        bodyVariant={String(state.bodyVariant ?? "none") as PanelVariant}
        bodyTone={defined<SurfaceTone>(state.bodyTone)}
        bodyPadding={String(state.bodyPadding ?? "sm") as SurfacePadding}
        inspectorTitle={title === "" ? undefined : title}
        inspectorHeaderExtra={
          state.showHeaderExtra === true ? (
            <IconButton
              icon="Copy"
              size="sm"
              variant="ghost"
              aria-label="Copy tracking number"
              tooltip="Copy tracking number"
              onClick={() => {}}
            />
          ) : undefined
        }
        onInspectorCenter={state.showCenter === true ? () => setOpen(true) : undefined}
        inspectorActions={
          state.showActions === true ? (
            <Button size="sm" fullWidth variant="soft" onClick={() => {}}>
              Archive order
            </Button>
          ) : undefined
        }
        inspectorPadding={String(state.inspectorPadding ?? "sm") as SurfacePadding}
        inspectorVariant={defined<PanelVariant>(state.inspectorVariant)}
        inspectorTone={defined<SurfaceTone>(state.inspectorTone)}
        inspectorResizable={resizable}
        inspectorWidth={resizable ? Number(state.inspectorWidth ?? 280) : undefined}
        inspectorMinWidth={resizable ? Number(state.inspectorMinWidth ?? 180) : undefined}
        inspectorMaxWidth={resizable ? Number(state.inspectorMaxWidth ?? 900) : undefined}
        onInspectorWidthChange={state.reportWidth === true ? setReported : undefined}
        disabled={state.disabled === true}
        inspectorContent={
          selected && (
            <div className="space-y-2 px-4 py-3 text-sm">
              <p className="text-base font-semibold">{selected.customer}</p>
              <p className="text-xs text-neutral-500">
                <span className={STATUS_TONE[selected.status]}>{selected.status}</span> ·{" "}
                {selected.total} · placed {selected.placed}
              </p>
              {long &&
                selected.items.map((item) => (
                  <p key={item.name} className="flex justify-between gap-3 text-xs">
                    <span>
                      {item.qty} × {item.name}
                    </span>
                    <span className="text-neutral-500">{item.price}</span>
                  </p>
                ))}
              {long && (
                <p className="text-xs text-neutral-500">
                  The dock scrolls; the header and footer stay pinned.
                </p>
              )}
              {state.reportWidth === true && reported !== null && (
                <p className="tabular-nums text-xs text-neutral-500">width: {reported} px</p>
              )}
            </div>
          )
        }
      >
        <table className="w-full text-left text-sm">
          <tbody>
            {ORDERS.map((order) => (
              <tr
                key={order.id}
                onClick={() => {
                  setSelected(order);
                  setOpen(true);
                }}
                className="cursor-pointer border-b border-neutral-100 last:border-0 dark:border-neutral-800"
              >
                <td className="py-2 pr-3 font-medium">#{order.id}</td>
                <td className="py-2 pr-3">{order.customer}</td>
                <td className={`py-2 pr-3 ${STATUS_TONE[order.status]}`}>{order.status}</td>
                <td className="py-2 text-right">{order.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Inspector>
    </div>
  );
};

export const InspectorPlaygroundStage: React.FC<PlaygroundPreviewProps> = (props) => {
  const key = `${props.state.open}:${props.state.longDetails}:${props.state.disabled}`;
  return <StageBody key={key} {...props} />;
};

export const inspectorCode = ({
  state,
  h,
}: PlaygroundCodeContext): string => {
  const imports = ["Inspector"];
  if (state.showActions === true) imports.push("Button");
  if (state.showHeaderExtra === true) imports.push("IconButton");
  const decls = [...defaultDeclarations(inspectorConfig, state, h)];
  if (state.showCenter === true) {
    decls.push(
      h.const("handleCenter", {
        source: "() => {\n  // Your selection, your centre — the dock only calls back.\n}",
        label: "Center callback",
      }),
    );
  }
  if (state.reportWidth === true) {
    decls.push(
      h.const("handleWidthChange", {
        source: "(width: number) => {\n  // Persist the width the reader dragged the dock to.\n}",
        label: "Resize callback",
      }),
    );
  }
  const props = h.props();
  props.push(`inspectorContent={${h.source("dockDetails")}}`);
  const element = h.element("Inspector", props, 0, h.source("bodyTable"));
  const body = `export default function Demo() {\n  const [selected, setSelected] = useState<Order | null>(ORDERS[0]);\n  const [open, setOpen] = useState(${state.open === true});\n  return (\n${h.indent(element, 4)}\n  );\n}`;
  const code = h.snippet({ imports, decls, body });
  return `import { useState } from "react";\nimport { ORDERS, type Order } from "./inspectorFixture";\n${code}`;
};

export const InspectorPlayground: React.FC = () => {
  const playground = usePlayground(inspectorConfig);
  const { state } = playground;
  return (
    <Playground
      playground={playground}
      preview={InspectorPlaygroundStage}
      code={inspectorCode}
      filename="Inspector.tsx"
      hint={
        <>
          <code>Inspector</code> is the split the kit&rsquo;s own components use
          internally — <code>Panel</code> on the left, <code>InspectorDock</code>{" "}
          on the right — opened by the host, never by itself. <code>open</code>{" "}
          is required and controlled (<code>Inspector.tsx:197</code>): clicking a
          row here calls back into this page, which owns the value.
          <br />
          <strong>Chrome.</strong> The header only exists with something to
          show (<code>InspectorDock.tsx:103</code>) — title, extras, center,
          close each opt in; the close button rides on <code>onClose</code>.
          The footer is pinned below the scroll, outside it, only when{" "}
          <code>inspectorActions</code> is given. <code>inspectorPadding</code>{" "}
          insets the header, footer and the body&rsquo;s vertical edge — the
          body content stays flush left and right.
          <br />
          {state.fullHeight === true ? (
            <>
              <code>fullHeight</code> makes both panes fill this stage; the
              body brings its own scroller. Without it, height comes from the
              content.
            </>
          ) : (
            <>
              Height comes from the body content; the dock stretches to match
              (the aside&rsquo;s <code>0fr→1fr</code> reveal is the same
              animation NetworkGraph uses). Switch on <code>fullHeight</code>{" "}
              to fill a parent of defined height instead.
            </>
          )}
          <br />
          {state.inspectorResizable === true ? (
            <>
              The handle renders only open, unstacked and enabled. It clamps
              to <code>inspectorMinWidth</code>…<code>inspectorMaxWidth</code>{" "}
              and to the root&rsquo;s own width, and reports every change to{" "}
              <code>onInspectorWidthChange</code>.
            </>
          ) : (
            <>
              No handle renders — <code>inspectorResizable</code> is off by
              default, like every built-in host. Turn it on to drag (or focus
              the handle and use the arrows).
            </>
          )}
          <br />
          Below <code>stackBelow</code> px of root width the dock stacks under
          the body and the handle steps aside — shrink the browser to try it.
        </>
      }
    />
  );
};

export default InspectorPlayground;
