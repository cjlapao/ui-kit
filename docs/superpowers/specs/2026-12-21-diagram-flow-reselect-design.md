# DiagramFlow node reselection

## Contract

Keep `onNodeClick(node)` for every accepted node press, including connection
targets. Add optional `onNodeReselect?: (node: DiagramFlowNode) => void`
in all formats. Fire it after the click callback on each ordinary press of
the already selected node, even with the built-in inspector disabled. Use
selection identity, so waiting and panning have no deadline. Apps can route
their own mobile inspector to this callback and keep selection feedback on
the first click.

## Mobile

An initial press selects the node, reveals editing handles when enabled
and leaves the built-in node inspector closed. Press the same node again
to open it. Another press keeps it open. Selecting a different node or
creating a step starts at selection only. Clearing selection or closing the
inspector resets the sequence. Inspector neighbor links keep navigating
inside the open inspector. Keyboard activation and read-only use the same
sequence. An unfinished connection, a drag, pinch or handle press cannot
count as reselection. Connection and group inspectors keep their behavior.

Avoid opening a second editor on a rapid pair of presses. In mobile format,
suppress native node double-click editing when the built-in inspector or
reselection callback handles the second press. Preserve standalone editing.
Desktop and tablet retain first-press opening and double-click editing.

## Alternatives and checks

A long double-click timeout would impose an arbitrary deadline. Delaying
the original click would slow access to connectors. Keep both callbacks
immediate and use the existing format prop. Verify callback order, editing
and navigation exclusions, switching selections, creation, read-only use,
keyboard, desktop and tablet behavior, and the playground.
