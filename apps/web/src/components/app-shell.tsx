"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  Bell,
  House,
  LayoutGrid,
  PackageOpen,
  Plus,
  UserRound,
  WifiOff,
  Sprout,
  ClipboardCheck,
  History,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AuthShell, authPaths } from "@/components/auth/auth-shell";

const navigation = [
  { href: "/", label: "Accueil", icon: House },
  { href: "/catalogue", label: "Marché", icon: LayoutGrid },
  { href: "/lots/nouveau", label: "Déclarer", icon: Plus },
  { href: "/mes-lots", label: "Mes lots", icon: PackageOpen },
  { href: "/profil", label: "Profil", icon: UserRound },
];
function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const agentMode = path === "/agent" || path.startsWith("/agent/");
  const currentNavigation = agentMode
    ? [
        { href: "/agent", label: "Terrain", icon: ClipboardCheck },
        { href: "/agent/lots", label: "Lots", icon: PackageOpen },
        { href: "/agent/historique", label: "Journal", icon: History },
        { href: "/", label: "Producteur", icon: UserRound },
      ]
    : navigation;
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
  const [workerError, setWorkerError] = useState(false);
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => setWorkerError(true));
    }
  }, []);
  if (authPaths.has(path)) {
    return <AuthShell online={online}>{children}</AuthShell>;
  }
  return (
    <div className="app-layout">
      <a href="#contenu" className="skip-link">
        Aller au contenu
      </a>
      <aside className="desktop-sidebar">
        <Link href="/" aria-label="EMAD AGRI, accueil" className="sidebar-brand">
          <Image src="/brand/logo.png" alt="EMAD AGRI" width={200} height={30} priority />
        </Link>
        <p className="sidebar-tagline">Du champ au marché.</p>
        <p className="nav-caption">{agentMode ? "AGENT · DÉMONSTRATION" : "MON ESPACE"}</p>
        <nav aria-label="Navigation principale ordinateur">
          {currentNavigation.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(path, href) ? "page" : undefined}
              className={cn("side-link", isActive(path, href) && "active")}
            >
              <Icon size={21} aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-note">
          <Sprout size={28} />
          <p>
            Le meilleur de nos terres,
            <br />
            <strong>plus près de vous.</strong>
          </p>
          <span>Sénégal</span>
        </div>
        <span className="sidebar-footer">EMAD AGRI · Pilote mobile</span>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <Link href="/" aria-label="EMAD AGRI, accueil">
            <Image src="/brand/logo.png" alt="EMAD AGRI" width={176} height={26} priority />
          </Link>
          <div className="header-actions">
            <span className="country-label">Sénégal</span>
            <Link
              href="/notifications"
              className="icon-button notification-link"
              aria-label="Voir les notifications"
            >
              <Bell size={22} />
              <span className="notification-dot" />
            </Link>
          </div>
        </header>
        <div className="demo-strip">
          <span className="demo-label">DÉMO</span> Données fictives · aucune transaction réelle
        </div>
        {!online && (
          <div role="status" className="network-banner">
            <WifiOff size={18} />
            {agentMode
              ? "Hors connexion. Les simulations restent sur cet appareil et ne sont pas envoyées."
              : "Hors connexion. Vos brouillons restent sur cet appareil."}
          </div>
        )}
        {workerError && (
          <p role="status" className="network-banner">
            L’accès hors connexion n’a pas pu être préparé.
          </p>
        )}
        <main id="contenu" tabIndex={-1}>
          {children}
        </main>
        <footer className="page-footer">
          Du champ au marché. <span>Fait pour nos territoires.</span>
        </footer>
      </div>
      <nav
        className={cn("bottom-nav", agentMode && "agent-bottom-nav")}
        aria-label="Navigation principale mobile"
      >
        {currentNavigation.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(path, href) ? "page" : undefined}
            className={cn(
              "bottom-link",
              isActive(path, href) && "active",
              href === "/lots/nouveau" && "create-link",
            )}
          >
            <span className="nav-icon">
              <Icon size={23} aria-hidden="true" />
            </span>
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
function isActive(path: string, href: string) {
  return href === "/" || href === "/agent" ? path === href : path.startsWith(href);
}
