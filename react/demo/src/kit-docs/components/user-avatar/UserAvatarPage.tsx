import React from "react";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  Kbd,
  KeyboardSupportTable,
  PropsTable,
  type KeyboardBinding,
  type PropDoc,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { UserAvatarPlayground } from "./UserAvatarPlayground";
import Content from "./examples/Content";
import contentCode from "./examples/Content.tsx?raw";
import Sizes from "./examples/Sizes";
import sizesCode from "./examples/Sizes.tsx?raw";
import Fallbacks from "./examples/Fallbacks";
import fallbacksCode from "./examples/Fallbacks.tsx?raw";
import Clickable from "./examples/Clickable";
import clickableCode from "./examples/Clickable.tsx?raw";

/**
 * The API table, in the order the props are declared in
 * `react/src/components/UserAvatar.tsx:32-79`. Every line cited here was read
 * from that file; the playground’s controls deliberately carry no citations, so
 * this is where a reader who wants the source comes for it.
 */
export const USER_AVATAR_PROPS: PropDoc[] = [
  {
    name: "user",
    type: "UserAvatarUser | null",
    description: (
      <>
        The person (:36). Whichever of <C>name</C> → <C>username</C> →{" "}
        <C>email</C> is present first is both the initial (:171,:213) and the
        accessible name (:221-222); <C>avatarUrl</C> feeds the picture unless{" "}
        <C>image</C> is given (:155).
      </>
    ),
  },
  {
    name: "size",
    type: 'ControlSize | "normal" | "large" | "xlarge" | number',
    default: '"md"',
    description: (
      <>
        The shared control ladder (:44,:136): xs 20 → xl 48 px (:81-87), PrimeVue’s{" "}
        <C>normal</C> / <C>large</C> / <C>xlarge</C> folded onto md / lg / xl
        (:104-108). A plain number is used verbatim and beats every name (:118),
        and the text and icon sizes follow the nearest rung, not the pixel box
        (:126-132).
      </>
    ),
  },
  {
    name: "tone",
    type: "TrueColor",
    default: '"neutral"',
    description: (
      <>
        The soft chip that the label, the icon, the initial and the glyph are all
        painted on (:46,:169,:175-186) — the fallback PrimeVue has no equivalent
        of, since it is a slate div here. Also the colour of the focus ring
        (:255). A tone the theme does not carry falls back to blue
        (<C>Theme.ts:3719</C>).
      </>
    ),
  },
  {
    name: "shape",
    type: '"circle" | "rounded" | "square"',
    default: '"circle"',
    description: (
      <>
        Applied to the wrapper and to the picture alike (:48,:97-101,:206). A
        superset of PrimeVue’s circle/square pair.
      </>
    ),
  },
  {
    name: "variant",
    type: '"circle" | "rounded" | "square"',
    description: (
      <>
        Deprecated alias of <C>shape</C> (:49-50). Still resolves —{" "}
        <C>shape ?? variant ?? &quot;circle&quot;</C> (:164) — so it works alone
        and loses whenever <C>shape</C> is also passed. Move it to <C>shape</C>{" "}
        and delete it.
      </>
    ),
  },
  {
    name: "label",
    type: "string",
    description: (
      <>
        PrimeVue’s <C>label</C> (:51-56). Text drawn on the chip, and it outranks
        the icon and the picture (:192-196). Truncated, so long strings do not
        stretch the box (:195). Also the accessible name when there is no user
        behind the avatar (:222).
      </>
    ),
  },
  {
    name: "icon",
    type: "IconName | ReactElement",
    description: (
      <>
        PrimeVue’s <C>icon</C>, as a registry name or an element instead of a CSS
        icon class (:57,:197-198). Scaled to the ladder rung of the box, unlike
        the fallback glyph (:217). Decorative: the wrapper carries the name.
      </>
    ),
  },
  {
    name: "onClick",
    type: "MouseEventHandler<HTMLElement>",
    description: (
      <>
        Its <em>presence</em> is the prop: <C>typeof rest.onClick === &quot;function&quot;</C>{" "}
        is what picks a <C>&lt;button&gt;</C> over a <C>&lt;div&gt;</C> (:224,:228).
        It is not destructured, so it arrives through the spread (:146,:235) and
        is put back by hand on the button branch (:240). Without it the avatar is
        content, and a keyboard cannot reach it — by design.
      </>
    ),
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description: (
      <>
        Native <C>disabled</C> on the button (:66,:239): dimmed, inert, skipped by{" "}
        <Kbd>Tab</Kbd>. Destructured out of the spread (:144) and only ever
        applied on the button branch (:236-241), so on an avatar with no{" "}
        <C>onClick</C> it does nothing at all.
      </>
    ),
  },
  {
    name: "image",
    type: "string",
    description: (
      <>
        PrimeVue’s <C>image</C> (:67-72). Read before <C>user.avatarUrl</C>{" "}
        (:155) — and because the defaulting operator is <C>??</C>, an empty string
        is a value: it hides the person’s own portrait instead of falling through
        to it. A picture that fails to load drops to the initial, or to the glyph
        when there is no identifier to take one from (:199-219).
      </>
    ),
  },
  {
    name: "children",
    type: "ReactNode",
    description: (
      <>
        PrimeVue’s <C>template</C> slot (:73-77,:189-191): the inside is replaced
        wholesale, while the wrapper keeps its box, its shape and its accessible
        name. Anything here outranks <C>label</C>, <C>icon</C> and the picture.
      </>
    ),
  },
  {
    name: "className",
    type: "string",
    description: (
      <>
        Appended after the component’s own classes (:78,:145,:245-259), so the
        shape and the skin survive it — a full <C>class</C> replacement is not
        offered.
      </>
    ),
  },
  {
    name: "aria-label",
    type: "string",
    description: (
      <>
        From the standard props (:32-35,:235), and the top of the naming chain:
        given, nothing else is consulted (:221-222). It is the prop to pass when
        the person’s name is not what you want a reader to hear.
      </>
    ),
  },
  {
    name: "title",
    type: "string",
    description: (
      <>
        From the standard props (:32-35,:235), used when given and otherwise
        filled with the identifier (:244) — so a pointer hover repeats what a
        reader already heard. Pass <C>&quot;&quot;</C> to have no tooltip at all.
      </>
    ),
  },
  {
    name: "…HTML attributes",
    type: "Omit<HTMLAttributes<HTMLDivElement>, \"color\">",
    description: (
      <>
        Spread onto the wrapper (:32-35,:235): <C>id</C>, <C>data-*</C>,{" "}
        <C>onError</C> and the rest land there, <C>style</C> is merged over the
        pixel box (:260), <C>title</C> is used when given and otherwise repeats
        the identifier (:244), and <C>aria-label</C> overrides the whole naming
        chain (:221-222). <C>color</C> is excluded (:34) — <C>tone</C> owns the
        colour. <C>onError</C> is PrimeVue’s <C>@error</C>: the picture’s failure
        bubbles to the wrapper (:207-209), and the fallback itself needs nothing
        from you.
      </>
    ),
  },
];

