import { ActionPanel, Badge, Button, IconButton, Pill } from "@cjlapao/ui-kit";

import { PropsTable } from "../../shared/A11ySections";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
} from "../../shared/A11ySections";
import { ExampleCard } from "../../shared/ExampleCard";
import { PageHeader } from "../../shared/PageHeader";
import { ActionPanelPlayground } from "./ActionPanelPlayground";
import {
  ACTION_PANEL_PROPS_TABLE,
  PANEL_SURFACE_TABLE,
} from "./actionPanelFixture";

const warningCode = `<ActionPanel
  icon="Warning"
  accentColor="amber"
  title={<><Badge>Gate awaiting signoff</Badge> qa-regression-v2</>}
  subtitle="Review required before dispatch"
  description={<>Agent <strong>surveyor</strong> changed SURVEY.md.</>}
  actions={[
    <Button key="inspect" variant="soft">Inspect diff</Button>,
    <Button key="review" color="amber">Review & sign off</Button>,
  ]}
/>`;

const listCode = `<ActionPanel
  icon="Blueprint"
  accent={false}
  variant="outlined"
  title="Queued checks"
  description={<ul>...</ul>}
  actions={[
    <IconButton key="refresh" icon="Refresh" srLabel="Refresh checks" />,
  ]}
/>`;

