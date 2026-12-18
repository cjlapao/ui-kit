import { useState } from "react";
import { StatCard } from "@cjlapao/ui-kit";

/**
 * The failure the card reports is the app's sentence, not the kit's: pass
 * `error.message` and it is shown verbatim, and leave it out and the card says
 * its own line instead. The retry underneath is a link the card builds — rename
 * it with `retryLabel`, but there is no dictionary behind either word.
 *
 * An error also takes the card over: the figure, the subtitle, the progress and
 * the strip below are all dropped while it is showing, so the message is the
 * only thing in the surface. The retry stops the click on its way out, which is
 * what lets a clickable card carry a retry that does not also navigate.
 */
export default function ErrorState() {
  const [attempts, setAttempts] = useState(0);
  const [opened, setOpened] = useState("nothing yet");

  return (
    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard
        label="Registry"
        subtitle="should be reachable"
        progress={64}
        error={{
          message: "Registry unreachable",
          onRetry: () => setAttempts((n) => n + 1),
        }}
      />
      <StatCard
        label="Billing"
        icon="Shop"
        tone="amber"
        error={{ retryLabel: `Reload (${attempts})`, onRetry: () => setAttempts((n) => n + 1) }}
      />
      <StatCard
        label="Deployments"
        value="12"
        onClick={() => setOpened("the card")}
        error={{
          message: "The last deploy did not report back",
          retryLabel: "Ask again",
          onRetry: () => setOpened("only the retry"),
        }}
      />
      <p className="col-span-full text-xs text-neutral-500">
        Last press: {opened} · retries pressed: {attempts}
      </p>
    </div>
  );
}
