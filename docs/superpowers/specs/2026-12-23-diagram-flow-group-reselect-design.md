# DiagramFlow mobile group reselection

Extend the approved node and connection pattern to group titles. In mobile
edit mode, tap the title to select the group. Drag the title to move the
members together. Keep selection after a move and ignore the trailing click.
Tap the same selected title again to open the group inspector, with no time
limit. Switching or clearing selection resets the sequence. Keep direct
dragging, arrow movement, native button activation and nested group behavior.

Expose optional onGroupClick(group) and onGroupReselect(group) callbacks
with DiagramFlowGroup in all formats. The click callback runs first on each
accepted press. The repeat callback only runs for the same selected group.
Moving a group fires neither callback. Preserve the automatic group inspector
in edit mode and read-only viewing with inspector enabled. Desktop and tablet
continue to open on first press.

Use the shared DiagramFlow selection state to distinguish groups, nodes and
connections even with matching IDs. Avoid a timer or long press, which would
interfere with deliberate pauses and dragging. Test movement, repeat presses,
callbacks, selection changes and each format.
