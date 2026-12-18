# ContentHeader design

## Scope and decisions

Add a React content header, separate from the existing navigation `PageHeader`. The alternative of extending that fixed-height bar would conflate two different layouts and risk existing callers. Vue is out of scope.

The header renders an optional uppercase eyebrow above a row containing a heading, optional `HelpButton`, and optional actions. A plain-text description follows the row across its full width. It has no background or border. `ContentActions` owns action layout and defaults to stable reservation, reusing its measurement and single-expanded-action behavior; an optional margin is forwarded. On narrow widths actions remain on the heading row and scroll as in `ContentActions`.

## API and formats

`ContentHeader` accepts required `title: string`, optional `eyebrow: string`, `description: string`, `help: HelpButtonProps["content"]`, `helpProps` (other HelpButton props), `actions: ReactNode`, `reserveMargin: number`, `headingLevel: 1 | 2 | 3 | 4 | 5 | 6` (default 1), and standard HTML header attributes. `format?: ComponentFormat` defaults to desktop. Desktop uses generous padding and largest text; tablet retains all content with intermediate padding and text; mobile retains all content with the tightest padding and smallest text. All formats retain the title/actions row and full-width description.

The root is a `header`, the title is a semantic heading, help is an interactive `HelpButton`, and the eyebrow and description are text. Missing optional content leaves no empty element. Consumers may use a lower heading level to fit their document outline.

## Verification

Test all formats, optional content, title/action placement, help interaction, attribute forwarding and stable reservation integration. Expose all formats in the React docs playground and document the props and layout. Run targeted tests and React lint.
