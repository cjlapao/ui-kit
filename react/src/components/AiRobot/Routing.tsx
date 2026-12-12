import type { AiRobotVariant } from "./AiRobot";

const PIN = "M5.5 2C3.567 2 2 3.45835 2 5.25732C2 7.04219 3.11708 9.12497 4.85997 9.86978C5.26626 10.0434 5.73374 10.0434 6.14003 9.86978C7.88292 9.12497 9 7.04219 9 5.25732C9 3.45835 7.433 2 5.5 2ZM5.5 6.5C6.05228 6.5 6.5 6.05228 6.5 5.5C6.5 4.94772 6.05228 4.5 5.5 4.5C4.94772 4.5 4.5 4.94772 4.5 5.5C4.5 6.05228 4.94772 6.5 5.5 6.5Z";
const ARROW = "M11.2501 5C11.2501 4.58579 11.5859 4.25 12.0001 4.25H16.132C18.8832 4.25 19.9295 7.843 17.6084 9.32007L7.19713 15.9454C6.14207 16.6168 6.61766 18.25 7.86821 18.25H10.1894L9.96977 18.0303C9.67688 17.7374 9.67688 17.2626 9.96977 16.9697C10.2627 16.6768 10.7375 16.6768 11.0304 16.9697L12.5304 18.4697C12.8233 18.7626 12.8233 19.2374 12.5304 19.5303L11.0304 21.0303C10.7375 21.3232 10.2627 21.3232 9.96977 21.0303C9.67688 20.7374 9.67688 20.2626 9.96977 19.9697L10.1894 19.75H7.86821C5.11697 19.75 4.07071 16.157 6.39181 14.6799L16.8031 8.05458C17.8581 7.38318 17.3825 5.75 16.132 5.75H12.0001C11.5859 5.75 11.2501 5.41421 11.2501 5Z";

// Follow the center of the supplied arrow so the moving signal stays inside it.
const ROUTE = "M12 5h4.132C18.133 5 18.894 7.613 17.206 8.687L6.794 15.313C5.106 16.387 5.867 19 7.868 19H12";

export function Routing({ variant }: { variant: AiRobotVariant }) {
  const pin = variant === "solid"
    ? <path d={PIN} fill="currentColor" fillRule="evenodd" />
    : <path d={PIN} fill="none" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" />;

  return <>
    <style>{`
      @keyframes cj-ai-robot-routing-pin {
        0%, 34%, 100% { transform: translateY(0); opacity: .84; }
        10%, 16% { transform: translateY(-.5px); opacity: 1; }
      }
      @keyframes cj-ai-robot-routing-signal {
        0%, 12% { stroke-dashoffset: .12; opacity: 0; }
        20%, 67% { opacity: 1; }
        75%, 100% { stroke-dashoffset: -1; opacity: 0; }
      }
      .cj-ai-robot-routing-pin { animation: cj-ai-robot-routing-pin 3.2s ease-in-out infinite; }
      .cj-ai-robot-routing-destination { animation-delay: -1s; }
      .cj-ai-robot-routing-signal { animation: cj-ai-robot-routing-signal 3.2s linear infinite; }
      .cj-ai-robot-routing-track { opacity: .6; }
      [data-paused="true"] .cj-ai-robot-routing-pin,
      [data-paused="true"] .cj-ai-robot-routing-signal { animation: none; }
      [data-paused="true"] .cj-ai-robot-routing-track { opacity: 1; }
      @media (prefers-reduced-motion: reduce) {
        .cj-ai-robot-routing-pin, .cj-ai-robot-routing-signal { animation: none; }
        .cj-ai-robot-routing-track { opacity: 1; }
      }
    `}</style>
    <g className="cj-ai-robot-routing-pin">{pin}</g>
    <g transform="translate(13 12)">
      <g className="cj-ai-robot-routing-pin cj-ai-robot-routing-destination">{pin}</g>
    </g>
    <path className="cj-ai-robot-routing-track" d={ARROW} fill="currentColor" />
    <path className="cj-ai-robot-routing-signal" d={ROUTE} pathLength="1" fill="none" stroke="currentColor"
      strokeWidth="1.35" strokeLinecap="round" strokeDasharray=".12 1" opacity="0" />
  </>;
}
