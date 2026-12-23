import type { Metadata } from "next";
import { NotificationCenter } from "@/components/notifications/notification-center";
export const metadata: Metadata = {
  title: "Notifications acheteur",
  robots: { index: false, follow: false },
};
export default function NotificationsPage() {
  return <NotificationCenter role="buyer" />;
}
