import type { CSSProperties } from "react";
import type { AiRobotVariant } from "./AiRobot";

const OUTPUTS = [
  { x: 9, delay: "0s" },
  { x: 16, delay: "-3.6s" },
  { x: 23, delay: "-1.8s" },
];

const FACE_CIRCUIT = "M16 8V19.8M9 19.8V18h14v1.8";

/** Switch routes incoming work to three output sockets. */
export function Switch({ variant, maskId }: { variant: AiRobotVariant; maskId: string }) {
  const eyes = (
    <g className="cj-ai-robot-eyes">
      <rect x="8.65" y="11.45" width="2.7" height="2.9" rx=".65" />
      <rect x="20.65" y="11.45" width="2.7" height="2.9" rx=".65" />
    </g>
  );

  return <>
    {variant === "solid" && (
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
          <rect width="32" height="32" fill="white" />
          <g fill="black">
            {eyes}
            {OUTPUTS.map(({ x }) => (
              <rect key={x} x={x - 2.25} y="20.9" width="4.5" height="4.7" rx="1.3" />
            ))}
          </g>
          <path d={FACE_CIRCUIT} fill="none" stroke="black" strokeWidth="2.5" strokeLinejoin="round" />
        </mask>
      </defs>
    )}
    <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 7h18l3 3v14l-4 4H8l-4-4V10Z" />
      <path d="M4 12H1.8v5H4m24-5h2.2v5H28" />
      {variant === "solid"
        ? <path d="M7.62 8.5h16.76l2.12 2.12v12.76l-3.12 3.12H8.62L5.5 23.38V10.62Z" fill="currentColor" stroke="none" mask={`url(#${maskId})`} />
        : <g fill="currentColor" stroke="none">{eyes}</g>}
      <rect x="14" y="2" width="4" height="4" rx=".85" />
      <path d={`M16 6v2 ${FACE_CIRCUIT}`} strokeWidth="1" strokeOpacity=".55" />
      {OUTPUTS.map(({ x, delay }) => (
        <g key={x}>
          <rect x={x - 1.7} y="21.45" width="3.4" height="3.6" rx=".8" strokeWidth="1" />
          <circle className="cj-ai-robot-switch-signal" cx="16" cy="4" r=".95" fill="currentColor" stroke="none" opacity="0"
            style={{ animationDelay: delay, "--cj-ai-robot-switch-output": `${x - 16}px` } as CSSProperties} />
        </g>
      ))}
    </g>
  </>;
}
