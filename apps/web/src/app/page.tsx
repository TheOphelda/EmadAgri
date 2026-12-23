"use client";
import Image from "next/image";
import Link from "next/link";
import {
  BadgeCheck,
  Boxes,
  Plus,
  ShoppingBasket,
  Sprout,
  ClipboardList,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LotCard } from "@/components/lot-card";
import { availableKg } from "@/lib/demo/lots";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { StockState } from "@/components/stock-state";
import { number } from "@/lib/utils";
import { isProducerOrder } from "@/lib/producer/orders";

export default function Home() {
  const { lots, orders, loaded, error, refresh } = useDemoStock();
  const received = orders.filter(isProducerOrder);
  const ownLots = lots.filter((lot) => lot.producer === "Moussa Ndiaye");
  const catalogLots = lots.filter(
    (lot) => lot.status === "verified" && lot.verifiedKg > lot.reservedKg,
  );
  const stock = ownLots.reduce((sum, lot) => sum + availableKg(lot), 0);
  return (
    <div className="page-content">
      <div className="greeting">
        <div>
          <p className="eyebrow">MON ESPACE PRODUCTEUR</p>
          <h1>
            Bonjour, Moussa{" "}
            <span className="greeting-sun" aria-hidden="true">
              ☀
            </span>
          </h1>
          <p className="muted location-line">
            <MapPin size={14} />
            Mboro, Thiès
          </p>
        </div>
        <Link href="/profil" className="avatar" aria-label="Voir le profil de démonstration">
          MN
        </Link>
      </div>
      <section className="hero-banner" aria-labelledby="hero-title">
        <Image
          src="/images/producteur.webp"
          alt="Producteur dans un champ, visuel de la charte"
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 900px"
        />
        <div className="hero-shade" />
        <div className="hero-content">
          <span className="hero-kicker">
            <Sprout size={15} /> ENSEMBLE, VALORISONS NOS RÉCOLTES
          </span>
          <h2 id="hero-title">
            Du champ
            <br />
            au <em>marché.</em>
          </h2>
          <p>
            Vos récoltes méritent
            <br />
            les bons débouchés.
          </p>
          <Button asChild variant="accent">
            <Link href="/lots/nouveau">
              <Plus size={18} />
              Déclarer un lot
            </Link>
          </Button>
        </div>
        <span className="hero-curve" aria-hidden="true" />
      </section>
      {loaded && !error && received.length > 0 && (
        <Link href="/producteur/commandes" className="producer-home-orders">
          <div>
            <strong>Commandes reçues</strong>
            <p>
              {received.filter((order) => order.status === "reserved").length} à confirmer ·{" "}
              {received.filter((order) => order.status === "preparing").length} en préparation
            </p>
          </div>
          <span>Consulter</span>
        </Link>
      )}
      <section aria-labelledby="quick-title">
        <div className="section-heading">
          <h2 id="quick-title">Que souhaitez-vous faire ?</h2>
        </div>
        <div className="quick-grid">
          <Link href="/lots/nouveau" className="quick-card orange">
            <span className="quick-icon">
              <Sprout />
            </span>
            <strong>Déclarer une récolte</strong>
            <span>Enregistrer mon lot</span>
          </Link>
          <Link href="/mes-lots" className="quick-card teal">
            <span className="quick-icon">
              <Boxes />
            </span>
            <strong>Suivre mes lots</strong>
            <span>Stocks et vérifications</span>
          </Link>
          <Link href="/catalogue" className="quick-card pale">
            <span className="quick-icon">
              <ShoppingBasket />
            </span>
            <strong>Explorer le marché</strong>
            <span>Produits disponibles</span>
          </Link>
        </div>
      </section>
      <section aria-labelledby="overview-title">
        <div className="section-heading">
          <h2 id="overview-title">Mon activité</h2>
          <span className="small-muted">Aperçu de démonstration</span>
        </div>
        {!loaded || error ? (
          <StockState error={error} retry={refresh} />
        ) : (
          <div className="stats-grid">
            <div>
              <span className="stat-icon">
                <Boxes size={21} />
              </span>
              <strong>
                {number(stock)}
                <small> kg</small>
              </strong>
              <p>Disponibles vérifiés</p>
            </div>
            <div>
              <span className="stat-icon orange-text">
                <ClipboardList size={21} />
              </span>
              <strong>{ownLots.length}</strong>
              <p>Lots déclarés</p>
            </div>
            <div>
              <span className="stat-icon">
                <BadgeCheck size={21} />
              </span>
              <strong>{ownLots.filter((l) => l.status === "declared").length}</strong>
              <p>À vérifier</p>
            </div>
          </div>
        )}
      </section>
      <Link href="/mes-lots" className="notice-card">
        <span className="notice-icon">
          <ShieldCheck size={24} />
        </span>
        <div>
          <strong>Un stock fiable, une vente sereine</strong>
          <p>
            {ownLots.some((lot) => lot.status === "declared")
              ? "Votre lot de tomates attend sa vérification par un agent."
              : "Vos lots de démonstration ont été vérifiés. Consultez leurs disponibilités à jour."}
          </p>
        </div>
      </Link>
      <section aria-labelledby="market-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">LE MARCHÉ LOCAL</p>
            <h2 id="market-title">De nos terres à votre panier</h2>
          </div>
          <Link href="/catalogue" className="text-link">
            Tout voir
          </Link>
        </div>
        {loaded && !error && (
          <div className="catalog-grid home-catalog">
            {catalogLots.slice(0, 4).map((lot) => (
              <LotCard key={lot.id} lot={lot} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
