import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { adminListLeads, adminListProperties } from '../../lib/api';
import { listSocietyLeads } from '../../lib/explorer/explorerApi';
import { DocumentHead } from '../../components/seo/DocumentHead';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { PropertiesTab } from '../../components/admin/PropertiesTab';
import { LeadsTab } from '../../components/admin/LeadsTab';
import { SocietiesTab } from '../../components/admin/SocietiesTab';
import { SettingsTab } from '../../components/admin/SettingsTab';
import type { Lead, Property } from '../../types/database';
import type { SocietyLeadRecord } from '../../types/explorer';

type AdminTab = 'properties' | 'leads' | 'societies' | 'settings';

export function AdminDashboard() {
  const { signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('properties');

  const [properties, setProperties] = useState<Property[]>([]);
  const [propsLoading, setPropsLoading] = useState(true);
  const [propsError, setPropsError] = useState<string | null>(null);

  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(true);
  const [leadsError, setLeadsError] = useState<string | null>(null);

  const [societyLeads, setSocietyLeads] = useState<SocietyLeadRecord[]>([]);
  const [societyLeadsLoading, setSocietyLeadsLoading] = useState(true);
  const [societyLeadsError, setSocietyLeadsError] = useState<string | null>(null);

  const fetchProperties = useCallback(async () => {
    setPropsLoading(true);
    setPropsError(null);
    try {
      const data = await adminListProperties();
      setProperties(data);
    } catch (err) {
      setPropsError(err instanceof Error ? err.message : 'Failed to load properties.');
    } finally {
      setPropsLoading(false);
    }
  }, []);

  const fetchLeads = useCallback(async () => {
    setLeadsLoading(true);
    setLeadsError(null);
    try {
      const data = await adminListLeads();
      setLeads(data);
    } catch (err) {
      setLeadsError(err instanceof Error ? err.message : 'Failed to load leads.');
    } finally {
      setLeadsLoading(false);
    }
  }, []);

  const fetchSocietyLeads = useCallback(async () => {
    setSocietyLeadsLoading(true);
    setSocietyLeadsError(null);
    try {
      const data = await listSocietyLeads();
      setSocietyLeads(data);
    } catch (err) {
      setSocietyLeadsError(
        err instanceof Error ? err.message : 'Failed to load society explorer leads.',
      );
    } finally {
      setSocietyLeadsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchProperties();
    void fetchLeads();
    void fetchSocietyLeads();
  }, [fetchProperties, fetchLeads, fetchSocietyLeads]);

  const sampleCount = properties.filter((p) => p.is_sample).length;

  return (
    <div className="min-h-screen bg-subtle text-ink">
      <DocumentHead
        title="Admin Dashboard | MoneyEstate"
        description="MoneyEstate Mini-CRM for managing Gurugram listings, client leads, and site settings."
        canonicalPath="/admin"
      />

      {/* Sticky Translucent Header */}
      <header className="apple-glass-nav sticky top-0 z-30">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3">
          <h1 className="apple-title-2 truncate text-lg font-bold tracking-tight text-ink sm:text-xl">
            MoneyEstate Admin
          </h1>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/"
              className="apple-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink hover:bg-subtle"
            >
              <ExternalLink className="h-4 w-4 text-accent" aria-hidden="true" />
              <span className="hidden sm:inline">View Public Site</span>
              <span className="sm:hidden">Site</span>
            </Link>

            <button
              type="button"
              onClick={() => void signOut()}
              className="apple-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-muted hover:bg-subtle hover:text-ink"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* 3-Tab Segmented Navigation */}
        <nav
          aria-label="Admin sections"
          className="mx-auto max-w-5xl px-4 pb-3"
        >
          <SegmentedControl<AdminTab>
            ariaLabel="Admin sections"
            value={activeTab}
            onChange={setActiveTab}
            rounded="full"
            className="w-full"
            buttonClassName="min-w-0 px-1.5 sm:px-4 text-[11px] sm:text-sm"
            options={[
              { value: 'properties', label: `Properties (${properties.length})` },
              {
                value: 'leads',
                label: `Leads (${leads.length + societyLeads.length})`,
              },
              { value: 'societies', label: 'Societies' },
              { value: 'settings', label: 'Settings' },
            ]}
          />
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        {activeTab === 'properties' && (
          <PropertiesTab
            properties={properties}
            loading={propsLoading}
            error={propsError}
            onRetry={() => void fetchProperties()}
            onPropertiesChange={setProperties}
          />
        )}

        {activeTab === 'leads' && (
          <LeadsTab
            leads={leads}
            loading={leadsLoading}
            error={leadsError}
            onRetry={() => void fetchLeads()}
            onLeadsChange={setLeads}
            societyLeads={societyLeads}
            societyLeadsLoading={societyLeadsLoading}
            societyLeadsError={societyLeadsError}
            onRetrySocietyLeads={() => void fetchSocietyLeads()}
            onSocietyLeadsChange={setSocietyLeads}
          />
        )}

        {activeTab === 'societies' && <SocietiesTab />}

        {activeTab === 'settings' && (
          <SettingsTab
            sampleCount={sampleCount}
            onSamplesCleared={() => {
              setProperties((prev) => prev.filter((p) => !p.is_sample));
            }}
          />
        )}
      </main>
    </div>
  );
}
