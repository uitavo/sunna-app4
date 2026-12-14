"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  BatchQuote,
  CandleFormulaPreset,
  CurrencyCode,
  CurrencyRates,
  InitialInvestmentPlan,
  PackPresentationOverride,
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
import {
  DEFAULT_CURRENCY_RATES,
  isValidUnit,
  setActiveCurrencyRates,
} from "../lib/units";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import DashboardView, { ActiveTab } from "./DashboardView";
import InitialInvestmentView from "./InitialInvestmentView";
import FormulasView from "./FormulasView";
import VesselsView from "./VesselsView";
import QuotesView from "./QuotesView";
import InventoryView from "./InventoryView";
import ToolsView from "./ToolsView";
import {
  BoxIcon,
  CloseIcon,
  FlaskIcon,
  HomeIcon,
  LotusFlameIcon,
  QuoteIcon,
  SparkIcon,
  VesselIcon,
  WrenchIcon,
} from "./Icons";

const STORAGE_KEY = "sunna_atelier_state_v4";
const VALID_CURRENCIES: CurrencyCode[] = ["COP", "USD", "MXN", "EUR"];
const VALID_TABS: ActiveTab[] = [
  "dashboard",
  "investment",
  "formulas",
  "vessels",
  "quotes",
  "inventory",
  "tools",
];

interface PersistedState {
  currency: CurrencyCode;
  currencyRates: CurrencyRates;
  supplies: SupplyItem[];
  vessels: VesselItem[];
  vesselTypes: string[];
  formulas: CandleFormulaPreset[];
  quotes: BatchQuote[];
  activeQuote: BatchQuote;
  tools: WorkshopTool[];
  investmentPlan: InitialInvestmentPlan;
}

function isValidQuote(q: unknown): q is BatchQuote {
  if (!q || typeof q !== "object") return false;
  const cand = q as BatchQuote;
  if (typeof cand.id !== "string" || !Array.isArray(cand.lines)) return false;
  return cand.lines.every(
    (l) =>
      l &&
      isValidUnit(l.packUnit) &&
      isValidUnit(l.unitPerCandle) &&
      Number.isFinite(Number(l.packQuantity)) &&
      Number.isFinite(Number(l.packPrice)) &&
      Number.isFinite(Number(l.quantityPerCandle))
  );
}

