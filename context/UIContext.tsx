"use client";
import { createPersistentStore } from "@/lib/storage";
import type { PortfolioHolding } from "@/lib/types";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type HoldingForm =
  | { mode: "add"; initial?: Pick<PortfolioHolding, "symbol" | "name" | "category"> }
  | { mode: "edit"; initial: PortfolioHolding };

interface UIContextValue {
  searchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  activeSymbol: string | null;
  openFundamentals: (symbol: string) => void;
  closeFundamentals: () => void;
  holdingForm: HoldingForm | null;
  openHoldingForm: (form: HoldingForm) => void;
  closeHoldingForm: () => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
}

const UIContext = createContext<UIContextValue | null>(null);

const sidebarStore = createPersistentStore("dab_sidebar_collapsed", false, (raw) => raw === true);
const toggleSidebar = () => sidebarStore.set((collapsed) => !collapsed);

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeSymbol, setActiveSymbol] = useState<string | null>(null);
  const [holdingForm, setHoldingForm] = useState<HoldingForm | null>(null);
  const sidebarCollapsed = sidebarStore.use();

  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const openFundamentals = useCallback((symbol: string) => setActiveSymbol(symbol), []);
  const closeFundamentals = useCallback(() => setActiveSymbol(null), []);
  const openHoldingForm = useCallback((form: HoldingForm) => setHoldingForm(form), []);
  const closeHoldingForm = useCallback(() => setHoldingForm(null), []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <UIContext.Provider
      value={{
        searchOpen, openSearch, closeSearch,
        activeSymbol, openFundamentals, closeFundamentals,
        holdingForm, openHoldingForm, closeHoldingForm,
        sidebarCollapsed, toggleSidebar,
      }}
    >
      {children}
    </UIContext.Provider>
  );
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error("useUI must be used within UIProvider");
  return ctx;
}
