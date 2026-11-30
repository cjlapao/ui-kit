import type { AiRobotVariant } from "./AiRobot";
import { Gizmo } from "./Gizmo";

export type NewRobotIdentity = "pixel" | "orbit" | "nova" | "echo" | "dash" | "mochi" | "gizmo";

const FACES: Record<Exclude<NewRobotIdentity, "gizmo">, { outer: string; inner: string }> = {
  pixel: { outer: "M6 6h20v20H6z", inner: "M7.5 7.5h17v17h-17z" },
  orbit: { outer: "M16 6a10 10 0 1 1 0 20a10 10 0 1 1 0-20Z", inner: "M16 7.5a8.5 8.5 0 1 1 0 17a8.5 8.5 0 1 1 0-17Z" },
  nova: { outer: "M16 2l3.4 5.2 6-.8-.8 6L30 16l-5.4 3.6.8 6-6-.8L16 30l-3.4-5.2-6 .8.8-6L2 16l5.4-3.6-.8-6 6 .8Z", inner: "M16 4.7l2.6 4 5-.7-.7 5 4.4 3-4.4 3 .7 5-5-.7-2.6 4-2.6-4-5 .7.7-5-4.4-3 4.4-3-.7-5 5 .7Z" },
  echo: { outer: "M9 7h14a3 3 0 0 1 3 3v12a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V10a3 3 0 0 1 3-3Z", inner: "M9.2 8.5h13.6a1.7 1.7 0 0 1 1.7 1.7v11.6a2.7 2.7 0 0 1-2.7 2.7H10.2a2.7 2.7 0 0 1-2.7-2.7V10.2a1.7 1.7 0 0 1 1.7-1.7Z" },
  dash: { outer: "M6 8h20l2 5-3 10-9 4-9-4-3-10Z", inner: "M7 9.5h18l1.4 3.6-2.7 8.8-7.7 3.4-7.7-3.4-2.7-8.8Z" },
  mochi: { outer: "M7 10c0-3.9 3-6 9-6s9 2.1 9 6v10c0 4.7-3.5 7-9 7s-9-2.3-9-7Z", inner: "M8.5 10c0-2.9 2.3-4.5 7.5-4.5s7.5 1.6 7.5 4.5v10c0 3.6-2.6 5.5-7.5 5.5s-7.5-1.9-7.5-5.5Z" },
};

function Accents({ identity }: { identity: Exclude<NewRobotIdentity, "gizmo"> }) {
  switch (identity) {
    case "pixel": return <><path d="M6 10H3V7h3M26 10h3V7h-3M10 6V3h3v3M19 6V3h3v3" /><path d="M9 29h14" /></>;
    case "orbit": return <><circle cx="16" cy="16" r="13" strokeDasharray="2 2" opacity=".65" /><g className="cj-ai-robot-orbit"><circle cx="16" cy="3" r="1.5" fill="currentColor" stroke="none" /></g></>;
    case "nova": return <g className="cj-ai-robot-wave"><path d="M16 2V.8M14.5 1.5h3" /></g>;
    case "echo": return <>
      <path d="M4 14V9.5Q4 4.2 8.5 4.2M23.5 4.2Q28 4.2 28 9.5V14M4 14H2v7h4v-7ZM28 14h2v7h-4v-7Z" />
      <path className="cj-ai-robot-echo-wave" d="M8.5 4.2c1.5 0 2-1 3.5-.7s2.5 1.6 4 .7 2.5-.9 4 0 2 .3 3.5 0" />
    </>;
    case "dash": return <>
      <path d="M5 10.5 1.5 7 3 14l1.5.7M27 10.5 30.5 7 29 14l-1.5.7" />
      <path className="cj-ai-robot-wave" d="M8 5.5c1.4 0 1.3-2 2.3-2s1.3 2 2.3 2 1.4-3 2.4-3 1.4 3 2.4 3 1.3-2 2.3-2 1 2 2.3 2" />
    </>;
    case "mochi": return <>
      <path className="cj-ai-robot-mochi-ear-left" d="M7.4 8.3Q5.9 5.2 4.4 5.4Q4.1 8.2 7 10.2" />
      <path className="cj-ai-robot-mochi-ear-right" d="M24.6 8.3Q26.1 5.2 27.6 5.4Q27.9 8.2 25 10.2" />
      <path d="M10 21h1M21 21h1" />
    </>;
  }
}

/** Shared SVG mechanics keep the seven characters lightweight and themeable. */
export function NewRobots({ identity, variant, maskId }: { identity: NewRobotIdentity; variant: AiRobotVariant; maskId: string }) {
  if (identity === "gizmo") return <Gizmo variant={variant} maskId={maskId} />;
  const face = FACES[identity];
  const visor = identity === "dash";
  return <>
    {variant === "solid" && <defs><mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
      <rect width="32" height="32" fill="white" />
      <g className="cj-ai-robot-eyes" fill="black">{visor ? <rect className="cj-ai-robot-scan" x="10" y="13" width="12" height="3" rx="1.5" /> : <><circle cx="12" cy="15" r="1.5" /><circle cx="20" cy="15" r="1.5" /></>}</g>
      <path className="cj-ai-robot-bit-mouth" d="M13 20q3 2 6 0" fill="none" stroke="black" strokeWidth="1.4" strokeLinecap="round" />
    </mask></defs>}
    <g className={identity === "mochi" ? "cj-ai-robot-mochi" : undefined} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <Accents identity={identity} />
      <path d={face.outer} />
      {variant === "solid" ? <path d={face.inner} fill="currentColor" stroke="none" mask={`url(#${maskId})`} /> : <>
        <g className="cj-ai-robot-eyes">{visor ? <rect className="cj-ai-robot-scan" x="10" y="13" width="12" height="3" rx="1.5" /> : <><circle cx="12" cy="15" r="1.1" /><circle cx="20" cy="15" r="1.1" /></>}</g>
        <path className="cj-ai-robot-bit-mouth" d="M13 20q3 2 6 0" />
      </>}
    </g>
  </>;
}
