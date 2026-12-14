"use client";

import React, { useState } from "react";
import {
  CandleFormulaPreset,
  CurrencyCode,
  InitialInvestmentPlan,
  InvestmentCandleEntry,
  PackPresentationOverride,
  SupplyItem,
  UnitCode,
  VesselItem,
  WorkshopTool,
} from "../lib/types";
import {
  calculateFormulaMetrics,
  calculateInitialInvestment,
  ConsolidatedInvestmentRequirement,
  getPresetAllowedVessels,
} from "../lib/calculations";
import {
  ALL_UNITS,
  formatMoney,
  formatNumber,
  UNIT_DEFINITIONS,
} from "../lib/units";
import {
  CloseIcon,
  PlusIcon,
  PrinterIcon,
  SparkIcon,
  TrashIcon,
  VesselIcon,
  WrenchIcon,
} from "./Icons";

interface InitialInvestmentViewProps {
  currency: CurrencyCode;
  plan: InitialInvestmentPlan;
  formulas: CandleFormulaPreset[];
  vessels: VesselItem[];
  supplies: SupplyItem[];
  tools: WorkshopTool[];
  onChangePlan: (updated: InitialInvestmentPlan) => void;
}

const WEIGHT_PACK_SHORTCUTS = [6, 30, 60, 120, 250, 500, 512, 1000];
const COUNT_PACK_SHORTCUTS = [1, 6, 12, 24, 50, 100];

const SCALE_PRESETS: { label: string; scale: number }[] = [
  { label: "Mini (0.6x)", scale: 0.6 },
  { label: "Estándar (1x)", scale: 1 },
  { label: "Grande (1.35x)", scale: 1.35 },
  { label: "Doble (2x)", scale: 2 },
];

