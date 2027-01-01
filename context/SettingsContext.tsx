"use client";
import { useSystemPrefersDark } from "@/hooks/useClient";
import { createPersistentStore } from "@/lib/storage";
import type { AppSettings } from "@/lib/types";
import React, { createContext, useContext, useEffect } from "react";

const DEFAULTS: AppSettings = {
  theme: "dark",
  autoRefreshInterval: 0,
  currency: "USD",
};

const settingsStore = createPersistentStore<AppSettings>("dab_settings", DEFAULTS, (raw) => ({
  ...DEFAULTS,
  ...(raw as Partial<AppSettings> | null),
}));

interface SettingsContextValue {
  settings: AppSettings;
  isDark: boolean;
  setTheme: (theme: AppSettings["theme"]) => void;
  setAutoRefreshInterval: (
    interval: AppSettings["autoRefreshInterval"],
  ) => void;
  setCurrency: (currency: AppSettings["currency"]) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

const actions = {
  setTheme: (theme: AppSettings["theme"]) =>
    settingsStore.set((prev) => ({ ...prev, theme })),
  setAutoRefreshInterval: (autoRefreshInterval: AppSettings["autoRefreshInterval"]) =>
    settingsStore.set((prev) => ({ ...prev, autoRefreshInterval })),
  setCurrency: (currency: AppSettings["currency"]) =>
    settingsStore.set((prev) => ({ ...prev, currency })),
};

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const settings = settingsStore.use();
  const systemDark = useSystemPrefersDark();
  const isDark = settings.theme === "system" ? systemDark : settings.theme === "dark";

  // The inline script in app/layout.tsx sets the same class before first paint.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", isDark);
    root.classList.toggle("light", !isDark);
  }, [isDark]);

  return (
    <SettingsContext.Provider value={{ settings, isDark, ...actions }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
