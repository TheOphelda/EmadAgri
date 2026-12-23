"use client";
import { useCallback, useEffect, useState } from "react";
import { initialAgentLots, readDemoStock, type StockEvent } from "@/lib/agent/stock";
import type { DemoOrder } from "@/lib/buyer/types";

export function useDemoStock() {
  const [data, setData] = useState({
    lots: initialAgentLots,
    events: [] as StockEvent[],
    orders: [] as DemoOrder[],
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