export default function InitialInvestmentView({
  currency,
  plan,
  formulas,
  vessels,
  supplies,
  tools,
  onChangePlan,
}: InitialInvestmentViewProps) {
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("Todos");

  const metrics = calculateInitialInvestment({
    plan,
    formulas,
    vessels,
    supplies,
    tools,
  });

  const addCandleLine = () => {
    const preset = formulas[0];
    if (!preset) return;
    const allowed = getPresetAllowedVessels(preset, vessels);
    const defaultVesselId = preset.vesselId || allowed[0]?.id || "";
    const newEntry: InvestmentCandleEntry = {
      id: `inv-c-${Date.now()}`,
      presetId: preset.id,
      vesselId: defaultVesselId,
      quantity: 20,
      variantLabel: "Estándar (1x)",
      blendScale: 1,
    };
    onChangePlan({
      ...plan,
      candleEntries: [...plan.candleEntries, newEntry],
    });
  };

  const updateCandleLine = (
    id: string,
    patch: Partial<InvestmentCandleEntry>
  ) => {
    onChangePlan({
      ...plan,
      candleEntries: plan.candleEntries.map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    });
  };

  const removeCandleLine = (id: string) => {
    onChangePlan({
      ...plan,
      candleEntries: plan.candleEntries.filter((c) => c.id !== id),
    });
  };

  const setExtraVesselQty = (vesselId: string, extraQuantity: number) => {
    const clean = Math.max(0, extraQuantity);
    const exists = plan.extraVessels.some((e) => e.vesselId === vesselId);
    const next = exists
      ? plan.extraVessels.map((e) =>
          e.vesselId === vesselId ? { ...e, extraQuantity: clean } : e
        )
      : [...plan.extraVessels, { vesselId, extraQuantity: clean }];
    onChangePlan({ ...plan, extraVessels: next });
  };

  const updateToolSelection = (
    tool: WorkshopTool,
    patch: { included?: boolean; quantity?: number; unitPrice?: number }
  ) => {
    const existing = plan.toolSelections.find((t) => t.toolId === tool.id);
    const base = existing ?? {
      toolId: tool.id,
      included: tool.status === "En taller",
      quantity: tool.quantity,
      unitPrice: tool.unitPrice,
    };
    const updated = { ...base, ...patch };
    const next = existing
      ? plan.toolSelections.map((t) => (t.toolId === tool.id ? updated : t))
      : [...plan.toolSelections, updated];
    onChangePlan({ ...plan, toolSelections: next });
  };

  const updatePackOverride = (
    item: ConsolidatedInvestmentRequirement,
    patch: Partial<PackPresentationOverride>
  ) => {
    const current: PackPresentationOverride = plan.packOverrides[item.key] ?? {
      packQuantity: item.packQuantity,
      packUnit: item.packUnit,
      packPrice: item.packPrice,
    };
    onChangePlan({
      ...plan,
      packOverrides: {
        ...plan.packOverrides,
        [item.key]: { ...current, ...patch },
      },
    });
  };

  const allConsolidated = [
    ...metrics.supplyRequirements,
    ...metrics.readyVesselRequirements,
  ];
  const categories = [
    "Todos",
    ...Array.from(new Set(allConsolidated.map((r) => String(r.categoryLabel)))),
  ];
  const filteredRequirements = allConsolidated.filter(
    (r) => categoryFilter === "Todos" || r.categoryLabel === categoryFilter
  );

  return (
    <div className="space-y-6">
      <div className={showPrintModal ? "print:hidden space-y-6" : "space-y-6"}>
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#8C7A6E] font-semibold">
            Planificador de Capital de Arranque
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1F1612]">
            Calculadora de{" "}
            <span className="text-[#DE541E]">Inversión Inicial</span>
          </h1>
          <p className="mt-1 text-sm text-[#726258]">
            Combina tus velas (con variantes de envase y tamaño), vasos extra de stock, herramientas y tipifica el tamaño exacto de cada presentación (6g, 120g, 512g, cajas…) para saber cuántas unidades comprar.
          </p>
        </div>

        <button
          onClick={() => setShowPrintModal(true)}
          className="self-start md:self-auto inline-flex items-center gap-2 rounded-full bg-[#23140D] hover:bg-[#3A2217] px-5 py-3 text-xs font-semibold text-white transition cursor-pointer"
        >
          <PrinterIcon className="w-4 h-4" />
          <span>Lista Maestra de Compras</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* COLUMNA IZQUIERDA */}
        <div className="xl:col-span-8 space-y-6">
          {/* 1. SELECCIÓN DE VELAS Y SUS VARIANTES (ENVASE + TAMAÑO) */}
          <div className="rounded-[28px] bg-white border border-[#EAE1D8] p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[#1F1612]">
                  1. Velas Iniciales & Variantes de Envase
                </h2>
                <p className="text-xs text-[#7C6B60]">
                  Puedes agregar la misma vela varias veces con distinto envase o variable de tamaño de mezcla.
                </p>
              </div>
              <button
                type="button"
                onClick={addCandleLine}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E4571E] hover:bg-[#CC4B17] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                <PlusIcon className="w-3.5 h-3.5" />
                <span>Añadir Variante de Vela</span>
              </button>
            </div>

            <div className="space-y-3">
              {plan.candleEntries.map((entry) => {
                const preset = formulas.find((f) => f.id === entry.presetId);
                const allowedVessels = preset
                  ? getPresetAllowedVessels(preset, vessels)
                  : vessels;
                const previewMetrics = preset
                  ? calculateFormulaMetrics(
                      preset,
                      vessels,
                      supplies,
                      entry.vesselId,
                      entry.blendScale
                    )
                  : null;

                const autoMatchVesselScale = () => {
                  if (!preset || !previewMetrics?.vessel) return;
                  const baseMetrics = calculateFormulaMetrics(
                    preset,
                    vessels,
                    supplies,
                    entry.vesselId,
                    1
                  );
                  if (baseMetrics.totalBlendWeightG > 0) {
                    const ratio = Number(
                      (
                        previewMetrics.vessel.waxCapacityG /
                        baseMetrics.totalBlendWeightG
                      ).toFixed(2)
                    );
                    updateCandleLine(entry.id, {
                      blendScale: ratio > 0 ? ratio : 1,
                      variantLabel: `Auto vaso (${previewMetrics.vessel.waxCapacityG}g)`,
                    });
                  }
                };

                return (
                  <div
                    key={entry.id}
                    className="rounded-2xl bg-[#FCF9F6] border border-[#EAE0D6] p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-semibold text-[#6E5D52] mb-1">
                          Fórmula de Vela
                        </label>
                        <select
                          value={entry.presetId}
                          onChange={(e) => {
                            const nextPreset = formulas.find(
                              (f) => f.id === e.target.value
                            );
                            updateCandleLine(entry.id, {
                              presetId: e.target.value,
                              vesselId:
                                nextPreset?.vesselId ?? entry.vesselId,
                            });
                          }}
                          className="w-full rounded-xl border border-[#DFD3C8] bg-white px-3 py-2 text-xs font-semibold"
                        >
                          {formulas.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-semibold text-[#6E5D52] mb-1">
                          Variante de Envase
                        </label>
                        <select
                          value={entry.vesselId}
                          onChange={(e) =>
                            updateCandleLine(entry.id, {
                              vesselId: e.target.value,
                            })
                          }
                          className="w-full rounded-xl border border-[#DFD3C8] bg-white px-3 py-2 text-xs"
                        >
                          {vessels.map((v) => {
                            const isPreferred = allowedVessels.some(
                              (av) => av.id === v.id
                            );
                            return (
                              <option key={v.id} value={v.id}>
                                {v.name} ({v.materialType} · {v.waxCapacityG}g)
                                {isPreferred ? "" : " *"}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#6E5D52] mb-1">
                          Escala mezcla
                        </label>
                        <input
                          type="number"
                          step="0.05"
                          min="0.1"
                          value={entry.blendScale}
                          onChange={(e) =>
                            updateCandleLine(entry.id, {
                              blendScale: parseFloat(e.target.value) || 1,
                            })
                          }
                          className="w-full rounded-xl border border-[#DFD3C8] bg-white px-2.5 py-2 text-xs font-semibold"
                        />
                      </div>

                      <div className="sm:col-span-2 flex items-end gap-2">
                        <div className="flex-1">
                          <label className="block text-[11px] font-semibold text-[#6E5D52] mb-1">
                            Cant. velas
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={entry.quantity}
                            onChange={(e) =>
                              updateCandleLine(entry.id, {
                                quantity: parseInt(e.target.value, 10) || 0,
                              })
                            }
                            className="w-full rounded-xl border border-[#E5B8A4] bg-[#FFF8F5] px-2.5 py-2 text-xs font-bold text-[#C84312]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeCandleLine(entry.id)}
                          className="p-2 rounded-full text-[#8C7A6E] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[#857468]">Variables rápidas:</span>
                        {SCALE_PRESETS.map((sp) => (
                          <button
                            key={sp.label}
                            type="button"
                            onClick={() =>
                              updateCandleLine(entry.id, {
                                blendScale: sp.scale,
                                variantLabel: sp.label,
                              })
                            }
                            className={`rounded-full px-2.5 py-0.5 font-medium cursor-pointer ${
                              Math.abs(entry.blendScale - sp.scale) < 0.01
                                ? "bg-[#23140D] text-white"
                                : "bg-white border border-[#E3D7CC] text-[#5C4B40]"
                            }`}
                          >
                            {sp.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={autoMatchVesselScale}
                          className="rounded-full bg-[#FDE8DF] text-[#C84312] px-2.5 py-0.5 font-semibold cursor-pointer"
                        >
                          Ajustar a capacidad del vaso
                        </button>
                      </div>

                      {previewMetrics && (
                        <span className="text-[#6E5D52]">
                          Mezcla:{" "}
                          <strong>
                            {formatNumber(previewMetrics.totalBlendWeightG, 1)} g
                          </strong>{" "}
                          · Costo prop./vela:{" "}
                          <strong>
                            {formatMoney(previewMetrics.totalUnitCost, currency)}
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. CANTIDAD DE VASOS / ENVASES (DE VELAS + STOCK ADICIONAL) */}
          <div className="rounded-[28px] bg-white border border-[#EAE1D8] p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[#1F1612]">
                  2. Vasos y Envases para Iniciar
                </h2>
                <p className="text-xs text-[#7C6B60]">
                  Revisa los envases exigidos por tus velas y suma envases extra de reserva o pruebas si lo deseas.
                </p>
              </div>
              <div className="h-9 w-9 rounded-2xl bg-[#FDE8DF] text-[#D9531E] flex items-center justify-center">
                <VesselIcon className="w-4 h-4" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {vessels.map((vessel) => {
                const demand = metrics.vesselDemands.find(
                  (d) => d.vessel.id === vessel.id
                );
                const fromCandles = demand?.fromCandlesUnits ?? 0;
                const extraObj = plan.extraVessels.find(
                  (e) => e.vesselId === vessel.id
                );
                const extraQty = extraObj?.extraQuantity ?? 0;
                const totalUnits = fromCandles + extraQty;

                return (
                  <div
                    key={vessel.id}
                    className="rounded-2xl bg-[#FAF6F2] border border-[#EDE3D9] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#23140D] text-white px-2.5 py-0.5 text-[10px] font-semibold">
                        {vessel.materialType}
                      </span>
                      <span className="text-[11px] text-[#7C6B60]">
                        {vessel.requiresManufacturing
                          ? "Fabricado (usa insumos)"
                          : "Comprado listo"}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#1F1612] leading-snug">
                      {vessel.name}
                    </p>
                    <div className="flex items-center justify-between text-xs text-[#6E5D52]">
                      <span>Por velas:</span>
                      <strong>{fromCandles} und</strong>
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#7C6B60] mb-1">
                        + Vasos extra (reserva / muestras)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={extraQty}
                        onChange={(e) =>
                          setExtraVesselQty(
                            vessel.id,
                            parseInt(e.target.value, 10) || 0
                          )
                        }
                        className="w-full rounded-xl border border-[#DFD3C8] bg-white px-3 py-1.5 text-xs font-semibold"
                      />
                    </div>
                    <div className="pt-1.5 border-t border-[#EAE0D6] flex items-center justify-between text-xs">
                      <span className="text-[#7C6B60]">Total envases:</span>
                      <strong className="text-[#DE541E]">
                        {totalUnits} und
                      </strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. TIPIFICACIÓN DE TAMAÑOS DE PRESENTACIÓN Y UNIDADES A COMPRAR */}
          <div className="rounded-[28px] bg-white border border-[#EAE1D8] p-6 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[#1F1612]">
                  3. Presentaciones Comerciales & Cantidades Exactas a Comprar
                </h2>
                <p className="text-xs text-[#7C6B60]">
                  Tipifica el tamaño en que viene cada insumo o esencia (ej. 6g, 120g, 512g, 1kg, caja x24) y su precio; la plataforma calcula cuántas presentaciones debes adquirir para cubrir todo el proyecto.
                </p>
              </div>
            </div>

            {/* Filtro de categorías */}
            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    categoryFilter === cat
                      ? "bg-[#E4571E] text-white"
                      : "bg-[#FAF5F0] text-[#6D5D53] hover:bg-[#EFE5DC]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredRequirements.map((req) => {
                const shortcuts =
                  req.dimension === "count"
                    ? COUNT_PACK_SHORTCUTS
                    : WEIGHT_PACK_SHORTCUTS;
                const unitLabel = UNIT_DEFINITIONS[req.packUnit].shortLabel;

                return (
                  <div
                    key={req.key}
                    className="rounded-2xl bg-[#FCF9F6] border border-[#EAE0D6] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#F6ECE3] text-[#9E421B] px-2.5 py-0.5 text-[10px] font-semibold">
                            {req.categoryLabel}
                          </span>
                          <h3 className="text-sm font-semibold text-[#1F1612]">
                            {req.name}
                          </h3>
                        </div>
                        <p className="text-[11px] text-[#857468] mt-0.5">
                          Usado en: {req.usedBySources.join(" · ")}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="block text-[10px] uppercase text-[#857468]">
                          Inversión presentaciones
                        </span>
                        <span className="text-base font-bold text-[#1F1612]">
                          {formatMoney(req.purchaseTotalCost, currency)}
                        </span>
                      </div>
                    </div>

                    {/* Edición de tamaño de presentación + unidad + precio */}
                    <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
                      <div className="col-span-1 sm:col-span-3">
                        <label className="block text-[10px] font-semibold text-[#6E5D52] mb-1">
                          Tamaño presentación
                        </label>
                        <input
                          type="number"
                          step="any"
                          min="0.001"
                          value={req.packQuantity}
                          onChange={(e) =>
                            updatePackOverride(req, {
                              packQuantity: parseFloat(e.target.value) || 1,
                            })
                          }
                          className="w-full rounded-xl border border-[#E5B8A4] bg-white px-3 py-1.5 text-xs font-bold text-[#C84312]"
                        />
                      </div>

                      <div className="col-span-1 sm:col-span-2">
                        <label className="block text-[10px] font-semibold text-[#6E5D52] mb-1">
                          Unidad
                        </label>
                        <select
                          value={req.packUnit}
                          onChange={(e) =>
                            updatePackOverride(req, {
                              packUnit: e.target.value as UnitCode,
                            })
                          }
                          className="w-full rounded-xl border border-[#DFD3C8] bg-white px-2.5 py-1.5 text-xs"
                        >
                          {ALL_UNITS.map((u) => (
                            <option key={u} value={u}>
                              {UNIT_DEFINITIONS[u].shortLabel}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-span-2 sm:col-span-3">
                        <label className="block text-[10px] font-semibold text-[#6E5D52] mb-1">
                          Precio x presentación (COP base)
                        </label>
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={req.packPrice}
                          onChange={(e) =>
                            updatePackOverride(req, {
                              packPrice: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-full rounded-xl border border-[#DFD3C8] bg-white px-3 py-1.5 text-xs font-semibold"
                        />
                      </div>

                      {/* Resultado destacado de cuántas presentaciones comprar */}
                      <div className="col-span-2 sm:col-span-4 rounded-xl bg-[#23140D] text-white px-3.5 py-2 flex items-center justify-between">
                        <div>
                          <span className="block text-[10px] text-white/70">
                            Cantidad a comprar
                          </span>
                          <span className="text-sm font-bold text-[#FFB88C]">
                            {req.packsToBuy} presentación(es)
                          </span>
                        </div>
                        <span className="text-[11px] text-white/80 font-medium">
                          de {formatNumber(req.packQuantity)} {unitLabel}
                        </span>
                      </div>
                    </div>

                    {/* Chips rápidos de tamaños habituales (6, 120, 512, etc.) + resumen de cobertura */}
                    <div className="pt-2 border-t border-[#EFE7DF] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      {(() => {
                        const linkedSupply = req.supplyId
                          ? supplies.find((s) => s.id === req.supplyId)
                          : undefined;
                        if (
                          linkedSupply?.presentations &&
                          linkedSupply.presentations.length > 0
                        ) {
                          return (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[#857468] font-medium mr-1">
                                Formatos proveedor:
                              </span>
                              {linkedSupply.presentations.map((pr, idx) => {
                                const isActive =
                                  req.packQuantity === pr.packQuantity &&
                                  req.packUnit === pr.packUnit &&
                                  req.packPrice === pr.packPrice;
                                return (
                                  <button
                                    key={`${pr.packQuantity}-${pr.packUnit}-${idx}`}
                                    type="button"
                                    onClick={() =>
                                      updatePackOverride(req, {
                                        packQuantity: pr.packQuantity,
                                        packUnit: pr.packUnit,
                                        packPrice: pr.packPrice,
                                      })
                                    }
                                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold cursor-pointer ${
                                      isActive
                                        ? "bg-[#E4571E] text-white"
                                        : "bg-white border border-[#E4D8CD] text-[#5C4B40] hover:border-[#E4571E]"
                                    }`}
                                  >
                                    {formatNumber(pr.packQuantity)}{" "}
                                    {UNIT_DEFINITIONS[pr.packUnit].shortLabel} ·{" "}
                                    {formatMoney(pr.packPrice, currency)}
                                  </button>
                                );
                              })}
                            </div>
                          );
                        }
                        return (
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-[#857468] mr-1">
                              Tamaños rápidos:
                            </span>
                            {shortcuts.map((sz) => (
                              <button
                                key={sz}
                                type="button"
                                onClick={() =>
                                  updatePackOverride(req, { packQuantity: sz })
                                }
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                                  req.packQuantity === sz
                                    ? "bg-[#E4571E] text-white"
                                    : "bg-white border border-[#E4D8CD] text-[#5C4B40] hover:border-[#E4571E]"
                                }`}
                              >
                                {sz} {unitLabel}
                              </button>
                            ))}
                          </div>
                        );
                      })()}

                      <span className="text-[#5C4B40]">
                        Necesitas{" "}
                        <strong>
                          {formatNumber(req.netRequiredInPackUnit, 2)} {unitLabel}
                        </strong>{" "}
                        → Compras{" "}
                        <strong>
                          {formatNumber(req.totalPurchasedInPackUnit, 2)}{" "}
                          {unitLabel}
                        </strong>{" "}
                        (sobran{" "}
                        <strong>
                          {formatNumber(req.leftoverInPackUnit, 2)} {unitLabel}
                        </strong>
                        )
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. SELECCIÓN DE HERRAMIENTAS PARA EMPEZAR */}
          <div className="rounded-[28px] bg-white border border-[#EAE1D8] p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[#1F1612]">
                  4. Herramientas y Equipos a Incluir
                </h2>
                <p className="text-xs text-[#7C6B60]">
                  Marca qué herramientas necesitas adquirir en tu inversión inicial y ajusta sus cantidades.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChangePlan({
                      ...plan,
                      toolSelections: tools.map((t) => ({
                        toolId: t.id,
                        included: true,
                        quantity: t.quantity,
                        unitPrice: t.unitPrice,
                      })),
                    })
                  }
                  className="rounded-full bg-[#FAF4EE] px-3 py-1.5 text-xs font-semibold text-[#9E421B] cursor-pointer"
                >
                  Incluir todas
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangePlan({
                      ...plan,
                      toolSelections: tools.map((t) => ({
                        toolId: t.id,
                        included: false,
                        quantity: t.quantity,
                        unitPrice: t.unitPrice,
                      })),
                    })
                  }
                  className="rounded-full bg-[#F5EFEA] px-3 py-1.5 text-xs font-semibold text-[#6E5D52] cursor-pointer"
                >
                  Ninguna (ya tengo taller)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {tools.map((tool) => {
                const sel = plan.toolSelections.find(
                  (t) => t.toolId === tool.id
                );
                const included = sel ? sel.included : tool.status === "En taller";
                const qty = sel ? sel.quantity : tool.quantity;
                const price = sel ? sel.unitPrice : tool.unitPrice;

                return (
                  <div
                    key={tool.id}
                    className={`rounded-2xl border p-3.5 transition space-y-2.5 ${
                      included
                        ? "bg-[#FCF9F6] border-[#E5B8A4]"
                        : "bg-[#F8F6F4] border-[#ECE6E0] opacity-65"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={included}
                          onChange={(e) =>
                            updateToolSelection(tool, {
                              included: e.target.checked,
                            })
                          }
                          className="mt-1 accent-[#E4571E] h-4 w-4"
                        />
                        <div>
                          <span className="text-xs font-semibold text-[#1F1612] block">
                            {tool.name}
                          </span>
                          <span className="text-[11px] text-[#857468]">
                            {tool.category}
                          </span>
                        </div>
                      </label>
                      <WrenchIcon className="w-4 h-4 text-[#C84312] shrink-0" />
                    </div>

                    {included && (
                      <div className="grid grid-cols-3 gap-2 items-end pt-1">
                        <div>
                          <label className="block text-[10px] text-[#7C6B60]">
                            Cant.
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={qty}
                            onChange={(e) =>
                              updateToolSelection(tool, {
                                quantity: parseInt(e.target.value, 10) || 1,
                              })
                            }
                            className="w-full rounded-xl border border-[#DFD3C8] bg-white px-2.5 py-1 text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-[#7C6B60]">
                            Precio u.
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={price}
                            onChange={(e) =>
                              updateToolSelection(tool, {
                                unitPrice: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="w-full rounded-xl border border-[#DFD3C8] bg-white px-2.5 py-1 text-xs"
                          />
                        </div>
                        <div className="text-right">
                          <span className="block text-[10px] text-[#7C6B60]">
                            Subtotal
                          </span>
                          <span className="text-xs font-bold text-[#1F1612]">
                            {formatMoney(qty * price, currency)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA STICKY: RESUMEN EJECUTIVO DE INVERSIÓN INICIAL */}
        <div className="xl:col-span-4 xl:sticky xl:top-6 rounded-[32px] bg-gradient-to-b from-[#DF561E] via-[#962F0C] to-[#3B1003] p-6 sm:p-7 text-white shadow-[0_26px_54px_-16px_rgba(143,44,11,0.55)] space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/16 px-3 py-1 text-[11px] font-medium">
                <SparkIcon className="w-3.5 h-3.5 text-[#FFD6BA]" />
                <span>Capital de Inicio</span>
              </span>
              <h3 className="mt-2 text-xl font-semibold">
                Resumen de Inversión
              </h3>
            </div>
            <div className="text-right text-xs text-white/80">
              <div>
                <strong>{metrics.totalCandlesCount}</strong> velas
              </div>
              <div>
                <strong>{metrics.totalVesselsCount}</strong> vasos
              </div>
            </div>
          </div>

          {/* Parámetros rápidos */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/12 border border-white/15 p-3">
              <label className="block text-[11px] text-white/75 mb-1">
                Merma insumos (%)
              </label>
              <input
                type="number"
                min="0"
                max="25"
                step="0.5"
                value={plan.wastePercent}
                onChange={(e) =>
                  onChangePlan({
                    ...plan,
                    wastePercent: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full bg-white/15 rounded-xl px-2.5 py-1.5 text-sm font-bold text-white focus:outline-none"
              />
            </div>
            <div className="rounded-2xl bg-white/12 border border-white/15 p-3">
              <label className="block text-[11px] text-white/75 mb-1">
                Otros gastos inicio
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={plan.extraStartupCost}
                onChange={(e) =>
                  onChangePlan({
                    ...plan,
                    extraStartupCost: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full bg-white/15 rounded-xl px-2.5 py-1.5 text-sm font-bold text-white focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center justify-between rounded-2xl bg-black/20 border border-white/12 px-4 py-3 text-xs cursor-pointer">
            <span className="text-white/85">
              Descontar stock ya existente en bodega
            </span>
            <input
              type="checkbox"
              checked={plan.deductExistingStock}
              onChange={(e) =>
                onChangePlan({
                  ...plan,
                  deductExistingStock: e.target.checked,
                })
              }
              className="accent-[#FF7B39] h-4 w-4"
            />
          </label>

          {/* Desglose por rubros */}
          <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-white/80">
                Insumos, ceras, esencias e insumos de vasos (presentaciones cerradas)
              </span>
              <strong className="shrink-0 ml-2">
                {formatMoney(metrics.suppliesPurchaseTotal, currency)}
              </strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-white/80">
                Envases comprados terminados
              </span>
              <strong>
                {formatMoney(metrics.readyVesselsPurchaseTotal, currency)}
              </strong>
            </div>
            {metrics.manufacturedVesselsExtraCostTotal > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-white/80">
                  Moldeo / mano de obra vasos fabricados
                </span>
                <strong>
                  {formatMoney(
                    metrics.manufacturedVesselsExtraCostTotal,
                    currency
                  )}
                </strong>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-white/80">
                Herramientas seleccionadas ({metrics.selectedToolsCount} eq.)
              </span>
              <strong>
                {formatMoney(metrics.toolsInvestmentTotal, currency)}
              </strong>
            </div>
            {metrics.extraStartupCost > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-white/80">Otros gastos de arranque</span>
                <strong>
                  {formatMoney(metrics.extraStartupCost, currency)}
                </strong>
              </div>
            )}
          </div>

          {/* Total Inversión Inicial */}
          <div className="pt-2 border-t border-white/15 space-y-1.5">
            <span className="block text-xs uppercase tracking-wider text-white/75">
              Inversión Inicial Total Requerida
            </span>
            <p className="text-3xl font-bold tracking-tight">
              {formatMoney(metrics.totalInitialInvestment, currency)}
            </p>
            <div className="flex items-center justify-between text-xs text-[#FFD2B3] pt-1">
              <span>Consumido real en lote:</span>
              <strong>
                {formatMoney(metrics.proportionalProductionCost, currency)}
              </strong>
            </div>
            <div className="flex items-center justify-between text-xs text-white/80">
              <span>Queda en stock (sobrante insumos):</span>
              <strong>
                {formatMoney(metrics.leftoverStockValue, currency)}
              </strong>
            </div>
          </div>

          {/* Proyección de retorno */}
          <div className="rounded-2xl bg-black/25 border border-white/12 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/80">
                Margen comercial proyectado
              </span>
              <strong>{plan.projectedMarginPercent}%</strong>
            </div>
            <input
              type="range"
              min="15"
              max="80"
              value={plan.projectedMarginPercent}
              onChange={(e) =>
                onChangePlan({
                  ...plan,
                  projectedMarginPercent: parseInt(e.target.value, 10) || 50,
                })
              }
              className="sunna-slider w-full cursor-pointer"
            />
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-white/75">Venta estimada 1er lote:</span>
              <strong className="text-[#FFE3CE]">
                {formatMoney(metrics.projectedBatchRevenue, currency)}
              </strong>
            </div>
          </div>
        </div>
      </div>

      </div>

      {/* MODAL IMPRIMIBLE DE LISTA DE COMPRAS INICIAL */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:static print:block print:bg-transparent print:p-0 print:overflow-visible">
          <div className="w-full max-w-4xl rounded-[30px] bg-white border border-[#E5DCD3] p-8 shadow-2xl my-8 space-y-6 text-[#1F1612] print:max-w-none print:my-0 print:p-0 print:border-0 print:shadow-none print:rounded-none">
            <div className="flex items-start justify-between border-b border-[#EDE5DC] pb-4">
              <div>
                <span className="text-xs font-mono font-bold text-[#DE541E]">
                  PLAN DE INVERSIÓN INICIAL
                </span>
                <h2 className="mt-1 text-2xl font-bold">{plan.projectName}</h2>
                <p className="text-xs text-[#6E5D52]">
                  {metrics.totalCandlesCount} velas iniciales ·{" "}
                  {metrics.totalVesselsCount} envases totales ·{" "}
                  {metrics.selectedToolsCount} herramientas
                </p>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#E4571E] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <PrinterIcon className="w-3.5 h-3.5" />
                  <span>Imprimir / PDF</span>
                </button>
                <button
                  onClick={() => setShowPrintModal(false)}
                  className="p-2 rounded-full hover:bg-[#F5EFEA] cursor-pointer"
                >
                  <CloseIcon />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl bg-[#FAF5F0] p-4 border border-[#EADFD4] text-xs">
              <div>
                <span className="text-[#7C6B60] block">Insumos & Esencias</span>
                <strong className="text-base">
                  {formatMoney(metrics.suppliesPurchaseTotal, currency)}
                </strong>
              </div>
              <div>
                <span className="text-[#7C6B60] block">Envases</span>
                <strong className="text-base">
                  {formatMoney(
                    metrics.readyVesselsPurchaseTotal +
                      metrics.manufacturedVesselsExtraCostTotal,
                    currency
                  )}
                </strong>
              </div>
              <div>
                <span className="text-[#7C6B60] block">Herramientas</span>
                <strong className="text-base">
                  {formatMoney(metrics.toolsInvestmentTotal, currency)}
                </strong>
              </div>
              <div>
                <span className="text-[#7C6B60] block">Inversión Total</span>
                <strong className="text-base text-[#DE541E]">
                  {formatMoney(metrics.totalInitialInvestment, currency)}
                </strong>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#EAE1D8]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF6F2] text-[#6E5D52] border-b border-[#EAE1D8]">
                  <tr>
                    <th className="py-2.5 px-3">Ítem a Comprar</th>
                    <th className="py-2.5 px-3">Requerido Neto</th>
                    <th className="py-2.5 px-3">Presentación</th>
                    <th className="py-2.5 px-3">Cant. a Comprar</th>
                    <th className="py-2.5 px-3">Sobrante</th>
                    <th className="py-2.5 px-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2ECE6]">
                  {allConsolidated.map((r) => {
                    const u = UNIT_DEFINITIONS[r.packUnit].shortLabel;
                    return (
                      <tr key={r.key}>
                        <td className="py-2 px-3 font-medium">{r.name}</td>
                        <td className="py-2 px-3">
                          {formatNumber(r.netRequiredInPackUnit, 2)} {u}
                        </td>
                        <td className="py-2 px-3">
                          {formatNumber(r.packQuantity)} {u} (
                          {formatMoney(r.packPrice, currency)})
                        </td>
                        <td className="py-2 px-3 font-bold text-[#C84312]">
                          {r.packsToBuy} und
                        </td>
                        <td className="py-2 px-3">
                          {formatNumber(r.leftoverInPackUnit, 2)} {u}
                        </td>
                        <td className="py-2 px-3 text-right font-semibold">
                          {formatMoney(r.purchaseTotalCost, currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
