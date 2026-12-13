# Docs inventory — the standardization pass

**This file is the work list. Read it before touching a component page, and update
it after finishing one.** It is generated in part (the table below) and hand-marked
in part (the `Done` column), so it stays true across sessions: nothing is tracked
anywhere else. If you have lost the thread of the session, everything you need is
here.

## The goal

Every page in the side menu should look and behave like the same page:

1. a **playground** built on the schema-driven engine, whose **Code view prints the
   exact source — including the fixture data — that produces what is on screen**;
2. an honest **API** table;
3. an honest **Keyboard support** table;
4. an honest **Internationalization** topic.

…because a docs site where each page invents its own playground is a site where the
reader cannot trust any of them. The engine (`src/kit-docs/shared/playground/`)
already exists and is proven on two pages; this pass is mechanical work with a
quality bar, not design work.

## What "done" means for one page

Mark the `Done` box only when every line below is true for that page. "It already
looks fine" is not a pass — each line is verified against the component's source in
`react/src/components/`.

1. **Playground on the engine.** The page renders `<Playground playground={…}
   preview={…} …/>` from `shared/playground`. The options, the preview and the
   snippet all come from one `PlaygroundConfig` in `<name>Playground.ts` (`.tsx`, in the
   preview's own file, when the fixtures are JSX — one file holding config, preview
   and `code` beats two whose names differ only in casing). No
   hand-written `PlaygroundPanel` call remains. If the component is imperative
   (raises through a hook, pins a viewport), pass `code`; if it is declarative,
   pass `component={{ tag, imports }}` — AvatarGroup is the template, Toast is the
   imperative case.
2. **Defaults are the component's defaults.** Each field's `default` is what the
   *component* ships with, read from its source — not what makes the preview look
   best. `docDefault` is the printing bar; leave it out unless the documented
   default genuinely differs from the opening value, and if you set it, say why in
   a comment on that field. A prop with no documented default gets `alwaysEmit:
   true`. The rule this pass exists to enforce: **the playground opens at the
   control's own default, so the Code view starts minimal and prints a line only
   where the reader has actually deviated.**
3. **Preview and snippet agree.** The preview consumes the same resolved `state`
   and `data` the snippet prints, and every fixture is deterministic — no
   `Math.random()`, no `Date.now()`.
4. **Data shown, not hidden.** Anything the preview needs that is not a prop
   (rows, roster, tree, series) is a `data` source, so the Code view prints either
   the literal (`emit: "literal"`) or the generator (`emit: "source"`), with
   `note:` explaining how it was made.
5. **API table matches reality.** `PropsTable` covers every prop the component
   accepts (plus the attributes it forwards), with the true default in the `default`
   column and no invented rows. Add the section if the page has none.
6. **Keyboard support is real.** `A11ySection` → `A11yTopic title="Keyboard
   support"` with a `KeyboardSupportTable` whose rows are only bindings that exist
   in the source. Native behaviour may be named; invented key bindings may not.
