import React from "react";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
  type KeyboardBinding,
  type PropDoc,
} from "../../shared/A11ySections";
import { EcgMonitorPlayground } from "./EcgMonitorPlayground";
import { announcedName } from "./ecgMonitorFixture";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import FullWidthGrid from "./examples/FullWidthGrid";
import fullWidthGridCode from "./examples/FullWidthGrid.tsx?raw";
import CustomLine from "./examples/CustomLine";
import customLineCode from "./examples/CustomLine.tsx?raw";

/**
 * The component's own members, one row each, in the order the interface declares
 * them. `ecgMonitorSnippet.test.ts` fails if this list and `EcgMonitorProps` ever
 * hold different names, and prints the source through it.
 */
export const ECG_PROPS: PropDoc[] = [
  {
    name: "state",
    type: `"healthy" | "warning" | "unhealthy"`,
    default: `"healthy"`,
    description: (
      <>
        Picks both the colour and the rhythm. The colour comes from the exported{" "}
        <C>ECG_STATE_COLORS</C>; the rhythm comes from five summed Gaussians, except
        that <C>unhealthy</C> returns a flat zero before any of them are read
        (<C>EcgMonitor.tsx:45</C>), so a down service is a flat line in red rather
        than no line at all. <C>warning</C> is the only state that adds baseline
        wander (<C>:50</C>).
      </>
    ),
  },
  {
    name: "bpm",
    type: "number",
    default: "60",
    description: (
      <>
        Beats per minute, clamped into 20…240 where the sample is taken
        (<C>:134</C>) — outside that range the trace repeats the nearest allowed
        rhythm instead of going faster or slower. A beat is <C>60000 / bpm</C>{" "}
        milliseconds of simulation, not of wall clock.
      </>
    ),
  },
  {
    name: "width",
    type: "number",
    default: "600",
    description: (
      <>
        CSS pixels, and therefore the length of history on screen: the trace is drawn
        at a fixed 120 px per simulated second, so 600 px shows five seconds and 240
        px shows two. Below 240 px the buffer still holds two seconds, which squeezes
        the pixels per second up rather than shortening the window
        (<C>:232-233</C>). Ignored once <C>useFullWidth</C> takes over the CSS box,
        but the buffer is still sized from the measured width.
      </>
    ),
  },
  {
    name: "height",
    type: "number",
    default: "160",
    description: (
      <>
        CSS pixels. Never becomes <C>100%</C>, even with <C>useFullWidth</C>. The
        baseline sits at 55% of it and one unit of signal is 34% of it, so the trace
        is drawn slightly below centre and a full-amplitude QRS fits with room to
        spare.
      </>
    ),
  },
  {
    name: "lineColor",
    type: "string",
    description: (
      <>
        Overrides the state colour for the grid, the halo and the core stroke
        together (<C>:145-148</C>). There is no <C>undefined</C> to fall back on: the
        value is handed to the canvas as written, so a string the canvas cannot parse
        is a string the canvas was handed.
      </>
    ),
  },
  {
    name: "lineGlowIntensity",
    type: "number",
    default: "0.6",
    description: (
      <>
        Clamped to 0…1 (<C>:149</C>), then used three ways at once: a halo pass of{" "}
        <C>coreWidth + glow * 6</C> at alpha <C>0.28 * glow</C>, a core{" "}
        <C>shadowBlur</C> of <C>glow * 20</C>, and nothing at all when the clamp
        lands on zero — at zero the halo pass is skipped entirely
        (<C>:205-212</C>) rather than drawn invisibly.
      </>
    ),
  },
  {
    name: "lineWidth",
    type: "number",
    default: "2",
    description: (
      <>
        Clamped to 0.5…8 (<C>:150</C>). The halo is expressed relative to this value,
        so a thicker core drags a thicker halo with it.
      </>
    ),
  },
  {
    name: "useFullWidth",
    type: "boolean",
    default: "false",
    description: (
      <>
        Switches the inline style from <C>{`${"{ width }"}`}px</C> to{" "}
        <C>{"width: '100%'"}</C> and adds <C>w-full</C> to the class list
        (<C>:284-288</C>). The component has no container query of its own: the canvas
        is stretched by CSS, and a <C>ResizeObserver</C> is what tells the kit to
        re-size the backing store and refill the buffer.
      </>
    ),
  },
  {
    name: "showGrid",
    type: "boolean",
    default: "false",
    description: (
      <>
        ECG paper: minor lines every <C>120 / 25</C> px at alpha 0.05 and a major line
        every fifth at 0.12, stroked in the trace colour, not in a grey of its own
        (<C>:152-181</C>). Painted before the trace, so the line runs over it.
      </>
    ),
  },
];

/**
 * The component installs nothing: no key handler, no focus handler, no
 * <C>tabIndex</C>. The rows below document the absence, which is what a reader
 * navigating by keyboard needs to know; the scan that proves it is in
 * <C>ecgMonitorPreview.test.tsx</C>.
 */
export const KEYBOARD_BINDINGS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action: (
      <>
        Skips the monitor entirely. A <C>canvas</C> is not focusable and the
        component adds no <C>tabIndex</C>, so focus moves from whatever precedes it to
        whatever follows.
      </>
    ),
  },
  {
    keys: ["Any"],
    action: (
      <>
        Nothing to lose. <C>EcgMonitor.tsx</C> compares no key and registers no
        listener, so a key pressed while the monitor is on screen is handled by the
        page around it, exactly as it would be if the canvas were an image.
      </>
    ),
  },
];

