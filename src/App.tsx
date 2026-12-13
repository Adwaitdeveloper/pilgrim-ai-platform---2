import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Brain,
  ChevronDown,
  ChevronRight,
  Database,
  Globe2,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  Target,
  UserCheck,
  X,
} from 'lucide-react';
import { INTERACTION_RULES } from '../data/conflictRules';
import { REGIONAL_SALES_HUBS } from '../data/regionalSales';
import { PILGRIM_SKUS } from '../data/skus';
import type { EvalScorecard } from '../lib/evalHarness';
import {
  checkServerGeminiHealth,
  createInitialSessionState,
  recordLivePipelineEvent,
  type CxRootCauseCounts,
  type LiveChannel,
  type SessionTelemetryState,
} from '../lib/livePipeline';
import { CvRlLabView } from './components/CvRlLabView';
import {
  InterviewerBriefingView,
  type DemoJumpTarget,
  type OpsTabId,
} from './components/InterviewerBriefingView';
import { OpsConsoleView } from './components/OpsConsoleView';
import { StorefrontView } from './components/StorefrontView';

export type SidebarRoute =
  | 'storefront'
  | 'cx_triage'
  | 'growth_regional'
  | 'cv_rl_lab'
  | 'pipeline_finops'
  | 'executive_brief';

export interface LiveEventInput {
  channel: LiveChannel;
  operation: string;
  source: string;
  latencyMs: number;
  retrievalMs?: number;
  inputTokens?: number;
  outputTokens?: number;
  costInr?: number;
  evalScorecard?: EvalScorecard;
  cxCategory?: keyof CxRootCauseCounts;
}

const SIDEBAR_ITEMS: Array<{
  id: SidebarRoute;
  label: string;
  pageTitle: string;
  pageSubtitle: string;
  hasChevron: boolean;
  icon: typeof ShoppingBag;
}> = [
  {
    id: 'storefront',
    label: 'Storefront Studio',
    pageTitle: 'Storefront Diagnostic Dashboard',
    pageSubtitle: 'Live Weather + Camera/Photo CV Scan + Smart Cart Guardrails',
    hasChevron: true,
    icon: ShoppingBag,
  },
  {
    id: 'cx_triage',
    label: 'CX & Safety Triage',
    pageTitle: 'Enterprise CX & Safety Console',
    pageSubtitle: 'Active-Ingredient Conflict Diagnosis & ASCI-Compliant Ticket Resolution',
    hasChevron: true,
    icon: ShieldCheck,
  },
  {
    id: 'growth_regional',
    label: 'Growth & Regional Map',
    pageTitle: 'Growth & Regional Demand Analytics',
    pageSubtitle: 'ASCI High-Margin Bundles & Omnichannel Indian Demand Cohorts',
    hasChevron: true,
    icon: Globe2,
  },
  {
    id: 'cv_rl_lab',
    label: 'CV & RL Bandit Lab',
    pageTitle: 'CV Tensor & Online RL Bandit Lab',
    pageSubtitle: 'Zero-API CIE-LAB Heatmap Diagnostics & Thompson Sampling RL Policy',
    hasChevron: true,
    icon: Brain,
  },
  {
    id: 'pipeline_finops',
    label: 'Data Pipeline & FinOps',
    pageTitle: 'Data Pipeline & FinOps Ledger',
    pageSubtitle: 'Medallion Bronze → Silver → Gold ETL Lineage & Live INR API Spend',
    hasChevron: true,
    icon: Database,
  },
  {
    id: 'executive_brief',
    label: 'Executive Brief',
    pageTitle: 'Executive Architecture & Demo Brief',
    pageSubtitle: 'Phased D2C Rollout Thesis, Deterministic Guardrails & 3-Min Demo Guide',
    hasChevron: false,
    icon: Target,
  },
];

