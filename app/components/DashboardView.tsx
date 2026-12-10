"use client";

import React from "react";
import {
  BatchQuote,
  CandleFormulaPreset,
  CurrencyCode,
  SupplyItem,
  VesselItem,
  WorkshopTool,
} from "../lib/types";
import {
  calculateFormulaMetrics,
  calculateQuoteMetrics,
  calculateToolsSummary,
} from "../lib/calculations";
import {
  calculateProportionalCost,
  convertQuantity,
  formatMoney,
  formatNumber,
  UNIT_DEFINITIONS,
} from "../lib/units";
import {
  BoxIcon,
  FlaskIcon,
  LotusFlameIcon,
  PlayArrowIcon,
  PlusIcon,
  QuoteIcon,
  VesselIcon,
  WrenchIcon,
} from "./Icons";

export type ActiveTab =
  | "dashboard"
  | "investment"
  | "formulas"
  | "vessels"
  | "quotes"
  | "inventory"
  | "tools";

interface DashboardViewProps {
  currency: CurrencyCode;
  supplies: SupplyItem[];
  vessels: VesselItem[];
  formulas: CandleFormulaPreset[];
  quotes: BatchQuote[];
  tools: WorkshopTool[];
  onNavigate: (tab: ActiveTab) => void;
  onStartQuoteFromPreset: (presetId: string) => void;
  onOpenExistingQuote: (quoteId: string) => void;
}

