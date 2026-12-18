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
import { SmartValuePlayground } from "./SmartValuePlayground";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import Eye from "./examples/Eye";
import eyeCode from "./examples/Eye.tsx?raw";
import Resolver from "./examples/Resolver";
import resolverCode from "./examples/Resolver.tsx?raw";
import {
  ENGLISH_ONLY,
  EXCERPT_GROUPS,
  NEVER_TRANSLATED,
  QUOTE_FILES,
  TRANSLATED,
  VALUE_KEYLESS,
  VALUE_KEYS,
  VALUE_TABLES,
  VALUE_TABLE_TITLES,
} from "./smartValueFixture";

const LOCALES = "English, German, Spanish, French and Portuguese";

/** The source blocks the topics quote, picked out of the fixture by title. */
function block(title: string): string {
  const found = EXCERPT_GROUPS.find(([groupTitle]) => groupTitle === title);
  if (!found) throw new Error(`no excerpt group titled ${title}`);
  const [groupTitle, lines, file] = found;
  return [`// ${groupTitle} — ${file}`, ...lines].join("\n");
}

export default function SmartValuePage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Smart Value"
        description="The read-only twin of SmartInput: one string, split into literal text and token badges, with a single eye between the token and what it resolves to. The split is the shared splitSmartValue and the badge is the shared SmartVariableBadge, so the preview, this value and the Vue twin cannot tell four outcomes five different ways. Everything the reader sees is decided twice over: by the group the app passes, and by the resolver the page hands in."
      />

      <SmartValuePlayground />

      <section className="flex flex-col gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Using it
        </h2>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          A value is a string that happens to contain tokens, and a token is
          exactly <C>{"{{ var::app::REGION }}"}</C> — type, group, name, inside
          double braces. The grammar is one regular expression in{" "}
          <C>common/utils/smartVariables.ts</C>, shared with the input, the
          preview and the Vue components, so a token one of them renders is a
          token all of them recognise. The group in the middle is an open
          string: it used to be one product&apos;s three fixed names, and a page
          with its own groups produced tokens the kit silently refused to see.
        </p>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          What a badge then says is a decision with four answers, and the two
          views answer it differently. In token view the label is the
          variable&apos;s own name with a <C>VAR</C> or <C>ENV</C> prefix, and
          the colour comes from the <em>group</em> it was found in, or blue when
          the group names no tone. In value view the label is the resolved value
          — or <C>not found</C>, or <C>empty</C>, or six dots for a secret — and
          the colour comes from the <em>outcome</em>: emerald for a value,
          violet for a runtime one, amber for declared-but-empty, rose for a
          token nobody has ever declared.
        </p>
        <A11yCode code={block("Two failures that used to look the same")} />
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          That line is the reason the two views exist. &quot;No such
          variable&quot; and &quot;declared but has no value&quot; used to
          render identically, so a typo looked exactly like an unset default. The
          distinction needs a group to be passed: with <C>groups</C> empty, a
          token cannot be judged unknown at all — <C>unknown</C> is &quot;there
          was a group and it did not have this&quot; — so a page that drives
          everything through <C>resolve</C> sees amber empties where it expected
          rose misses.
        </p>
        <p className="text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          The resolver is the other half. Left alone, the kit looks the token up
          and reports its <C>value</C>, then its <C>defaultValue</C>, then
          nothing, and invents no host names and no runtime allow-lists; product
          rules go in the <C>resolve</C> you pass. A definition marked{" "}
          <C>runtime</C> answers <C>[BOOT]</C> rather than pretending the boot
          command is known before the capsule runs, and a definition marked{" "}
          <C>secret</C> prints six dots even though it resolved perfectly well.
        </p>
        <A11yCode code={block("What the default resolver will not invent")} />
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Examples
        </h2>
        <ExampleCard
          title="Resolution states"
          description="A resolved value, a declared-but-empty one, and a token that does not exist. The last two used to render identically, so a typo looked the same as an unset default."
          code={statesCode}
          filename="States.tsx"
        >
          <States />
        </ExampleCard>
        <ExampleCard
          title="The eye, and whether you can see it"
          description="The only control in a read-only value is the toggle between the two views, and by default it is waiting for a pointer. The second copy passes alwaysShowToggle; both name the button the same way whether or not it is visible."
          code={eyeCode}
          filename="Eye.tsx"
        >
          <Eye />
        </ExampleCard>
        <ExampleCard
          title="What the page knows that the kit does not"
          description="resolve is where a host name belongs. The same string and the same group, once left to the default resolver and once answered by the page, plus the counter resolveSmartValue returns for the field beside it."
          code={resolverCode}
          filename="Resolver.tsx"
        >
          <Resolver />
        </ExampleCard>
      </section>

      <A11ySection>
        <A11yTopic
          title="Screen reader"
        >
          <p>
            There is one focusable node in this component, and it is not the
            part with the information in it.
          </p>
          <p>
            A badge is a <C>span</C> in a monospace face with a native{" "}
            <C>title</C>. It has no role, no <C>aria-label</C> and no tab stop,
            so a reader passing through hears the badge text as ordinary prose in
            the middle of the string: <C>VAR:REGION</C>, or <C>not found</C>,
            between the runs of literal text around it. The words that explain
            what went wrong — the <C>{'"{token} — no such variable"'}</C>{" "}
            sentence — live in that <C>title</C>, which is the browser&apos;s
            native tooltip and mostly the pointer&apos;s to read.
          </p>
          <p>
            The marker on an unresolvable token is a <C>!</C> inside an{" "}
            <C>aria-hidden</C> span, deliberately: it is a second rendering of
            the rose rim, and a reader would otherwise hear an exclamation mark
            where a sighted reader sees a dashed border. The rim itself is a class
            change, so the honest statement is that the dashed edge and the{" "}
            <C>!</C> are the visual half, and the title is the half a pointer can
            reach. Turning <C>flagMissing</C> off removes the visual half and
            leaves the sentence.
          </p>
          <p>
            A secret is masked on the badge&apos;s face and nowhere else. The{" "}
            <C>title</C> is assembled from the resolution before the mask is
            considered, so a token declared <C>secret</C> reads{" "}
            <C>{'\u2022\u2022\u2022\u2022\u2022\u2022'}</C> in the text and{" "}
            <C>{'{"{var::app::SECRET} → s3cr3t"}'}</C> in the sentence hanging off
            it — and a screen reader that announces <C>title</C> at all hears the
            value the face was hiding. That is the component behaving as written,
            not a page doing it wrong, and it is the argument for a{" "}
            <C>resolve</C> that returns something safe to print rather than the
            kit&apos;s default lookup.
          </p>
          <A11yCode code={block("The title is built before the mask is thought of")} />
          <p>
            The eye is an <C>IconButton</C>, which is a real{" "}
            <C>{'<button type="button">'}</C> with an <C>aria-label</C> and an{" "}
            <C>sr-only</C> span carrying the same words inside it — that is the
            button component&apos;s contract rather than this one&apos;s. Its name
            is the state, not the icon: <C>Show values</C> while the tokens are
            showing, <C>Show tokens</C> once the values are, and the tooltip
            repeats it. With no token in the string the component returns early,
            and there is no button to announce at all.
          </p>
          <A11yCode code={block("The only focusable node, and how it is named")} />
        </A11yTopic>

        <A11yTopic
          title="Keyboard support"
        >
          <p>
            One button, no key handlers. Everything in the first table is what a
            native <C>{"<button>"}</C> does on its own; the second names what the
            badges deliberately are not.
          </p>
          <KeyboardSupportTable bindings={VALUE_KEYS} />
          <KeyboardSupportTable
            bindings={VALUE_KEYLESS}
          />
          <A11yCode code={block("The eye, named in English")} />
        </A11yTopic>

        <A11yTopic
          title="Pointer and motion"
        >
          <p>
            Two pointer affordances, one transition, and no motion a page has to
            ask permission for.
          </p>
          <p>
            The eye is hidden by the component, not by the page: unless{" "}
            <C>alwaysShowToggle</C> is set it carries <C>opacity-0</C> with{" "}
            <C>group-hover:opacity-100</C> and <C>group-focus-within:opacity-100</C>{" "}
            beside it, so the row reveals the control on a hover <em>or</em> on a
            focus — a keyboard reader gets the same reveal a pointer gets, and the
            transition is the button&apos;s own <C>transition-opacity</C>. It is
            the only motion in the component: no badge animates, nothing slides,
            and none of these files reads <C>prefers-reduced-motion</C> because
            there is nothing to reduce.
          </p>
          <p>
            The other pointer-only thing is the <C>title</C> on every badge,
            including the resolved ones, which quote the token and its value.
            Those sentences are the kit&apos;s catalog strings, not the
            component&apos;s own English. The eye&apos;s tip is different again:{" "}
            <C>tooltip</C> hands it to the tooltip component rather than the
            native attribute, so it arrives on the tooltip&apos;s own delay and
            IconButton drops the native <C>title</C> to avoid saying it twice.
          </p>
          <p>
            And a badge is <C>select-none</C>. Copying a value out of a badge is
            not a thing you can do with a mouse; the literal runs between the
            badges are what a reader can select, which is why{" "}
            <C>SmartValueParts</C> keeps them as plain text nodes rather than
            folding them into the pills.
          </p>
        </A11yTopic>

        <A11yTopic
          title="Internationalization"
        >
          <p>
            The badges ask the dictionary. The eye does not, and that is the one
            asymmetry on this page.
          </p>
          <p>
            Every word the badge can print is a catalog string, reached through
            the badge&apos;s own <C>useKitT</C>:{" "}
            {TRANSLATED.map((row, index) => (
              <span key={row.owner}>
                {index > 0 && "; "}
                <C>{`"${row.text}"`}</C> under <C>{row.owner}</C>
              </span>
            ))}
            , in all five of {LOCALES}. And a badge in an app that never mounts an{" "}
            <C>I18nProvider</C> is not left silent: <C>useKitT</C> falls back to the
            kit&apos;s own built-in engine, which carries those same five catalogs,
            detects from <C>navigator.languages</C>, and keeps <C>en</C> as the
            key-resolution fallback. A component asking for words is never warned
            for asking — that silence is the difference between <C>useKitT</C> and{" "}
            <C>useI18n</C>.
          </p>
          <p>
            The eye is the exception, and it is a recent one to notice:{" "}
            <C>SmartValue</C> writes its toggle&apos;s words as literals —
            <C>{'"Show values"'}</C> and <C>{'"Show tokens"'}</C> — while{" "}
            <C>SmartInput</C>, its editable twin, asks the dictionary for the very
            same two strings. So a German page gets <C>Werte anzeigen</C> on the
            input&apos;s eye and a hard-coded <C>Show values</C> on the read-only
            one. The keys are not missing; the read-only component is not calling
            them.
          </p>
          <A11yCode code={block("The editable twin asks the dictionary")} />
          <p>
            Copy the kit keeps in English, on purpose or otherwise:{" "}
            {ENGLISH_ONLY.map((row, index) => (
              <span key={row.key}>
                {index > 0 && "; "}
                <C>{row.key}</C> — {row.text}
              </span>
            ))}
            . The two prefixes are the deliberate ones: <C>VAR</C> and <C>ENV</C>{" "}
            echo the token&apos;s own grammar, and translating them would make the
            badge disagree with the string the reader is typing. The arrow in{" "}
            <C>
              {'{token} → {value}'}
            </C>{" "}
            and the dash in <C>{'{token} — no such variable'}</C> sit inside the
            catalog strings themselves, so each language carries its own.
          </p>
          <p>
            There is no <C>kit.smartvalue.*</C> namespace to look for —{" "}
            {NEVER_TRANSLATED.map((key, index) => (
              <span key={key}>
                {index > 0 && ", "}
                <C>{key}</C>
              </span>
            ))}{" "}
            and every sibling of them are absent from all five catalogs. The read-only
            value borrows the input&apos;s namespace, which is another way of saying
            the two are one component with two faces.
          </p>
          <p>
            Direction is free because nothing here is written with a side in
            mind: the badges are inline in a wrapping flex row that flips with the
            page, the eye sits at the end of that row, and no margin or padding
            names a left or a right. Numbers are the app&apos;s business — the
            component formats nothing, and what a badge prints is the string the
            resolver returned, which is why a date or a percentage in a value is
            the page&apos;s to localise.
          </p>
        </A11yTopic>
      </A11ySection>

      {VALUE_TABLES.map((props, index) => (
        <PropsTable
          key={VALUE_TABLE_TITLES[index] ?? index}
          title={VALUE_TABLE_TITLES[index]}
          props={props}
        />
      ))}

      <p className="text-xs leading-5 text-neutral-500 dark:text-neutral-400">
        The files behind this page: <C>{QUOTE_FILES.value}</C> for the component,{" "}
        <C>{QUOTE_FILES.parts}</C> for the badge and the split it renders,{" "}
        <C>{QUOTE_FILES.model}</C> for the grammar and the default resolver, and{" "}
        <C>{QUOTE_FILES.input}</C> for the twin it is read against.
      </p>
    </div>
  );
}