7. **i18n answers the one question.** `A11yTopic title="Internationalization"`
   states who owns the strings the component speaks (component, `labels` prop, or
   the caller's children), and what happens in RTL or with long strings.
8. **A snippet test guards it.** `<name>Snippet.test.ts` prints the snippet from a
   few states and asserts (a) every printed attribute is a row of the page's own
   `PropsTable`, (b) default values are *not* printed, (c) the couplings between
   fields hold. This is what catches a playground that lies.

## How to convert one page

```bash
# 1. read the component's real API, its @default annotations, its key handlers
sed -n 1,200p react/src/components/Button.tsx        # most components are flat files
grep -rn "@default" react/src/components/Toast/types.ts
# 2. copy the shape of the declarative template, then fill the schema in
$EDITOR react/demo/src/kit-docs/components/avatar-group/avatarGroupPlayground.ts
# 3. typecheck the demo, test this page, refresh the table
cd react/demo && ../node_modules/.bin/tsc -p tsconfig.json --noEmit
npx --prefix react vitest run --root react demo/src/kit-docs/components/button
npm --prefix react/demo run audit
```

Then flip the page's `Done` box — its leading `☐` becomes `✅` — and move to the
next row. The table is regenerated from the registry on every `audit` run, so
hand-edit nothing else in it: the `✅` is carried across by slug and the rest of
the row is recomputed from the source. Rules of the engine (field kinds,
`alwaysEmit`, data sources, why `docDefault` exists) are in
[CONVENTIONS.md](CONVENTIONS.md); the tests for the engine itself are
`shared/playground/*.test.*`.

Notes on the tooling: `npm --prefix react test` (full kit suite) must be run from
`react/`, not the repo root — `src/icons/icons.test.ts` resolves paths from
`process.cwd()`. The demo has no vitest of its own; docs tests run through
`react/vitest.config.ts`.

## Order of work

Top to bottom in the side menu, one page at a time: Layout, Basics, Forms, Data,
Charts, Feedback, Overlays, Utilities. Within a category the table is already in
menu order. Take the whole page — playground *and* the three sections — rather than
doing every playground first: a half-converted page tells the reader less than a
plain one.

## Exempt pages

These are guides or galleries, not components — no playground and no props table is
expected, so they are done when their prose is accurate:

`utilities`, `a11y`, `i18n`, `charts` (the charts index), `icons` (icon gallery),
`charts-synced`, `charts-annotations` (compositions of other charts — a playground
would print a page of plumbing; a static `ExampleCard` set is honest). The `Done` box
on one of these says its prose was checked, not that a playground was built: the charts
index is ✅ because `charts/chartsPage.test.tsx` reads its card grid back against the
side-menu registry and checks every claim in its two panels against the chart sources.

## Status

<!-- BEGIN GENERATED TABLE — npm --prefix react/demo run audit -->
- **148 pages** in the side menu, **124 fully done** — run `npm --prefix react/demo run audit` after every conversion to refresh this table.
- Playground: 124 on the engine · 19 legacy `PlaygroundPanel` · 1 inline · 4 without one.
- Standard sections: API 132 · Screen reader 125 · Keyboard 124 · i18n 123.
- Honest controls: 0 pages still wear a source citation as a control's label · 37 pages print a default the props do not document.
- Tests: 125 pages have one · examples missing on 9 pages.

### Layout — 25/26 done

|  | Page | Slug | Playground | Fields | API | SR | Kbd | i18n | Ex | Tests |
|:--:|---|---|---|---|:--:|:--:|:--:|:--:|:--:|---|
| ☐ | [Inspector](inspector/InspectorPage.tsx) | `inspector` | 🟢 engine | 21 fields · ⚠ 1 default | ✅ | ✅ | ✅ | ✅ | 4 | — |
| ✅ | [Page Body Layout](page-body-layout/PageBodyLayoutPage.tsx) | `page-body-layout` | 🟢 engine | 17 fields | ✅ | ✅ | ✅ | ✅ | 0 | `pageBodyLayoutSnippet.test.ts` |
| ✅ | [Side Menu](side-menu/SideMenuPage.tsx) | `side-menu` | 🟢 engine | 38 fields · ⚠ 1 default | ✅ | ✅ | ⬜ | ✅ | 18 | `sideMenuSnippet.test.ts` |
| ✅ | [Breadcrumb](breadcrumb/BreadcrumbPage.tsx) | `breadcrumb` | 🟢 engine | 6 fields | ✅ | ✅ | ✅ | ✅ | 6 | `breadcrumbSnippet.test.ts` |
| ✅ | [Glass Background](glass-background/GlassBackgroundPage.tsx) | `glass-background` | 🟢 engine | 6 fields | ✅ | ✅ | ✅ | ✅ | 5 | `glassBackgroundSnippet.test.ts` |
| ✅ | [Gradient Backdrop](gradient-backdrop/GradientBackdropPage.tsx) | `gradient-backdrop` | 🟢 engine | 8 fields | ✅ | ✅ | ✅ | ✅ | 4 | `gradientBackdropSnippet.test.ts` |
| ✅ | [Grid Background](grid-background/GridBackgroundPage.tsx) | `grid-background` | 🟢 engine | 9 fields | ✅ | ✅ | ✅ | ✅ | 4 | `gridBackgroundSnippet.test.ts` |
| ✅ | [Panel](panel/PanelPage.tsx) | `panel` | 🟢 engine | 47 fields | ✅ | ✅ | ✅ | ✅ | 11 | `panelSnippet.test.ts` |
| ✅ | [Collapsible Help Text](collapsible-help-text/CollapsibleHelpTextPage.tsx) | `collapsible-help-text` | 🟢 engine | 19 fields | ✅ | ✅ | ✅ | ✅ | 3 | `collapsibleHelpTextSnippet.test.ts` |
| ✅ | [Collapsible Panel](collapsible-panel/CollapsiblePanelPage.tsx) | `collapsible-panel` | 🟢 engine | 35 fields | ✅ | ✅ | ✅ | ✅ | 5 | `collapsiblePanelPreview.test.tsx` `collapsiblePanelSnippet.test.ts` |
| ✅ | [Accordion](accordion/AccordionPage.tsx) | `accordion` | 🟢 engine | 30 fields | ✅ | ✅ | ✅ | ✅ | 3 | `accordionSnippet.test.ts` |
| ✅ | [App Divider](app-divider/AppDividerPage.tsx) | `app-divider` | 🟢 engine | 13 fields | ✅ | ✅ | ✅ | ✅ | 4 | `appDividerSnippet.test.ts` |
| ✅ | [Code Block](code-block/CodeBlockPage.tsx) | `code-block` | 🟢 engine | 16 fields | ✅ | ✅ | ✅ | ✅ | 4 | `codeBlockSnippet.test.ts` |
| ✅ | [Content Actions](content-actions/ContentActionsPage.tsx) | `content-actions` | 🟢 engine | 11 fields | ✅ | ✅ | ✅ | ✅ | 4 | `contentActionsSnippet.test.ts` |
| ✅ | [Header Group](header-group/HeaderGroupPage.tsx) | `header-group` | 🟢 engine | 12 fields | ✅ | ✅ | ✅ | ✅ | 4 | `headerGroupSnippet.test.ts` |
| ✅ | [Panel Hero](panel-hero/PanelHeroPage.tsx) | `panel-hero` | 🟢 engine | 23 fields | ✅ | ✅ | ✅ | ✅ | 5 | `panelHeroSnippet.test.ts` |
| ✅ | [Toolbar](toolbar/ToolbarPage.tsx) | `toolbar` | 🟢 engine | 13 fields | ✅ | ✅ | ✅ | ✅ | 3 | `toolbarSnippet.test.ts` |
| ✅ | [Page Header](page-header/PageHeaderPage.tsx) | `page-header` | 🟢 engine | 22 fields | ✅ | ✅ | ✅ | ✅ | 3 | `pageHeaderSnippet.test.ts` |
| ✅ | [Scroll Area](scroll-area/ScrollAreaPage.tsx) | `scroll-area` | 🟢 engine | 13 fields | ✅ | ✅ | ✅ | ✅ | 4 | `scrollAreaPreview.test.tsx` `scrollAreaSnippet.test.ts` |
| ✅ | [Paged Panel](paged-panel/PagedPanelPage.tsx) | `paged-panel` | 🟢 engine | 19 fields | ✅ | ✅ | ✅ | ✅ | 2 | `pagedPanelPreview.test.tsx` `pagedPanelSnippet.test.ts` |
| ✅ | [Tag Panel](tag-panel/TagPanelPage.tsx) | `tag-panel` | 🟢 engine | 17 fields | ✅ | ✅ | ✅ | ✅ | 1 | `tagPanelPreview.test.tsx` `tagPanelSnippet.test.ts` |
| ✅ | [Smart Grid Layout](smart-grid-layout/SmartGridLayoutPage.tsx) | `smart-grid-layout` | 🟢 engine | 19 fields | ✅ | ✅ | ✅ | ✅ | 5 | `smartGridPreview.test.tsx` `smartGridSnippet.test.ts` |
| ✅ | [Panel List](panel-list/PanelListPage.tsx) | `panel-list` | 🟢 engine | 17 fields | ✅ | ✅ | ✅ | ✅ | 5 | `panelListPreview.test.tsx` `panelListSnippet.test.ts` |
| ✅ | [Side Panel](side-panel/SidePanelPage.tsx) | `side-panel` | 🟢 engine | 23 fields | ✅ | ✅ | ✅ | ✅ | 3 | `sidePanelPreview.test.tsx` `sidePanelSnippet.test.ts` |
| ✅ | [Split View](split-view/SplitViewPage.tsx) | `split-view` | 🟢 engine | 34 fields | ✅ | ✅ | ✅ | ✅ | 4 | `splitViewPreview.test.tsx` `splitViewSnippet.test.ts` |
| ✅ | [Info Row](info-row/InfoRowPage.tsx) | `info-row` | 🟢 engine | 42 fields | ✅ | ✅ | ✅ | ✅ | 8 | `infoRowPreview.test.tsx` `infoRowSnippet.test.ts` |

### Basics — 13/13 done

|  | Page | Slug | Playground | Fields | API | SR | Kbd | i18n | Ex | Tests |
|:--:|---|---|---|---|:--:|:--:|:--:|:--:|:--:|---|
| ✅ | [Button](button/ButtonPage.tsx) | `button` | 🟢 engine | 31 fields | ✅ | ✅ | ✅ | ✅ | 6 | `buttonPreview.test.tsx` `buttonSnippet.test.ts` |
| ✅ | [Toggle](toggle/TogglePage.tsx) | `toggle` | 🟢 engine | 23 fields | ✅ | ✅ | ✅ | ✅ | 6 | `togglePreview.test.tsx` `toggleSnippet.test.ts` |
| ✅ | [Checkbox](checkbox/CheckboxPage.tsx) | `checkbox` | 🟢 engine | 19 fields | ✅ | ✅ | ✅ | ✅ | 6 | `checkboxPreview.test.tsx` `checkboxSnippet.test.ts` |
| ✅ | [Radio](radio/RadioPage.tsx) | `radio` | 🟢 engine | 18 fields | ✅ | ✅ | ✅ | ✅ | 6 | `radioPreview.test.tsx` `radioSnippet.test.ts` |
| ✅ | [Custom Icon](custom-icon/CustomIconPage.tsx) | `custom-icon` | 🟢 engine | 13 fields | ✅ | ✅ | ✅ | ✅ | 5 | `customIconPreview.test.tsx` `customIconSnippet.test.ts` |
| ✅ | [Icon Registry](icons/IconsPage.tsx) | `icons` | 🟢 engine | 8 fields | ✅ | ✅ | ✅ | ✅ | 0 | `iconsRegistryPreview.test.tsx` `iconsRegistrySnippet.test.ts` |
| ✅ | [Dynamic Image](dynamic-img/DynamicImgPage.tsx) | `dynamic-img` | 🟢 engine | 11 fields | ✅ | ✅ | ✅ | ✅ | 4 | `dynamicImgPreview.test.tsx` `dynamicImgSnippet.test.ts` |
| ✅ | [Pill](pill/PillPage.tsx) | `pill` | 🟢 engine | 23 fields | ✅ | ✅ | ✅ | ✅ | 5 | `pillPreview.test.tsx` `pillSnippet.test.ts` |
| ✅ | [Dropdown Button](dropdown-button/DropdownButtonPage.tsx) | `dropdown-button` | 🟢 engine | 21 fields | ✅ | ✅ | ✅ | ✅ | 4 | `dropdownButtonPreview.test.tsx` `dropdownButtonSnippet.test.ts` |
| ✅ | [Icon Button](icon-button/IconButtonPage.tsx) | `icon-button` | 🟢 engine | 28 fields | ✅ | ✅ | ✅ | ✅ | 6 | `iconButtonPreview.test.tsx` `iconButtonSnippet.test.ts` |
| ✅ | [Expandable Button](expandable-button/ExpandableButtonPage.tsx) | `expandable-button` | 🟢 engine | 40 fields | ✅ | ✅ | ✅ | ✅ | 8 | `expandableButtonPreview.test.tsx` `expandableButtonSnippet.test.ts` |
| ✅ | [Tabs](tabs/TabsPage.tsx) | `tabs` | 🟢 engine | 36 fields | ✅ | ✅ | ✅ | ✅ | 7 | `tabsPreview.test.tsx` `tabsSnippet.test.ts` |
| ✅ | [User Avatar](user-avatar/UserAvatarPage.tsx) | `user-avatar` | 🟢 engine | 15 fields | ✅ | ✅ | ✅ | ✅ | 4 | `userAvatarPreview.test.tsx` `userAvatarSnippet.test.ts` |

### Forms — 27/27 done

|  | Page | Slug | Playground | Fields | API | SR | Kbd | i18n | Ex | Tests |
|:--:|---|---|---|---|:--:|:--:|:--:|:--:|:--:|---|
| ✅ | [Identity Picker](identity-picker/IdentityPickerPage.tsx) | `identity-picker` | 🟢 engine | 25 fields | ✅ | ✅ | ✅ | ✅ | 4 | `identityPickerPreview.test.tsx` `identityPickerSnippet.test.ts` |
| ✅ | [File Upload](file-upload/FileUploadPage.tsx) | `file-upload` | 🟢 engine | 32 fields | ✅ | ✅ | ✅ | ✅ | 4 | `fileUploadPreview.test.tsx` `fileUploadSnippet.test.ts` |
| ✅ | [Input](input/InputPage.tsx) | `input` | 🟢 engine | 27 fields | ✅ | ✅ | ✅ | ✅ | 9 | `inputPreview.test.tsx` `inputSnippet.test.ts` |
| ✅ | [Slug Input](slug-input/SlugInputPage.tsx) | `slug-input` | 🟢 engine | 24 fields | ✅ | ✅ | ✅ | ✅ | 3 | `slugPreview.test.tsx` `slugSnippet.test.ts` |
| ✅ | [Filter Bar](filter-bar/FilterBarPage.tsx) | `filter-bar` | 🟢 engine | 39 fields | ✅ | ✅ | ✅ | ✅ | 4 | `filterBarPreview.test.tsx` `filterBarSnippet.test.ts` |
| ✅ | [Search Bar](searchbar/SearchBarPage.tsx) | `searchbar` | 🟢 engine | 19 fields | ✅ | ✅ | ✅ | ✅ | 7 | `searchBarPreview.test.tsx` `searchBarSnippet.test.ts` |
| ✅ | [Textarea](textarea/TextareaPage.tsx) | `textarea` | 🟢 engine | 22 fields | ✅ | ✅ | ✅ | ✅ | 7 | `textareaPreview.test.tsx` `textareaSnippet.test.ts` |
| ✅ | [Form](form/FormPage.tsx) | `form` | 🟢 engine | 29 fields | ✅ | ✅ | ✅ | ✅ | 6 | `formPreview.test.tsx` `formSnippet.test.ts` |
| ✅ | [FieldRow](field-row/FieldRowPage.tsx) | `field-row` | 🟢 engine | 14 fields | ✅ | ✅ | ✅ | ✅ | 4 | `fieldRowPreview.test.tsx` `fieldRowSnippet.test.ts` |
| ✅ | [Date Picker](datepicker/DatePickerPage.tsx) | `datepicker` | 🟢 engine | 28 fields | ✅ | ✅ | ✅ | ✅ | 8 | `datePickerPreview.test.tsx` `datePickerSnippet.test.ts` |
| ✅ | [Key/Value Array](key-value-array-field/KeyValueArrayFieldPage.tsx) | `key-value-array-field` | 🟢 engine | 26 fields · ⚠ 2 default | ✅ | ✅ | ✅ | ✅ | 5 | `keyValueArrayFieldPreview.test.tsx` `keyValueArrayFieldSnippet.test.ts` |
| ✅ | [Smart Input](smart-input/SmartInputPage.tsx) | `smart-input` | 🟢 engine | 23 fields · ⚠ 2 default | ✅ | ✅ | ✅ | ✅ | 5 | `smartInputPreview.test.tsx` `smartInputSnippet.test.ts` |
| ✅ | [Multi Select Pills](multi-select-pills/MultiSelectPillsPage.tsx) | `multi-select-pills` | 🟢 engine | 18 fields · ⚠ 2 default | ✅ | ✅ | ✅ | ✅ | 5 | `multiSelectPillsPreview.test.tsx` `multiSelectPillsSnippet.test.ts` |
| ✅ | [Multi Select Panel](multi-select-panel/MultiSelectPanelPage.tsx) | `multi-select-panel` | 🟢 engine | 28 fields · ⚠ 2 default | ✅ | ✅ | ✅ | ✅ | 6 | `multiSelectPanelPreview.test.tsx` `multiSelectPanelSnippet.test.ts` |
| ✅ | [Input OTP](input-otp/InputOtpPage.tsx) | `input-otp` | 🟢 engine | 17 fields · ⚠ 2 default | ✅ | ✅ | ✅ | ✅ | 9 | `inputOtpPreview.test.tsx` `inputOtpSnippet.test.ts` |
| ✅ | [Rating](rating/RatingPage.tsx) | `rating` | 🟢 engine | 14 fields | ✅ | ✅ | ✅ | ✅ | 10 | `ratingPreview.test.tsx` `ratingSnippet.test.ts` |
| ✅ | [Slider](slider/SliderPage.tsx) | `slider` | 🟢 engine | 15 fields | ✅ | ✅ | ✅ | ✅ | 10 | `sliderPreview.test.tsx` `sliderSnippet.test.ts` |
| ✅ | [Select](select/SelectPage.tsx) | `select` | 🟢 engine | 20 fields | ✅ | ✅ | ✅ | ✅ | 5 | `selectPreview.test.tsx` `selectSnippet.test.ts` |
| ✅ | [Input Group](input-group/InputGroupPage.tsx) | `input-group` | 🟢 engine | 19 fields | ✅ | ✅ | ✅ | ✅ | 4 | `inputGroupPreview.test.tsx` `inputGroupSnippet.test.ts` |
| ✅ | [Password Input](password-input/PasswordInputPage.tsx) | `password-input` | 🟢 engine | 21 fields | ✅ | ✅ | ✅ | ✅ | 3 | `passwordInputPreview.test.tsx` `passwordInputSnippet.test.ts` |
| ✅ | [Multi Toggle](multi-toggle/MultiTogglePage.tsx) | `multi-toggle` | 🟢 engine | 27 fields | ✅ | ✅ | ✅ | ✅ | 6 | `multiTogglePreview.test.tsx` `multiToggleSnippet.test.ts` |
| ✅ | [Icon Toggle Group](icon-toggle-group/IconToggleGroupPage.tsx) | `icon-toggle-group` | 🟢 engine | 14 fields | ✅ | ✅ | ✅ | ✅ | 4 | `iconToggleGroupPreview.test.tsx` `iconToggleGroupSnippet.test.ts` |
| ✅ | [Picker](picker/PickerPage.tsx) | `picker` | 🟢 engine | 24 fields | ✅ | ✅ | ✅ | ✅ | 6 | `pickerPreview.test.tsx` `pickerSnippet.test.ts` |
| ✅ | [Tag Picker](tag-picker/TagPickerPage.tsx) | `tag-picker` | 🟢 engine | 22 fields | ✅ | ✅ | ✅ | ✅ | 4 | `tagPickerPreview.test.tsx` `tagPickerSnippet.test.ts` |
| ✅ | [Variable Picker](variable-picker/VariablePickerPage.tsx) | `variable-picker` | 🟢 engine | 16 fields | ✅ | ⬜ | ⬜ | ⬜ | 3 | `variablePickerPreview.test.tsx` `variablePickerSnippet.test.ts` |
| ✅ | [Dynamic Form Field](dynamic-form-field/DynamicFormFieldPage.tsx) | `dynamic-form-field` | 🟢 engine | 24 fields | ✅ | ✅ | ✅ | ✅ | 3 | `dynamicFormFieldPreview.test.tsx` `dynamicFormFieldSnippet.test.ts` |
| ✅ | [Combobox](combobox/ComboboxPage.tsx) | `combobox` | 🟢 engine | 27 fields | ✅ | ✅ | ✅ | ✅ | 5 | `comboboxPreview.test.tsx` `comboboxSnippet.test.ts` |

### Data — 30/33 done

|  | Page | Slug | Playground | Fields | API | SR | Kbd | i18n | Ex | Tests |
|:--:|---|---|---|---|:--:|:--:|:--:|:--:|:--:|---|
| ✅ | [Agent Map](agent-map/AgentMapPage.tsx) | `agent-map` | 🟢 engine | 43 fields | ✅ | ✅ | ✅ | ✅ | 5 | `agentMapPreview.test.tsx` `agentMapSnippet.test.ts` |
| ✅ | [Knowledge Explorer](knowledge-explorer/KnowledgeExplorerPage.tsx) | `knowledge-explorer` | 🟢 engine | 44 fields | ✅ | ✅ | ✅ | ✅ | 5 | `knowledgeExplorerPreview.test.tsx` `knowledgeExplorerSnippet.test.ts` |
| ✅ | [Table](table/TablePage.tsx) | `table` | 🟢 engine | 53 fields · ⚠ 6 default | ✅ | ✅ | ✅ | ✅ | 6 | `tablePreview.test.tsx` `tableSnippet.test.ts` |
| ☐ | [Backlog Table](backlog-table/BacklogTablePage.tsx) | `backlog-table` | 🟢 engine | 26 fields | ✅ | ✅ | ✅ | ⬜ | 0 | `BacklogTablePlayground.test.tsx` |
| ✅ | [Access Matrix](access-matrix/AccessMatrixPage.tsx) | `access-matrix` | 🟢 engine | 27 fields | ✅ | ✅ | ✅ | ✅ | 6 | `accessMatrixPreview.test.tsx` `accessMatrixSnippet.test.ts` |
| ✅ | [Tree](tree/TreePage.tsx) | `tree` | 🟢 engine | 13 fields · ⚠ 1 default | ✅ | ✅ | ✅ | ✅ | 6 | `treePreview.test.tsx` `treeSnippet.test.ts` |
| ✅ | [File Tree](file-tree/FileTreePage.tsx) | `file-tree` | 🟢 engine | 23 fields · ⚠ 2 default | ✅ | ✅ | ✅ | ✅ | 8 | `fileTreeSnippet.test.ts` |
| ✅ | [Organization Chart](org-chart/OrgChartPage.tsx) | `organization-chart` | 🟢 engine | 13 fields · ⚠ 1 default | ✅ | ✅ | ✅ | ✅ | 6 | `orgChartPreview.test.tsx` `orgChartSnippet.test.ts` |
| ✅ | [Timeline Panel](timeline-panel/TimelinePanelPage.tsx) | `timeline-panel` | 🟢 engine | 30 fields · ⚠ 1 default | ✅ | ✅ | ✅ | ✅ | 6 | `timelinePanelPreview.test.tsx` `timelinePanelSnippet.test.ts` |
| ✅ | [Terminal](terminal/TerminalPage.tsx) | `terminal` | 🟢 engine | 29 fields | ✅ | ✅ | ✅ | ✅ | 6 | `terminalPreview.test.tsx` `terminalSnippet.test.ts` |
| ✅ | [Workflow Tracker](workflow-tracker/WorkflowTrackerPage.tsx) | `workflow-tracker` | 🟢 engine | 43 fields | ✅ | ✅ | ✅ | ✅ | 10 | `workflowTrackerPreview.test.tsx` `workflowTrackerSnippet.test.ts` |
| ✅ | [Gantt Chart](gantt/GanttPage.tsx) | `gantt` | 🟢 engine | 37 fields · ⚠ 1 default | ✅ | ✅ | ✅ | ✅ | 6 | `ganttPreview.test.tsx` `ganttSnippet.test.ts` |
| ✅ | [Task Board](task-board/TaskBoardPage.tsx) | `task-board` | 🟢 engine | 43 fields | ✅ | ✅ | ✅ | ✅ | 10 | `taskBoardPreview.test.tsx` `taskBoardSnippet.test.ts` |
| ✅ | [Color Swatches](color-swatches/ColorSwatchesPage.tsx) | `color-swatches` | 🟢 engine | 12 fields | ✅ | ✅ | ✅ | ✅ | 5 | `colorSwatchesPreview.test.tsx` `colorSwatchesSnippet.test.ts` |
| ✅ | [Custom Color Swatches](custom-color-swatches/CustomColorSwatchesPage.tsx) | `custom-color-swatches` | 🟢 engine | 15 fields | ✅ | ✅ | ✅ | ✅ | 5 | `customColorSwatchesPreview.test.tsx` `customColorSwatchesSnippet.test.ts` |
| ✅ | [Avatar Group](avatar-group/AvatarGroupPage.tsx) | `avatar-group` | 🟢 engine | 10 fields | ✅ | ✅ | ✅ | ✅ | 6 | `avatarGroupSnippet.test.ts` |
| ✅ | [Breakdown Card](breakdown-card/BreakdownCardPage.tsx) | `breakdown-card` | 🟢 engine | 15 fields · ⚠ 3 default | ✅ | ✅ | ✅ | ✅ | 5 | `breakdownCardPreview.test.tsx` `breakdownCardSnippet.test.ts` |
| ✅ | [Chat](chat/ChatPage.tsx) | `chat` | 🟢 engine | 17 fields | ✅ | ✅ | ✅ | ✅ | 5 | `chatPreview.test.tsx` `chatSnippet.test.ts` |
| ☐ | [Activity Feed](activity-feed/ActivityFeedPage.tsx) | `activity-feed` | 🟡 panel | — | ✅ | ⬜ | ⬜ | ⬜ | 5 | — |
| ✅ | [Infinite Scroll Panel](infinite-scroll-panel/InfiniteScrollPanelPage.tsx) | `infinite-scroll-panel` | 🟢 engine | 27 fields | ✅ | ✅ | ✅ | ✅ | 5 | `infiniteScrollPanelPreview.test.tsx` `infiniteScrollPanelSnippet.test.ts` |
| ✅ | [Detail Item Card](detail-item-card/DetailItemCardPage.tsx) | `detail-item-card` | 🟢 engine | 20 fields | ✅ | ✅ | ✅ | ✅ | 5 | `detailItemCardPreview.test.tsx` `detailItemCardSnippet.test.ts` |
| ✅ | [Carousel](carousel/CarouselPage.tsx) | `carousel` | 🟢 engine | 24 fields | ✅ | ✅ | ✅ | ✅ | 9 | `carouselPreview.test.tsx` `carouselSnippet.test.ts` |
| ✅ | [Stack Carousel](stack-carousel/StackCarouselPage.tsx) | `stack-carousel` | 🟢 engine | 34 fields · ⚠ 2 default | ✅ | ✅ | ✅ | ✅ | 7 | `stackCarouselPreview.test.tsx` `stackCarouselSnippet.test.ts` |
| ✅ | [Trace Graph](trace-graph/TraceGraphPage.tsx) | `trace-graph` | 🟢 engine | 48 fields | ✅ | ✅ | ✅ | ✅ | 8 | `traceGraphPreview.test.tsx` `traceGraphSnippet.test.ts` |
| ✅ | [Stat Card](stat-card/StatCardPage.tsx) | `stat-card` | 🟢 engine | 46 fields | ✅ | ✅ | ✅ | ✅ | 17 | `statCardPreview.test.tsx` `statCardSnippet.test.ts` |
| ☐ | [Diagram Flow](diagram-flow/DiagramFlowPage.tsx) | `diagram-flow` | 🟠 inline | — | ✅ | ✅ | ✅ | ✅ | 9 | — |
| ✅ | [Connection Flow](connection-flow/ConnectionFlowPage.tsx) | `connection-flow` | 🟢 engine | 36 fields · ⚠ 2 default | ✅ | ✅ | ✅ | ✅ | 20 | `connectionFlowPreview.test.tsx` `connectionFlowSnippet.test.ts` |
| ✅ | [Metric Bar](metric-bar/MetricBarPage.tsx) | `metric-bar` | 🟢 engine | 20 fields | ✅ | ✅ | ✅ | ✅ | 8 | `metricBarPreview.test.tsx` `metricBarSnippet.test.ts` |
| ✅ | [Multi Progress Bar](multi-progress-bar/MultiProgressBarPage.tsx) | `multi-progress-bar` | 🟢 engine | 33 fields · ⚠ 1 default | ✅ | ✅ | ✅ | ✅ | 8 | `multiProgressBarPreview.test.tsx` `multiProgressBarSnippet.test.ts` |
| ✅ | [Truncated Text](truncated-text/TruncatedTextPage.tsx) | `truncated-text` | 🟢 engine | 10 fields · ⚠ 1 default | ✅ | ✅ | ✅ | ✅ | 4 | `truncatedTextPreview.test.tsx` `truncatedTextSnippet.test.ts` |
| ✅ | [Stat Tiles](stat-tile/StatTilePage.tsx) | `stat-tile` | 🟢 engine | 23 fields | ✅ | ✅ | ✅ | ✅ | 4 | `statTilePreview.test.tsx` `statTileSnippet.test.ts` |
| ✅ | [Smart Value](smart-value/SmartValuePage.tsx) | `smart-value` | 🟢 engine | 14 fields | ✅ | ✅ | ✅ | ✅ | 3 | `smartValuePreview.test.tsx` `smartValueSnippet.test.ts` |
| ✅ | [Network Graph](network-graph/NetworkGraphPage.tsx) | `network-graph` | 🟢 engine | 44 fields | ✅ | ✅ | ✅ | ✅ | 7 | `networkGraphPreview.test.tsx` `networkGraphSnippet.test.ts` |

### Charts — 18/18 done

|  | Page | Slug | Playground | Fields | API | SR | Kbd | i18n | Ex | Tests |
|:--:|---|---|---|---|:--:|:--:|:--:|:--:|:--:|---|
| ✅ | [Charts](charts/ChartsPage.tsx) | `charts` | 🔴 none | — | ⬜ | ⬜ | ⬜ | ⬜ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Line](charts/LineChartPage.tsx) | `charts-line` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ✅ | ✅ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Bar](charts/BarChartPage.tsx) | `charts-bar` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ✅ | ✅ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Pie & Donut](charts/PieChartPage.tsx) | `charts-pie` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ✅ | ✅ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Candlestick](charts/CandlestickChartPage.tsx) | `charts-candlestick` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ✅ | ✅ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Range Area](charts/RangeAreaChartPage.tsx) | `charts-range-area` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ✅ | ✅ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Radar](charts/RadarChartPage.tsx) | `charts-radar` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ✅ | ✅ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Polar](charts/PolarChartPage.tsx) | `charts-polar` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ✅ | ✅ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Gauge](charts/GaugeChartPage.tsx) | `charts-gauge` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ✅ | ✅ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Nightingale](charts/NightingaleChartPage.tsx) | `charts-nightingale` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ✅ | ✅ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Combo](charts/ComboChartPage.tsx) | `charts-combo` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ⬜ | ⬜ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Synced charts](charts/SyncedChartPage.tsx) | `charts-synced` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ⬜ | ✅ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Treemap](charts/TreemapChartPage.tsx) | `charts-treemap` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ✅ | ✅ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Funnel](charts/FunnelChartPage.tsx) | `charts-funnel` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ✅ | ✅ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Heatmap](charts/HeatmapChartPage.tsx) | `charts-heatmap` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ✅ | ✅ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Waterfall](charts/WaterfallChartPage.tsx) | `charts-waterfall` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ✅ | ✅ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Scatter & Bubble](charts/ScatterChartPage.tsx) | `charts-scatter` | 🟢 engine | 474 fields · ⚠ 32 default | ✅ | ✅ | ✅ | ✅ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |
| ✅ | [Reference & Callouts](charts/AnnotationsChartPage.tsx) | `charts-annotations` | 🔴 none | — | ⬜ | ⬜ | ⬜ | ⬜ | 42 | `annotationsPage.test.ts` `barChartPreview.test.tsx` `barChartSnippet.test.ts` `candlestickPreview.test.tsx` `candlestickSnippet.test.ts` `chartsPage.test.tsx` `comboPreview.test.tsx` `comboSnippet.test.ts` `funnelPreview.test.tsx` `funnelSnippet.test.ts` `gaugePreview.test.tsx` `gaugeSnippet.test.ts` `heatmapPreview.test.tsx` `heatmapSnippet.test.ts` `lineChartPreview.test.tsx` `lineChartSnippet.test.ts` `nightingalePreview.test.tsx` `nightingaleSnippet.test.ts` `pieChartPreview.test.tsx` `pieChartSnippet.test.ts` `polarPreview.test.tsx` `polarSnippet.test.ts` `radarPreview.test.tsx` `radarSnippet.test.ts` `rangeAreaPreview.test.tsx` `rangeAreaSnippet.test.ts` `scatterPreview.test.tsx` `scatterSnippet.test.ts` `syncedPreview.test.tsx` `syncedSnippet.test.ts` `treemapPreview.test.tsx` `treemapSnippet.test.ts` `waterfallPreview.test.tsx` `waterfallSnippet.test.ts` |

