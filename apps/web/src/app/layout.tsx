import type { Metadata, Viewport } from "next";
import "@fontsource-variable/dm-sans";
import "./globals.css";
import "./auth.css";
import "./agent.css";
import "./buyer.css";
import "./producer.css";
import "./fulfillment.css";
import "./payments.css";
import "./dashboard.css";
import "./buyer-dashboard.css";
import "./notifications.css";
import "./account.css";
import { AppShell } from "@/components/app-shell";

export const metadata: Metadata = {
  title: { default: "EMAD AGRI — Du champ au marché", template: "%s | EMAD AGRI" },
  description:
    "Déclarez vos récoltes et découvrez les produits de nos territoires. Prototype mobile EMAD AGRI.",
  applicationName: "EMAD AGRI",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "EMAD AGRI" },
  icons: { icon: "/brand/icon-192.png", apple: "/brand/icon-192.png" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#006B6C",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
