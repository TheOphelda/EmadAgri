import type { Metadata } from "next";
import { RecoveryForm } from "@/components/auth/recovery-form";
export const metadata: Metadata = {
  title: "Retrouver mon accès",
  robots: { index: false, follow: false },
};
export default function RecoveryPage() {
  return <RecoveryForm />;
}
