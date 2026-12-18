import React from "react";
import {
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
  type PropDoc,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { SideMenuPlayground } from "./SideMenuPlayground";
import Basic from "./examples/Basic";
import basicCode from "./examples/Basic.tsx?raw";
import Variants from "./examples/Variants";
import variantsCode from "./examples/Variants.tsx?raw";
import Noise from "./examples/Noise";
import noiseCode from "./examples/Noise.tsx?raw";
import Loading from "./examples/Loading";
import loadingCode from "./examples/Loading.tsx?raw";
import Collapse from "./examples/Collapse";
import collapseCode from "./examples/Collapse.tsx?raw";
import Nested from "./examples/Nested";
import nestedCode from "./examples/Nested.tsx?raw";
import Search from "./examples/Search";
import searchCode from "./examples/Search.tsx?raw";
import TopFooter from "./examples/TopFooter";
import topFooterCode from "./examples/TopFooter.tsx?raw";
import CallToActions from "./examples/CallToActions";
import callToActionsCode from "./examples/CallToActions.tsx?raw";
import DetailFooter from "./examples/DetailFooter";
import detailFooterCode from "./examples/DetailFooter.tsx?raw";
import Actions from "./examples/Actions";
import actionsCode from "./examples/Actions.tsx?raw";
import DualLayout from "./examples/DualLayout";
import dualLayoutCode from "./examples/DualLayout.tsx?raw";
import JoinedLayout from "./examples/JoinedLayout";
import joinedLayoutCode from "./examples/JoinedLayout.tsx?raw";
import MultiLayout from "./examples/MultiLayout";
import multiLayoutCode from "./examples/MultiLayout.tsx?raw";
import Workspaces from "./examples/Workspaces";
import workspacesCode from "./examples/Workspaces.tsx?raw";
import Chat from "./examples/Chat";
import chatCode from "./examples/Chat.tsx?raw";
import FooterTriggers from "./examples/FooterTriggers";
import footerTriggersCode from "./examples/FooterTriggers.tsx?raw";
import SelectItem from "./examples/SelectItem";
import selectItemCode from "./examples/SelectItem.tsx?raw";

export const SideMenuPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Side Menu"
      description="App navigation with five surface treatments (sidebar, inset, floating, floating-glass, glass), icon-rail and offcanvas collapse, hover-to-expand rails, nested items, item search and top/footer dropdown menus. Pinned call-to-action cards — media, title, one action, and a scroll of their own when the stack overflows — and a tone-washed detail footer fill the space under the navigation. SideMenuLayout composes it into dual and multi-sidebar app shells, and both stay responsive — below 1024px the panel becomes an offcanvas drawer. Everything inside follows the kit's scales: the tone (default blue) paints rows, hovers and loaders, and every hairline and label takes the surface treatment."
    />
    <SideMenuPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Basic"
        description="The standing look: a translucent blur pushed into the layout, groups, badges and active-state matching that also lights up a parent while any descendant is active."
        code={basicCode}
        filename="Basic.tsx"
      >
        <Basic />
      </ExampleCard>
      <ExampleCard title="Custom footer triggers"
        description="Use SideMenuIconButton as a native button trigger for Menu or Popover. The footer slot receives collapsed and side; buttons inherit menu styling and show labels when expanded. Custom avatar content, badges, active, disabled and loading states are supported."
        code={footerTriggersCode} filename="FooterTriggers.tsx">
        <FooterTriggers />
      </ExampleCard>
      <ExampleCard
        title="Surface variants"
        description="sidebar is the standing look; inset is a flat panel with a hairline, floating a detached rounded card, floating-glass that card in the kit's liquid-glass language, and glass the liquid-glass look flush in the layout — both glass treatments tinted with the menu's tone. Rows inside take the matching treatment automatically."
        code={variantsCode}
        filename="Variants.tsx"
      >
        <Variants />
      </ExampleCard>
      <ExampleCard
        title="Dither noise"
        description="An opt-in film-grain texture over the panel background (off by default). It blends with the surface and reads most clearly on dark fills — the right panel has noise enabled."
        code={noiseCode}
        filename="Noise.tsx"
      >
        <Noise />
      </ExampleCard>
      <ExampleCard
        title="Loading states"
        description="The same loader set as Panel: skeleton (the default) replaces the rows with a pulsing placeholder shaped like the menu's own chrome, while spinner and progress overlay the shared loader on top of the content."
        code={loadingCode}
        filename="Loading.tsx"
      >
        <Loading />
      </ExampleCard>
      <ExampleCard
        title="Collapse modes"
        description={'Collapsing is opt-in: without collapsible the menu stays expanded, shows no collapse control and ignores openOnHover. collapsible (or "icon") shrinks to an icon rail, "offcanvas" removes the panel entirely (a handle at the edge opens it again), and collapsible + openOnHover keeps a rail that expands as an overlay on hover — with no collapse control at all.'}
        code={collapseCode}
        filename="Collapse.tsx"
      >
        <Collapse />
      </ExampleCard>
      <ExampleCard
        title="Nested items"
        description="Children render as an indented sub-tree with its own chevron toggle. A parent that contains the active route carries the active tone, and defaultOpen pre-opens a branch."
        code={nestedCode}
        filename="Nested.tsx"
      >
        <Nested />
      </ExampleCard>
      <ExampleCard
        title="Embedded select item"
        description="A select row: a group-header caption over a full-width Picker, at top level or nested inside an open parent — one step taller than the rows around it. Selection is fully controlled through picker.selectedId and onSelect; the menu search never hides these rows, and the icon rail hides them."
        code={selectItemCode}
        filename="SelectItem.tsx"
      >
        <SelectItem />
      </ExampleCard>
      <ExampleCard
        title="Search"
        description="A toggleable search below the top item matches each label and description, hides non-matching branches and auto-expands the parents of nested matches — the default searchScope='all'. searchScope='top' matches only the depth-0 rows, and shows a match with all of its children."
        code={searchCode}
        filename="Search.tsx"
      >
        <Search />
      </ExampleCard>
      <ExampleCard
        title="Top and footer menus"
        description="A full row above the navigation (workspace switcher) and one pinned above the collapse control (user menu), each with its own dropdown."
        code={topFooterCode}
        filename="TopFooter.tsx"
      >
        <TopFooter />
      </ExampleCard>
      <ExampleCard
        title="Call-to-action cards"
        description="Structured pitch cards pinned between the navigation and the footer — media, title, description and one action (router path or callback). More cards than the zone's cap leaves for and the stack scrolls on its own, independently of the nav; the ✕ on the capacity card is opt-in through onDismiss, with dismissed slugs kept in component state."
        code={callToActionsCode}
        filename="CallToActions.tsx"
      >
        <CallToActions />
      </ExampleCard>
      <ExampleCard
        title="Detail footer"
        description="A tone-washed status box above the collapse control: rows of wrapping text with a soft Pill or tinted value on the right. footerDetailsTone tints the box independently of the menu tone; nothing is removable — the array is the whole contract."
        code={detailFooterCode}
        filename="DetailFooter.tsx"
      >
        <DetailFooter />
      </ExampleCard>
      <ExampleCard
        title="Row actions and badges"
        description="Actions render at the end of a row — always, or only on hover via actionsOnHover — and badges ride along next to the label or as a dot in the icon rail."
        code={actionsCode}
        filename="Actions.tsx"
      >
        <Actions />
      </ExampleCard>
      <ExampleCard
        title="Dual sidebars (layout)"
        description="SideMenuLayout with a rightSideMenuProps renders a second menu on the opposite edge; each menu keeps its own collapse and mobile-drawer state."
        code={dualLayoutCode}
        filename="DualLayout.tsx"
      >
        <DualLayout />
      </ExampleCard>
      <ExampleCard
        title="Joined navigation rail and panel"
        description='multiMenuMode="joined" pairs a permanent icon rail with contextual navigation. Hide navigation or select Home to animate the secondary menu to zero; the app expands while the inset corners remain. On mobile, available navigation opens in one drawer.'
        code={joinedLayoutCode}
        filename="JoinedLayout.tsx"
      >
        <JoinedLayout />
      </ExampleCard>
      <ExampleCard
        title="Multi sidebars (layout)"
        description="With a secondarySideMenuProps the primary is pinned to the hover rail — always collapsed, expanding on hover — so the pair reads as one multi-sidebar rail."
        code={multiLayoutCode}
        filename="MultiLayout.tsx"
      >
        <MultiLayout />
      </ExampleCard>
      <ExampleCard
        title="Workspaces (group actions, tags, loading rows, lazy children)"
        description="A workspace navigator from the kit's own props — collapse it to see the rail: session times (`meta`) hide, icon-less sessions show their initials, and the row `tag` bar stands down. The group header carries `actions` (here only on hover) and a tone `tag`; the running `new_agents` row leads with its own `tag` — the link's counterpart of the group bar; a running session swaps its icon for a spinner with `loading`; each workspace shows its sessions a page at a time with `childrenPageSize`, and asks a (fake) server for the next page through `childrenTotal` + `onLoadMoreChildren` + `loadingChildren`."
        code={workspacesCode}
        filename="Workspaces.tsx"
      >
        <Workspaces />
      </ExampleCard>
      <ExampleCard
        title="Chat layout"
        description="The building blocks composed into a chat shell: conversation list with search, a user menu in the footer and the message pane in the layout body."
        code={chatCode}
        filename="Chat.tsx"
      >
        <Chat />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The rows live in a <C>nav</C> landmark named by <C>title</C> (or <C>kit.sidemenu.navAria</C>). Every row is a
          real router link; the current one carries <C>aria-current="page"</C>, and a <C>loading</C> row carries{" "}
          <C>aria-busy</C> — its spinner is hidden from assistive tech so a list of running rows does not chatter. A
          parent&rsquo;s chevron is a separate button with <C>aria-expanded</C> and a name built from the label
          (&ldquo;Expand new_agents submenu&rdquo;); its children sit in a <C>role="group"</C> named after the parent.
        </p>
        <p>
          &ldquo;Show N more&rdquo; is a button, <C>aria-busy</C> and disabled while <C>loadingChildren</C> fetches.
          Group <C>actions</C> are your own controls — give icon-only ones an <C>aria-label</C>; with{" "}
          <C>actionsOnHover</C> they also appear when focus enters the header, so keyboard users can reach them.
        </p>
      </A11yTopic>
      <KeyboardSupportTable
        bindings={[
          { keys: ["Esc"], action: "Closes the mobile drawer — the component's own document listener, while the drawer is open, which calls onCloseMobile and waits for the app to flip mobileOpen." },
          { keys: ["Esc"], action: "Dismisses the hover rail (openOnHover on desktop) — bound on the desktop wrapper, not on a row." },
          { keys: ["↑", "↓", "Home", "End"], action: "Inside an open top/footer dropdown: moves the roving focus between menu items (DropdownMenu). The nav list has no roving focus of its own." },
          { keys: ["Tab"], action: "Closes an open dropdown, focus returning to its trigger. There is no focus trap anywhere — the menu is not a dialog." },
          { keys: ["↑", "↓", "Home", "End"], action: "Inside an embedded select's search field: moves the aria-activedescendant cursor (Picker)." },
          { keys: ["Enter"], action: "Inside an embedded select's search field: selects the highlighted option (Picker)." },
          { keys: ["Esc"], action: "Inside an embedded select: closes the popup and clears the query (Picker). The search field itself has no key handler — Enter does nothing there." },
          { keys: ["Enter", "Space"], action: "Browser-native activation of the buttons: chevron, Show more, collapse control, edge handle, CTA action and dismiss, the dropdown trigger. On a link row only Enter follows the link — Space does not activate a link." },
        ]}
      />
      <A11yTopic title="Internationalization">
        <p>
          The menu speaks fifteen strings and no others, all <C>kit.sidemenu.*</C> catalog keys present in all five
          built-in locales: <C>openSidebar</C>, <C>searchPlaceholder</C>, <C>searchAria</C>, <C>closeAria</C>,{" "}
          <C>collapse</C>, <C>expandSidebar</C>, <C>collapseSidebar</C>, <C>verbCollapse</C>, <C>verbExpand</C>,{" "}
          <C>toggleSubmenu</C>, <C>dismissCta</C>, <C>showMore</C>, <C>submenuAria</C>, <C>noResults</C> and{" "}
          <C>navAria</C>. Everything readable — row labels, group captions, badges, <C>meta</C>, CTA copy, detail rows,
          and <C>moreChildrenLabel</C> if you supply one — is yours. Hard-coding <C>searchPlaceholder</C> defeats the
          catalog default, so leave it out unless you mean it.
        </p>
        <p>
          No <C>I18nProvider</C> is required: the kit falls back to a default engine that detects{" "}
          <C>navigator.languages</C>, reads the <C>ui-kit:locale</C> key from localStorage, and writes{" "}
          <C>document.documentElement.lang</C> and <C>dir</C>. A missing key renders the key itself, so a typo is loud.
          Two strings in <C>SideMenuLayout</C> are literal English — the mobile toggles&rsquo;{" "}
          <C>aria-label=&quot;Open menu&quot;</C> and <C>&quot;Open right menu&quot;</C>; they are not catalog keys, so
          translate them with your own header if the menu ships outside English. Nothing in the component reads{" "}
          <C>dir</C>: <C>side</C> picks the edge physically and the docked corners, borders, drawer slide and{" "}
          <C>ml-auto</C> copy do not mirror, so an RTL locale flips the text and not the layout.
        </p>
      </A11yTopic>
    </A11ySection>

    <PropsTable props={SIDE_MENU_PROPS} />
  </div>
);

