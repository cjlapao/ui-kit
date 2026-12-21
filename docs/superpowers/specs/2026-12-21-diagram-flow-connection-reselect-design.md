# DiagramFlow connection reselection

Apply the approved node interaction to connections. In mobile edit mode,
tap a line or label to select the connection and show both endpoint handles.
Tap either part of the same connection again to open its enabled inspector.
Selection lasts without a timer. Using a handle never counts as a second
press. Changing or clearing selection starts over. Enter and Space on a
focused line use the same sequence.

Keep onConnectionClick on each activation. Add optional
`onConnectionReselect?: (connection: DiagramFlowConnection) => void` after
that callback on each repeat activation, in all formats, including with
an app-owned inspector. Preserve read-only selection without editing
handles or a built-in connection editor. Desktop and tablet still open on
the first press. As with nodes, mobile skips double-click editing when
the inspector or repeat callback handles the second press.

A timed double-click would penalize deliberate pauses. Separate states for
the caption and line would require aiming at the same part twice. Use the
connection ID for both. Verify handles, callbacks, switching selections,
keyboard access, read-only mode and each format.
