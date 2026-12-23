export type NotificationRole = "buyer" | "producer";
export type NotificationRead = { id: string; scope: string; readAt: string };
export type OrderNotification = {
  id: string;
  orderId: string;
  reference: string;
  at: string;
  category: "orders" | "payments";
  title: string;
  description: string;
  href: string;
  read: boolean;
};