### Feedback — 11/20 done

|  | Page | Slug | Playground | Fields | API | SR | Kbd | i18n | Ex | Tests |
|:--:|---|---|---|---|:--:|:--:|:--:|:--:|:--:|---|
| ☐ | [AI Robot](ai-robot/AiRobotPage.tsx) | `ai-robot` | 🟡 panel | — | ✅ | ✅ | ⬜ | ⬜ | 2 | — |
| ✅ | [AI Orb](ai-orb/AiOrbPage.tsx) | `ai-orb` | 🟢 engine | 10 fields | ✅ | ✅ | ✅ | ✅ | 3 | `aiOrbPreview.test.tsx` `aiOrbSnippet.test.ts` |
| ✅ | [Action Panel](action-panel/ActionPanelPage.tsx) | `action-panel` | 🟢 engine | 22 fields · ⚠ 4 default | ✅ | ✅ | ✅ | ✅ | 0 | `actionPanelPreview.test.tsx` `actionPanelSnippet.test.ts` |
| ✅ | [Alert](alert/AlertPage.tsx) | `alert` | 🟢 engine | 21 fields | ✅ | ✅ | ✅ | ✅ | 5 | `alertPreview.test.tsx` `alertSnippet.test.ts` |
| ✅ | [Badge](badge/BadgePage.tsx) | `badge` | 🟢 engine | 13 fields | ✅ | ✅ | ✅ | ✅ | 8 | `badgePreview.test.tsx` `badgeSnippet.test.ts` |
| ✅ | [Badge Icon](badge-icon/BadgeIconPage.tsx) | `badge-icon` | 🟢 engine | 21 fields · ⚠ 1 default | ✅ | ✅ | ✅ | ✅ | 5 | `badgeIconPreview.test.tsx` `badgeIconSnippet.test.ts` |
| ✅ | [ECG Monitor](ecg-monitor/EcgMonitorPage.tsx) | `ecg-monitor` | 🟢 engine | 9 fields | ✅ | ✅ | ✅ | ✅ | 3 | `ecgMonitorPreview.test.tsx` `ecgMonitorSnippet.test.ts` |
| ✅ | [API Error State](api-error-state/ApiErrorStatePage.tsx) | `api-error-state` | 🟢 engine | 25 fields | ✅ | ✅ | ✅ | ✅ | 4 | `apiErrorStatePreview.test.tsx` `apiErrorStateSnippet.test.ts` |
| ✅ | [Empty State](empty-state/EmptyStatePage.tsx) | `empty-state` | 🟢 engine | 35 fields | ✅ | ✅ | ✅ | ✅ | 4 | `emptyStatePreview.test.tsx` `emptyStateSnippet.test.ts` |
| ✅ | [Progress](progress/ProgressPage.tsx) | `progress` | 🟢 engine | 17 fields | ✅ | ✅ | ✅ | ✅ | 4 | `progressPreview.test.tsx` `progressSnippet.test.ts` |
| ✅ | [Spinner](spinner/SpinnerPage.tsx) | `spinner` | 🟢 engine | 6 fields | ✅ | ✅ | ✅ | ✅ | 4 | `spinnerPreview.test.tsx` `spinnerSnippet.test.ts` |
| ☐ | [Status Spinner](status-spinner/StatusSpinnerPage.tsx) | `status-spinner` | 🟡 panel | — | ⬜ | ⬜ | ⬜ | ⬜ | 4 | — |
| ☐ | [LED](led/LedPage.tsx) | `led` | 🟡 panel | — | ✅ | ⬜ | ⬜ | ⬜ | 1 | — |
| ☐ | [Progress Spinner](progress-spinner/ProgressSpinnerPage.tsx) | `progress-spinner` | 🟡 panel | — | ⬜ | ⬜ | ⬜ | ⬜ | 6 | — |
| ☐ | [Loader](loader/LoaderPage.tsx) | `loader` | 🟡 panel | — | ⬜ | ⬜ | ⬜ | ⬜ | 4 | — |
| ☐ | [Shimmer](shimmer/ShimmerPage.tsx) | `shimmer` | 🟡 panel | — | ⬜ | ⬜ | ⬜ | ⬜ | 4 | — |
| ☐ | [Stepper](stepper/StepperPage.tsx) | `stepper` | 🟡 panel | — | ⬜ | ⬜ | ⬜ | ⬜ | 4 | — |
| ☐ | [Dot Stepper](dot-stepper/DotStepperPage.tsx) | `dot-stepper` | 🟡 panel | — | ✅ | ⬜ | ⬜ | ⬜ | 0 | — |
| ☐ | [CondensedStepper](condensed-stepper/CondensedStepperPage.tsx) | `condensed-stepper` | 🟡 panel | — | ✅ | ✅ | ✅ | ⬜ | 2 | — |
| ✅ | [Toast](toast/ToastPage.tsx) | `toast` | 🟢 engine | 18 fields · ⚠ 2 default | ✅ | ✅ | ✅ | ✅ | 8 | `ToastPlayground.test.tsx` `toastSnippet.test.ts` |

