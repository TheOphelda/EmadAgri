import Image from "next/image";
import Link from "next/link";
import { Leaf, MapPin, ShieldCheck, WifiOff } from "lucide-react";

export const authPaths = new Set(["/connexion", "/inscription", "/mot-de-passe-oublie"]);

export function AuthShell({ children, online }: { children: React.ReactNode; online: boolean }) {
  return (
    <div className="auth-layout">
      <a href="#contenu" className="skip-link">
        Aller au contenu
      </a>
      <header className="auth-header">
        <Link href="/" aria-label="EMAD AGRI, accueil">
          <Image src="/brand/logo.png" alt="EMAD AGRI" width={195} height={29} priority />
        </Link>
        <Link href="/catalogue" className="auth-market-link">
          Voir le marché
        </Link>
      </header>
      <div className="auth-body">
        <aside className="auth-story" aria-label="Du champ au marché">
          <div className="auth-story-image">
            <Image
              src="/images/producteur.webp"
              alt="Visuel agricole de la charte EMAD AGRI"
              fill
              priority
              sizes="(min-width: 900px) 45vw, 100vw"
            />
          </div>
          <div className="auth-story-shade" />
          <div className="auth-story-copy">
            <span className="auth-story-kicker">
              <Leaf size={17} aria-hidden="true" />
              DE NOS TERRES, POUR DEMAIN
            </span>
            <h2>
              Du champ
              <br />
              au <em>marché.</em>
            </h2>
            <p>
              Producteurs et acheteurs,
              <br />
              avançons ensemble.
            </p>
            <div className="auth-story-location">
              <MapPin size={16} aria-hidden="true" />
              Ancrés au Sénégal.
            </div>
          </div>
          <div className="auth-story-footer">
            <ShieldCheck size={22} aria-hidden="true" />
            <p>
              Des échanges de proximité.
              <br />
              <strong>Une agriculture qui nous ressemble.</strong>
            </p>
          </div>
          <span className="auth-story-curve" aria-hidden="true" />
        </aside>
        <div className="auth-panel">
          {!online && (
            <div role="status" className="auth-offline">
              <WifiOff size={20} aria-hidden="true" />
              <p>Vous êtes hors connexion. L’accès au compte nécessite Internet.</p>
            </div>
          )}
          <main id="contenu" tabIndex={-1} className="auth-main">
            {children}
          </main>
          <p className="auth-footer">
            EMAD AGRI <span aria-hidden="true">·</span> Du champ au marché.
          </p>
        </div>
      </div>
    </div>
  );
}
