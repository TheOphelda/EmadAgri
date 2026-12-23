import type { Metadata } from "next";
import { AccountPage } from "@/components/account/account-page";
export const metadata: Metadata = {
  title: "Mon profil producteur",
  robots: { index: false, follow: false },
};
export default function ProfilePage() {
  return <AccountPage role="producer" />;
}
