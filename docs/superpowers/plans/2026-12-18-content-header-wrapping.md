# ContentHeader wrapping plan

1. Report stable action reservation from ContentActions without changing its default render.
2. Observe ContentHeader's available inner width and stack actions above 50%, retaining the scrollable action row.
3. Update playground guidance and format documentation, and verify threshold transitions, resizing, reservation changes and existing ContentActions behavior with targeted tests and React lint.

Follow-up: use explicit stacked-layout CSS to reset the horizontal reservation on the vertical axis and stretch the title and action regions; utility overrides did not reliably override the stable-row rule. Verify the emitted CSS and targeted tests.