export default function DashboardView({
  currency,
  supplies,
  vessels,
  formulas,
  quotes,
  tools,
  onNavigate,
  onStartQuoteFromPreset,
  onOpenExistingQuote,
}: DashboardViewProps) {
  // Valor total del stock actual en bodega
  const inventoryValuation = supplies.reduce((acc, item) => {
    const val = calculateProportionalCost({
      packQuantity: item.packQuantity,
      packUnit: item.packUnit,
      packPrice: item.packPrice,
      usedQuantity: item.stockQuantity,
      usedUnit: item.stockUnit,
      densityGPerMl: item.densityGPerMl ?? 1,
    });
    return acc + val;
  }, 0);

  const lowStockItems = supplies.filter((item) => {
    const stockBase = convertQuantity(
      item.stockQuantity,
      item.stockUnit,
      item.stockUnit
    );
    return stockBase <= item.minStockQuantity;
  });

  const toolsSummary = calculateToolsSummary(tools);

  const totalQuotedPipeline = quotes.reduce((acc, q) => {
    const m = calculateQuoteMetrics(q, supplies);
    return acc + m.totalQuotedPrice;
  }, 0);

  const toneStyles: Record<
    CandleFormulaPreset["accentTone"],
    { card: string; badge: string; subtext: string; bar: string; playText: string }
  > = {
    terracotta: {
      card: "bg-gradient-to-br from-[#E45B1F] via-[#C64513] to-[#8C2B08] text-white shadow-[0_18px_38px_-14px_rgba(198,69,19,0.45)]",
      badge: "bg-white/18 text-white border border-white/20",
      subtext: "text-white/80",
      bar: "bg-white/35",
      playText: "text-[#C64513]",
    },
    peach: {
      card: "bg-gradient-to-br from-[#F6E2D0] via-[#F0CCB0] to-[#E6B692] text-[#281710] shadow-[0_16px_34px_-16px_rgba(160,95,55,0.25)]",
      badge: "bg-[#281710]/10 text-[#4A281A] border border-[#281710]/10",
      subtext: "text-[#5C3A28]",
      bar: "bg-[#C95624]/35",
      playText: "text-[#281710]",
    },
    sage: {
      card: "bg-gradient-to-br from-[#E2E7E4] via-[#CFD7D3] to-[#BAC5C0] text-[#1D2421] shadow-[0_16px_34px_-16px_rgba(60,75,70,0.22)]",
      badge: "bg-[#1D2421]/10 text-[#1D2421] border border-[#1D2421]/10",
      subtext: "text-[#3F4D47]",
      bar: "bg-[#1D2421]/25",
      playText: "text-[#1D2421]",
    },
  };

  return (
    <div className="space-y-8">
      {/* HERO EDITORIAL + INSPECTOR FINANCIERO */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Hero Card Inspirada en Pantalla 1 */}
        <div className="lg:col-span-7 relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#E55D22] via-[#B23A10] to-[#461405] p-7 sm:p-9 text-white shadow-[0_24px_54px_-16px_rgba(178,58,16,0.5)]">
          {/* Luces orgánicas tipo cañón/ámbar */}
          <div className="pointer-events-none absolute -top-20 -right-16 h-72 w-72 rounded-full bg-[#FFAE78]/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full bg-[#FF7B39]/20 blur-3xl" />

          <div className="relative z-10 flex flex-col justify-between h-full space-y-7">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2.5 rounded-full bg-white/14 backdrop-blur-md border border-white/20 px-4 py-1.5 text-xs font-medium tracking-wide">
                <LotusFlameIcon className="w-4 h-4 text-[#FFD6BA]" />
                <span>Atelier de Formulación & Costeo</span>
              </div>
              <span className="text-xs text-white/75 font-medium">
                {formulas.length} preajustes · {vessels.length} envases
              </span>
            </div>

            <div className="space-y-3 max-w-xl">
              <p className="text-sm sm:text-base text-white/80 font-normal">
                Hola, equipo Sunna — bienvenidos al taller
              </p>
              <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight leading-[1.12]">
                Fórmulas precisas, envases propios y cotizaciones al instante.
              </h1>
              <p className="text-sm sm:text-[15px] text-white/80 leading-relaxed max-w-lg">
                Convierte gramos, libras, litros o unidades automáticamente, costea vasos fabricados en cemento o yeso y simula lotes completos con margen real.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() =>
                  formulas[0]
                    ? onStartQuoteFromPreset(formulas[0].id)
                    : onNavigate("quotes")
                }
                className="inline-flex items-center gap-2.5 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-[#23140D] shadow-lg transition hover:bg-[#FFF5EE] active:scale-[0.99] cursor-pointer"
              >
                <PlayArrowIcon className="w-3.5 h-3.5 text-[#DF561E]" />
                <span>Cotizar Lote Ahora</span>
              </button>

              <button
                onClick={() => onNavigate("formulas")}
                className="inline-flex items-center gap-2 rounded-full bg-white/14 hover:bg-white/22 backdrop-blur-md border border-white/20 px-5 py-3.5 text-sm font-medium text-white transition cursor-pointer"
              >
                <PlusIcon className="w-4 h-4" />
                <span>Nueva Fórmula</span>
              </button>

              <button
                onClick={() => onNavigate("vessels")}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/18 backdrop-blur-md border border-white/15 px-4 py-3.5 text-sm font-medium text-white/90 transition cursor-pointer"
              >
                <VesselIcon className="w-4 h-4" />
                <span>Crear Envase</span>
              </button>
            </div>

            {/* Píldoras de acceso rápido estilo dock inferior de la tarjeta */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {[
                { label: "Todo el Taller", tab: "dashboard" as ActiveTab, active: true },
                { label: "Inversión Inicial", tab: "investment" as ActiveTab, active: false },
                { label: "Insumos Multi-Unidad", tab: "inventory" as ActiveTab, active: false },
                { label: "Vasos Cemento / Vidrio", tab: "vessels" as ActiveTab, active: false },
                { label: "Herramientas", tab: "tools" as ActiveTab, active: false },
              ].map((pill) => (
                <button
                  key={pill.label}
                  onClick={() => onNavigate(pill.tab)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
                    pill.active
                      ? "bg-[#F25C19] text-white shadow-sm"
                      : "bg-white/12 text-white/80 hover:bg-white/20"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Panel Derecho de Métricas Glassmorphism (Inspirado en Pantalla 3) */}
        <div className="lg:col-span-5 rounded-[32px] bg-gradient-to-b from-[#6E220B] via-[#511807] to-[#340E03] p-7 text-white shadow-[0_22px_48px_-18px_rgba(70,20,5,0.48)] flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <span className="inline-block rounded-full bg-white/12 px-3.5 py-1 text-[11px] font-medium text-[#FFCAA8]">
                Pulso Financiero
              </span>
              <h2 className="mt-2.5 text-xl font-semibold tracking-tight">
                Balance de Taller & Lotes
              </h2>
            </div>
            <div className="h-10 w-10 rounded-full bg-white/12 border border-white/15 flex items-center justify-center">
              <QuoteIcon className="w-5 h-5 text-[#FFBE94]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <button
              onClick={() => onNavigate("inventory")}
              className="text-left rounded-2xl bg-white/11 hover:bg-white/16 backdrop-blur-md border border-white/14 p-4 transition cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs text-white/70">
                <span>Stock Insumos</span>
                <BoxIcon className="w-4 h-4 text-[#FFB385]" />
              </div>
              <p className="mt-2 text-lg sm:text-xl font-semibold tracking-tight">
                {formatMoney(inventoryValuation, currency)}
              </p>
              <p className="mt-1 text-[11px] text-white/60">
                {supplies.length} insumos registrados
              </p>
            </button>

            <button
              onClick={() => onNavigate("tools")}
              className="text-left rounded-2xl bg-white/11 hover:bg-white/16 backdrop-blur-md border border-white/14 p-4 transition cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs text-white/70">
                <span>Equipos Taller</span>
                <WrenchIcon className="w-4 h-4 text-[#FFB385]" />
              </div>
              <p className="mt-2 text-lg sm:text-xl font-semibold tracking-tight">
                {formatMoney(toolsSummary.activeWorkshopValue, currency)}
              </p>
              <p className="mt-1 text-[11px] text-white/60">
                +{formatMoney(toolsSummary.pendingBudgetValue, currency)} por comprar
              </p>
            </button>

            <button
              onClick={() => onNavigate("quotes")}
              className="text-left rounded-2xl bg-white/11 hover:bg-white/16 backdrop-blur-md border border-white/14 p-4 transition cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs text-white/70">
                <span>Cotizaciones</span>
                <QuoteIcon className="w-4 h-4 text-[#FFB385]" />
              </div>
              <p className="mt-2 text-lg sm:text-xl font-semibold tracking-tight">
                {formatMoney(totalQuotedPipeline, currency)}
              </p>
              <p className="mt-1 text-[11px] text-white/60">
                {quotes.length} lotes presupuestados
              </p>
            </button>

            <button
              onClick={() => onNavigate("vessels")}
              className="text-left rounded-2xl bg-white/11 hover:bg-white/16 backdrop-blur-md border border-white/14 p-4 transition cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs text-white/70">
                <span>Desgaste Equipos</span>
                <FlaskIcon className="w-4 h-4 text-[#FFB385]" />
              </div>
              <p className="mt-2 text-lg sm:text-xl font-semibold tracking-tight">
                {formatMoney(toolsSummary.amortizationPerCandle, currency)}
              </p>
              <p className="mt-1 text-[11px] text-white/60">
                Amortización sugerida / vela
              </p>
            </button>
          </div>

          <div className="rounded-2xl bg-black/20 border border-white/10 px-4 py-3 flex items-center justify-between text-xs">
            <span className="text-white/75">
              Alertas de reposición en inventario
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-semibold ${
                lowStockItems.length > 0
                  ? "bg-[#F25C19] text-white"
                  : "bg-emerald-500/20 text-emerald-200"
              }`}
            >
              {lowStockItems.length > 0
                ? `${lowStockItems.length} por reponer`
                : "Stock óptimo"}
            </span>
          </div>
        </div>
      </div>

      {/* SECCIÓN CENTRAL INSPIRADA EN PANTALLA 2: PREAJUSTES DE FÓRMULAS */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-[#8C7A6E] font-semibold">
              Preajustes listos para lote
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1F1612]">
              ¿Qué vela necesitas{" "}
              <span className="text-[#DE541E]">cotizar</span> hoy?
            </h2>
          </div>
          <button
            onClick={() => onNavigate("formulas")}
            className="self-start sm:self-auto rounded-full border border-[#E4DAD1] bg-white px-4 py-2 text-xs font-semibold text-[#3C2B22] hover:border-[#DE541E] hover:text-[#DE541E] transition cursor-pointer"
          >
            Gestionar todas las fórmulas →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {formulas.map((preset) => {
            const metrics = calculateFormulaMetrics(preset, vessels, supplies);
            const st = toneStyles[preset.accentTone] ?? toneStyles.terracotta;
            return (
              <div
                key={preset.id}
                className={`group relative rounded-[28px] p-6 transition-transform duration-200 hover:-translate-y-0.5 flex flex-col justify-between min-h-[225px] ${st.card}`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-medium ${st.badge}`}
                    >
                      {metrics.vessel
                        ? `${metrics.vessel.materialType} · ${
                            metrics.vessel.requiresManufacturing
                              ? "Vaso fabricado"
                              : "Vaso comprado"
                          }`
                        : preset.collection}
                    </span>
                    <span className={`text-xs font-semibold ${st.subtext}`}>
                      {formatNumber(metrics.fragranceLoadPercent, 1)}% aroma
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-semibold leading-snug">
                      {preset.name}
                    </h3>
                    <p className={`mt-1 text-xs line-clamp-2 ${st.subtext}`}>
                      {preset.description}
                    </p>
                  </div>
                </div>

                {/* Barra visual rítmica inspirada en las ondas de Breath Awareness + botón circular */}
                <div className="mt-6 flex items-end justify-between gap-4">
                  <div>
                    <p className={`text-[11px] uppercase tracking-wider ${st.subtext}`}>
                      Costo base unitario
                    </p>
                    <p className="text-2xl font-bold tracking-tight">
                      {formatMoney(metrics.totalUnitCost, currency)}
                    </p>
                    <div className="mt-2 flex items-center gap-1">
                      {[14, 22, 10, 26, 18, 12, 24, 15, 20].map((w, idx) => (
                        <span
                          key={idx}
                          style={{ height: `${Math.round(w * 0.55)}px` }}
                          className={`w-1 rounded-full ${st.bar}`}
                        />
                      ))}
                      <span className={`ml-2 text-[11px] ${st.subtext}`}>
                        {formatNumber(metrics.totalBlendWeightG, 0)}g mezcla
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => onStartQuoteFromPreset(preset.id)}
                    title="Cotizar lote con este preajuste"
                    className={`h-12 w-12 shrink-0 rounded-full bg-white shadow-md flex items-center justify-center transition group-hover:scale-105 cursor-pointer ${st.playText}`}
                  >
                    <PlayArrowIcon className="w-4 h-4 translate-x-[1px]" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* FILA INFERIOR: ÚLTIMAS COTIZACIONES + ALERTAS DE STOCK */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-[28px] bg-white border border-[#EAE2DA] p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-[#1F1612]">
                Cotizaciones de Lotes Recientes
              </h3>
              <p className="text-xs text-[#7C6B60]">
                Selecciona un presupuesto para ajustar precios, presentaciones o tamaño del badge
              </p>
            </div>
            <button
              onClick={() => onNavigate("quotes")}
              className="rounded-full bg-[#FAF4EF] px-3.5 py-1.5 text-xs font-semibold text-[#D9531E] hover:bg-[#F5E6DA] transition cursor-pointer"
            >
              Ver cotizador
            </button>
          </div>

          {quotes.length === 0 ? (
            <p className="text-sm text-[#7C6B60] py-6 text-center">
              Aún no hay cotizaciones guardadas. Elige una fórmula arriba para crear la primera.
            </p>
          ) : (
            <div className="divide-y divide-[#F1EBE5]">
              {quotes.slice(0, 4).map((q) => {
                const m = calculateQuoteMetrics(q, supplies);
                return (
                  <div
                    key={q.id}
                    onClick={() => onOpenExistingQuote(q.id)}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FCF9F6] -mx-3 px-3 rounded-2xl transition cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-semibold text-[#D9531E]">
                          {q.code}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            q.status === "Aprobada"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : q.status === "Enviada"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-stone-100 text-stone-600"
                          }`}
                        >
                          {q.status}
                        </span>
                        <span className="text-xs text-[#8A796E]">
                          · Lote de <strong>{q.batchSize}</strong> velas
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm font-semibold text-[#1F1612]">
                        {q.title}
                      </p>
                      <p className="text-xs text-[#7C6B60]">
                        Cliente: {q.clientName || "Venta directa"} · Preajuste: {q.presetName}
                      </p>
                    </div>
                    <div className="sm:text-right">
                      <p className="text-base font-bold text-[#1F1612]">
                        {formatMoney(m.totalQuotedPrice, currency)}
                      </p>
                      <p className="text-xs text-emerald-700 font-medium">
                        Utilidad: {formatMoney(m.netBatchProfit, currency)} (
                        {formatNumber(m.effectiveMarginPercent, 0)}%)
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-[28px] bg-[#F6ECE3] border border-[#EADACA] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-[#231610]">
                Estado Crítico de Insumos
              </h3>
              <p className="text-xs text-[#6E584B]">
                Monitoreo por peso, volumen y unidades
              </p>
            </div>
            <button
              onClick={() => onNavigate("inventory")}
              className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#231610] shadow-2xs hover:text-[#D9531E] transition cursor-pointer"
            >
              Abrir bodega
            </button>
          </div>

          {lowStockItems.length === 0 ? (
            <div className="rounded-2xl bg-white/80 p-5 text-sm text-[#4D3B30]">
              Todos tus insumos superan el stock mínimo configurado.
            </div>
          ) : (
            <div className="space-y-2.5">
              {lowStockItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white p-3.5 border border-[#EADBCD] flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1F1612]">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#7C6B60]">
                      {item.category} · Compra: {item.packQuantity}{" "}
                      {UNIT_DEFINITIONS[item.packUnit].shortLabel} (
                      {formatMoney(item.packPrice, currency)})
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block rounded-full bg-[#FDE8DF] text-[#C84312] px-3 py-1 text-xs font-semibold">
                      {formatNumber(item.stockQuantity)}{" "}
                      {UNIT_DEFINITIONS[item.stockUnit].shortLabel}
                    </span>
                    <p className="mt-0.5 text-[11px] text-[#8C7A6E]">
                      Mín: {formatNumber(item.minStockQuantity)}{" "}
                      {UNIT_DEFINITIONS[item.stockUnit].shortLabel}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
