"use client";
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { initialAgentLots, readDemoStock, type StockEvent } from "@/lib/agent/stock";
import type { DemoOrder } from "@/lib/buyer/types";
import type { NotificationRead } from "@/lib/notifications/types";
import type { AccountRecord } from "@/lib/account/types";

const DemoStockContext = createContext<ReturnType<typeof useDemoStockState> | null>(null);
export function DemoStockProvider({ children }: { children: ReactNode }) {
  return createElement(DemoStockContext.Provider, { value: useDemoStockState() }, children);
}
export function useDemoStock() {
  const value = useContext(DemoStockContext);
  if (!value) throw new Error("Les données de démonstration nécessitent leur espace de lecture.");
  return value;
}
function useDemoStockState() {
  const [data, setData] = useState({
    lots: initialAgentLots,
    events: [] as StockEvent[],
    orders: [] as DemoOrder[],
    notificationReads: [] as NotificationRead[],
    accounts: [] as AccountRecord[],
  });
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      const next = await readDemoStock();
      setData(next);
      setError("");
      setLoaded(true);
    } catch {
      setError(
        "Le stockage de la simulation est indisponible. Aucune modification ne peut être confirmée.",
      );
      setLoaded(true);
    }
  }, []);
  useEffect(() => {
    let active = true;
    const load = async () => {
      if (active) await refresh();
    };
    void load();
    window.addEventListener("emad-stock-updated", load);
    const channel =
      "BroadcastChannel" in window ? new BroadcastChannel("emad-stock-demo") : undefined;
    if (channel) channel.onmessage = load;
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      window.removeEventListener("emad-stock-updated", load);
      channel?.close();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);
  return { ...data, loaded, error, refresh };
}
