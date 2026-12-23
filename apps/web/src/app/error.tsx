"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="page-content empty-state" role="alert">
      <h1>Impossible d’afficher cet écran</h1>
      <p>Vos brouillons déjà enregistrés restent sur cet appareil.</p>
      <Button onClick={reset}>Réessayer</Button>
    </div>
  );
}