/** Valida datos leídos de localStorage o Supabase para evitar crasheos por unidades corruptas */
function sanitizePersistedState(raw: unknown): Partial<PersistedState> {
  if (!raw || typeof raw !== "object") return {};
  const p = raw as Partial<PersistedState>;
  const clean: Partial<PersistedState> = {};

  if (p.currency && VALID_CURRENCIES.includes(p.currency)) {
    clean.currency = p.currency;
  }
  if (p.currencyRates && typeof p.currencyRates === "object") {
    clean.currencyRates = {
      COP: 1,
      USD: Number(p.currencyRates.USD) > 0 ? Number(p.currencyRates.USD) : DEFAULT_CURRENCY_RATES.USD,
      MXN: Number(p.currencyRates.MXN) > 0 ? Number(p.currencyRates.MXN) : DEFAULT_CURRENCY_RATES.MXN,
      EUR: Number(p.currencyRates.EUR) > 0 ? Number(p.currencyRates.EUR) : DEFAULT_CURRENCY_RATES.EUR,
    };
  }
  if (Array.isArray(p.supplies)) {
    const valid = p.supplies
      .filter(
        (s) =>
          s &&
          typeof s.id === "string" &&
          typeof s.name === "string" &&
          isValidUnit(s.packUnit) &&
          isValidUnit(s.stockUnit) &&
          Number.isFinite(Number(s.packQuantity)) &&
          Number(s.packQuantity) > 0
      )
      .map((s) => ({
        ...s,
        presentations: Array.isArray(s.presentations)
          ? s.presentations.filter(
              (pr) =>
                pr &&
                isValidUnit(pr.packUnit) &&
                Number(pr.packQuantity) > 0 &&
                Number.isFinite(Number(pr.packPrice))
            )
          : undefined,
      }));
    if (valid.length > 0) clean.supplies = valid;
  }
  if (Array.isArray(p.vessels)) {
    clean.vessels = p.vessels
      .filter(
        (v) =>
          v &&
          typeof v.id === "string" &&
          typeof v.name === "string" &&
          isValidUnit(v.purchasePackUnit) &&
          Array.isArray(v.manufacturingMaterials)
      )
      .map((v) => ({
        ...v,
        manufacturingMaterials: v.manufacturingMaterials.filter(
          (m) => m && isValidUnit(m.packUnit) && isValidUnit(m.unitUsed)
        ),
      }));
  }
  if (Array.isArray(p.vesselTypes) && p.vesselTypes.length > 0) {
    clean.vesselTypes = p.vesselTypes.filter((t): t is string => typeof t === "string" && t.trim().length > 0);
  }
  if (Array.isArray(p.formulas)) {
    const valid = p.formulas
      .filter((f) => f && typeof f.id === "string" && Array.isArray(f.ingredients))
      .map((f) => ({
        ...f,
        ingredients: f.ingredients.filter(
          (i) => i && isValidUnit(i.packUnit) && isValidUnit(i.unitPerCandle)
        ),
      }));
    if (valid.length > 0) clean.formulas = valid;
  }
  if (Array.isArray(p.quotes)) {
    const validQuotes = p.quotes.filter(isValidQuote);
    if (validQuotes.length > 0) clean.quotes = validQuotes;
  }
  if (isValidQuote(p.activeQuote)) {
    clean.activeQuote = p.activeQuote;
  }
  if (Array.isArray(p.tools)) {
    clean.tools = p.tools.filter(
      (t) => t && typeof t.id === "string" && typeof t.name === "string"
    );
  }
  if (p.investmentPlan && typeof p.investmentPlan === "object") {
    const rawOv = p.investmentPlan.packOverrides ?? {};
    const safeOverrides: Record<string, PackPresentationOverride> = {};
    for (const [k, v] of Object.entries(rawOv)) {
      if (v && isValidUnit(v.packUnit) && Number(v.packQuantity) > 0) {
        safeOverrides[k] = v;
      }
    }
    clean.investmentPlan = {
      ...INITIAL_INVESTMENT_PLAN,
      ...p.investmentPlan,
      candleEntries: Array.isArray(p.investmentPlan.candleEntries)
        ? p.investmentPlan.candleEntries
        : INITIAL_INVESTMENT_PLAN.candleEntries,
      extraVessels: Array.isArray(p.investmentPlan.extraVessels)
        ? p.investmentPlan.extraVessels
        : INITIAL_INVESTMENT_PLAN.extraVessels,
      toolSelections: Array.isArray(p.investmentPlan.toolSelections)
        ? p.investmentPlan.toolSelections
        : INITIAL_INVESTMENT_PLAN.toolSelections,
      packOverrides: safeOverrides,
    };
  }
  return clean;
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
  const [activeTab, setActiveTabState] = useState<ActiveTab>("dashboard");
  const [currency, setCurrency] = useState<CurrencyCode>("COP");
  const [currencyRates, setCurrencyRates] = useState<CurrencyRates>(
    DEFAULT_CURRENCY_RATES
  );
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

  // Estado de autenticación y sincronización con Supabase (RLS)
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [cloudStatusMsg, setCloudStatusMsg] = useState("");
  const [cloudBusy, setCloudBusy] = useState(false);

  // Mantiene sincronizada la tasa activa antes de pintar precios
  setActiveCurrencyRates(currencyRates);

  const applyCleanedState = useCallback((clean: Partial<PersistedState>) => {
    if (clean.currency) setCurrency(clean.currency);
    if (clean.currencyRates) {
      setCurrencyRates(clean.currencyRates);
      setActiveCurrencyRates(clean.currencyRates);
    }
    if (clean.supplies) setSupplies(clean.supplies);
    if (clean.vessels) setVessels(clean.vessels);
    if (clean.vesselTypes) setVesselTypes(clean.vesselTypes);
    if (clean.formulas) setFormulas(clean.formulas);
    if (clean.quotes) setQuotes(clean.quotes);
    if (clean.activeQuote) {
      setActiveQuote(clean.activeQuote);
    } else if (clean.quotes?.[0]) {
      setActiveQuote(clean.quotes[0]);
    }
    if (clean.tools) setTools(clean.tools);
    if (clean.investmentPlan) setInvestmentPlan(clean.investmentPlan);
  }, []);

  // Navegación sincronizada con la URL (?tab=...) y botón Atrás/Adelante
  const navigateTab = useCallback((tab: ActiveTab) => {
    setActiveTabState(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (tab === "dashboard") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", tab);
      }
      window.history.pushState({ tab }, "", url.toString());
    }
  }, []);

  useEffect(() => {
    const syncTabFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const rawTab = params.get("tab") as ActiveTab | null;
      if (rawTab && VALID_TABS.includes(rawTab)) {
        setActiveTabState(rawTab);
      } else {
        setActiveTabState("dashboard");
      }
    };
    syncTabFromUrl();
    window.addEventListener("popstate", syncTabFromUrl);
    return () => window.removeEventListener("popstate", syncTabFromUrl);
  }, []);

  // Hidratación validada desde localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const clean = sanitizePersistedState(JSON.parse(raw));
        applyCleanedState(clean);
      }
    } catch {
      // Si el JSON está corrupto se conservan los datos semilla seguros
    } finally {
      setHydrated(true);
    }
  }, [applyCleanedState]);

  // Sesión autenticada de Supabase
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setCloudUser(data.session?.user ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setCloudUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const buildSnapshot = useCallback(
    (): PersistedState => ({
      currency,
      currencyRates,
      supplies,
      vessels,
      vesselTypes,
      formulas,
      quotes,
      activeQuote,
      tools,
      investmentPlan,
    }),
    [
      currency,
      currencyRates,
      supplies,
      vessels,
      vesselTypes,
      formulas,
      quotes,
      activeQuote,
      tools,
      investmentPlan,
    ]
  );

  // Autoguardado local real (incluyendo activeQuote y tasas de moneda)
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(buildSnapshot()));
    } catch {
      // Ignorar cuota excedida
    }
  }, [hydrated, buildSnapshot]);

  // Sincronización manual/autenticada con Supabase (protegida por RLS auth.uid() = user_id)
  const handleCloudAuth = async (mode: "signin" | "signup") => {
    if (!supabase || !authEmail.trim() || !authPassword) return;
    setCloudBusy(true);
    setCloudStatusMsg("");
    try {
      const res =
        mode === "signin"
          ? await supabase.auth.signInWithPassword({
              email: authEmail.trim(),
              password: authPassword,
            })
          : await supabase.auth.signUp({
              email: authEmail.trim(),
              password: authPassword,
            });
      if (res.error) {
        setCloudStatusMsg(res.error.message);
      } else {
        setCloudStatusMsg(
          mode === "signin"
            ? "Sesión iniciada correctamente."
            : "Cuenta creada. Verifica tu correo o inicia sesión."
        );
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const handlePushToCloud = async () => {
    if (!supabase || !cloudUser) return;
    setCloudBusy(true);
    setCloudStatusMsg("");
    try {
      const { error } = await supabase.from("sunna_workspaces").upsert({
        user_id: cloudUser.id,
        state: buildSnapshot(),
        updated_at: new Date().toISOString(),
      });
      setCloudStatusMsg(
        error
          ? `Error al guardar: ${error.message}`
          : "Respaldo guardado en Supabase con éxito."
      );
    } finally {
      setCloudBusy(false);
    }
  };

  const handlePullFromCloud = async () => {
    if (!supabase || !cloudUser) return;
    setCloudBusy(true);
    setCloudStatusMsg("");
    try {
      const { data, error } = await supabase
        .from("sunna_workspaces")
        .select("state")
        .eq("user_id", cloudUser.id)
        .maybeSingle();
      if (error) {
        setCloudStatusMsg(`Error al cargar: ${error.message}`);
      } else if (!data?.state) {
        setCloudStatusMsg("Aún no tienes un respaldo guardado en la nube.");
      } else {
        applyCleanedState(sanitizePersistedState(data.state));
        setCloudStatusMsg("Datos restaurados desde Supabase.");
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const handleSaveSupply = (item: SupplyItem) => {
    setSupplies((prev) => {
      const exists = prev.some((s) => s.id === item.id);
      return exists
        ? prev.map((s) => (s.id === item.id ? item : s))
        : [item, ...prev];
    });
  };

  // Integridad referencial al eliminar un insumo
  const handleDeleteSupply = (id: string) => {
    const usedInFormulas = formulas.filter((f) =>
      f.ingredients.some((i) => i.supplyId === id)
    );
    const usedInVessels = vessels.filter((v) =>
      v.manufacturingMaterials.some((m) => m.supplyId === id)
    );
    if (usedInFormulas.length > 0 || usedInVessels.length > 0) {
      const ok = window.confirm(
        `Este insumo está vinculado a ${usedInFormulas.length} fórmula(s) y ${usedInVessels.length} envase(s). Si lo eliminas de bodega, esas recetas conservarán su último precio como ingrediente libre. ¿Continuar?`
      );
      if (!ok) return;
      setFormulas((prev) =>
        prev.map((f) => ({
          ...f,
          ingredients: f.ingredients.map((i) =>
            i.supplyId === id ? { ...i, supplyId: "" } : i
          ),
        }))
      );
      setVessels((prev) =>
        prev.map((v) => ({
          ...v,
          manufacturingMaterials: v.manufacturingMaterials.map((m) =>
            m.supplyId === id ? { ...m, supplyId: "" } : m
          ),
        }))
      );
    }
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

  // Integridad referencial al eliminar un envase
  const handleDeleteVessel = (id: string) => {
    const affectedFormulas = formulas.filter(
      (f) => f.vesselId === id || (f.vesselVariantIds ?? []).includes(id)
    );
    const remainingVessels = vessels.filter((v) => v.id !== id);
    const fallbackVesselId = remainingVessels[0]?.id ?? "";

    if (affectedFormulas.length > 0) {
      const names = affectedFormulas.map((f) => f.name).join(", ");
      const ok = window.confirm(
        `Este envase está indexado en: ${names}. Al eliminarlo se desvinculará de esas fórmulas${
          fallbackVesselId ? " (o pasará al siguiente envase disponible)" : ""
        }. ¿Eliminar envase?`
      );
      if (!ok) return;
    }

    setVessels(remainingVessels);
    setFormulas((prev) =>
      prev.map((f) => {
        const filteredVariants = (f.vesselVariantIds ?? []).filter(
          (vid) => vid !== id
        );
        const nextPrimary =
          f.vesselId === id
            ? filteredVariants[0] ?? fallbackVesselId
            : f.vesselId;
        return {
          ...f,
          vesselId: nextPrimary,
          vesselVariantIds: nextPrimary
            ? Array.from(new Set([nextPrimary, ...filteredVariants]))
            : [],
        };
      })
    );
    setInvestmentPlan((prev) => ({
      ...prev,
      candleEntries: prev.candleEntries.map((c) =>
        c.vesselId === id ? { ...c, vesselId: fallbackVesselId } : c
      ),
      extraVessels: prev.extraVessels.filter((e) => e.vesselId !== id),
    }));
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
    setInvestmentPlan((prev) => ({
      ...prev,
      candleEntries: prev.candleEntries.filter((c) => c.presetId !== id),
    }));
  };

  const handleStartQuoteFromPreset = (presetId: string) => {
    const preset =
      formulas.find((f) => f.id === presetId) ?? formulas[0];
    if (!preset) {
      navigateTab("quotes");
      return;
    }
    const freshQuote = buildQuoteFromPreset({
      preset,
      vessels,
      supplies,
      tools,
      existingQuotes: quotes,
      batchSize: 50,
    });
    setActiveQuote(freshQuote);
    navigateTab("quotes");
  };

  const handleOpenExistingQuote = (quoteId: string) => {
    const found = quotes.find((q) => q.id === quoteId);
    if (found) {
      setActiveQuote(found);
      navigateTab("quotes");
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
    const next = quotes.filter((q) => q.id !== quoteId);
    setQuotes(next);
    if (activeQuote.id === quoteId) {
      if (next[0]) {
        setActiveQuote(next[0]);
      } else if (formulas[0]) {
        setActiveQuote(
          buildQuoteFromPreset({
            preset: formulas[0],
            vessels,
            supplies,
            tools,
            existingQuotes: [],
            batchSize: 50,
          })
        );
      }
    }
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
    setInvestmentPlan((prev) => ({
      ...prev,
      toolSelections: prev.toolSelections.filter((t) => t.toolId !== id),
    }));
  };

  const handleResetDemo = () => {
    if (!window.confirm("¿Restaurar todos los datos de ejemplo? Se reemplazarán tus cambios locales.")) {
      return;
    }
    setCurrency("COP");
    setCurrencyRates(DEFAULT_CURRENCY_RATES);
    setActiveCurrencyRates(DEFAULT_CURRENCY_RATES);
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
            onClick={() => navigateTab("dashboard")}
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
                  onClick={() => navigateTab(item.id)}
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
              onClick={() => navigateTab("investment")}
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
      <div className="flex-1 flex flex-col min-w-0 pb-24 lg:pb-10 print:pb-0">
        <header className="sticky top-0 z-30 bg-[#FAF7F4]/85 backdrop-blur-md border-b border-[#EAE1D8]/80 px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#E55C20] to-[#8F2C0B] text-white flex items-center justify-center">
              <LotusFlameIcon className="w-5 h-5" />
            </div>
            <span className="font-bold text-base tracking-tight">
              Sunna Atelier
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs text-[#7C6B60]">
            <span>Autoguardado local activo</span>
            <span>·</span>
            <span>Rutas sincronizadas (`?tab={activeTab}`)</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Respaldo autenticado en Supabase */}
            {isSupabaseConfigured && (
              <button
                type="button"
                onClick={() => setCloudModalOpen(true)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                  cloudUser
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-white text-[#4A3B32] border-[#E4DAD0] hover:border-[#E4571E]"
                }`}
              >
                {cloudUser ? "Nube conectada" : "Conectar Nube"}
              </button>
            )}

            <label className="text-xs font-medium text-[#7C6B60] hidden sm:inline">
              Moneda:
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="rounded-full bg-white border border-[#E4DAD0] px-3.5 py-1.5 text-xs font-semibold text-[#1F1612] focus:outline-none focus:border-[#E4571E] cursor-pointer"
            >
              <option value="COP">COP ($ base)</option>
              <option value="USD">USD (US$)</option>
              <option value="MXN">MXN ($)</option>
              <option value="EUR">EUR (€)</option>
            </select>

            {/* Tasa de conversión real respecto a COP base */}
            {currency !== "COP" && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF2EB] border border-[#E7D3C2] px-3 py-1 text-[11px] text-[#5C4435]">
                <span>1 {currency} =</span>
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  value={currencyRates[currency]}
                  onChange={(e) => {
                    const nextRate = Math.max(0.01, parseFloat(e.target.value) || 1);
                    const updated = { ...currencyRates, [currency]: nextRate };
                    setCurrencyRates(updated);
                    setActiveCurrencyRates(updated);
                  }}
                  className="w-16 rounded-lg bg-white border border-[#DFD1C4] px-1.5 py-0.5 text-xs font-bold text-[#1F1612]"
                />
                <span>COP</span>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 pt-6 sm:pt-8 print:px-0 print:pt-0 print:max-w-none">
          {activeTab === "dashboard" && (
            <DashboardView
              currency={currency}
              supplies={supplies}
              vessels={vessels}
              formulas={formulas}
              quotes={quotes}
              tools={tools}
              onNavigate={navigateTab}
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

      {/* MODAL DE AUTENTICACIÓN Y RESPALDO EN SUPABASE (RLS) */}
      {cloudModalOpen && supabase && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 print:hidden">
          <div className="w-full max-w-md rounded-[28px] bg-white border border-[#E5DCD3] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#EFE8E1] pb-3">
              <div>
                <h2 className="text-lg font-semibold text-[#1F1612]">
                  Sincronización Segura Supabase
                </h2>
                <p className="text-xs text-[#7C6B60]">
                  Protegido con Row Level Security por usuario autenticado
                </p>
              </div>
              <button
                onClick={() => setCloudModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F5EFEA] cursor-pointer"
              >
                <CloseIcon />
              </button>
            </div>

            {cloudUser ? (
              <div className="space-y-3">
                <div className="rounded-2xl bg-[#FAF5F0] border border-[#EADFD4] p-3.5 text-xs">
                  <span className="text-[#7C6B60] block">Sesión activa:</span>
                  <strong className="text-sm text-[#1F1612]">
                    {cloudUser.email}
                  </strong>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={handlePushToCloud}
                    className="rounded-full bg-[#E4571E] hover:bg-[#CC4B17] py-2.5 px-4 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                  >
                    Guardar en Nube
                  </button>
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={handlePullFromCloud}
                    className="rounded-full bg-[#23140D] hover:bg-[#3A2217] py-2.5 px-4 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                  >
                    Cargar de Nube
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => supabase?.auth.signOut()}
                  className="w-full rounded-full border border-[#E4DAD0] py-2 text-xs font-semibold text-[#6D5D53] hover:bg-[#F5EFEA] cursor-pointer"
                >
                  Cerrar sesión
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="taller@sunna.co"
                    className="w-full rounded-xl border border-[#E2D8CF] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Contraseña
                  </label>
                  <input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#E2D8CF] px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={() => handleCloudAuth("signin")}
                    className="rounded-full bg-[#E4571E] hover:bg-[#CC4B17] py-2.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                  >
                    Iniciar Sesión
                  </button>
                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={() => handleCloudAuth("signup")}
                    className="rounded-full border border-[#DFD3C8] py-2.5 text-xs font-semibold text-[#3C2B22] hover:bg-[#FAF5F0] cursor-pointer disabled:opacity-50"
                  >
                    Crear Cuenta
                  </button>
                </div>
              </div>
            )}

            {cloudStatusMsg && (
              <p className="rounded-xl bg-[#FAF5F0] p-2.5 text-xs text-[#5C4435]">
                {cloudStatusMsg}
              </p>
            )}
          </div>
        </div>
      )}

      {/* DOCK FLOTANTE INFERIOR EN MÓVIL */}
      <nav className="lg:hidden fixed bottom-3 left-3 right-3 z-40 rounded-[26px] bg-white/95 backdrop-blur-lg border border-[#E7DDD4] shadow-[0_14px_34px_-10px_rgba(35,20,13,0.22)] px-1.5 py-2 flex items-center justify-around overflow-x-auto print:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => navigateTab(item.id)}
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
