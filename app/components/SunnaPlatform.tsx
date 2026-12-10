"use client";

import React, { useEffect, useState } from "react";
import {
  BatchQuote,
  CandleFormulaPreset,
  CurrencyCode,
  InitialInvestmentPlan,
  SupplyItem,
  VesselItem,
  WorkshopTool,
} from "../lib/types";
import {
  INITIAL_FORMULAS,
  INITIAL_INVESTMENT_PLAN,
  INITIAL_QUOTES,
  INITIAL_SUPPLIES,
  INITIAL_TOOLS,
  INITIAL_VESSEL_TYPES,
  INITIAL_VESSELS,
} from "../lib/seedData";
import { buildQuoteFromPreset } from "../lib/calculations";
import DashboardView, { ActiveTab } from "./DashboardView";
import InitialInvestmentView from "./InitialInvestmentView";
import FormulasView from "./FormulasView";
import VesselsView from "./VesselsView";
import QuotesView from "./QuotesView";
import InventoryView from "./InventoryView";
import ToolsView from "./ToolsView";
import {
  BoxIcon,
  FlaskIcon,
  HomeIcon,
  LotusFlameIcon,
  QuoteIcon,
  SparkIcon,
  VesselIcon,
  WrenchIcon,
} from "./Icons";

const STORAGE_KEY = "sunna_atelier_state_v3";

interface PersistedState {
  currency: CurrencyCode;
  supplies: SupplyItem[];
  vessels: VesselItem[];
  vesselTypes: string[];
  formulas: CandleFormulaPreset[];
  quotes: BatchQuote[];
  tools: WorkshopTool[];
  investmentPlan: InitialInvestmentPlan;
}

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "dashboard", label: "Inicio", shortLabel: "Inicio", icon: HomeIcon },
  { id: "investment", label: "Inversión Inicial", shortLabel: "Inversión", icon: SparkIcon },
  { id: "formulas", label: "Fórmulas", shortLabel: "Fórmulas", icon: FlaskIcon },
  { id: "vessels", label: "Envases", shortLabel: "Envases", icon: VesselIcon },
  { id: "quotes", label: "Presupuestos", shortLabel: "Cotizar", icon: QuoteIcon },
  { id: "inventory", label: "Insumos", shortLabel: "Insumos", icon: BoxIcon },
  { id: "tools", label: "Herramientas", shortLabel: "Taller", icon: WrenchIcon },
];

