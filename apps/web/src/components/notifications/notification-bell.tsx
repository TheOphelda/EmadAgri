"use client";
import Link from "next/link";
import { Bell } from "lucide-react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { orderNotifications } from "@/lib/notifications/feed";
import type { NotificationRole } from "@/lib/notifications/types";

export function NotificationBell({ role }: { role: NotificationRole }) {
  const { orders, notificationReads, loaded, error } = useDemoStock();
  const unread = orderNotifications(orders, notificationReads, role).filter(
    (item) => !item.read,
  ).length;
  const name = role === "buyer" ? "acheteur" : "producteur";
  const label = `Notifications ${name}${error ? ", lecture indisponible" : loaded ? `, ${unread} non lue${unread > 1 ? "s" : ""}` : ""}`;
  return (
    <Link
      href={role === "buyer" ? "/acheteur/notifications" : "/notifications"}
      className="icon-button notifications-bell"
      aria-label={label}
    >
      <Bell size={21} aria-hidden="true" />
      {loaded && !error && unread > 0 && (
        <span className="notifications-counter" aria-hidden="true">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
