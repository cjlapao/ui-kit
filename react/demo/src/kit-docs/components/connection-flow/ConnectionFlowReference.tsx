import React from "react";
import { A11yCode, A11yTopic, C } from "../../shared/A11ySections";

const modelCode = `import type { ConnectionFlowNode, ConnectionFlowConnection } from "@cjlapao/ui-kit";

const nodes: ConnectionFlowNode[] = [
  { id: "start", title: "Start", gridPosition: { column: 0, row: 0 } },
  { id: "review", title: "Review", gridPosition: { column: 1, row: 0 } },
  {
    id: "build", title: "Build", gridPosition: { column: 0, row: 1 },
    items: [{ id: "compile", title: "Compile", status: "running" }],
    data: { taskId: "task-42" },
  },
];
const connections: ConnectionFlowConnection[] = [
  { id: "start-review", fromId: "start", toId: "review" },
  { id: "start-build", fromId: "start", toId: "build",
    fromSide: "bottom", toSide: "top" },
];`;

const commitCode = `// Handler excerpt from an application using the EditMode.tsx state pattern.
// Call this after your panel validates the new node's fields.
function createNode(properties: Pick<ConnectionFlowNode, "title" | "subtitle" | "tone" | "height">) {
  if (!editor?.placement) return;
  const { id, placement } = editor;
  const opposite = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;

  setNodes(current => [...current, {
    id, ...properties, gridPosition: placement.gridPosition,
  }]);
  setConnections(current => [...current, {
    id: \`link-\${id}\`, fromId: placement.sourceId, toId: id,
    fromSide: placement.side, toSide: opposite[placement.side],
  }]);
  setEditor(null); // The real node with this ID replaces its ghost.
}

function cancelCreation() {
  if (editor?.placement) flow.current?.dismissGhost(editor.id);
  setEditor(null);
}`;

export const ConnectionFlowEditGuide: React.FC = () => (
  <section id="connection-flow-edit-guide" className="flex flex-col gap-5">
    <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">Building an editor</h2>
    <A11yTopic title="Start with controlled nodes and connections">
      <p>Keep <C>nodes</C> and <C>connections</C> in your application state. Supplying <C>connections</C>, even an empty array, makes it the complete list of links. Omitting it enables the automatic workflow connections used by the other examples. Row placement alone must not create links in an editor.</p>
      <p>Give every top-level editor node a unique <C>gridPosition</C> cell with integer <C>column</C> and <C>row</C> values. Negative indices allow adding above or to the left. Rows align across columns, and their spacing grows for card height, captions and connector clearance. A new card can sit beside Review while being connected only to a card in the row below.</p>
      <A11yCode code={modelCode} filename="EditorModel.ts" />
    </A11yTopic>
    <A11yTopic title="From a drag to a saved node">
      <ol className="list-decimal space-y-2 pl-5">
        <li>Set <C>editMode</C>. Hover the outer 10% of a card to reveal a ghost connector, then drag into empty space. The source side follows the direction of the drag; the ghost snaps to a free row and column.</li>
        <li>On release, <C>onNodeCreate(ghostId, placement)</C> requests creation. Store the ID and placement and open your own SidePanel, Modal or form. <C>placement</C> includes <C>sourceId</C>, <C>side</C> and, for a grid-based graph, <C>gridPosition</C>.</li>
        <li>Validate the form, then append a real node using the same ghost ID and requested cell. Append the intended source-to-new-node connection separately. The component replaces the ghost when it receives that real node.</li>
        <li>On Cancel, call <C>ref.current.dismissGhost(ghostId)</C> and close your form. A completed draft stays visible until it is resolved or dismissed; Escape cancels an active drag.</li>
        <li>Drop onto an existing card to request <C>onConnect</C> instead. Append the requested connection in your state; no node or ghost is created. Self-links, duplicate directed links and disabled targets are rejected.</li>
      </ol>
      <p>The live Edit mode example below includes the complete SidePanel and form. This save-handler excerpt shows where the application commits the new node and its link.</p>
      <A11yCode code={commitCode} filename="SaveDraft.tsx" />
    </A11yTopic>
    <A11yTopic title="Selecting, editing and removing a connection">
      <p>In edit mode, click an explicit connection or its caption to select it. Bind <C>selectedConnectionId</C> and <C>onConnectionSelect</C> for controlled selection; omit the ID prop to use internal selection. The callback receives the original connection, including your metadata, or <C>null</C> when a selection is cleared.</p>
      <p>Double-click a line or press Enter while it is focused to request <C>onConnectionEdit(connection)</C>. Your application opens its form, then replaces that connection in <C>connections</C> when saved. Delete or Backspace on a focused line requests <C>onConnectionRemove(connection)</C>; filter that ID out of your state to commit removal. These callbacks never modify the arrays automatically. Removing a link does not remove either endpoint node.</p>
      <p>Use <C>tone</C> for a connection color; it inherits the source node’s tone when omitted. <C>sourceTone</C> and <C>targetTone</C> override individual endpoints. <C>type</C> is a free-text category, <C>description</C> explains the link and <C>data</C> carries your condition or rule model. None of these metadata fields executes a rule. Compose any condition builder from your application schema and existing kit form controls. Set <C>editable=false</C> or <C>deletable=false</C> to suppress the corresponding interaction request.</p>
    </A11yTopic>
    <A11yTopic title="What the component supplies">
      <p>The component supplies card layout, free connector anchors, routing, crossing hops, captions, path highlighting, pan and zoom. In edit mode it also supplies side actions, drag previews, a dashed destination card, existing-card targeting, connection selection and creation/edit/removal requests. It does not mutate your node or connection arrays.</p>
    </A11yTopic>
    <A11yTopic title="What your application supplies">
      <p>You supply the editing toggle, SidePanel or Modal, fields, validation, save/cancel actions and persistence. Use <C>onNodeClick</C> to open an existing card’s editor. The demo’s title, subtitle, tone, height and connection selector are application UI; the component does not create that form for you. Committing deletion, permissions, undo/redo, server requests and domain rules also belong to your application. Use your chosen panel or dialog’s focus management when opening it and returning to the flow.</p>
      <p>Card content comes from <C>title</C>, <C>subtitle</C>, <C>description</C>, <C>icon</C>, <C>status</C>, <C>progress</C> and <C>items</C>. Item rows are content inside one card, not separate graph nodes. Put your domain record or identifier in <C>data</C>; the component returns it with click and hover callbacks.</p>
      <p>Use <C>renderNode(laidOutNode)</C> for a custom React body and declare an appropriate node <C>height</C>, since the routing engine does not measure arbitrary DOM content. It replaces the body; the component still draws the card surface and connections. Use buttons and inputs for actions, label them, and keep their events from activating the surrounding card when needed.</p>
    </A11yTopic>
  </section>
);