export default function ActionPanelPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8">
      <PageHeader
        name="Action Panel"
        description="A compact composable surface for warnings, quick actions and short lists — optional accent, icon, three content lines and a consumer-owned action column."
      />

      <ActionPanelPlayground />

      <ExampleCard
        title="Review gate"
        description="A semantic warning can opt into role=status or role=alert. The panel itself stays neutral so it never announces ordinary quick actions unexpectedly."
        filename="ReviewGate.tsx"
        code={warningCode}
      >
        <ActionPanel
          role="status"
          icon="Warning"
          accentColor="amber"
          padding="sm"
          title={
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge size="sm" tone="amber">
                Gate awaiting signoff
              </Badge>
              <span>qa-regression-v2</span>
              <span className="font-mono text-xs font-normal text-neutral-500">
                · Step 3/4
              </span>
            </div>
          }
          subtitle="Review required before dispatch"
          description={
            <span>
              Agent <strong>surveyor</strong> proposed{" "}
              <Pill size="xs" tone="emerald">
                +18 lines
              </Pill>{" "}
              in <code>SURVEY.md</code>.
            </span>
          }
          actions={[
            <Button key="inspect" size="sm" variant="soft" leadingIcon="File">
              Inspect diff
            </Button>,
            <Button key="review" size="sm" color="amber" leadingIcon="Verified">
              Review &amp; sign off
            </Button>,
          ]}
        />
      </ExampleCard>

      <ExampleCard
        title="Compact list"
        description="The description is a React node, so a short list can share the same alignment and action column without adding a second list-specific API."
        filename="QueuedChecks.tsx"
        code={listCode}
      >
        <ActionPanel
          icon="Blueprint"
          iconSize="md"
          accent={false}
          variant="outlined"
          tone="blue"
          padding="sm"
          title="Queued checks"
          subtitle="3 items waiting"
          description={
            <ul className="mt-1 grid gap-1 sm:grid-cols-3">
              {[
                ["Type check", "Ready"],
                ["Unit tests", "Queued"],
                ["Package", "Blocked"],
              ].map(([label, state]) => (
                <li
                  key={label}
                  className="flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                  <span>{label}</span>
                  <span className="text-neutral-400">· {state}</span>
                </li>
              ))}
            </ul>
          }
          actions={[
            <IconButton
              key="refresh"
              icon="Refresh"
              size="sm"
              variant="soft"
              color="blue"
              srLabel="Refresh checks"
              tooltip="Refresh checks"
            />,
          ]}
        />
      </ExampleCard>

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          What the surface is made of
        </h2>
        <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          A panel is one <C>Panel</C> with four parts laid around it: an accent
          edge, an icon chip, a copy column and an action column. The edge is a
          single absolutely painted <C>span</C> at the leading inset, so nothing
          about it — colour, width, or whether it exists — moves a line of text.
          Its width is the one honest consequence of <C>corner</C>: the strip is
          clipped by the radius it sits in, so the two largest radii get a wider
          strip rather than a thinner one, and the token names do not match their
          Tailwind names. <C>rounded-md</C> is a 1rem radius and a 4px edge.
        </p>
        <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          Two scales are deliberately independent. <C>size</C> sets the three
          type sizes and the gaps between them, and never touches the icon box,{" "}
          which is sized by <C>iconSize</C> through the same token table{" "}
          <C>IconButton</C> reads. <C>padding</C> is the compact inset scale,
          narrower than the container scale Panel publishes, because a panel of
          this shape sits in a row beside others of its kind.
        </p>
        <p className="max-w-[70ch] text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          One hue decides three things. The surface takes{" "}
          <C>tone ?? color ?? "none"</C>; the edge and the icon chip take{" "}
          <C>accentColor</C>, falling back to that tone, and an untinted panel to{" "}
          <C>neutral</C>. The hue is looked up in a literal class table, so a name
          that is not one of the twenty-one colours produces an edge with no
          background rather than a grey one — a colour that fails silently is
          harder to notice than one that fails loudly.{" "}
          <C>animateAccent</C> hides the edge until the panel is hovered or holds
          focus within it, and while it does so the copy column steps aside by the
          edge width; the transition is dropped when the reader prefers reduced
          motion, leaving the edge simply absent.
        </p>
        <A11yCode
          filename="Anatomy.tsx"
          code={`<ActionPanel
  // tone ?? color, "none" when both are absent
  tone="amber"
  // accentColor ?? that tone ?? "neutral" — edge and icon chip
  accentColor="amber"
  // the only prop that changes the edge's width
  corner="rounded-md"
  title="Gate awaiting signoff"
  actions={[<Button key="ok">Review</Button>]}
/>`}
        />
      </section>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The component renders a <C>section</C> and adds no role of its own. It
            deliberately carries no alert semantics: consumers choose{" "}
            <C>role="alert"</C>, <C>role="status"</C>, or no live region according
            to context, because a row of quick actions that announces itself on
            mount is noise.
          </p>
          <p>
            What it does add is a name. When <C>title</C> has content it receives
            an <C>id</C> and the section gets <C>aria-labelledby</C> pointing at
            it — so a titled panel is a named region, and an unnamed{" "}
            <C>section</C> is generic to most screen readers and is not a landmark
            at all. A panel with no title is unlabelled unless you pass{" "}
            <C>aria-labelledby</C> or <C>aria-label</C> yourself; your own value
            wins over the generated one.
          </p>
          <p>
            The accent edge is <C>aria-hidden</C> always — decoration has no
            business in the accessibility tree. An icon named from the registry is
            hidden too, because the renderer builds it that way. An icon you pass
            as a node is cloned with only its class name merged, so its semantics
            survive untouched: a labelled <C>svg</C> stays labelled and an
            unlabelled decorative one stays announced, which is the asymmetry worth
            knowing before you reach for a custom node.
          </p>
          <p>
            <C>loading</C> replaces the body with skeleton bars and sets{" "}
            <C>aria-busy</C> on the section. The bars have no text and no live
            region, so nothing is announced about what is loading — a status line
            outside the panel is the only way a reader learns it. Note that the
            attribute is written on every render, so a panel that is not loading
            still reports <C>aria-busy="false"</C>.
          </p>
          <p>
            The action column is your markup, and the kit adds nothing to it: the
            column is a plain <C>div</C> with no role and no name, so a reader hears
            the controls and nothing announcing them as actions. That is the right
            default for two buttons, and wrong for a list where the grouping
            carries meaning — in that case the labelled group is yours to pass in.
            Anything focusable you put there is focusable inside the panel; and if
            you also make the panel a single action, the kit warns in development,
            because a control nested inside <C>role="button"</C> is announced as part
            of the button&apos;s name instead of as a control.
          </p>
          <A11yCode
            code={'<ActionPanel role="status" title="Gate awaiting signoff" />\n<ActionPanel title="Queued checks" /> // named region, no live region\n<ActionPanel loading title="Restoring" /> // bars and aria-busy="true", nothing said'}
          />
        </A11yTopic>

        <A11yTopic title="Keyboard Support">
          <p>
            A panel is not a control until you make it one. With no{" "}
            <C>onClick</C> and no explicit <C>clickable</C> the section has no{" "}
            <C>tabIndex</C>, no <C>role</C> and no key handler — the bindings below
            are absent, and the panel is skipped entirely. The keys live in Panel,{" "}
            which the panel delegates its surface to; passing your own{" "}
            <C>onKeyDown</C> replaces the kit&apos;s activation outright.
          </p>
          <KeyboardSupportTable
            bindings={[
              {
                keys: ["Tab"],
                action: (
                  <>
                    Reaches the panel only when it is a single action, which is the
                    moment <C>tabIndex</C> appears on the section. A disabled card
                    is still focusable by pointer but leaves the tab order: its{" "}
                    <C>tabIndex</C> becomes <C>-1</C> and it reports{" "}
                    <C>aria-disabled</C>. The controls in your action column are
                    ordinary controls and are reached on their own.
                  </>
                ),
              },
              {
                keys: ["Enter"],
                action: (
                  <>
                    Activates the panel, and only from the panel itself: the
                    handler returns immediately unless the event came from the
                    section, so Enter typed into a nested field or one of your
                    buttons stays where it was typed.
                  </>
                ),
              },
              {
                keys: ["Space"],
                action: (
                  <>
                    Activates the panel the same way, after preventing the page
                    scroll that a Space on a focused container would otherwise
                    cause. Both keys run the guarded click, which is the same path
                    a pointer takes — one code path, not two.
                  </>
                ),
              },
            ]}
          />
          <p>
            The guard is a shared rule rather than a local one: a click belongs to
            the nearest control at or above what was clicked, so a click on your
            own button activates that button and never the card around it. A card
            that is not clickable carries no key handler at all, which is why a
            plain surface cannot be activated from the keyboard by accident.
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Neither the panel nor the surface it builds on contains a single
            string of its own: there is no message, no label, no default title and
            no placeholder. Every word the reader sees arrives through{" "}
            <C>title</C>, <C>subtitle</C>, <C>description</C> or an action node, and
            the kit renders what it was handed without touching it.
          </p>
          <p>
            That has one consequence worth planning for. The section is named by
            whatever the title says, so the accessible name of the region is
            translated exactly when the title is — and an untranslated title leaves
            an untranslated landmark, not an empty one. A title that comes back
            blank from a translation is treated as absent, which drops the line and
            its label together rather than leaving a nameless heading.
          </p>
          <p>
            Nothing is hidden behind the surface either. The loading state is
            skeleton bars with no text, so there is no kit string to translate
            there — the sentence explaining what is loading is yours, and belongs
            outside the panel where a live region can carry it.
          </p>
        </A11yTopic>
      </A11ySection>

      <PropsTable
        title="ActionPanel"
        props={ACTION_PANEL_PROPS_TABLE}
      />

      <PropsTable
        title="The Panel surface this page drives"
        props={PANEL_SURFACE_TABLE}
      />
    </div>
  );
}
