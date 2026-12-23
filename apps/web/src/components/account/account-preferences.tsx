"use client";
import { useEffect } from "react";
import { useDemoStock } from "@/hooks/use-demo-stock";
import { accountFor } from "@/lib/account/profile";
import type { AccountRole } from "@/lib/account/types";
export function AccountPreferences({ role }: { role: AccountRole }) {
  const { accounts, loaded, error } = useDemoStock();
  const reduceMotion = accountFor(accounts, role).reduceMotion;
  useEffect(() => {
    if (loaded && !error)
      document.documentElement.dataset.accountReduceMotion = String(reduceMotion);
  }, [loaded, error, reduceMotion]);
  useEffect(
    () => () => {
      delete document.documentElement.dataset.accountReduceMotion;
    },
    [],
  );
  return null;
}