export default function App() {
  const [activeRoute, setActiveRoute] = useState<SidebarRoute>('storefront');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [activeMode, setActiveMode] = useState<'admin' | 'd2c'>('admin');
  const [liveLocationBadge, setLiveLocationBadge] = useState<string>('Detecting GPS...');

  const [storefrontTrigger, setStorefrontTrigger] = useState<
    'guardrail_peel' | 'vision_scan' | 'el_nino' | null
  >(null);

  const [cartSkuIds, setCartSkuIds] = useState<string[]>([
    'PIL-AHA-25',
    'PIL-RET-05',
    'PIL-SQUAL-MOIST',
  ]);
  const [showRuleMatrix, setShowRuleMatrix] = useState(false);

  const [sessionState, setSessionState] = useState<SessionTelemetryState>(() =>
    createInitialSessionState()
  );

  useEffect(() => {
    let active = true;
    void checkServerGeminiHealth().then((health) => {
      if (active) {
        setSessionState((prev) => ({
          ...prev,
          geminiKeyConfigured: health.geminiKeyConfigured,
        }));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleRecordEvent = useCallback((event: LiveEventInput) => {
    setSessionState((prev) => recordLivePipelineEvent(prev, event));
  }, []);

  const handleJumpToDemo = useCallback((target: DemoJumpTarget) => {
    if (target.surface === 'storefront') {
      setActiveRoute('storefront');
      setActiveMode('d2c');
      if (target.storefrontPreset) {
        setStorefrontTrigger(target.storefrontPreset);
      }
    } else if (target.surface === 'ops') {
      setActiveMode('admin');
      if (target.opsTab === 'growth_regional') setActiveRoute('growth_regional');
      else if (target.opsTab === 'pipeline_finops') setActiveRoute('pipeline_finops');
      else setActiveRoute('cx_triage');
    }
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const activeMeta =
    SIDEBAR_ITEMS.find((item) => item.id === activeRoute) ?? SIDEBAR_ITEMS[0];

  const opsTabForRoute: OpsTabId =
    activeRoute === 'growth_regional'
      ? 'growth_regional'
      : activeRoute === 'pipeline_finops'
        ? 'pipeline_finops'
        : 'cx_evals';

  // Quick-search suggestions across modules, SKUs, and Indian hubs
  const searchMatches = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{
      id: string;
      label: string;
      category: string;
      route: SidebarRoute;
    }> = [];

    for (const item of SIDEBAR_ITEMS) {
      if (
        item.label.toLowerCase().includes(q) ||
        item.pageSubtitle.toLowerCase().includes(q)
      ) {
        results.push({
          id: `nav-${item.id}`,
          label: item.label,
          category: 'Module',
          route: item.id,
        });
      }
    }

    for (const sku of PILGRIM_SKUS) {
      if (
        sku.short_name.toLowerCase().includes(q) ||
        sku.name.toLowerCase().includes(q) ||
        sku.keywords.some((k) => k.toLowerCase().includes(q))
      ) {
        results.push({
          id: `sku-${sku.sku_id}`,
          label: `${sku.short_name} (₹${sku.price_inr})`,
          category: 'Catalog SKU',
          route: 'storefront',
        });
      }
    }

    for (const hub of REGIONAL_SALES_HUBS) {
      if (hub.city.toLowerCase().includes(q) || hub.state.toLowerCase().includes(q)) {
        results.push({
          id: `hub-${hub.id}`,
          label: `${hub.city}, ${hub.state}`,
          category: 'Regional Hub',
          route: 'growth_regional',
        });
      }
    }

    return results.slice(0, 6);
  }, [sidebarSearch]);

  const navigateTo = (route: SidebarRoute) => {
    setActiveRoute(route);
    setMobileMenuOpen(false);
    if (route === 'storefront') setActiveMode('d2c');
    else setActiveMode('admin');
  };

  const sidebarContent = (
    <aside className="flex min-h-screen w-64 shrink-0 flex-col bg-[#134A5E] text-white">
      {/* Top Brand Block */}
      <div className="flex items-center justify-between p-6">
        <button
          type="button"
          onClick={() => navigateTo('storefront')}
          className="text-left transition hover:opacity-90"
        >
          <div className="text-lg font-bold tracking-wider text-white">PILGRIM STUDIO</div>
          <div className="mt-0.5 text-[11px] font-medium tracking-wide text-[#9FC5D1]">
            AI Formulation &amp; Ops
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="rounded p-1 text-white/75 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Integrated Quick-Search Bar */}
      <div className="relative border-y border-white/10 bg-[#0E3949] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Search className="h-3.5 w-3.5 shrink-0 text-[#9FC5D1]" />
          <input
            type="text"
            value={sidebarSearch}
            onChange={(e) => setSidebarSearch(e.target.value)}
            placeholder="Search SKUs, cities, tickets..."
            aria-label="Search SKUs, cities, or modules"
            className="w-full bg-transparent text-xs text-white placeholder:text-[#84B0BE] focus:outline-none"
          />
          {sidebarSearch && (
            <button
              type="button"
              onClick={() => setSidebarSearch('')}
              aria-label="Clear search"
              className="text-[#84B0BE] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {searchMatches.length > 0 && (
          <div className="absolute inset-x-2 top-full z-40 mt-1 border border-slate-200 bg-white py-1 text-slate-800 shadow-lg">
            {searchMatches.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  navigateTo(m.route);
                  setSidebarSearch('');
                }}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-slate-100"
              >
                <span className="truncate font-medium text-slate-800">{m.label}</span>
                <span className="shrink-0 font-mono text-[10px] text-[#2B6E7D]">{m.category}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Vertical Icon Navigation Menu */}
      <nav aria-label="Sidebar navigation" className="flex-1 space-y-1 py-3">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`flex w-full items-center justify-between px-5 py-3 text-left text-xs font-medium transition ${
                isActive
                  ? 'border-l-4 border-[#9CE070] bg-[#0B2E3C] pl-4 text-white'
                  : 'border-l-4 border-transparent text-[#C7DFE6] hover:bg-[#0E3949] hover:text-white'
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Icon
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#9CE070]' : 'text-[#8EC0CE]'}`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.hasChevron && (
                <ChevronRight
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isActive ? 'text-[#9CE070]' : 'text-white/40'
                  }`}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Live Status Widget inside Sidebar (No overlapping footer) */}
      <div className="border-t border-white/10 bg-[#0E3949] p-4">
        <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#9CE070]">
          <span className="inline-flex items-center gap-1.5">
            <Activity className="h-3 w-3" />
            Live Session Telemetry
          </span>
          <span className="font-mono text-white/75">
            {sessionState.geminiKeyConfigured === true ? 'Gemini Live' : 'Local ML'}
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
          <div className="bg-[#0B2E3C] px-2.5 py-2">
            <div className="text-[10px] text-[#8EB8C5]">Live Calls</div>
            <div className="mt-0.5 font-bold text-white">{sessionState.totalCalls}</div>
          </div>
          <div className="bg-[#0B2E3C] px-2.5 py-2">
            <div className="text-[10px] text-[#8EB8C5]">Spend (₹)</div>
            <div className="mt-0.5 font-bold text-[#9CE070]">
              ₹{sessionState.totalSpendInr.toFixed(4)}
            </div>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#9FC5D1]">
          <span>
            Latency:{' '}
            {sessionState.avgLlmMs !== null
              ? `${sessionState.avgLlmMs}ms`
              : sessionState.lastRetrievalMs !== null
                ? `${sessionState.lastRetrievalMs}ms`
                : '—'}
          </span>
          <span>
            Faithfulness:{' '}
            {sessionState.latestEval
              ? `${sessionState.latestEval.contextFaithfulnessPct.toFixed(0)}%`
              : '—'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowRuleMatrix(true)}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 border border-white/15 bg-[#134A5E] py-2 text-[11px] font-medium text-white transition hover:bg-[#1B5F77]"
        >
          <BookOpen className="h-3.5 w-3.5 text-[#9CE070]" />
          <span>Safety Rules ({INTERACTION_RULES.length})</span>
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen bg-[#EAECEF] text-slate-800 antialiased">
      {/* Desktop Fixed Left Sidebar */}
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto">
        {sidebarContent}
      </div>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full overflow-y-auto shadow-2xl">{sidebarContent}</div>
        </div>
      )}

      {/* Right Main Column: White Top Header + Neutral #EAECEF 3-Row Bento Canvas */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean White Top Header Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-4 py-4 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Left: Mobile Hamburger + Underlined Teal Page Title + Subtitle */}
            <div className="flex min-w-0 items-start gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation sidebar"
                className="mt-1 rounded border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="inline-block border-b-2 border-[#1E6B7B] pb-1 text-xl font-normal tracking-tight text-[#1E6B7B] sm:text-2xl">
                  {activeMeta.pageTitle}
                </h1>
                <p className="mt-2 text-xs font-medium text-slate-700 sm:text-sm">
                  {activeMeta.pageSubtitle}
                </p>
              </div>
            </div>

            {/* Right: Live Location Badge + Role/Mode Selector */}
            <div className="flex shrink-0 items-center gap-3">
              <button
                type="button"
                onClick={() => navigateTo('storefront')}
                className="hidden items-center gap-1.5 border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 sm:inline-flex"
              >
                <MapPin className="h-3.5 w-3.5 text-[#2B6E7D]" />
                <span className="max-w-[160px] truncate">{liveLocationBadge}</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setModeMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <UserCheck className="h-3.5 w-3.5 text-[#2B6E7D]" />
                  <span>
                    {activeMode === 'admin' ? 'Pilgrim Admin' : 'D2C Shopper'} /{' '}
                    {activeMode === 'admin' ? 'Ops Mode' : 'D2C Mode'}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                {modeMenuOpen && (
                  <div className="absolute right-0 top-full z-40 mt-1 w-52 border border-slate-200 bg-white py-1 shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveMode('d2c');
                        setActiveRoute('storefront');
                        setModeMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50"
                    >
                      <span>D2C Mode (Storefront)</span>
                      {activeMode === 'd2c' && (
                        <span className="h-2 w-2 rounded-full bg-[#9CE070]" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveMode('admin');
                        if (activeRoute === 'storefront') setActiveRoute('cx_triage');
                        setModeMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50"
                    >
                      <span>Pilgrim Admin (Ops)</span>
                      {activeMode === 'admin' && (
                        <span className="h-2 w-2 rounded-full bg-[#2B6E7D]" />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Transparent API Key Notice (compact flat bar) */}
        {sessionState.geminiKeyConfigured === false && (
          <div
            role="status"
            className="border-b border-amber-200 bg-amber-50 px-6 py-2 text-xs text-amber-900 sm:px-8"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <p className="min-w-0 break-words">
                <span className="font-semibold">Zero-API Local ML &amp; Weather Active:</span> Live
                Open-Meteo weather, 160×160 CIE-LAB CV Tensor, Online Contextual Bandit RL, and
                18-SKU Vector-Graph safety rules run live at ₹0.00. Add{' '}
                <code className="bg-white px-1 py-0.5 font-mono text-[11px]">GEMINI_API_KEY</code>{' '}
                for live Gemini 2.5 Flash prose.
              </p>
            </div>
          </div>
        )}

        {/* Structured 3-Row Flat Bento Canvas */}
        <main className="flex-1 space-y-6 bg-[#EAECEF] p-4 sm:p-6 lg:p-8">
          {activeRoute === 'storefront' && (
            <StorefrontView
              cartSkuIds={cartSkuIds}
              onChangeCart={setCartSkuIds}
              onRecordEvent={handleRecordEvent}
              autoTriggerPreset={storefrontTrigger}
              onClearTrigger={() => setStorefrontTrigger(null)}
              onWeatherLocationChange={setLiveLocationBadge}
              searchFilter={sidebarSearch}
            />
          )}

          {(activeRoute === 'cx_triage' ||
            activeRoute === 'growth_regional' ||
            activeRoute === 'pipeline_finops') && (
            <OpsConsoleView
              sessionState={sessionState}
              onRecordEvent={handleRecordEvent}
              activeTab={opsTabForRoute}
              onTabChange={(nextTab) => {
                if (nextTab === 'growth_regional') setActiveRoute('growth_regional');
                else if (nextTab === 'pipeline_finops') setActiveRoute('pipeline_finops');
                else setActiveRoute('cx_triage');
              }}
            />
          )}

          {activeRoute === 'cv_rl_lab' && (
            <CvRlLabView
              onChangeCart={setCartSkuIds}
              onRecordEvent={handleRecordEvent}
              onJumpToStorefront={() => navigateTo('storefront')}
            />
          )}

          {activeRoute === 'executive_brief' && (
            <InterviewerBriefingView
              sessionState={sessionState}
              onJumpToDemo={handleJumpToDemo}
              onOpenRuleMatrix={() => setShowRuleMatrix(true)}
            />
          )}
        </main>
      </div>

      {/* Deterministic Chemical Safety Matrix Modal */}
      {showRuleMatrix && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rule-matrix-title"
        >
          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-sm border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-[#134A5E] px-6 py-4 text-white">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9CE070]">
                  Formulation Guardrails
                </p>
                <h2 id="rule-matrix-title" className="text-lg font-semibold tracking-tight">
                  Deterministic Chemical Interaction Matrix
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowRuleMatrix(false)}
                aria-label="Close rule matrix"
                className="rounded p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="pb-3 pr-4">Rule</th>
                    <th className="pb-3 pr-4">Active Pair</th>
                    <th className="pb-3 pr-4">Severity</th>
                    <th className="pb-3">Deterministic Resolution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 align-top text-xs">
                  {INTERACTION_RULES.map((rule) => (
                    <tr key={rule.rule_id}>
                      <td className="whitespace-nowrap py-3 pr-4 font-mono text-slate-500">
                        {rule.rule_id}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-slate-900">
                        {rule.active_a} + {rule.active_b}
                      </td>
                      <td
                        className={`whitespace-nowrap py-3 pr-4 font-semibold ${
                          rule.severity === 'CRITICAL'
                            ? 'text-red-700'
                            : rule.severity === 'HIGH'
                              ? 'text-amber-700'
                              : rule.severity === 'MODERATE'
                                ? 'text-amber-600'
                                : 'text-[#2B6E7D]'
                        }`}
                      >
                        {rule.severity}
                      </td>
                      <td className="min-w-0 break-words py-3 leading-relaxed text-slate-600">
                        {rule.resolution_strategy}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
