# ContentHeader action wrapping

Update the React ContentHeader's earlier same-row decision. Compare the stable action reservation (resting action widths plus the widest reveal and its margin) with the available inner header width. When it exceeds 50%, place the actions on a separate row between the title and description; at exactly 50% or less, keep the title and actions together. Observe container and action measurements so resizing, changing actions and font changes can move the row in either direction. The action row stays horizontally scrollable and uses the existing single-reveal reservation. Apply the rule to all formats.

Expose the measured reservation from ContentActions as an optional callback; its existing default layout and rendering remain unchanged. ContentHeader observes its content width and consumes the callback. This uses the same reservation as the actions instead of guessing from action labels or current animated widths. A CSS-only fixed breakpoint was rejected because action widths vary by content and font. Description remains beneath the complete title/actions group.

Test both sides of the threshold, equality, resizing in both directions, action width changes and horizontal overflow, including expandable reservation. Run the focused ContentHeader and ContentActions tests and React lint.
