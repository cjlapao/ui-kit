import { useState } from "react";
import { Button, Terminal } from "@cjlapao/ui-kit";

const PADS = ["none", "sm", "lg"] as const;
const BANNER = "\x1b[36m$ \x1b[0mwatch -n 1 df -h\r\n";

/**
 * The reader sizes the box; xterm works out the grid. `height` is a CSS height on the
 * card and `padding` is the card's inset — both take room away from the grid, and the
 * fit addon measures what is left and reports it through `onResize`. The numbers under
 * the card are what a transport would have to agree to with `stty rows C cols W`.
 */
export default function GridAndSize() {
  const [height, setHeight] = useState(240);
  const [padding, setPadding] = useState<(typeof PADS)[number]>("sm");
  const [size, setSize] = useState<{ cols: number; rows: number } | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => setHeight((value) => value + 40)}>
          Taller
        </Button>
        <Button size="sm" variant="outline" onClick={() => setHeight((value) => Math.max(120, value - 40))}>
          Shorter
        </Button>
        {PADS.map((pad) => (
          <Button
            key={pad}
            size="sm"
            variant={padding === pad ? "solid" : "outline"}
            onClick={() => setPadding(pad)}
          >
            {pad === "none" ? "No inset" : pad === "sm" ? "Small inset" : "Large inset"}
          </Button>
        ))}
      </div>
      <Terminal height={height} padding={padding} initialData={BANNER} ariaLabel="Disk usage" onResize={setSize} />
      <p className="text-xs text-neutral-500">
        {size
          ? `The grid is ${size.cols} columns by ${size.rows} rows, which is what the card measured and xterm agreed to.`
          : "Measuring — the fit addon reports the grid once the card has a width and a height."}
      </p>
    </div>
  );
}
