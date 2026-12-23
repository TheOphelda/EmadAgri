import type { DemoOrder } from "@/lib/buyer/types";
import { activityLabels, activityTitle, orderActivities } from "@/lib/orders/workflow";
import { orderDate } from "@/components/buyer/order-common";

export function OrderTimeline({ order }: { order: DemoOrder }) {
  return (
    <ol className="order-shared-history">
      {orderActivities(order).map((event) => (
        <li key={event.id}>
          <span className="order-history-marker" aria-hidden="true" />
          <div>
            <strong>{activityTitle(event) ?? activityLabels[event.status]}</strong>
            <p>
              {event.actorName}
              {event.note && ` · ${event.note}`}
            </p>
            <time dateTime={event.at}>{orderDate(event.at)}</time>
          </div>
        </li>
      ))}
    </ol>
  );
}
