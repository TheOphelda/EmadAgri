"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useOnline } from "@/hooks/use-online";
import {
  House,
  LayoutGrid,
  PackageOpen,
  Plus,
  UserRound,
  WifiOff,
  ClipboardCheck,
  History,
  ShoppingBag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AuthShell, authPaths } from "@/components/auth/auth-shell";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { DemoStockProvider } from "@/hooks/use-demo-stock";
import { AccountPreferences } from "@/components/account/account-preferences";

const navigation = [
  { href: "/", label: "Accueil", icon: House },
  { href: "/producteur/commandes", label: "Commandes", icon: ShoppingBag },
  { href: "/lots/nouveau", label: "Déclarer", icon: Plus },
  { href: "/mes-lots", label: "Mes lots", icon: PackageOpen },
  { href: "/profil", label: "Profil", icon: UserRound },
];
export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const agentMode = path === "/agent" || path.startsWith("/agent/");
  const buyerMode =
    path.startsWith("/acheteur") || path.startsWith("/catalogue") || path.startsWith("/commandes");
  const checkoutMode = path === "/commandes/nouvelle";
  const producerOrdersMode = path.startsWith("/producteur/commandes");
  const accountMode = path.startsWith("/profil") || path.startsWith("/acheteur/profil");
  const notificationsMode = path === "/notifications" || path === "/acheteur/notifications";
  const home = agentMode ? "/agent" : buyerMode ? "/acheteur" : "/";
  const currentNavigation = agentMode
    ? [
        { href: "/agent", label: "Terrain", icon: ClipboardCheck },
        { href: "/agent/lots", label: "Lots", icon: PackageOpen },
        { href: "/agent/historique", label: "Journal", icon: History },
        { href: "/", label: "Producteur", icon: UserRound },
      ]
    : buyerMode
      ? [
          { href: "/acheteur", label: "Accueil", icon: House },
          { href: "/catalogue", label: "Marché", icon: LayoutGrid },
          { href: "/commandes", label: "Commandes", icon: ShoppingBag },
          { href: "/acheteur/profil", label: "Compte", icon: UserRound },
        ]
      : navigation;
  const online = useOnline();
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
    <DemoStockProvider>
      <AccountPreferences role={buyerMode ? "buyer" : "producer"} />
      <div
        className={cn(
          "app-layout",
          buyerMode && "buyer-mode",
          checkoutMode && "checkout-view",
          producerOrdersMode && "producer-orders-mode",
        )}
      >
        <a href="#contenu" className="skip-link">
          Aller au contenu
        </a>
        <aside className="desktop-sidebar">
          <Link
            href={home}
            aria-label={
              agentMode
                ? "EMAD AGRI, espace agent"
                : buyerMode
                  ? "EMAD AGRI, accueil acheteur"
                  : "EMAD AGRI, accueil"
            }
            className="sidebar-brand"
          >
            <Image src="/brand/logo.png" alt="EMAD AGRI" width={200} height={30} priority />
          </Link>
          <p className="sidebar-tagline">Du champ au marché.</p>
          <p className="nav-caption">
            {agentMode
              ? "AGENT · DÉMONSTRATION"
              : buyerMode
                ? "ESPACE ACHETEUR"
                : "ESPACE PRODUCTEUR"}
          </p>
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
          <span className="sidebar-footer">EMAD AGRI · Pilote mobile</span>
        </aside>
        <div className="app-main">
          <header className="topbar">
            <Link
              href={home}
              aria-label={
                agentMode
                  ? "EMAD AGRI, espace agent"
                  : buyerMode
                    ? "EMAD AGRI, accueil acheteur"
                    : "EMAD AGRI, accueil"
              }
            >
              <Image src="/brand/logo.png" alt="EMAD AGRI" width={176} height={26} priority />
            </Link>
            <div className="header-actions">
              <span className="country-label">Sénégal</span>
              {buyerMode || producerOrdersMode ? (
                <Link
                  href={producerOrdersMode ? "/producteur/commandes" : "/commandes"}
                  className="icon-button"
                  aria-label={
                    producerOrdersMode ? "Voir les commandes reçues" : "Voir mes commandes"
                  }
                >
                  <ShoppingBag size={22} />
                </Link>
              ) : null}
              {!agentMode && !checkoutMode && (
                <NotificationBell role={buyerMode ? "buyer" : "producer"} />
              )}
            </div>
          </header>
          <div className="demo-strip">
            <span className="demo-label">DÉMO</span> Données fictives · aucune transaction réelle
          </div>
          {!online && (
            <div role="status" className="network-banner">
              <WifiOff size={18} />
              {accountMode
                ? "Hors connexion. Les modifications du profil restent sur cet appareil."
                : notificationsMode
                  ? "Hors connexion. Les notifications enregistrées restent consultables sur cet appareil."
                  : agentMode
                    ? "Hors connexion. Les simulations restent sur cet appareil et ne sont pas envoyées."
                    : buyerMode
                      ? "Hors connexion. Reconnectez-vous pour réserver ou annuler."
                      : producerOrdersMode
                        ? "Hors connexion. Reconnectez-vous pour modifier une commande."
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
          <footer className="page-footer">EMAD AGRI · Sénégal</footer>
        </div>
        {!checkoutMode && (
          <nav
            className={cn(
              "bottom-nav",
              agentMode && "agent-bottom-nav",
              buyerMode && "buyer-bottom-nav",
            )}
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
        )}
      </div>
    </DemoStockProvider>
  );
}
function isActive(path: string, href: string) {
  if (href === "/acheteur") return path === href || path.startsWith("/acheteur/notifications");
  if (href === "/") return path === href || path === "/notifications";
  return href === "/" || href === "/agent" ? path === href : path.startsWith(href);
}