export const EcgMonitorPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="ECG Monitor"
      description="A canvas ECG trace for service health — a steady rhythm when healthy, a jittered one when degraded, a flatline when down. The trace redraws every animation frame and falls back to a static frame under prefers-reduced-motion."
    />
    <EcgMonitorPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="States"
        description="The three health states side by side — one trace generator, three rhythms and colours."
        code={statesCode}
        filename="States.tsx"
      >
        <States />
      </ExampleCard>
      <ExampleCard
        title="Full width with grid"
        description="useFullWidth stretches the trace to its container; showGrid adds the ECG-paper lines behind it."
        code={fullWidthGridCode}
        filename="FullWidthGrid.tsx"
      >
        <FullWidthGrid />
      </ExampleCard>
      <ExampleCard
        title="Custom line"
        description="Override the state colour with lineColor and push the glow and stroke weight for a bolder readout."
        code={customLineCode}
        filename="CustomLine.tsx"
      >
        <CustomLine />
      </ExampleCard>
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        How a frame gets painted
      </h2>
      <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
        One effect runs for the life of the node — its dependency list is empty, so
        changing a prop never restarts it. Props are copied into a ref on every render
        instead, which is how a new state or a new rate takes effect on the next frame
        without tearing the canvas down: the ring buffer, the write head and the
        animation handle all survive.
      </p>
      <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
        The simulation runs on its own clock. Each frame asks for the elapsed time,
        refuses to advance the simulation by more than 100 ms no matter how long the
        gap really was, converts the elapsed milliseconds into sample indices and
        fills the ring up to that index. A frame that arrives late therefore does not
        skip ahead: the ring gains the samples the simulation could afford, so the
        trace keeps crawling across the canvas instead of jumping, and a throttled
        background tab shows the same picture as a foreground one — just later.
      </p>
      <A11yCode
        filename="EcgMonitor.tsx"
        code={`// one effect, no dependencies: the canvas outlives every prop change
const propsRef = useRef({ state, lineColor, lineGlowIntensity, lineWidth, bpm, showGrid });
propsRef.current = { state, lineColor, lineGlowIntensity, lineWidth, bpm, showGrid };

useEffect(() => {
  const ctx = canvas.getContext("2d");
  const reduceMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // ... resize() measures the box, sizes the store and fills the ring ...
  if (!reduceMotion && typeof requestAnimationFrame === "function") {
    rafId = requestAnimationFrame(frame);
  }
}, []);`}
      />
      <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
        Three things stop a frame from being painted, and all three are visible in the
        readout above: no 2D context, and a canvas with no box —{" "}
        <C>resize()</C> returns before it sizes anything when the measured width or
        height is zero, and <C>draw()</C> refuses to run until the ring holds at least
        two samples. Reduced motion is different again: it never starts the frame
        loop, but <C>resize()</C> still paints one static frame, which is what the
        header means by a static fallback.
      </p>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The canvas is announced, not skipped. The component renders it as{" "}
          <C>role=&quot;img&quot;</C> with an <C>aria-label</C> it writes itself:{" "}
          <C>{announcedName("healthy")}</C> for the healthy state — the phrase, a comma,
          and then the raw state identifier. There is no wrapper, no visually hidden
          text and no live region, so the state is only heard where the image name is
          read; a monitor that changes from healthy to down announces nothing when it
          changes.
        </p>
        <p>
          The name is consumer-overridable, and deliberately so: the props extend{" "}
          <C>{"React.HTMLAttributes<HTMLCanvasElement>"}</C> and the rest spread is
          applied <em>after</em> the component&apos;s own <C>role</C> and{" "}
          <C>aria-label</C>, so passing either one replaces it rather than competing
          with it. That is the hook for translating the name or naming the service
          being watched.
        </p>
        <p>
          Nothing else about the picture is conveyed. The rhythm, the rate, the glow
          and the grid are pixels only; a reader is told the service is unhealthy, and
          not that it is flatlining or merely wandering. The colour and the waveform
          carry the same information the name carries, so the state word is the whole
          of what survives into the accessibility tree.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard Support">
        <p>
          The monitor is a picture with an animation loop. It compares no key,
          registers no listener and is not focusable, so there is nothing to operate:
          no pause, no scrub, no speed control, and the page&apos;s own keyboard
          behaviour is undisturbed by it.
        </p>
        <KeyboardSupportTable bindings={KEYBOARD_BINDINGS} />
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          The component authors one sentence, and it is English in every locale:
          the image name is built by template at render time, and the only piece that
          varies is the state identifier, which is inserted untranslated — a German
          reader hears the English word <C>healthy</C> inside an otherwise German
          page. Nothing about it consults a catalogue, so no locale file contains the
          phrase and none can change it.
        </p>
        <p>
          Everything else the component produces is either a number or a colour, and
          no number is ever rendered as text: the beats-per-minute prop is consumed by
          the simulator and never printed, so there is no unit to translate and no
          locale-dependent formatting anywhere in the tree.
        </p>
        <p>
          The translation surface is therefore the one prop that overrides the name.
          Pass a translated <C>aria-label</C> — the props are spread last, so it wins
          — and consider naming the service rather than the widget, because the state
          token that follows the comma is the component&apos;s own vocabulary, not the
          reader&apos;s.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-4">
      {/* `PropsTable` brings its own heading, which names the interface. */}
      <PropsTable title="EcgMonitorProps" props={ECG_PROPS} />
      <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
        The component also extends the canvas element&apos;s own attributes, so
        <C>className</C>, <C>id</C>, <C>style</C> and an overriding <C>aria-label</C>{" "}
        all pass through to the node. The exported <C>ECG_STATE_COLORS</C> is the
        colour table the trace uses, and <C>sampleEcg</C> is the same generator the
        ring buffer is filled from — a caller that wants to draw a static preview of
        the rhythm without a canvas can sample it directly.
      </p>
    </section>
  </div>
);

export default EcgMonitorPage;
