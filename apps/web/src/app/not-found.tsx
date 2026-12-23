import Link from "next/link";
import { Button } from "@/components/ui/button";
export default function NotFound() {
  return (
    <div className="page-content empty-state">
      <h1>Ce contenu est introuvable</h1>
      <p>Le lot n’est peut-être plus publié ou cette page n’existe pas.</p>
      <Button asChild>
        <Link href="/catalogue">Retour au marché</Link>
      </Button>
    </div>
  );
}
