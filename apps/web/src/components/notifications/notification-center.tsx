"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CreditCard, PackageCheck } from "lucide-react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { useOnline } from "@/hooks/use-online";
import { StockState } from "@/components/stock-state";
import { orderNotifications } from "@/lib/notifications/feed";
import { setNotificationRead } from "@/lib/notifications/reads";
import type { NotificationRole, OrderNotification } from "@/lib/notifications/types";
import { orderDate } from "@/components/buyer/order-common";
import { accountFor } from "@/lib/account/profile";

export function NotificationCenter({ role }: { role: NotificationRole }) {
  const {
    orders,
    notificationReads,
    accounts,
    loaded,
    error: storageError,
    refresh,
  } = useDemoStock();
  const [selectedFilter, setFilter] = useState<string>();
  const filter = selectedFilter ?? accountFor(accounts, role).notificationView;
  const [limit, setLimit] = useState(20);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState("");
  const [fallback, setFallback] = useState("");
  const router = useRouter();
  const online = useOnline();
  const all = orderNotifications(orders, notificationReads, role);
  const unread = all.filter((item) => !item.read);
  const selected = all.filter((item) =>
    filter === "unread"
      ? !item.read
      : filter === "orders" || filter === "payments"
        ? item.category === filter
        : true,
  );
  async function update(ids: string[], read: boolean, href?: string) {
    if (busy) return;
    setBusy(true);
    setError("");
    setResult("");
    setFallback("");
    try {
      await setNotificationRead(role, ids, read);
      await refresh();
      if (href) router.push(href);
      else
        setResult(
          ids.length > 1
            ? "Les notifications sélectionnées sont marquées comme lues sur cet appareil."
            : read
              ? "Notification marquée comme lue."
              : "Notification marquée comme non lue.",
        );
    } catch {
      setError("Le statut de lecture n’a pas été enregistré. Réessayez.");
      if (href) setFallback(href);
    } finally {
      setBusy(false);
    }
  }
  function open(item: OrderNotification) {
    if (item.read) router.push(item.href);
    else void update([item.id], true, item.href);
  }
  return (
    <div className="page-content notification-page">
      <Link className="back-link" href={role === "buyer" ? "/acheteur" : "/"}>
        Retour à mon espace
      </Link>
      <header className="notification-heading">
        <div>
          <p className="eyebrow">ESPACE {role === "buyer" ? "ACHETEUR" : "PRODUCTEUR"}</p>
          <h1>Notifications</h1>
          <p>Commandes et paiements · démonstration locale</p>
        </div>
        {loaded && !storageError && (
          <button
            className="notification-mark-all"
            type="button"
            disabled={busy || unread.length === 0}
            onClick={() =>
              void update(
                unread.map((item) => item.id),
                true,
              )
            }
          >
            Tout marquer comme lu
          </button>
        )}
      </header>
      {!loaded || storageError ? (
        <StockState error={storageError} retry={refresh} />
      ) : (
        <>
          {error && (
            <div className="notification-read-error" role="alert">
              <p>{error}</p>
              {fallback && (
                <Link href={fallback}>Ouvrir la commande sans modifier le statut de lecture</Link>
              )}
            </div>
          )}
          {result && (
            <p className="notification-result" role="status">
              {result}
            </p>
          )}
          {!online && (
            <p className="notification-offline">
              Lecture locale hors connexion. Le statut lu/non lu peut être modifié sur cet appareil.
              L’ouverture d’une fiche peut nécessiter le réseau.
            </p>
          )}
          <div className="notification-summary">
            <strong>
              {unread.length} non lue{unread.length > 1 ? "s" : ""}
            </strong>
            <span>
              {all.length} notification{all.length > 1 ? "s" : ""}
            </span>
          </div>
          <div className="buyer-tabs notification-filters" aria-label="Filtrer les notifications">
            {[
              ["all", "Toutes"],
              ["unread", "Non lues"],
              ["orders", "Commandes"],
              ["payments", "Paiements"],
            ].map(([value, label]) => (
              <button
                type="button"
                key={value}
                className={filter === value ? "active" : ""}
                aria-pressed={filter === value}
                onClick={() => {
                  setFilter(value);
                  setLimit(20);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {selected.length ? (
            <ol className="notification-list">
              {selected.slice(0, limit).map((item) => (
                <li
                  key={item.id}
                  className={`notification-item ${item.read ? "read" : "unread"}`}
                  data-notification-id={item.id}
                >
                  <span className={`notification-event-icon ${item.category}`} aria-hidden="true">
                    {item.category === "payments" ? (
                      <CreditCard size={20} />
                    ) : (
                      <PackageCheck size={20} />
                    )}
                  </span>
                  <div className="notification-item-content">
                    <div className="notification-item-meta">
                      <span>{item.reference}</span>
                      <span>{item.read ? "Lue" : "Non lue"}</span>
                    </div>
                    <button
                      type="button"
                      className="notification-open"
                      disabled={busy}
                      onClick={() => open(item)}
                      aria-label={`Ouvrir : ${item.title} · ${item.reference}`}
                    >
                      <h2>{item.title}</h2>
                      <p>{item.description}</p>
                    </button>
                    <div className="notification-item-footer">
                      <time dateTime={Number.isFinite(Date.parse(item.at)) ? item.at : undefined}>
                        {Number.isFinite(Date.parse(item.at))
                          ? orderDate(item.at)
                          : "Date non renseignée"}
                      </time>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void update([item.id], !item.read)}
                      >
                        {item.read ? "Marquer non lue" : "Marquer lue"}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="notification-empty">
              <Bell size={28} aria-hidden="true" />
              <h2>
                {all.length === 0
                  ? "Aucune notification pour le moment"
                  : filter === "unread"
                    ? "Aucune notification non lue"
                    : "Aucune notification dans cette catégorie"}
              </h2>
              <p>
                {all.length === 0
                  ? "Les événements de vos commandes et paiements apparaîtront ici."
                  : "Vous pouvez retrouver les autres événements dans Toutes."}
              </p>
            </div>
          )}
          {selected.length > limit && (
            <button
              type="button"
              className="notification-show-more"
              onClick={() => setLimit((value) => value + 20)}
            >
              Afficher plus de notifications
            </button>
          )}
        </>
      )}
      <p className="notification-demo-note">
        Notifications internes sur cet appareil. Aucun SMS, e-mail ou message push envoyé. Lire une
        notification ne confirme ni une commande, ni une réception, ni un paiement.
      </p>
    </div>
  );
}
