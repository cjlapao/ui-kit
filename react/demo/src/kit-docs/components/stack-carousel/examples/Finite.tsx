import { StackCarousel } from "@cjlapao/ui-kit";

const NOTES = [
  { id: "scope", title: "Scope frozen", body: "Nothing new enters this sprint; the deck will not grow." },
  { id: "qa", title: "QA in progress", body: "Fourteen of nineteen cases are green." },
  { id: "docs", title: "Docs pass", body: "The migration guide still names the old prop." },
];

export default function Finite() {
  return (
    <div className="w-full max-w-md py-3">
      <StackCarousel
        items={NOTES}
        getItemKey={(note) => note.id}
        getItemLabel={(note) => note.title}
        loop={false}
        visibleCount={3}
        renderItem={(note) => (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">{note.title}</h3>
            <p className="text-sm leading-6 opacity-80">{note.body}</p>
          </div>
        )}
      />
    </div>
  );
}