/** The shape of the one data prop, so its keys are documented somewhere honest. */
export const USER_AVATAR_USER_PROPS: PropDoc[] = [
  {
    name: "name",
    type: "string",
    description: (
      <>
        Preferred for both the initial and the name (:171,:221-222). Trimmed of
        leading whitespace, then its first character is upper-cased (:213).
      </>
    ),
  },
  {
    name: "username",
    type: "string",
    description: (
      <>
        Used when <C>name</C> is absent or empty (:171) — an empty string counts as
        absent, because the chain is <C>||</C> and not <C>??</C>.
      </>
    ),
  },
  {
    name: "email",
    type: "string",
    description: <>Last of the three (:171), announced verbatim.</>,
  },
  {
    name: "avatarUrl",
    type: "string",
    description: (
      <>
        The picture when <C>image</C> is not given (:155). Fetched on every change
        of either source, which also clears a previous load failure (:157-160).
      </>
    ),
  },
];

/**
 * Only the bindings that exist. <C>UserAvatar</C> has no key handler anywhere —
 * what the keyboard can do is what a native <C>&lt;button&gt;</C> does, and the
 * absence of bindings on a plain avatar is itself the honest row.
 */
export const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action: (
      <>
        Reaches a clickable avatar, and only one: the wrapper is a{" "}
        <C>&lt;button&gt;</C> only when <C>onClick</C> is a function
        (:224,:228). A plain avatar gets <C>role=&quot;img&quot;</C> (:242) and no{" "}
        <C>tabIndex</C>, so it is never a stop; a <C>disabled</C> one is a real
        native <C>disabled</C> button (:239), which the browser skips.
      </>
    ),
  },
  {
    keys: ["Enter"],
    action: (
      <>
        Presses the button and fires <C>onClick</C> (:240). There is no{" "}
        <C>onKeyDown</C> in the file: activation is the browser’s, which is the
        reason the clickable variant is a <C>&lt;button&gt;</C> rather than a{" "}
        <C>&lt;div&gt;</C> with a click handler (:225-228).
      </>
    ),
  },
  {
    keys: ["Space"],
    action: (
      <>
        Same, again natively. Inside the button the artwork sits in an{" "}
        <C>aria-hidden</C> span (:262-265), so neither key announces the picture a
        second time.
      </>
    ),
  },
];

