import { AiRobot } from "@cjlapao/ui-kit";

export default function Orchestrators() {
  return (
    <div className="flex flex-wrap justify-center gap-8">
      <figure className="flex flex-col items-center gap-2">
        <AiRobot identity="switch" size="lg" tone="blue" />
        <figcaption className="text-sm">Switch</figcaption>
      </figure>
      <figure className="flex flex-col items-center gap-2">
        <AiRobot identity="relay" size="lg" tone="blue" />
        <figcaption className="text-sm">Relay</figcaption>
      </figure>
    </div>
  );
}
