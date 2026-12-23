import { BadgeCheck, Info } from "lucide-react";
export default function NotificationsPage() {
  return (
    <div className="page-content narrow-page">
      <div className="page-heading">
        <p className="eyebrow">MON ESPACE</p>
        <h1>Notifications</h1>
        <p>Exemples de messages du futur service.</p>
      </div>
      <div className="info-card">
        <BadgeCheck size={26} />
        <div>
          <h2>Lot d’oignons vérifié</h2>
          <p>Exemple : un agent a confirmé 2 000 kg sur votre lot LOT-001.</p>
          <span className="small-muted">Démonstration · aucun événement réel</span>
        </div>
      </div>
      <div className="info-card">
        <Info size={26} />
        <div>
          <h2>Lot de tomates à vérifier</h2>
          <p>
            Exemple : la déclaration LOT-005 est en attente de contrôle. Elle reste absente du
            marché public.
          </p>
          <span className="small-muted">Démonstration · aucun événement réel</span>
        </div>
      </div>
    </div>
  );
}
