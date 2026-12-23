import type { Metadata } from "next";
import { AccountSettings } from "@/components/account/account-settings";
export const metadata: Metadata = {
  title: "Paramètres producteur",
  robots: { index: false, follow: false },
};
export default function SettingsPage() {
  return <AccountSettings role="producer" />;
}
