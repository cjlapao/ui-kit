import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { AiOrbPlayground } from "./AiOrbPlayground";
import {
  AI_ORB_APPEARANCE_TABLE,
  AI_ORB_PROPS_TABLE,
} from "./aiOrbFixture";
import Presets from "./examples/Presets";
import presetsCode from "./examples/Presets.tsx?raw";
import CompactOrb from "./examples/AudioSource";
import audioCode from "./examples/AudioSource.tsx?raw";
import CompactDefinition from "./examples/CompactDefinition";
import compactCode from "./examples/CompactDefinition.tsx?raw";

export default function AiOrbPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="AI Orb"
        description="A luminous presence for a talking AI. Audio shapes listening waves and solar flares; orbiting planets signal thinking. One Canvas renderer, three presets, no frame-driven React renders."
      />

      <AiOrbPlayground />

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Examples
        </h2>
        <ExampleCard title="Three personalities, one renderer" code={presetsCode} filename="Presets.tsx">
          <Presets />
        </ExampleCard>
        <ExampleCard
          title="Definition at small sizes"
          description="48–128px listening and speaking orbs. Size-aware strokes, brighter flares, fewer details, and restrained glow keep motion readable. Set appearance.definition to 0 to disable the enhancement."
          code={compactCode}
          filename="CompactDefinition.tsx"
        >
          <CompactDefinition />
        </ExampleCard>
        <ExampleCard
          title="Audio sources and compact presence"
          description="The application owns microphone permissions, tracks, playback, and conversation state. The orb borrows sources and never plays audio."
          code={audioCode}
          filename="AudioSource.tsx"
        >
          <CompactOrb />
        </ExampleCard>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          What the orb puts on the page
        </h2>
        <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          Three elements, and only one of them is the animation. The root is a <C>span</C> with{" "}
          <C>display: inline-block</C>, a width from <C>size</C>, <C>aspect-ratio: 1</C> and{" "}
          <C>maxWidth: 100%</C>. Inside it sits a second <C>span</C> carrying the core as a CSS{" "}
          <C>radial-gradient</C> at <C>{'inset: "34%"'}</C>, and then the <C>canvas</C> the renderer
          paints. The gradient span exists so a canvas that never gets a 2D context — a headless
          browser, an exhausted context limit — still shows a sphere.
        </p>
        <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          That CSS core is painted from the same resolved colours as the canvas but ignores{" "}
          <C>appearance.glow</C> entirely: it is always full strength. Set glow to 0 and the halo on
          the canvas goes transparent while the gradient behind it keeps burning. The playground
          shows it, and the Code view prints the <C>appearance</C> object that produced it.
        </p>
        <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          The <C>canvas</C> is measured, not assumed: its backing store is the wrapper&apos;s measured
          width times the device pixel ratio, capped at the tier&apos;s own maximum and then at 1024 a
          side. That cap is the reason <C>quality</C> looks like nothing on a 1× display — the tiers
          differ there only in frame rate and in how many particles, flares and rings the renderer
          lets itself draw.
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          What moves, and what stops it
        </h2>
        <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          One <C>requestAnimationFrame</C> loop, throttled to the quality tier&apos;s frame rate, and
          it never calls <C>setState</C>: the animation writes pixels and nothing else, which is why
          the orb can run beside a form without disturbing a caret. A frame advances a private clock by
          the elapsed time times <C>motionIntensity</C>, and every wave, flare and orbiting particle
          is a function of that clock.
        </p>
        <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          In <C>state="thinking"</C>, the listening rings become elliptical orbits that slowly tilt left and right.
          Each carries one glowing planet, with inner planets moving faster than outer ones.
          Thinking never samples audio. Compact orbs keep two clear paths with larger planets;
          pause and reduced motion retain a static constellation.
        </p>
        <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          The loop declines to run for four reasons, and they are worth naming because they are the
          behaviours people think are bugs: <C>paused</C> is on, the document is hidden, the orb has
          scrolled out of view, or the reader prefers reduced motion. In all four the orb still draws —
          one frame per prop change — but the clock no longer advances, the audio is not sampled, and
          a state change snaps the rings and flares on at full strength instead of easing in over a
          quarter of a second. That static frame is state-specific on purpose: a paused speaking orb
          still looks like it is speaking.
        </p>
        <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          <C>definition</C> is not a resolution setting either. The renderer measures how far below
          240 CSS pixels the orb is actually being displayed, and spends that fraction on thicker
          strokes, a larger core, brighter flares and a softer halo. Past the halfway point of that
          range — below 152 pixels — it also trades detail for weight, dropping to two rings and four
          surface loops however many the quality tier allows. A 48-pixel orb with <C>definition: 0</C>{" "}
          therefore keeps the hairline floor every stroke carries and lets it scale with the canvas,
          which is how a listening ring ends up a fifth of a device pixel wide.
        </p>
        <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          <C>size</C> is guarded in the render, not the printer: 0, a negative number,{" "}
          <C>NaN</C> and <C>Infinity</C> all display at 240 while the prop still says what was asked
          for. That is the right order — the invalid value is what the application wrote, and the
          fallback is what the component decided.
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          The resource it borrows
        </h2>
        <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          The orb never asks for a microphone and never plays anything. It is handed an{" "}
          <C>AnalyserNode</C> or a <C>MediaStream</C>. A stream gets an <C>AudioContext</C> of the
          adapter&apos;s own, which the adapter closes when the source changes or the orb unmounts; a
          borrowed analyser is left connected, because the application is still using it.{" "}
          <C>fftSize</C> may change under the adapter — it re-reads it per sample rather than trusting
          the buffer it allocated.
        </p>
        <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          Sampling is quiet by design in three situations: an idle orb never calls{" "}
          <C>sample()</C> at all, so a source attached while nothing is happening costs nothing; a
          paused or offscreen orb is not animating, and only an animating frame asks for audio; and a
          suspended context is not an error — it returns silence and the orb keeps its ambient motion.
          <C>onAudioError</C> fires at most once per source, whether the setup threw or the analyser
          did.
        </p>
        <A11yCode
          filename="OrbAudio.ts"
          code={`// The application owns the permission, the graph and the tracks.\nconst analyser = context.createAnalyser();\nanalyser.fftSize = 256;\nsourceNode.connect(analyser);\n\n// The orb borrows it and never plays it.\n<AiOrb state="speaking" audioSource={analyser} label="Assistant speaking" />`}
        />
      </section>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            Supply <C>label</C> to expose an image with an accessible name. Omit{" "}
            <C>label</C> for a decorative orb. Canvas frames and audio levels are never announced.
            Reduced motion renders a static state-specific visual.
          </p>
          <p>
            The switch is one line in the render and it is absolute: with a name the wrapper is{" "}
            <C>role="img"</C> carrying that <C>aria-label</C>; without one — including an empty string
            — the wrapper is <C>aria-hidden</C>, so the orb is not in the accessibility tree at all and
            the caption beside it has to say what is happening. An empty string counts as no name, so a
            template that fills <C>label</C> from a translation which came back blank produces a
            decorative orb rather than an unnamed image.
          </p>
          <p>
            Both the canvas and the CSS core span are <C>aria-hidden</C> unconditionally, so a labelled
            orb is announced once, by its wrapper, and never twice.
          </p>
          <A11yCode
            code={'<AiOrb state="listening" label="Assistant listening" />\n<AiOrb preset="ember" /> // Decorative; use adjacent status text.'}
          />
        </A11yTopic>

        <A11yTopic title="Keyboard Support">
          <p>
            The orb has no interactive controls or keyboard bindings. Playground controls use native
            keyboard behavior. There is nothing in the component, the renderer or the audio adapter for
            a key to reach: no key, pointer or focus handler is registered anywhere. The listeners the
            animation does add are the document&apos;s visibility change, the window&apos;s resize, and
            the reduced-motion media query — none of them user input.
          </p>
          <KeyboardSupportTable
            bindings={[
              {
                keys: ["Tab"],
                action: (
                  <>
                    Not a stop. The orb takes no keys and shows no focus ring: its only focusable node
                    is the <C>canvas</C>, and that carries <C>{'tabIndex={-1}'}</C>, so it can be focused
                    only by script — and it is <C>aria-hidden</C>, so focusing it announces nothing. The
                    playground&apos;s own controls are ordinary kit controls and behave as such.
                  </>
                ),
              },
            ]}
          />
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            The application supplies localized labels and status text. The orb draws no text, and the
            built-in catalogues have no entries for it. One sentence in the implementation is English
            and hard-coded: the error the audio adapter throws when the browser has no{" "}
            <C>AudioContext</C>. It reaches the application as an <C>Error</C> through{" "}
            <C>onAudioError</C> and is the application&apos;s to translate — the orb will not print it,
            or anything else, by itself.
          </p>
          <p>
            <C>label</C> is the string to localise, and it is the whole accessible name: phrase it as
            the state, not as the widget, and when the orb is decorative put that phrase in adjacent
            text instead. Number-only values are safe in either case, since nothing in the orb is
            formatted.
          </p>
          <p>
            Nothing about the picture is direction-dependent. The geometry is radial and the CSS is
            percentages — <C>{'inset: "34%"'}</C> and a highlight at 35% 30% — with no left or right
            anywhere, so an RTL page renders the identical orb. Nothing mirrors, and nothing needs to.
          </p>
        </A11yTopic>
      </A11ySection>

      <section className="flex flex-col gap-4">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          API
        </h2>
        <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          Every member of <C>AiOrbProps</C>, with the defaults the component itself applies in its
          destructuring rather than the ones a description happened to mention. Two exported maps back
          most of them: <C>AI_ORB_PRESETS</C> for the three presets and <C>AI_ORB_QUALITY</C> for the
          three render tiers, both re-exported from the kit so a page can build its own pickers from the
          same numbers the renderer reads.
        </p>
        <PropsTable title="AiOrb" props={AI_ORB_PROPS_TABLE} />
        <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          <C>appearance</C> overrides the chosen preset member by member. A colour that is not{" "}
          <C>#RGB</C> or <C>#RRGGBB</C> is discarded rather than applied, and a non-finite number falls
          back to the preset — both silently, which is why the playground hands the kit exactly what was
          typed and lets the page say what comes of it.
        </p>
        <PropsTable title="AiOrbAppearance" props={AI_ORB_APPEARANCE_TABLE} />
      </section>
    </div>
  );
}
