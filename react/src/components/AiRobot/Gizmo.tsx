import type { AiRobotVariant } from "./AiRobot";

/** A retro robot with a visor, a vented jaw, and an antenna. */
export function Gizmo({ variant, maskId }: { variant: AiRobotVariant; maskId: string }) {
  return <>
    {variant === "solid" && <defs><mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
      <rect width="32" height="32" fill="white" />
      <g className="cj-ai-robot-eyes" fill="black"><rect x="9.5" y="12.3" width="13" height="5.3" rx="2.65" /></g>
      <rect x="10.5" y="20.3" width="11" height="4.3" rx="1.3" fill="black" />
    </mask></defs>}
    <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <g className="cj-ai-robot-antenna"><path d="M12 7V3.5" /><circle cx="12" cy="2.25" r="1.25" /></g>
      <path d="M11 7h10c2.2 0 4 1.8 4 4v12.5c0 2.5-1.8 4.5-4.5 4.5h-9C8.8 28 7 26 7 23.5V11c0-2.2 1.8-4 4-4Z" />
      {variant === "solid" ? <path fill="currentColor" stroke="none" mask={`url(#${maskId})`} d="M11 8.4h10a2.6 2.6 0 0 1 2.6 2.6v12.5c0 1.8-1.1 3.1-3.1 3.1h-9c-2 0-3.1-1.3-3.1-3.1V11A2.6 2.6 0 0 1 11 8.4Z" /> : <>
        <rect x="9.5" y="12.3" width="13" height="5.3" rx="2.65" />
        <rect x="10.5" y="20.3" width="11" height="4.3" rx="1.3" />
      </>}
      <g className="cj-ai-robot-eyes" fill="currentColor" stroke="none"><circle cx="13.4" cy="15" r="1.2" /><circle cx="18.6" cy="15" r="1.2" /></g>
      {[13, 16, 19].map((x, i) => <rect key={x} className="cj-ai-robot-bar" x={x - .5} y="21" width="1" height="2.8" rx=".5" fill="currentColor" stroke="none" style={{ animationDelay: `${i * -0.2}s` }} />)}
    </g>
  </>;
}
