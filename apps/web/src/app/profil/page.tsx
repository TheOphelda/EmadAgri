import Link from "next/link";
import { HardDrive, MapPin, Sprout, Smartphone, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
export default function ProfilePage() {
  return (
    <div className="page-content narrow-page">
      <div className="page-heading">
        <p className="eyebrow">MON ESPACE</p>
        <h1>Mon profil</h1>
        <p>Un aperçu de l’espace producteur.</p>
      </div>
      <section className="profile-card">
        <span className="avatar profile-avatar">MN</span>
        <h2>Moussa Ndiaye</h2>
        <span className="status-badge verified">
          <Sprout size={16} />
          Producteur de démonstration
        </span>
        <p className="location-line">
          <MapPin size={17} />
          Mboro, région de Thiès
        </p>
        <hr />
        <p>
          Ce profil est fictif et partagé dans le prototype. L’authentification et la modification
          du profil seront raccordées aux API.
        </p>
      </section>
      <section className="info-card">
        <UserRound size={25} aria-hidden="true" />
        <div>
          <h2>Votre compte EMAD AGRI</h2>
          <p>
            Découvrez les écrans de connexion et d’inscription. L’accès aux comptes réels sera
            activé prochainement.
          </p>
          <div className="profile-account-actions">
            <Button asChild>
              <Link href="/connexion">Se connecter</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/inscription">Créer un compte</Link>
            </Button>
          </div>
        </div>
      </section>
      <section className="info-card">
        <Smartphone size={25} />
        <div>
          <h2>Installer sur mon téléphone</h2>
          <p>
            En production HTTPS, ouvrez le menu de votre navigateur puis « Installer l’application »
            ou « Sur l’écran d’accueil », selon votre téléphone.
          </p>
        </div>
      </section>
      <section className="info-card">
        <UserRound size={25} aria-hidden="true" />
        <div>
          <h2>Découvrir le rôle agent</h2>
          <p>
            Testez les vérifications terrain et les mouvements de stock dans un espace de
            démonstration. Aucun droit sur un compte réel n’est accordé.
          </p>
          <Button asChild variant="outline">
            <Link href="/agent">Ouvrir l’espace agent de démonstration</Link>
          </Button>
        </div>
      </section>
      <section className="info-card">
        <HardDrive size={25} />
        <div>
          <h2>Mes données sur cet appareil</h2>
          <p>
            Les brouillons sont conservés dans ce navigateur. Ils ne sont pas partagés entre
            téléphones et ne sont pas une sauvegarde serveur.
          </p>
          <Button asChild variant="outline">
            <Link href="/mes-lots">Gérer mes brouillons</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
