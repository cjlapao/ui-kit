import { useState } from "react";
import { StackCarousel } from "@cjlapao/ui-kit";

const STEPS = [
  { id: "connect", title: "Connect the source", body: "Pick a repository and a branch to follow." },
  { id: "model", title: "Choose a model", body: "The default is the one your team approved last week." },
  { id: "review", title: "Set the review gate", body: "Two approvals before anything reaches the preview URL." },
  { id: "ship", title: "Ship it", body: "The release notes are written from the commits you already have." },
];

export default function ControlledDeck() {
  const [active, setActive] = useState(0);
  return (
    <div className="w-full max-w-md space-y-3 py-3">
      <div className="flex flex-wrap gap-1">
        {STEPS.map((step, index) => (
          <button
            key={step.id}
            type="button"
            onClick={() => setActive(index)}
            aria-pressed={active === index}
            className="rounded-md border border-neutral-300 px-2 py-1 text-xs dark:border-neutral-600"
          >
            {index + 1}. {step.title}
          </button>
        ))}
      </div>
      <StackCarousel
        items={STEPS}
        getItemKey={(step) => step.id}
        getItemLabel={(step) => step.title}
        activeIndex={active}
        onActiveIndexChange={setActive}
        renderItem={(step) => (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">{step.title}</h3>
            <p className="text-sm leading-6 opacity-80">{step.body}</p>
          </div>
        )}
      />
    </div>
  );
}