### Overlays — 0/8 done

|  | Page | Slug | Playground | Fields | API | SR | Kbd | i18n | Ex | Tests |
|:--:|---|---|---|---|:--:|:--:|:--:|:--:|:--:|---|
| ☐ | [Menu](menu/MenuPage.tsx) | `menu` | 🟡 panel | — | ✅ | ⬜ | ⬜ | ⬜ | 0 | — |
| ☐ | [Menu Button](menu-button/MenuButtonPage.tsx) | `menu-button` | 🟡 panel | — | ✅ | ⬜ | ⬜ | ⬜ | 0 | — |
| ☐ | [Notification Modal](notification-modal/NotificationModalPage.tsx) | `notification-modal` | 🟡 panel | — | ⬜ | ⬜ | ⬜ | ⬜ | 1 | — |
| ☐ | [Modal](modal/ModalPage.tsx) | `modal` | 🟡 panel | — | ⬜ | ⬜ | ⬜ | ⬜ | 6 | — |
| ☐ | [Tooltip](tooltip/TooltipPage.tsx) | `tooltip` | 🟡 panel | — | ⬜ | ⬜ | ⬜ | ⬜ | 6 | — |
| ☐ | [Dropdown Menu](dropdown-menu/DropdownMenuPage.tsx) | `dropdown-menu` | 🟡 panel | — | ⬜ | ⬜ | ⬜ | ⬜ | 3 | — |
| ☐ | [Help Button](help-button/HelpButtonPage.tsx) | `help-button` | 🟡 panel | — | ⬜ | ⬜ | ⬜ | ⬜ | 4 | — |
| ☐ | [Popover](popover/PopoverPage.tsx) | `popover` | 🟡 panel | — | ⬜ | ⬜ | ⬜ | ⬜ | 9 | — |

### Utilities — 0/3 done

|  | Page | Slug | Playground | Fields | API | SR | Kbd | i18n | Ex | Tests |
|:--:|---|---|---|---|:--:|:--:|:--:|:--:|:--:|---|
| ☐ | [Utilities](utilities/UtilitiesPage.tsx) | `utilities` | 🔴 none | — | ⬜ | ⬜ | ⬜ | ⬜ | 0 | — |
| ☐ | [I18n](i18n/I18nPage.tsx) | `i18n` | 🟡 panel | — | ⬜ | ⬜ | ⬜ | ⬜ | 7 | — |
| ☐ | [A11y](a11y/A11yPage.tsx) | `a11y` | 🔴 none | — | ⬜ | ✅ | ✅ | ⬜ | 0 | — |
<!-- END GENERATED TABLE -->