export default function SunnaPlatform() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [currency, setCurrency] = useState<CurrencyCode>("COP");
  const [supplies, setSupplies] = useState<SupplyItem[]>(INITIAL_SUPPLIES);
  const [vessels, setVessels] = useState<VesselItem[]>(INITIAL_VESSELS);
  const [vesselTypes, setVesselTypes] = useState<string[]>(INITIAL_VESSEL_TYPES);
  const [formulas, setFormulas] =
    useState<CandleFormulaPreset[]>(INITIAL_FORMULAS);
  const [quotes, setQuotes] = useState<BatchQuote[]>(INITIAL_QUOTES);
  const [tools, setTools] = useState<WorkshopTool[]>(INITIAL_TOOLS);
  const [investmentPlan, setInvestmentPlan] = useState<InitialInvestmentPlan>(
    INITIAL_INVESTMENT_PLAN
  );
  const [activeQuote, setActiveQuote] = useState<BatchQuote>(INITIAL_QUOTES[0]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        if (parsed.currency) setCurrency(parsed.currency);
        if (Array.isArray(parsed.supplies) && parsed.supplies.length > 0)
          setSupplies(parsed.supplies);
        if (Array.isArray(parsed.vessels)) setVessels(parsed.vessels);
        if (Array.isArray(parsed.vesselTypes) && parsed.vesselTypes.length > 0)
          setVesselTypes(parsed.vesselTypes);
        if (Array.isArray(parsed.formulas) && parsed.formulas.length > 0)
          setFormulas(parsed.formulas);
        if (Array.isArray(parsed.quotes) && parsed.quotes.length > 0) {
          setQuotes(parsed.quotes);
          setActiveQuote(parsed.quotes[0]);
        }
        if (Array.isArray(parsed.tools)) setTools(parsed.tools);
        if (parsed.investmentPlan) setInvestmentPlan(parsed.investmentPlan);
      }
    } catch {
      // Ignorar errores de parseo en localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedState = {
        currency,
        supplies,
        vessels,
        vesselTypes,
        formulas,
        quotes,
        tools,
        investmentPlan,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignorar cuota excedida
    }
  }, [
    hydrated,
    currency,
    supplies,
    vessels,
    vesselTypes,
    formulas,
    quotes,
    tools,
    investmentPlan,
  ]);

  const handleSaveSupply = (item: SupplyItem) => {
    setSupplies((prev) => {
      const exists = prev.some((s) => s.id === item.id);
      return exists
        ? prev.map((s) => (s.id === item.id ? item : s))
        : [item, ...prev];
    });
  };

  const handleDeleteSupply = (id: string) => {
    setSupplies((prev) => prev.filter((s) => s.id !== id));
  };

  const handleAddVesselType = (newType: string) => {
    setVesselTypes((prev) =>
      prev.some((t) => t.toLowerCase() === newType.toLowerCase())
        ? prev
        : [...prev, newType]
    );
  };

  const handleSaveVessel = (vessel: VesselItem) => {
    setVessels((prev) => {
      const exists = prev.some((v) => v.id === vessel.id);
      return exists
        ? prev.map((v) => (v.id === vessel.id ? vessel : v))
        : [vessel, ...prev];
    });
  };

  const handleDeleteVessel = (id: string) => {
    setVessels((prev) => prev.filter((v) => v.id !== id));
  };

  const handleSaveFormula = (formula: CandleFormulaPreset) => {
    setFormulas((prev) => {
      const exists = prev.some((f) => f.id === formula.id);
      return exists
        ? prev.map((f) => (f.id === formula.id ? formula : f))
        : [formula, ...prev];
    });
  };

  const handleDeleteFormula = (id: string) => {
    setFormulas((prev) => prev.filter((f) => f.id !== id));
  };

  const handleStartQuoteFromPreset = (presetId: string) => {
    const preset =
      formulas.find((f) => f.id === presetId) ?? formulas[0];
    if (!preset) {
      setActiveTab("quotes");
      return;
    }
    const freshQuote = buildQuoteFromPreset({
      preset,
      vessels,
      supplies,
      tools,
      batchSize: 50,
      quoteIndex: quotes.length + 1,
    });
    setActiveQuote(freshQuote);
    setActiveTab("quotes");
  };

  const handleOpenExistingQuote = (quoteId: string) => {
    const found = quotes.find((q) => q.id === quoteId);
    if (found) {
      setActiveQuote(found);
      setActiveTab("quotes");
    }
  };

  const handleSaveQuote = (quote: BatchQuote) => {
    setQuotes((prev) => {
      const exists = prev.some((q) => q.id === quote.id);
      return exists
        ? prev.map((q) => (q.id === quote.id ? quote : q))
        : [quote, ...prev];
    });
    setActiveQuote(quote);
  };

  const handleDeleteQuote = (quoteId: string) => {
    setQuotes((prev) => {
      const next = prev.filter((q) => q.id !== quoteId);
      if (activeQuote.id === quoteId && next[0]) {
        setActiveQuote(next[0]);
      }
      return next;
    });
  };

  const handleSaveTool = (tool: WorkshopTool) => {
    setTools((prev) => {
      const exists = prev.some((t) => t.id === tool.id);
      return exists
        ? prev.map((t) => (t.id === tool.id ? tool : t))
        : [tool, ...prev];
    });
  };

  const handleDeleteTool = (id: string) => {
    setTools((prev) => prev.filter((t) => t.id !== id));
  };

  const handleResetDemo = () => {
    setSupplies(INITIAL_SUPPLIES);
    setVessels(INITIAL_VESSELS);
    setVesselTypes(INITIAL_VESSEL_TYPES);
    setFormulas(INITIAL_FORMULAS);
    setQuotes(INITIAL_QUOTES);
    setTools(INITIAL_TOOLS);
    setInvestmentPlan(INITIAL_INVESTMENT_PLAN);
    setActiveQuote(INITIAL_QUOTES[0]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // noop
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F4] text-[#1F1612] flex flex-col lg:flex-row">
      {/* SIDEBAR EDITORIAL EN ESCRITORIO */}
      <aside className="hidden lg:flex lg:w-68 xl:w-72 shrink-0 flex-col justify-between border-r border-[#EAE1D8] bg-[#FDFBF9] p-6 sticky top-0 h-screen print:hidden">
        <div className="space-y-8">
          <div
            onClick={() => setActiveTab("dashboard")}
            className="flex items-center gap-3 cursor-pointer"
          >
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-[#E55C20] to-[#8F2C0B] text-white flex items-center justify-center shadow-md">
              <LotusFlameIcon className="w-6 h-6" />
            </div>
            <div>
              <span className="block text-lg font-bold tracking-tight text-[#1F1612]">
                Sunna
              </span>
              <span className="block text-[11px] font-medium text-[#8C7A6E]">
                Atelier & Costeo de Velas
              </span>
            </div>
          </div>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium transition cursor-pointer ${
                    active
                      ? "bg-[#E4571E] text-white shadow-[0_10px_22px_-8px_rgba(228,87,30,0.55)]"
                      : "text-[#6D5D53] hover:bg-[#F4ECE5] hover:text-[#1F1612]"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === "formulas" && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-[#F2E8DF] text-[#786559]"
                      }`}
                    >
                      {formulas.length}
                    </span>
                  )}
                  {item.id === "vessels" && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-[#F2E8DF] text-[#786559]"
                      }`}
                    >
                      {vessels.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          <div className="rounded-3xl bg-gradient-to-br from-[#521807] via-[#8E2D0D] to-[#D9531E] p-4 text-white space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#FFD6BA]">
              <SparkIcon className="w-3.5 h-3.5" />
              <span>Inversión Inicial</span>
            </div>
            <p className="text-xs text-white/85 leading-relaxed">
              Calcula capital de arranque sumando velas, variantes de envase, presentaciones y herramientas.
            </p>
            <button
              onClick={() => setActiveTab("investment")}
              className="w-full rounded-full bg-white py-2 text-xs font-bold text-[#2B1208] hover:bg-[#FFF4EC] transition cursor-pointer"
            >
              Calcular Arranque →
            </button>
          </div>

          <button
            onClick={handleResetDemo}
            className="w-full text-center text-[11px] text-[#9A887C] hover:text-[#D9531E] py-1 cursor-pointer"
          >
            Restaurar datos de ejemplo
          </button>
        </div>
      </aside>

      {/* CONTENEDOR PRINCIPAL */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 lg:pb-10">
        <header className="sticky top-0 z-30 bg-[#FAF7F4]/85 backdrop-blur-md border-b border-[#EAE1D8]/80 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#E55C20] to-[#8F2C0B] text-white flex items-center justify-center">
              <LotusFlameIcon className="w-5 h-5" />
            </div>
            <span className="font-bold text-base tracking-tight">
              Sunna Atelier
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs text-[#7C6B60]">
            <span>Guardado automático local activo</span>
            <span>·</span>
            <span>Presentaciones exactas (6g, 120g, 512g, kg, cajas…)</span>
          </div>

          <div className="flex items-center gap-2.5">
            <label className="text-xs font-medium text-[#7C6B60] hidden sm:inline">
              Moneda:
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="rounded-full bg-white border border-[#E4DAD0] px-3.5 py-1.5 text-xs font-semibold text-[#1F1612] focus:outline-none focus:border-[#E4571E] cursor-pointer"
            >
              <option value="COP">COP ($)</option>
              <option value="USD">USD (US$)</option>
              <option value="MXN">MXN ($)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 pt-6 sm:pt-8">
          {activeTab === "dashboard" && (
            <DashboardView
              currency={currency}
              supplies={supplies}
              vessels={vessels}
              formulas={formulas}
              quotes={quotes}
              tools={tools}
              onNavigate={setActiveTab}
              onStartQuoteFromPreset={handleStartQuoteFromPreset}
              onOpenExistingQuote={handleOpenExistingQuote}
            />
          )}

          {activeTab === "investment" && (
            <InitialInvestmentView
              currency={currency}
              plan={investmentPlan}
              formulas={formulas}
              vessels={vessels}
              supplies={supplies}
              tools={tools}
              onChangePlan={setInvestmentPlan}
            />
          )}

          {activeTab === "formulas" && (
            <FormulasView
              currency={currency}
              formulas={formulas}
              vessels={vessels}
              supplies={supplies}
              onSaveFormula={handleSaveFormula}
              onDeleteFormula={handleDeleteFormula}
              onStartQuoteFromPreset={handleStartQuoteFromPreset}
            />
          )}

          {activeTab === "vessels" && (
            <VesselsView
              currency={currency}
              vessels={vessels}
              vesselTypes={vesselTypes}
              supplies={supplies}
              formulas={formulas}
              onAddVesselType={handleAddVesselType}
              onSaveVessel={handleSaveVessel}
              onDeleteVessel={handleDeleteVessel}
            />
          )}

          {activeTab === "quotes" && (
            <QuotesView
              currency={currency}
              quotes={quotes}
              activeQuote={activeQuote}
              formulas={formulas}
              vessels={vessels}
              supplies={supplies}
              tools={tools}
              onChangeActiveQuote={setActiveQuote}
              onSaveQuote={handleSaveQuote}
              onSelectSavedQuote={handleOpenExistingQuote}
              onDeleteQuote={handleDeleteQuote}
            />
          )}

          {activeTab === "inventory" && (
            <InventoryView
              currency={currency}
              supplies={supplies}
              onSaveSupply={handleSaveSupply}
              onDeleteSupply={handleDeleteSupply}
            />
          )}

          {activeTab === "tools" && (
            <ToolsView
              currency={currency}
              tools={tools}
              onSaveTool={handleSaveTool}
              onDeleteTool={handleDeleteTool}
            />
          )}
        </main>
      </div>

      {/* DOCK FLOTANTE INFERIOR EN MÓVIL */}
      <nav className="lg:hidden fixed bottom-3 left-3 right-3 z-40 rounded-[26px] bg-white/95 backdrop-blur-lg border border-[#E7DDD4] shadow-[0_14px_34px_-10px_rgba(35,20,13,0.22)] px-1.5 py-2 flex items-center justify-around overflow-x-auto print:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className="flex flex-col items-center gap-1 px-1.5 py-1 rounded-2xl transition cursor-pointer shrink-0"
            >
              <span
                className={`h-8 w-8 rounded-full flex items-center justify-center transition ${
                  active
                    ? "bg-[#E4571E] text-white shadow-xs"
                    : "text-[#8A786C]"
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <span
                className={`text-[9px] font-semibold ${
                  active ? "text-[#E4571E]" : "text-[#8A786C]"
                }`}
              >
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
