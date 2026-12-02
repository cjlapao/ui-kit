import { useState } from "react";
import { Button, Inspector } from "@cjlapao/ui-kit";
import { ORDERS, STATUS_TONE, type Order } from "../inspectorFixture";

/** The everyday shape: a list on the left owns its rows, clicking one
 * triggers the inspector, and the host keeps the selection. */
export default function OrderDetails() {
  const [selected, setSelected] = useState<Order | null>(null);
  return (
    <div className="w-full max-w-3xl">
      <Inspector
        open={selected !== null}
        onClose={() => setSelected(null)}
        bodyAriaLabel="Orders"
        inspectorTitle={selected ? `Order ${selected.id}` : undefined}
        inspectorBodyAriaLabel="Order details"
        inspectorActions={
          <Button
            size="sm"
            fullWidth
            variant="soft"
            onClick={() => setSelected(null)}
          >
            Archive order
          </Button>
        }
        inspectorContent={
          selected && (
            <div className="px-4 py-3 text-sm">
              <p className="text-base font-semibold">{selected.customer}</p>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                <dt className="text-neutral-500">Status</dt>
                <dd className={STATUS_TONE[selected.status]}>{selected.status}</dd>
                <dt className="text-neutral-500">Placed</dt>
                <dd>{selected.placed}</dd>
                <dt className="text-neutral-500">Carrier</dt>
                <dd>{selected.carrier}</dd>
                <dt className="text-neutral-500">Tracking</dt>
                <dd>{selected.tracking}</dd>
              </dl>
              <ul className="mt-4 space-y-1 border-t border-neutral-200 pt-3 dark:border-neutral-700">
                {selected.items.map((item) => (
                  <li key={item.name} className="flex justify-between gap-3">
                    <span>
                      {item.qty} × {item.name}
                    </span>
                    <span className="text-neutral-500">{item.price}</span>
                  </li>
                ))}
              </ul>
            </div>
          )
        }
      >
        <table className="w-full text-left text-sm">
          <tbody>
            {ORDERS.map((order) => (
              <tr
                key={order.id}
                onClick={() => setSelected(order)}
                className="cursor-pointer border-b border-neutral-100 last:border-0 dark:border-neutral-800"
              >
                <td className="py-2 pr-3 font-medium">#{order.id}</td>
                <td className="py-2 pr-3">{order.customer}</td>
                <td className={`py-2 pr-3 ${STATUS_TONE[order.status]}`}>{order.status}</td>
                <td className="py-2 text-right">{order.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Inspector>
    </div>
  );
}
