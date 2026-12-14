"use client";

import React, { useState } from "react";
import {
  BatchQuote,
  CandleFormulaPreset,
  CurrencyCode,
  MeasurementDimension,
  QuoteLineItem,
  QuoteStatus,
  SupplyItem,
  UnitCode,
  VesselItem,
  WorkshopTool,
} from "../lib/types";
import {
  applyQuoteVesselOrScaleChange,
  buildQuoteFromPreset,
  calculateQuoteMetrics,
  getPresetAllowedVessels,
} from "../lib/calculations";
import {
  ALL_UNITS,
  formatMoney,
  formatNumber,
  UNIT_DEFINITIONS,
} from "../lib/units";
import {
  CheckIcon,
  CloseIcon,
  PlusIcon,
  PrinterIcon,
  SlidersIcon,
  TrashIcon,
} from "./Icons";

interface QuotesViewProps {
  currency: CurrencyCode;
  quotes: BatchQuote[];
  activeQuote: BatchQuote;
  formulas: CandleFormulaPreset[];
  vessels: VesselItem[];
  supplies: SupplyItem[];
  tools: WorkshopTool[];
  onChangeActiveQuote: (updated: BatchQuote) => void;
  onSaveQuote: (quote: BatchQuote) => void;
  onSelectSavedQuote: (quoteId: string) => void;
  onDeleteQuote: (quoteId: string) => void;
}

const BATCH_SHORTCUTS = [12, 24, 50, 100, 250, 500];

