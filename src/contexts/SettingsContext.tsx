/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { getSiteSettings } from '../lib/api';
import type { SiteSettings } from '../types/database';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  business_name: 'MoneyEstate',
  director_name: 'Vikas Singh',
  phone: '+91 98110 00000',
  whatsapp: '919811000000',
  email: 'contact@moneyestate.in',
  office_address: 'Sector 39, Near Medanta Hospital, Gurugram, Haryana 122003',
  business_hours: 'Mon – Sun: 9:30 AM – 7:30 PM',
  rera_note: 'HARERA Registered Advisory • Transparent Documentation',
  updated_at: new Date().toISOString(),
};

interface SettingsContextValue {
  settings: SiteSettings;
  loading: boolean;
  refreshSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(
  undefined,
);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await getSiteSettings();
      if (data) {
        setSettings({
          ...DEFAULT_SITE_SETTINGS,
          ...data,
        });
      }
    } catch {
      // Keep clean MoneyEstate defaults if settings fail to load
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  return (
    <SettingsContext.Provider value={{ settings, loading, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return ctx;
}
