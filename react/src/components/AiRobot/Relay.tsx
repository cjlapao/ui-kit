import type { AiRobotVariant } from "./AiRobot";

/** Relay receives at the center and dispatches through its side ports. */
export function Relay({ variant, maskId }: { variant: AiRobotVariant; maskId: string }) {
  const eyes = (
    <g className="cj-ai-robot-eyes">
      <rect x="9.4" y="10.4" width="3" height="2.5" rx=".85" />
      <rect x="19.6" y="10.4" width="3" height="2.5" rx=".85" />
    </g>
  );
  const smile = "M13.4 23.2q2.6 1.5 5.2 0";

  return <>
    {variant === "solid" && (
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32">
          <rect width="32" height="32" fill="white" />
          <g fill="black">
            {eyes}
            <circle cx="16" cy="17.4" r="4.4" />
          </g>
          <path d="M7 17.4h4.6m8.8 0H25" stroke="black" strokeWidth="2" />
          <path d={smile} fill="none" stroke="black" strokeWidth="1.5" strokeLinecap="round" />
        </mask>
      </defs>
    )}
    <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5.5 13.8H2.6a1.4 1.4 0 0 0-1.4 1.4v4.4A1.4 1.4 0 0 0 2.6 21h2.9m21-7.2h2.9a1.4 1.4 0 0 1 1.4 1.4v4.4a1.4 1.4 0 0 1-1.4 1.4h-2.9" />
      <rect x="5.5" y="4.5" width="21" height="23" rx="4" />
      {variant === "solid"
        ? <rect x="7" y="6" width="18" height="20" rx="2.5" fill="currentColor" stroke="none" mask={`url(#${maskId})`} />
        : <>
          <g fill="currentColor" stroke="none">{eyes}</g>
          <path d={smile} />
        </>}
      <path d="M7.6 17.4h3.1m10.6 0h3.1" strokeWidth="1" strokeOpacity=".55" />
      <circle cx="16" cy="17.4" r="3.25" strokeWidth="1.15" />
      <g fill="currentColor" stroke="none">
        <circle className="cj-ai-robot-relay-light" cx="16" cy="17.4" r="1.65" opacity=".5" />
        <rect className="cj-ai-robot-relay-light" x="2.5" y="15.6" width="1.7" height="3.6" rx=".65" opacity=".5" style={{ animationDelay: "-2.4s" }} />
        <rect className="cj-ai-robot-relay-light" x="27.8" y="15.6" width="1.7" height="3.6" rx=".65" opacity=".5" style={{ animationDelay: "-1.2s" }} />
      </g>
    </g>
  </>;
}