export default function QuotesView({
  currency,
  quotes,
  activeQuote,
  formulas,
  vessels,
  supplies,
  tools,
  onChangeActiveQuote,
  onSaveQuote,
  onSelectSavedQuote,
  onDeleteQuote,
}: QuotesViewProps) {
  const [showPrintSheet, setShowPrintSheet] = useState(false);
  const [justSavedToast, setJustSavedToast] = useState(false);

  const metrics = calculateQuoteMetrics(activeQuote, supplies);

  const handleLoadPreset = (presetId: string) => {
    const preset = formulas.find((f) => f.id === presetId);
    if (!preset) return;
    const rebuilt = buildQuoteFromPreset({
      preset,
      vessels,
      supplies,
      tools,
      batchSize: activeQuote.batchSize,
      clientName: activeQuote.clientName,
      existingQuotes: quotes,
    });
    onChangeActiveQuote({
      ...rebuilt,
      id: activeQuote.id,
      code: activeQuote.code,
      status: activeQuote.status,
    });
  };

  const handleCreateFreshQuote = () => {
    const preset =
      formulas.find((f) => f.id === activeQuote.presetId) ?? formulas[0];
    if (!preset) return;
    const fresh = buildQuoteFromPreset({
      preset,
      vessels,
      supplies,
      tools,
      batchSize: 50,
      existingQuotes: quotes,
    });
    onChangeActiveQuote(fresh);
  };

  const updateLine = (lineId: string, patch: Partial<QuoteLineItem>) => {
    onChangeActiveQuote({
      ...activeQuote,
      lines: activeQuote.lines.map((l) =>
        l.id === lineId ? { ...l, ...patch } : l
      ),
    });
  };

  const removeLine = (lineId: string) => {
    onChangeActiveQuote({
      ...activeQuote,
      lines: activeQuote.lines.filter((l) => l.id !== lineId),
    });
  };

  const addLineFromSupply = (supplyId: string) => {
    const found = supplies.find((s) => s.id === supplyId);
    if (!found) return;
    const newLine: QuoteLineItem = {
      id: `ql-sup-${Date.now()}`,
      sourceType: "custom_extra",
      supplyId: found.id,
      name: found.name,
      roleLabel: found.category,
      dimension: found.dimension,
      packQuantity: found.packQuantity,
      packUnit: found.packUnit,
      packPrice: found.packPrice,
      quantityPerCandle: found.dimension === "count" ? 1 : 10,
      unitPerCandle:
        found.dimension === "weight"
          ? "g"
          : found.dimension === "volume"
          ? "ml"
          : "und",
      densityGPerMl: found.densityGPerMl ?? 1,
    };
    onChangeActiveQuote({
      ...activeQuote,
      lines: [...activeQuote.lines, newLine],
    });
  };

  const addCustomAdHocLine = (dimension: MeasurementDimension) => {
    const defaultPackUnit: UnitCode =
      dimension === "weight" ? "kg" : dimension === "volume" ? "L" : "und";
    const defaultDoseUnit: UnitCode =
      dimension === "weight" ? "g" : dimension === "volume" ? "ml" : "und";
    const newLine: QuoteLineItem = {
      id: `ql-adhoc-${Date.now()}`,
      sourceType: "custom_extra",
      name:
        dimension === "weight"
          ? "Ingrediente extra por peso"
          : dimension === "volume"
          ? "Ingrediente extra por volumen"
          : "Accesorio / empaque por unidad",
      roleLabel:
        dimension === "count" ? "Extra por Cantidad" : "Extra por Peso/Vol",
      dimension,
      packQuantity: dimension === "count" ? 50 : 1,
      packUnit: defaultPackUnit,
      packPrice: 35000,
      quantityPerCandle: dimension === "count" ? 1 : 15,
      unitPerCandle: defaultDoseUnit,
      densityGPerMl: 1,
    };
    onChangeActiveQuote({
      ...activeQuote,
      lines: [...activeQuote.lines, newLine],
    });
  };

  const triggerSave = () => {
    onSaveQuote(activeQuote);
    setJustSavedToast(true);
    setTimeout(() => setJustSavedToast(false), 2400);
  };

  return (
    <div className="space-y-6">
      <div className={showPrintSheet ? "print:hidden space-y-6" : "space-y-6"}>
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#8C7A6E] font-semibold">
            Simulador Financiero & Explosión de Materiales
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1F1612]">
            Cotizador de{" "}
            <span className="text-[#DE541E]">Lotes & Presupuestos</span>
          </h1>
          <p className="mt-1 text-sm text-[#726258]">
            Selecciona un preajuste de fórmula, define la cantidad del lote (badge) y ajusta libremente precios o presentaciones de cualquier ingrediente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleCreateFreshQuote}
            className="inline-flex items-center gap-2 rounded-full border border-[#DFD4CA] bg-white hover:border-[#DE541E] px-4 py-2.5 text-xs font-semibold text-[#3C2B22] transition cursor-pointer"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            <span>Nueva Cotización Limpia</span>
          </button>
          <button
            onClick={() => setShowPrintSheet(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#23140D] hover:bg-[#3A2217] px-4 py-2.5 text-xs font-semibold text-white transition cursor-pointer"
          >
            <PrinterIcon className="w-4 h-4" />
            <span>Ficha Cliente / Orden Taller</span>
          </button>
        </div>
      </div>

      {/* Selector horizontal de cotizaciones guardadas */}
      {quotes.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs font-semibold text-[#857468] shrink-0 mr-1">
            Guardadas:
          </span>
          {quotes.map((q) => {
            const isSelected = q.id === activeQuote.id;
            return (
              <div
                key={q.id}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium shrink-0 border transition ${
                  isSelected
                    ? "bg-[#E4571E] text-white border-[#E4571E]"
                    : "bg-white text-[#4A3B32] border-[#E5DCD3] hover:border-[#D9531E]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectSavedQuote(q.id)}
                  className="cursor-pointer text-left"
                >
                  <strong>{q.code}</strong> · {q.clientName || q.title} (
                  {q.batchSize} und)
                </button>
                {quotes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteQuote(q.id)}
                    title="Eliminar cotización"
                    className={`rounded-full p-0.5 cursor-pointer ${
                      isSelected
                        ? "hover:bg-black/20 text-white/90"
                        : "hover:bg-red-50 text-[#9A887C] hover:text-red-600"
                    }`}
                  >
                    <CloseIcon className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* LAYOUT PRINCIPAL 12 COLUMNAS: CONFIGURACIÓN + TABLA EDITABLE (8) | INSPECTOR TERRACOTA (4) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* COLUMNA IZQUIERDA */}
        <div className="xl:col-span-8 space-y-5">
          {/* Tarjeta 1: Preajuste Base & Tamaño del Badge/Lote */}
          <div className="rounded-[28px] bg-white border border-[#EAE1D8] p-6 shadow-2xs space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-6">
                <label className="block text-xs font-semibold text-[#4A3B32] mb-1.5">
                  Preajuste de Fórmula Base
                </label>
                <select
                  value={activeQuote.presetId}
                  onChange={(e) => handleLoadPreset(e.target.value)}
                  className="w-full rounded-2xl border border-[#DFD3C8] bg-[#FAF6F2] px-3.5 py-2.5 text-sm font-semibold text-[#1F1612] focus:outline-none focus:border-[#E4571E]"
                >
                  {formulas.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.collection})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-6">
                <label className="block text-xs font-semibold text-[#4A3B32] mb-1.5">
                  Cantidad de Productos del Lote (Badge / Batch)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    value={activeQuote.batchSize}
                    onChange={(e) =>
                      onChangeActiveQuote({
                        ...activeQuote,
                        batchSize: Math.max(
                          1,
                          parseInt(e.target.value, 10) || 1
                        ),
                      })
                    }
                    className="w-28 rounded-2xl border border-[#DFD3C8] bg-white px-3.5 py-2.5 text-base font-bold text-[#DE541E] focus:outline-none focus:border-[#E4571E]"
                  />
                  <div className="flex flex-wrap gap-1">
                    {BATCH_SHORTCUTS.map((qty) => (
                      <button
                        key={qty}
                        type="button"
                        onClick={() =>
                          onChangeActiveQuote({
                            ...activeQuote,
                            batchSize: qty,
                          })
                        }
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                          activeQuote.batchSize === qty
                            ? "bg-[#E4571E] text-white"
                            : "bg-[#F5EFEA] text-[#6D5D53] hover:bg-[#EBE0D6]"
                        }`}
                      >
                        {qty}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-1">
              <div className="sm:col-span-5">
                <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                  Título del presupuesto / pedido
                </label>
                <input
                  type="text"
                  value={activeQuote.title}
                  onChange={(e) =>
                    onChangeActiveQuote({
                      ...activeQuote,
                      title: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#E2D8CF] px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                  Cliente / Empresa
                </label>
                <input
                  type="text"
                  value={activeQuote.clientName}
                  onChange={(e) =>
                    onChangeActiveQuote({
                      ...activeQuote,
                      clientName: e.target.value,
                    })
                  }
                  placeholder="Ej. Evento Bodas / Corporativo"
                  className="w-full rounded-xl border border-[#E2D8CF] px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                  Estado
                </label>
                <select
                  value={activeQuote.status}
                  onChange={(e) =>
                    onChangeActiveQuote({
                      ...activeQuote,
                      status: e.target.value as QuoteStatus,
                    })
                  }
                  className="w-full rounded-xl border border-[#E2D8CF] bg-white px-3 py-2 text-sm font-medium"
                >
                  <option value="Borrador">Borrador</option>
                  <option value="Enviada">Enviada</option>
                  <option value="Aprobada">Aprobada</option>
                </select>
              </div>
            </div>

            {/* Variables de la Vela: Variante de Envase + Escala de Mezcla */}
            {(() => {
              const currentPreset = formulas.find(
                (f) => f.id === activeQuote.presetId
              );
              const allowedVessels = currentPreset
                ? getPresetAllowedVessels(currentPreset, vessels)
                : vessels;
              const currentVesselId =
                activeQuote.selectedVesselId ?? currentPreset?.vesselId ?? "";
              const currentScale = activeQuote.blendScaleFactor ?? 1;

              return (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-3 border-t border-[#F2ECE6]">
                  <div className="sm:col-span-7">
                    <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                      Variante de Envase para este Lote
                    </label>
                    <select
                      value={currentVesselId}
                      onChange={(e) =>
                        onChangeActiveQuote(
                          applyQuoteVesselOrScaleChange({
                            quote: activeQuote,
                            preset: currentPreset,
                            vessels,
                            supplies,
                            newVesselId: e.target.value,
                            newBlendScale: currentScale,
                          })
                        )
                      }
                      className="w-full rounded-xl border border-[#DFD3C8] bg-white px-3.5 py-2 text-xs font-semibold"
                    >
                      {vessels.map((v) => {
                        const enabled = allowedVessels.some(
                          (av) => av.id === v.id
                        );
                        return (
                          <option key={v.id} value={v.id}>
                            {v.name} — {v.materialType} ({v.waxCapacityG}g)
                            {enabled ? "" : " · Opcional"}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="sm:col-span-5">
                    <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                      Variable de Tamaño / Escala Mezcla (x)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        step="0.05"
                        min="0.1"
                        value={currentScale}
                        onChange={(e) =>
                          onChangeActiveQuote(
                            applyQuoteVesselOrScaleChange({
                              quote: activeQuote,
                              preset: currentPreset,
                              vessels,
                              supplies,
                              newVesselId: currentVesselId,
                              newBlendScale: parseFloat(e.target.value) || 1,
                            })
                          )
                        }
                        className="w-20 rounded-xl border border-[#DFD3C8] px-2.5 py-2 text-xs font-bold"
                      />
                      {[0.6, 1, 1.5].map((sc) => (
                        <button
                          key={sc}
                          type="button"
                          onClick={() =>
                            onChangeActiveQuote(
                              applyQuoteVesselOrScaleChange({
                                quote: activeQuote,
                                preset: currentPreset,
                                vessels,
                                supplies,
                                newVesselId: currentVesselId,
                                newBlendScale: sc,
                              })
                            )
                          }
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                            Math.abs(currentScale - sc) < 0.01
                              ? "bg-[#23140D] text-white"
                              : "bg-[#F5EFEA] text-[#6D5D53]"
                          }`}
                        >
                          {sc}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Tarjeta 2: Ingredientes, Envase e Insumos del Vaso con Precios y Unidades Editables */}
          <div className="rounded-[28px] bg-white border border-[#EAE1D8] p-6 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[#1F1612]">
                  Ingredientes, Presentaciones de Venta y Costeo del Lote
                </h2>
                <p className="text-xs text-[#7C6B60]">
                  Modifica aquí mismo el precio o la unidad de presentación (kg, lb, L, ml, ciento, und) y la dosis por vela para este presupuesto.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) {
                      addLineFromSupply(e.target.value);
                      e.target.value = "";
                    }
                  }}
                  className="rounded-full bg-[#FDE8DF] text-[#C84312] px-3.5 py-1.5 text-xs font-semibold border border-[#F6CBB8] focus:outline-none cursor-pointer"
                >
                  <option value="">+ Añadir de Bodega...</option>
                  {supplies.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => addCustomAdHocLine("weight")}
                  className="rounded-full border border-[#DFD4CA] bg-white hover:border-[#23140D] px-3 py-1.5 text-xs font-semibold text-[#3C2B22] cursor-pointer"
                >
                  + Por Peso
                </button>
                <button
                  type="button"
                  onClick={() => addCustomAdHocLine("count")}
                  className="rounded-full border border-[#DFD4CA] bg-white hover:border-[#23140D] px-3 py-1.5 text-xs font-semibold text-[#3C2B22] cursor-pointer"
                >
                  + Por Unidad
                </button>
              </div>
            </div>

            {/* Líneas de ingredientes y envase */}
            <div className="space-y-3">
              {metrics.computedLines.map((row) => {
                const { line } = row;
                const badgeColor =
                  line.sourceType === "vessel_material" ||
                  line.sourceType === "vessel_ready"
                    ? "bg-[#23140D] text-white"
                    : line.sourceType === "custom_extra"
                    ? "bg-amber-100 text-amber-900"
                    : "bg-[#F6ECE3] text-[#9E421B]";

                return (
                  <div
                    key={line.id}
                    className="rounded-2xl bg-[#FCF9F6] border border-[#EAE0D6] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold shrink-0 ${badgeColor}`}
                        >
                          {line.roleLabel}
                        </span>
                        <input
                          type="text"
                          value={line.name}
                          onChange={(e) =>
                            updateLine(line.id, { name: e.target.value })
                          }
                          className="flex-1 bg-transparent text-sm font-semibold text-[#1F1612] border-b border-transparent focus:border-[#E4571E] focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs text-[#7C6B60]">
                          1 vela:{" "}
                          <strong>
                            {formatMoney(row.costPerCandleBase, currency)}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => removeLine(line.id)}
                          title="Quitar de esta cotización"
                          className="p-1.5 rounded-full text-[#8C7A6E] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Controles de Presentación de Venta + Dosis por Vela */}
                    <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
                      {/* Presentación comercial */}
                      <div className="col-span-1 sm:col-span-2">
                        <label className="block text-[10px] text-[#7C6B60] mb-1">
                          Tamaño presentación
                        </label>
                        <input
                          type="number"
                          step="any"
                          min="0.001"
                          value={line.packQuantity}
                          onChange={(e) =>
                            updateLine(line.id, {
                              packQuantity: parseFloat(e.target.value) || 1,
                            })
                          }
                          className="w-full rounded-xl border border-[#DFD3C8] bg-white px-2.5 py-1.5 text-xs"
                        />
                      </div>

                      <div className="col-span-1 sm:col-span-2">
                        <label className="block text-[10px] text-[#7C6B60] mb-1">
                          Unidad venta
                        </label>
                        <select
                          value={line.packUnit}
                          onChange={(e) => {
                            const newUnit = e.target.value as UnitCode;
                            updateLine(line.id, {
                              packUnit: newUnit,
                              dimension: UNIT_DEFINITIONS[newUnit].dimension,
                            });
                          }}
                          className="w-full rounded-xl border border-[#DFD3C8] bg-white px-2 py-1.5 text-xs"
                        >
                          {ALL_UNITS.map((u) => (
                            <option key={u} value={u}>
                              {UNIT_DEFINITIONS[u].shortLabel}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-span-2 sm:col-span-3">
                        <label className="block text-[10px] text-[#7C6B60] mb-1">
                          Precio presentación (COP base)
                        </label>
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={line.packPrice}
                          onChange={(e) =>
                            updateLine(line.id, {
                              packPrice: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-full rounded-xl border border-[#DFD3C8] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1F1612]"
                        />
                      </div>

                      {/* Dosis por 1 vela */}
                      <div className="col-span-1 sm:col-span-2">
                        <label className="block text-[10px] text-[#7C6B60] mb-1">
                          Dosis / 1 vela
                        </label>
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={line.quantityPerCandle}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 0;
                            const scale =
                              activeQuote.blendScaleFactor && activeQuote.blendScaleFactor > 0
                                ? activeQuote.blendScaleFactor
                                : 1;
                            updateLine(line.id, {
                              quantityPerCandle: val,
                              baseQuantityPerCandle: val / scale,
                            });
                          }}
                          className="w-full rounded-xl border border-[#E5B8A4] bg-[#FFF8F5] px-2.5 py-1.5 text-xs font-bold text-[#C84312]"
                        />
                      </div>

                      <div className="col-span-1 sm:col-span-1">
                        <label className="block text-[10px] text-[#7C6B60] mb-1">
                          Unidad
                        </label>
                        <select
                          value={line.unitPerCandle}
                          onChange={(e) =>
                            updateLine(line.id, {
                              unitPerCandle: e.target.value as UnitCode,
                            })
                          }
                          className="w-full rounded-xl border border-[#E5B8A4] bg-[#FFF8F5] px-1.5 py-1.5 text-xs font-semibold"
                        >
                          {ALL_UNITS.map((u) => (
                            <option key={u} value={u}>
                              {UNIT_DEFINITIONS[u].shortLabel}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Costo total para el lote */}
                      <div className="col-span-2 sm:col-span-2 text-right">
                        <span className="block text-[10px] text-[#7C6B60]">
                          Subtotal lote ({activeQuote.batchSize}u)
                        </span>
                        <span className="text-sm font-bold text-[#1F1612]">
                          {formatMoney(row.proportionalBatchCost, currency)}
                        </span>
                      </div>
                    </div>

                    {/* Pie informativo: Atajos de tamaño de presentación + Cantidad exacta de presentaciones a comprar */}
                    <div className="pt-2 border-t border-[#EFE7DF] space-y-2 text-[11px] text-[#6E5D52]">
                      {(() => {
                        const linkedSupply = line.supplyId
                          ? supplies.find((s) => s.id === line.supplyId)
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
                                  line.packQuantity === pr.packQuantity &&
                                  line.packUnit === pr.packUnit &&
                                  line.packPrice === pr.packPrice;
                                return (
                                  <button
                                    key={`${pr.packQuantity}-${pr.packUnit}-${idx}`}
                                    type="button"
                                    onClick={() =>
                                      updateLine(line.id, {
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
                            {(line.dimension === "count"
                              ? [1, 12, 24, 50, 100]
                              : [6, 30, 60, 120, 250, 500, 512, 1000]
                            ).map((sz) => (
                              <button
                                key={sz}
                                type="button"
                                onClick={() =>
                                  updateLine(line.id, { packQuantity: sz })
                                }
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                                  line.packQuantity === sz
                                    ? "bg-[#E4571E] text-white"
                                    : "bg-white border border-[#E4D8CD] text-[#5C4B40] hover:border-[#E4571E]"
                                }`}
                              >
                                {sz} {UNIT_DEFINITIONS[line.packUnit].shortLabel}
                              </button>
                            ))}
                          </div>
                        );
                      })()}

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span>
                          Total lote
                          {line.dimension !== "count" &&
                          activeQuote.wastePercent > 0
                            ? ` (+${activeQuote.wastePercent}% merma)`
                            : ""}
                          :{" "}
                          <strong className="text-[#1F1612]">
                            {formatNumber(row.totalRequiredInDoseUnit, 2)}{" "}
                            {UNIT_DEFINITIONS[line.unitPerCandle].shortLabel}
                          </strong>{" "}
                          ({formatNumber(row.totalRequiredInPackUnit, 2)}{" "}
                          {UNIT_DEFINITIONS[line.packUnit].shortLabel})
                        </span>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#23140D] text-white px-3 py-0.5 font-semibold">
                            Comprar {row.packsToBuy} presentación(es) de{" "}
                            {formatNumber(line.packQuantity)}{" "}
                            {UNIT_DEFINITIONS[line.packUnit].shortLabel} (cubren{" "}
                            {formatNumber(row.totalPurchasedInPackUnit, 2)} · sobran{" "}
                            {formatNumber(row.leftoverInPackUnit, 2)}{" "}
                            {UNIT_DEFINITIONS[line.packUnit].shortLabel}) —{" "}
                            {formatMoney(row.fullPacksPurchaseCost, currency)}
                          </span>

                          {row.availableStockInPackUnit !== null && (
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-semibold ${
                                row.shortfallInPackUnit > 0
                                  ? "bg-[#FDE8DF] text-[#C84312]"
                                  : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              {row.shortfallInPackUnit > 0
                                ? `Faltan ${formatNumber(
                                    row.shortfallInPackUnit,
                                    2
                                  )} ${UNIT_DEFINITIONS[line.packUnit].shortLabel}`
                                : "Cubierto en stock"}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: INSPECTOR TERRACOTA PROFUNDO (Inspirado en Pantalla 3) */}
        <div className="xl:col-span-4 xl:sticky xl:top-6 rounded-[32px] bg-gradient-to-b from-[#D9501A] via-[#8F2C0B] to-[#3B1003] p-6 sm:p-7 text-white shadow-[0_26px_54px_-16px_rgba(143,44,11,0.55)] space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <span className="inline-block rounded-full bg-white/16 backdrop-blur-md px-3 py-1 text-[11px] font-medium">
                {activeQuote.code} · {activeQuote.batchSize} velas
              </span>
              <h3 className="mt-2 text-xl font-semibold tracking-tight">
                Resumen & Rentabilidad
              </h3>
            </div>
            <div className="h-10 w-10 rounded-full bg-white/14 border border-white/20 flex items-center justify-center">
              <SlidersIcon className="w-4 h-4" />
            </div>
          </div>

          {/* Deslizador luminoso de Margen de Ganancia (como el control de Breath Awareness) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/85 font-medium">
                Rentabilidad deseada
              </span>
              <div className="inline-flex rounded-full bg-black/25 p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={() =>
                    onChangeActiveQuote({
                      ...activeQuote,
                      pricingMethod: "margin",
                    })
                  }
                  className={`rounded-full px-2.5 py-0.5 cursor-pointer ${
                    activeQuote.pricingMethod === "margin"
                      ? "bg-white text-[#3B1003] font-semibold"
                      : "text-white/75"
                  }`}
                >
                  Margen
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeActiveQuote({
                      ...activeQuote,
                      pricingMethod: "markup",
                    })
                  }
                  className={`rounded-full px-2.5 py-0.5 cursor-pointer ${
                    activeQuote.pricingMethod === "markup"
                      ? "bg-white text-[#3B1003] font-semibold"
                      : "text-white/75"
                  }`}
                >
                  Markup
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold">
                {activeQuote.marginPercent}%
              </span>
              <span className="text-xs text-white/80">
                Margen neto real:{" "}
                <strong>
                  {formatNumber(metrics.effectiveMarginPercent, 1)}%
                </strong>
              </span>
            </div>

            <input
              type="range"
              min="5"
              max="80"
              step="1"
              value={activeQuote.marginPercent}
              onChange={(e) =>
                onChangeActiveQuote({
                  ...activeQuote,
                  marginPercent: parseInt(e.target.value, 10) || 0,
                })
              }
              className="sunna-slider w-full cursor-pointer"
            />
          </div>

          {/* Parámetros operativos en tarjetas glassmorphism dobles */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/15 p-3.5">
              <label className="block text-[11px] text-white/75 mb-1">
                Merma mezcla (%)
              </label>
              <input
                type="number"
                min="0"
                max="30"
                step="0.5"
                value={activeQuote.wastePercent}
                onChange={(e) =>
                  onChangeActiveQuote({
                    ...activeQuote,
                    wastePercent: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full bg-white/15 rounded-xl px-2.5 py-1.5 text-sm font-bold text-white focus:outline-none"
              />
            </div>

            <div className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/15 p-3.5">
              <label className="block text-[11px] text-white/75 mb-1">
                Mano de obra lote
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={activeQuote.laborTotalCost}
                onChange={(e) =>
                  onChangeActiveQuote({
                    ...activeQuote,
                    laborTotalCost: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-full bg-white/15 rounded-xl px-2.5 py-1.5 text-sm font-bold text-white focus:outline-none"
              />
            </div>
          </div>

          {/* Toggle de amortización de herramientas + extra envase */}
          <div className="rounded-2xl bg-black/20 border border-white/12 p-3.5 space-y-2.5 text-xs">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-white/85">
                Incluir desgaste de herramientas ({formatMoney(activeQuote.toolCostPerCandle, currency)}/vela)
              </span>
              <input
                type="checkbox"
                checked={activeQuote.includeToolAmortization}
                onChange={(e) =>
                  onChangeActiveQuote({
                    ...activeQuote,
                    includeToolAmortization: e.target.checked,
                  })
                }
                className="accent-[#FF7B39] h-4 w-4"
              />
            </label>

            {activeQuote.vesselExtraCostPerCandle > 0 && (
              <div className="flex items-center justify-between text-white/75 pt-1 border-t border-white/10">
                <span>Moldeo/acabado de vasos ({activeQuote.batchSize}u)</span>
                <span className="font-semibold text-white">
                  {formatMoney(metrics.vesselExtraBatchCost, currency)}
                </span>
              </div>
            )}
          </div>

          {/* Dos tarjetas glassmorphism de Precio Unitario vs Costo Unitario */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/15 p-4">
              <span className="block text-[11px] text-white/75">
                Costo real / vela
              </span>
              <span className="mt-1 block text-lg font-bold">
                {formatMoney(metrics.unitProductionCost, currency)}
              </span>
              <span className="text-[11px] text-white/65">
                Lote: {formatMoney(metrics.totalBatchProductionCost, currency)}
              </span>
            </div>

            <div className="rounded-2xl bg-white/20 backdrop-blur-md border border-white/25 p-4">
              <span className="block text-[11px] text-white/85">
                PVP sugerido / vela
              </span>
              <span className="mt-1 block text-lg font-bold text-[#FFE3CE]">
                {formatMoney(metrics.suggestedUnitPrice, currency)}
              </span>
              <span className="text-[11px] text-white/80">
                +{formatMoney(metrics.unitProfit, currency)} utilidad/u
              </span>
            </div>
          </div>

          {/* Total de la Cotización */}
          <div className="pt-2 border-t border-white/15 space-y-1">
            <div className="flex items-baseline justify-between">
              <span className="text-xs uppercase tracking-wider text-white/75">
                Total Cotización Cliente
              </span>
              <span className="text-3xl font-bold tracking-tight">
                {formatMoney(metrics.totalQuotedPrice, currency)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-[#FFD2B3]">
              <span>Ganancia neta del lote:</span>
              <strong>{formatMoney(metrics.netBatchProfit, currency)}</strong>
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/65 pt-1">
              <span>Compra presentaciones cerradas:</span>
              <span>
                {formatMoney(metrics.fullPacksTotalPurchaseBudget, currency)}
              </span>
            </div>
          </div>

          {/* Botón Guardar Cotización */}
          <button
            type="button"
            onClick={triggerSave}
            className="w-full rounded-full bg-white text-[#2B1208] hover:bg-[#FFF3EB] py-3.5 px-6 text-sm font-bold shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {justSavedToast ? (
              <>
                <CheckIcon className="w-4 h-4 text-emerald-600" />
                <span>¡Cotización Guardada!</span>
              </>
            ) : (
              <span>Guardar Presupuesto de Lote</span>
            )}
          </button>
        </div>
      </div>

      </div>

      {/* MODAL DE FICHA IMPRIMIBLE (COTIZACIÓN CLIENTE + EXPLOSIÓN DE TALLER) */}
      {showPrintSheet && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:static print:block print:bg-transparent print:p-0 print:overflow-visible">
          <div className="w-full max-w-3xl rounded-[30px] bg-white border border-[#E5DCD3] p-8 shadow-2xl my-8 space-y-6 text-[#1F1612] print:max-w-none print:my-0 print:p-0 print:border-0 print:shadow-none print:rounded-none">
            <div className="flex items-start justify-between border-b border-[#EDE5DC] pb-5">
              <div>
                <span className="text-xs font-mono font-bold text-[#DE541E]">
                  {activeQuote.code} · {activeQuote.createdAt}
                </span>
                <h2 className="mt-1 text-2xl font-bold">
                  {activeQuote.title}
                </h2>
                <p className="text-sm text-[#6E5D52]">
                  Cliente:{" "}
                  <strong>{activeQuote.clientName || "Por asignar"}</strong> ·
                  Preajuste base: {activeQuote.presetName}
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
                  onClick={() => setShowPrintSheet(false)}
                  className="p-2 rounded-full hover:bg-[#F5EFEA] cursor-pointer"
                >
                  <CloseIcon />
                </button>
              </div>
            </div>

            {/* Resumen comercial */}
            <div className="grid grid-cols-3 gap-4 rounded-2xl bg-[#FAF5F0] p-4 border border-[#EADFD4]">
              <div>
                <span className="block text-xs text-[#7C6B60]">
                  Cantidad del Lote
                </span>
                <span className="text-xl font-bold">
                  {activeQuote.batchSize} unidades
                </span>
              </div>
              <div>
                <span className="block text-xs text-[#7C6B60]">
                  Valor Unitario
                </span>
                <span className="text-xl font-bold">
                  {formatMoney(metrics.suggestedUnitPrice, currency)}
                </span>
              </div>
              <div>
                <span className="block text-xs text-[#7C6B60]">
                  Total Cotizado
                </span>
                <span className="text-xl font-bold text-[#DE541E]">
                  {formatMoney(metrics.totalQuotedPrice, currency)}
                </span>
              </div>
            </div>

            {/* Tabla de explosión de insumos para taller */}
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#7C6B60] mb-2.5">
                Orden de Materiales para el Lote ({activeQuote.batchSize} velas)
              </h3>
              <div className="overflow-x-auto rounded-2xl border border-[#EAE1D8]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF6F2] text-[#6E5D52] border-b border-[#EAE1D8]">
                    <tr>
                      <th className="py-2.5 px-3">Insumo / Componente</th>
                      <th className="py-2.5 px-3">Dosis / vela</th>
                      <th className="py-2.5 px-3">Total requerido lote</th>
                      <th className="py-2.5 px-3">Presentaciones compra</th>
                      <th className="py-2.5 px-3 text-right">Costo lote</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2ECE6]">
                    {metrics.computedLines.map((r) => (
                      <tr key={r.line.id}>
                        <td className="py-2.5 px-3 font-medium">
                          {r.line.name}
                        </td>
                        <td className="py-2.5 px-3">
                          {formatNumber(r.line.quantityPerCandle)}{" "}
                          {UNIT_DEFINITIONS[r.line.unitPerCandle].shortLabel}
                        </td>
                        <td className="py-2.5 px-3 font-semibold">
                          {formatNumber(r.totalRequiredInDoseUnit, 1)}{" "}
                          {UNIT_DEFINITIONS[r.line.unitPerCandle].shortLabel}
                        </td>
                        <td className="py-2.5 px-3">
                          {r.packsToBuy} × ({r.line.packQuantity}{" "}
                          {UNIT_DEFINITIONS[r.line.packUnit].shortLabel})
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold">
                          {formatMoney(r.proportionalBatchCost, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {activeQuote.notes && (
              <p className="text-xs text-[#6E5D52] italic">
                Notas: {activeQuote.notes}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