/**
 * The API, as the Code view may name it. Exported so the snippet test can assert
 * that every printed attribute is a documented prop — and so the two surface
 * props the component takes but this table once only mentioned in prose are
 * rows of their own.
 */
export const SIDE_MENU_PROPS: PropDoc[] = [
        { name: "layout: secondarySideMenuProps / multiMenuMode", type: 'SideMenuProps / "hover" | "joined"', default: '— / "hover"', description: "Adds an adjacent secondary menu. Joined mode pins the primary compact and the secondary expanded, shares surface geometry, and opens both levels in one mobile drawer. The primary variant sets the pair's surface family." },
        { name: "layout: secondaryOpen / defaultSecondaryOpen", type: "boolean", default: "— / true", description: "Joined secondary visibility, controlled or initially uncontrolled. Missing secondarySideMenuProps closes the secondary automatically while preserving the rail and rounded body surface. Width transitions respect reduced motion." },
        { name: "layout: onSecondaryOpenChange", type: "(open: boolean) => void", description: "Visibility change request. Escape inside the desktop secondary menu requests closure; controlled consumers update secondaryOpen. Focus moves into the app body if its focused secondary content is hidden." },
        { name: "layout: mobileToggleAlign", type: '"left" | "right"', default: '"right"', description: 'Which end of the mobile toggle bar the drawer buttons sit at — the kit\'s shared edge vocabulary (SidebarSide). The primary and right-menu toggles travel together; the bar keeps its compact height either way.' },
        { name: "layout: mobileTogglePosition", type: '"top" | "bottom"', default: '"top"', description: 'Which edge of the main column the mobile toggle bar sticks to; the seam hairline flips with it. The bar stays first in the DOM, so tab order is unchanged — order-last drops it visually below the scrolling body.' },
        { name: "layout: mobileToggleGap", type: "number", default: "8", description: "Breathing room, in px, between the toggleBar tiles in the bar's centred group." },
        { name: "layout: mobileToggleHeight", type: "number", default: "44", description: "Height, in px, of the mobile toggle bar. The drawer buttons and the toggleBar tiles float centred inside it; the seam hairline rides the chosen edge." },
        { name: "layout: format", type: "ComponentFormat", default: "—", description: 'Pins the shell rather than reading the viewport: "desktop" and "tablet" dock every menu and drop the toggle bar (tablet wears the same docked composition); "mobile" draws the drawers and the toggle bar at any width, its buttons following mobileToggleAlign / mobileTogglePosition. Forwarded to the unjoined menus; the joined rail keeps the layout-wide drawer. Omitted, the viewport decides.' },
        { name: "activeItemSlug / onItemSelect", type: "string / (item, event) => void", description: "Optional local selection. activeItemSlug overrides route-based highlighting; onItemSelect runs before navigation. Prevent the event's default action to switch contextual menu content without navigating." },
        { name: "joinedRole", type: '"rail" | "panel"', description: "Advanced composition prop set by SideMenuLayout in joined mode. Pins the desktop width and removes hover expansion and collapse controls." },
        { name: "flush", type: "boolean", default: "true", description: "Collapsible desktop menus square their attached edge: left corners on the left, right corners on the right. Applies while expanded and collapsed, including hover rails. Set false for a fully rounded floating card. Joined shells retain their shared corner geometry." },
        { name: "items", type: "SideMenuItem[]", description: "A flat list of links, group headers and dividers. A link joins a group with groupName; a group with no visible link hides itself." },
        { name: "link: label / path / icon / color / description", type: "string / string? / IconName / TrueColor / string", description: "The row; description is matched by search. A long label ends in an ellipsis, with the full name on hover. In the icon rail an icon-less row shows its initials (\"Simple Greeting\" → SG). Omit path to make the row expand-only — with children the whole row toggles its sub-tree, without it the row renders inert." },
        { name: "link: badge", type: "ReactNode", description: "A badge at the row end — a count, a status dot. In the icon rail it rides the icon's corner." },
        { name: "link: toggleBar", type: "boolean", description: "The row's icon also rides the layout's mobile toggle bar, centred among the drawer buttons — a tile that navigates to the row's path and wears its badge on the corner, as the icon rail does. Rows without a path or an icon cannot join; hidden and guards keep them out of the bar too." },
        { name: "link: meta", type: "ReactNode", description: "Trailing metadata — \"38min\", \"4h\", a size. Muted at the row end when expanded; hidden in the icon rail, where it is copy, not a badge." },
        { name: "link: actions / actionsOnHover", type: "ReactNode / boolean", description: "Controls at the row end; hover-only when actionsOnHover. Hidden in the icon rail." },
        { name: "link: children / defaultOpen", type: "SideMenuItemLink[] / boolean", description: "Nested rows make the row collapsible; defaultOpen opens it at first. With a path the row navigates and a chevron toggles; without one the row is the toggle — click expands, click again collapses." },
        { name: "link: loading", type: "boolean", default: "false", description: "A spinner takes the icon's place (in the rail too) and the link is aria-busy." },
        { name: "link: childrenPageSize", type: "number", description: "Show the children a page at a time with a \"Show N more\" row. Search shows every match; an active child past the page is always revealed." },
        { name: "link: childrenTotal / onLoadMoreChildren / loadingChildren", type: "number / () => void / boolean", description: "Lazy children: the total that exists, the fetch for the next page (called when paging passes the loaded ones), and its in-flight state (the Show more row spins and waits)." },
        { name: "link: moreChildrenLabel", type: "(remaining) => ReactNode", default: '"Show {count} more"', description: "Name what is being loaded — \"Show 15 more sessions\"." },
        { name: "group: label / hasDivider", type: "string / boolean", description: "A section header; hasDivider draws a rule above it." },
        { name: "group: actions / actionsOnHover", type: "ReactNode / boolean", description: "Controls at the end of the header — search, filter, add. Hover-only reveals on hover or when focus enters the header." },
        { name: "group: tag", type: "TrueColor", description: "A coloured vertical line before the group label, tagging the section with a tone." },
        { name: "link: tag", type: "TrueColor", description: "A coloured vertical line at the head of the row, tagging the entry with a tone — the link's counterpart of the group bar. Independent of the row's `color`; hidden in the icon rail." },
        { name: "guards / hidden", type: "SideMenuItemGuard[] / boolean", description: "Per item: guard rules (all must pass, evaluated by guardEvaluator) or a plain hide." },
        { name: "variant / side / color", type: "SidebarVariant / SidebarSide / TrueColor", default: '"sidebar" / "left" / "blue"', description: "Surface treatment, docked edge and accent. `raisedSurface` forces the first nested-panels depth step on the panel — the tinted-card-on-matching-background fix." },
        { name: "collapsible", type: "SidebarCollapsible | boolean", default: '"none"', description: "Opt-in collapsing. Without it the panel stays expanded, shows no collapse control, ignores collapsed and does not open on hover. true / \"icon\" is the icon rail; \"offcanvas\" hides the panel behind an edge handle. The mobile drawer (responsive) is separate." },
        { name: "collapsed / onToggleCollapse", type: "boolean / () => void", description: "Controlled collapse state, when the menu is collapsible." },
        { name: "openOnHover / hoverTransitionMs", type: "boolean / number", default: "false / 250", description: "Keep a rail that grows into the full panel on hover. Needs collapsible." },
        { name: "mobileOpen / onCloseMobile / responsive", type: "boolean / () => void / boolean", default: "— / — / true", description: "Below 1024px the panel is an offcanvas drawer with a backdrop; Esc closes it." },
        { name: "format", type: "ComponentFormat", default: "—", description: 'Pins the view ladder instead of reading the viewport: "desktop" and "tablet" draw the docked panel (tablet wears the same docked composition, the shell has no tighter look of its own); "mobile" draws the offcanvas drawer at any viewport, close button, Esc and backdrop included. An explicit format wins over responsive\'s auto-detection.' },
        { name: "search / searchValue / onSearchChange / searchPlaceholder", type: "boolean / string / (v) => void / string", description: "An item search over labels and descriptions; controlled or not." },
        { name: "searchScope", type: "SideMenuSearchScope", default: '"all"', description: "How deep that search reaches. \"all\" matches every depth and keeps the parents of a nested match visible; \"top\" matches only the depth-0 rows — a link in items, group header or no, since only children adds depth — and shows a match with its whole child list." },
        { name: "topItem / footerItem", type: "SideMenuDropdownItem", description: "Rows above the navigation and above the collapse control, each with its own dropdown menu." },
        { name: "footer", type: "ReactNode | ({ collapsed, side }) => ReactNode", description: "Pinned custom controls above footerItem. SideMenuIconButton inherits tone, surface copy and collapsed state, and forwards its ref and native button attributes for overlay triggers." },
        { name: "ctas", type: "SideMenuCta[]", description: "Pinned call-to-action cards, filtered by the same guard pass as links. A card with none of title / description / media / action renders nothing, and the dismiss ✕ appears only when onDismiss exists." },
        { name: "footerDetails", type: "SideMenuDetailItem[]", description: "The status detail footer. Rendered when non-empty and the content is not collapsed; pill wins over value." },
        { name: "footerDetailsTone", type: "SurfaceTone", default: '"none"', description: "The detail box's Panel tone. The JSDoc says it falls back to the menu's color; the code does not — an omitted tone is none." },
        { name: "footerDetailsVariant", type: "SurfaceVariant", description: "What makes the detail box a Panel at all: with no variant and a non-glass surface it is a flat neutral div." },
        { name: "raisedSurface", type: "boolean", default: "false", description: "Reaches exactly one element — the detail box's Panel — so it is inert while the box is flat. The JSDoc's forwarded-to-the-body-Panel has no body Panel to forward to." },
        { name: "loading / loaderType / skeletonLines", type: "boolean / SideMenuLoaderType / number", default: 'false / "skeleton" / 4', description: "The whole menu's loading state — a skeleton shaped like the rows, or the shared Loader over them." },
        { name: "loaderTitle / loaderMessage / loaderProgress / loaderColor", type: "string / string / number / TrueColor", description: "The overlay Loader's copy, bar value and tint — only when loaderType is spinner or progress. loaderProgress has no default here: the Loader's own 0 applies, so a progress bar with no value prints an empty bar." },
        { name: "guardEvaluator / activeModuleView / moduleViewOptions", type: "(guards) => boolean / string / readonly string[]", default: "— / — / []", description: "Who decides an item is visible. Without guardEvaluator every guard passes (hidden still hides); the module view vetoes module / anyModule guards, but only once moduleViewOptions lists the module." },
        { name: "noiseScale", type: "number", description: "Positive grain scale based on a repeating 200px tile: 0.25 very fine, 0.5 fine, 2 coarse. Omit to preserve automatic sizing. Requires noise." },
        { name: "noise", type: "boolean", default: "false", description: "A dither-grain texture over the panel background." },
        { name: "title / logoIcon / logoText / fullHeight / className", type: "string / ReactNode / ReactNode / boolean / string", description: "Header and sizing." },
];

export default SideMenuPage;