/** What a reader hears, for the two branches that matter. */
const SR_SAMPLE = `// An avatar with nobody behind it, and one with a person and a portrait.
<div role="img" aria-label="User avatar" style="width: 32px; height: 32px"
     class="flex items-center justify-center overflow-hidden rounded-full …">
  <span aria-hidden="true"><!-- the generic User glyph, pinned to xs --></span>
</div>

<div role="img" aria-label="Ada Lovelace" title="Ada Lovelace"
     style="width: 40px; height: 40px"
     class="flex items-center justify-center overflow-hidden rounded-full …">
  <img src="…" alt="" class="h-full w-full object-cover rounded-full" />
</div>

// With onClick the same person is a button, and the inside goes aria-hidden so
// the name is said once:
<button type="button" aria-label="Ada Lovelace" title="Ada Lovelace"
        class="… cursor-pointer … focus-visible:ring-indigo-400">
  <span aria-hidden="true" class="contents"><img src="…" alt="" … /></span>
</button>`;

export const UserAvatarPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="User Avatar"
      description="One person, drawn four ways: a picture, an icon, text on a toned chip, or whatever children you hand it — with a user object that supplies the picture, the initial and the accessible name, and a clickable variant that is a real button rather than a div the keyboard never reaches."
    />

    <UserAvatarPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Content"
        description="PrimeVue Avatar’s contents and precedence — label, icon, image — plus children as the template slot. user.avatarUrl feeds the picture slot, and image wins when both are given."
        code={contentCode}
        filename="Content.tsx"
      >
        <Content />
      </ExampleCard>
      <ExampleCard
        title="Sizes"
        description="The shared control ladder, plus PrimeVue’s normal / large / xlarge folded onto it: size used to be a bare pixel number, so an avatar could not be told to match the control beside it. A number still works, and still wins."
        code={sizesCode}
        filename="Sizes.tsx"
      >
        <Sizes />
      </ExampleCard>
      <ExampleCard
        title="Fallbacks"
        description="An initial from whichever identifier survives, the generic glyph when none does, and the recovery when a link fails. The chip used to be a hardcoded slate whatever the app’s palette; it now takes a tone."
        code={fallbacksCode}
        filename="Fallbacks.tsx"
      >
        <Fallbacks />
      </ExampleCard>
      <ExampleCard
        title="Clickable"
        description="onClick is the whole keyboard story: with a handler the wrapper is a native button — a tab stop, Enter and Space, a focus ring in the chip’s tone — and disabled makes it inert instead of a mouse-only div. The third avatar has no handler, so it stays content."
        code={clickableCode}
        filename="Clickable.tsx"
      >
        <Clickable />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The wrapper is the only node a reader hears, and it is named on every
          branch: an explicit <C>aria-label</C> first, then the person’s
          identifier — <C>name</C>, <C>username</C>, <C>email</C>, whichever comes
          first (:171) — then the <C>label</C> text, then the kit’s own translated
          string (:221-222). It used to be an unlabelled <C>div</C> whose only
          <C>alt</C> appeared on the happy image path.
        </p>
        <p>
          Everything drawn inside stays quiet so nothing is announced twice: the
          picture is <C>alt=&quot;&quot;</C> (:205), the fallback glyph sits in an{" "}
          <C>aria-hidden</C> span (:217), and on the button branch the whole
          inside is wrapped in one (:262-265). <C>role=&quot;img&quot;</C> is set
          only when the avatar is not a button (:242) — a button is already a
          thing a reader knows how to announce — and <C>title</C> repeats the name
          for pointer users (:244).
        </p>
        <A11yCode code={SR_SAMPLE} filename="UserAvatar.a11y.tsx" />
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <KeyboardSupportTable bindings={KEYBOARD} />
        <p>
          That is the entire list, because it is the entire component: there is no{" "}
          <C>onKeyDown</C>, no roving <C>tabIndex</C> and no{" "}
          <C>preventDefault</C> anywhere in <C>UserAvatar.tsx</C>. A plain avatar is
          content, deliberately outside the tab order — a list of forty people is
          forty fewer stops — and the moment one is an action it becomes a native
          button and inherits the keys above.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          One string is the kit’s own: the last-resort accessible name,{" "}
          <C>t(&quot;kit.useravatar.fallback&quot;)</C> (:149,:222), catalogued in
          every built-in locale — <C>en.ts:370-372</C> “User avatar”,{" "}
          <C>es.ts:337-339</C> “Avatar de usuario”, <C>fr.ts:340-342</C> “Avatar
          d’utilisateur”, <C>de.ts:338-340</C> “Benutzer-Avatar”,{" "}
          <C>pt.ts:337-339</C> “Avatar do usuário”. It is read through{" "}
          <C>useKitT()</C>, so an unnamed avatar announces in the language the app
          is in rather than in English.
        </p>
        <p>
          Everything else is your data, untouched: the identifier is announced as
          written, and <C>title</C> repeats it (:244). The one place the component
          interprets a name is the initial — <C>identifier.trimStart()[0].toUpperCase()</C>{" "}
          (:213) — which is a first <em>character</em>, not a first letter: it is
          right for a Latin script and a coin flip for everything else, since{" "}
          <C>[0]</C> takes one UTF-16 code unit. For an ideographic or accented
          name, pass <C>label</C> with the glyph you want seen and{" "}
          <C>aria-label</C> with the one you want heard.
        </p>
      </A11yTopic>
    </A11ySection>

    <PropsTable props={USER_AVATAR_PROPS} title="UserAvatar" />
    <PropsTable props={USER_AVATAR_USER_PROPS} title="UserAvatarUser — the shape of user" />

    <p className="max-w-3xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
      Four things worth knowing before the first avatar ships. A number in{" "}
      <C>size</C> wins outright and is not snapped to the ladder (:118), so a{" "}
      <C>72</C> is a 72 while the type inside it comes from the nearest rung
      (:126-132). The fallback glyph is pinned to <C>&quot;xs&quot;</C> whatever
      the box (:217) — unlike <C>icon</C>, which scales (:198) — so a{" "}
      <C>size=&quot;xl&quot;</C> avatar with nobody behind it shows a small glyph
      on a big chip. <C>disabled</C> with no <C>onClick</C> lands nowhere (:144,:236-241).
      And the focus ring’s class is built by interpolation (:255), which Tailwind
      cannot scan: it exists in the CSS because{" "}
      <C>scripts/generate-safelist.mjs:288</C> writes every tone in, so editing
      that string silently loses the ring.
    </p>

    <p className="max-w-3xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
      One avatar is one person. Showing several together — the overlapping stack,
      the <C>+N</C> chip, the unfold — is <strong>AvatarGroup</strong>’s job, not
      this component’s; the old hand-rolled grouping recipe used to live on this
      page and now lives where it belongs.
    </p>
  </div>
);

export default UserAvatarPage;
