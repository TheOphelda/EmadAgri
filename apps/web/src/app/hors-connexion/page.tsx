import Link from "next/link";
import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
export default function OfflinePage() {
  return (
    <div className="page-content">
      <div className="empty-state">
        <WifiOff size={42} />
        <h1>La connexion est interrompue</h1>
        <p>
          Vos brouillons enregistrés restent sur cet appareil. Rétablissez la connexion pour ouvrir
          un écran qui n’a pas encore été chargé.
        </p>
        <Button asChild>
          <Link href="/mes-lots">Retrouver mes lots</Link>
        </Button>
      </div>
    </div>
  );
}
