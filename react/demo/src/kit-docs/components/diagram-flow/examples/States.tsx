import { DiagramFlow, type DiagramFlowGraph } from '@cjlapao/ui-kit';

const graph: DiagramFlowGraph = {
  nodes: [
    { id: 'ci', title: 'CI', subtitle: 'the change touches this', position: { x: 0, y: 120 }, tone: 'blue', state: 'highlighted' },
    { id: 'build', title: 'Build', subtitle: 'provenance badges', position: { x: 300, y: 0 }, badges: [{ label: 'computed', tone: 'blue', icon: '⚙', title: 'Derived by the build' }, { label: 'agent', tone: 'violet', title: 'Edited by the agent' }], pills: [{ children: 'validated', tone: 'emerald', variant: 'outline' }, { children: 'v1.0', tone: 'violet', variant: 'soft' }] },
    { id: 'scan', title: 'Scan', subtitle: 'deprecated API usage', position: { x: 300, y: 240 }, state: 'warning', badges: [{ label: 'legacy', tone: 'amber', title: 'Scheduled for removal' }] },
    { id: 'deploy', title: 'Deploy', subtitle: 'blocked', position: { x: 600, y: 240 }, tone: 'rose', state: 'error' },
    { id: 'docs', title: 'Docs', subtitle: 'untouched by this change', position: { x: 300, y: 440 }, state: 'dimmed' },
    { id: 'cdn', title: 'CDN', subtitle: 'status still shows through', position: { x: 600, y: 0 }, status: 'succeeded', tone: 'emerald', state: 'dimmed' },
  ],
  connections: [
    { id: 'ci-build', sourceId: 'ci', targetId: 'build', outcome: 'success', state: 'highlighted' },
    { id: 'ci-scan', sourceId: 'ci', targetId: 'scan', outcome: 'unknown' },
    { id: 'scan-deploy', sourceId: 'scan', targetId: 'deploy', outcome: 'failure', state: 'error', label: 'policy violation' },
    { id: 'build-cdn', sourceId: 'build', targetId: 'cdn', outcome: 'success' },
    { id: 'ci-docs', sourceId: 'ci', targetId: 'docs', outcome: 'unknown', state: 'dimmed' },
    { id: 'docs-cdn', sourceId: 'docs', targetId: 'cdn', outcome: 'unknown', state: 'dimmed' },
  ],
};

export default function States() {
  return <DiagramFlow graph={graph} onChange={() => undefined} readOnly fitOnLoad height={620} />;
}
