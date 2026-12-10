"use client";

import React, { useState } from "react";
import {
  CandleFormulaPreset,
  CurrencyCode,
  FormulaIngredientLine,
  FormulaLineRole,
  MeasurementDimension,
  SupplyItem,
  UnitCode,
  VesselItem,
} from "../lib/types";
import { calculateFormulaMetrics } from "../lib/calculations";
import {
  ALL_UNITS,
  calculateProportionalCost,
  calculateVesselUnitCost,
  formatMoney,
  formatNumber,
  getCompatibleUnits,
  resolveLinePricing,
  UNIT_DEFINITIONS,
} from "../lib/units";
import {
  CloseIcon,
  CopyIcon,
  EditIcon,
  FlaskIcon,
  PlayArrowIcon,
  PlusIcon,
  TrashIcon,
  VesselIcon,
} from "./Icons";

interface FormulasViewProps {
  currency: CurrencyCode;
  formulas: CandleFormulaPreset[];
  vessels: VesselItem[];
  supplies: SupplyItem[];
  onSaveFormula: (formula: CandleFormulaPreset) => void;
  onDeleteFormula: (id: string) => void;
  onStartQuoteFromPreset: (presetId: string) => void;
}

const ROLE_OPTIONS: { value: FormulaLineRole; label: string }[] = [
  { value: "cera", label: "Cera base" },
  { value: "fragancia", label: "Fragancia / Aceite" },
  { value: "aditivo", label: "Aditivo / Color" },
  { value: "pabilo", label: "Pabilo / Porta-pabilo" },
  { value: "empaque", label: "Etiqueta / Empaque" },
  { value: "otro", label: "Otro componente" },
];

function inferRoleFromCategory(cat: SupplyItem["category"]): FormulaLineRole {
  switch (cat) {
    case "Ceras":
      return "cera";
    case "Fragancias":
      return "fragancia";
    case "Aditivos y Color":
      return "aditivo";
    case "Pabilos y Accesorios":
      return "pabilo";
    case "Empaque y Etiquetas":
      return "empaque";
    default:
      return "otro";
  }
}

export default function FormulasView({
  currency,
  formulas,
  vessels,
  supplies,
  onSaveFormula,
  onDeleteFormula,
  onStartQuoteFromPreset,
}: FormulasViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [draft, setDraft] = useState<CandleFormulaPreset | null>(null);

  const openCreate = () => {
    const defaultVessel = vessels[0];
    const soy = supplies.find((s) => s.category === "Ceras");
    const frag = supplies.find((s) => s.category === "Fragancias");
    const wick = supplies.find((s) => s.category === "Pabilos y Accesorios");

    const starterLines: FormulaIngredientLine[] = [];
    if (soy) {
      starterLines.push({
        id: `fi-${Date.now()}-1`,
        supplyId: soy.id,
        name: soy.name,
        role: "cera",
        dimension: soy.dimension,
        packQuantity: soy.packQuantity,
        packUnit: soy.packUnit,
        packPrice: soy.packPrice,
        quantityPerCandle: 180,
        unitPerCandle: "g",
      });
    }
    if (frag) {
      starterLines.push({
        id: `fi-${Date.now()}-2`,
        supplyId: frag.id,
        name: frag.name,
        role: "fragancia",
        dimension: frag.dimension,
        packQuantity: frag.packQuantity,
        packUnit: frag.packUnit,
        packPrice: frag.packPrice,
        quantityPerCandle: 16,
        unitPerCandle: "g",
        densityGPerMl: frag.densityGPerMl ?? 1,
      });
    }
    if (wick) {
      starterLines.push({
        id: `fi-${Date.now()}-3`,
        supplyId: wick.id,
        name: wick.name,
        role: "pabilo",
        dimension: wick.dimension,
        packQuantity: wick.packQuantity,
        packUnit: wick.packUnit,
        packPrice: wick.packPrice,
        quantityPerCandle: 1,
        unitPerCandle: "und",
      });
    }

    setDraft({
      id: `form-${Date.now()}`,
      name: "",
      collection: "Colección Atelier",
      description: "",
      vesselId: defaultVessel?.id ?? "",
      vesselVariantIds: vessels.map((v) => v.id),
      vesselQuantityPerCandle: 1,
      ingredients: starterLines,
      cureDays: 12,
      accentTone: "terracotta",
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setIsModalOpen(true);
  };

  const openEdit = (preset: CandleFormulaPreset) => {
    setDraft({
      ...preset,
      ingredients: preset.ingredients.map((i) => ({ ...i })),
    });
    setIsModalOpen(true);
  };

  const duplicatePreset = (preset: CandleFormulaPreset) => {
    const copy: CandleFormulaPreset = {
      ...preset,
      id: `form-${Date.now()}`,
      name: `${preset.name} (Copia)`,
      updatedAt: new Date().toISOString().slice(0, 10),
      ingredients: preset.ingredients.map((i, idx) => ({
        ...i,
        id: `fi-${Date.now()}-${idx}`,
      })),
    };
    onSaveFormula(copy);
  };

  const addIngredientFromInventory = () => {
    if (!draft) return;
    const candidate = supplies[0];
    if (!candidate) return;
    const newLine: FormulaIngredientLine = {
      id: `fi-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      supplyId: candidate.id,
      name: candidate.name,
      role: inferRoleFromCategory(candidate.category),
      dimension: candidate.dimension,
      packQuantity: candidate.packQuantity,
      packUnit: candidate.packUnit,
      packPrice: candidate.packPrice,
      quantityPerCandle: candidate.dimension === "count" ? 1 : 20,
      unitPerCandle:
        candidate.dimension === "weight"
          ? "g"
          : candidate.dimension === "volume"
          ? "ml"
          : "und",
      densityGPerMl: candidate.densityGPerMl ?? 1,
    };
    setDraft({
      ...draft,
      ingredients: [...draft.ingredients, newLine],
    });
  };

  const addCustomIngredient = () => {
    if (!draft) return;
    const newLine: FormulaIngredientLine = {
      id: `fi-custom-${Date.now()}`,
      supplyId: "",
      name: "",
      role: "otro",
      dimension: "weight",
      packQuantity: 1,
      packUnit: "kg",
      packPrice: 40000,
      quantityPerCandle: 15,
      unitPerCandle: "g",
      densityGPerMl: 1,
    };
    setDraft({
      ...draft,
      ingredients: [...draft.ingredients, newLine],
    });
  };

  const updateIngredient = (
    lineId: string,
    patch: Partial<FormulaIngredientLine>
  ) => {
    if (!draft) return;
    setDraft({
      ...draft,
      ingredients: draft.ingredients.map((l) =>
        l.id === lineId ? { ...l, ...patch } : l
      ),
    });
  };

  const selectSupplyForLine = (lineId: string, supplyId: string) => {
    if (!supplyId) {
      updateIngredient(lineId, { supplyId: "" });
      return;
    }
    const found = supplies.find((s) => s.id === supplyId);
    if (!found) return;
    updateIngredient(lineId, {
      supplyId: found.id,
      name: found.name,
      role: inferRoleFromCategory(found.category),
      dimension: found.dimension,
      packQuantity: found.packQuantity,
      packUnit: found.packUnit,
      packPrice: found.packPrice,
      unitPerCandle:
        found.dimension === "weight"
          ? "g"
          : found.dimension === "volume"
          ? "ml"
          : "und",
      densityGPerMl: found.densityGPerMl ?? 1,
    });
  };

  const removeIngredient = (lineId: string) => {
    if (!draft) return;
    setDraft({
      ...draft,
      ingredients: draft.ingredients.filter((l) => l.id !== lineId),
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || !draft.name.trim()) return;
    onSaveFormula({
      ...draft,
      name: draft.name.trim(),
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setIsModalOpen(false);
  };

  const draftMetrics = draft
    ? calculateFormulaMetrics(draft, vessels, supplies)
    : null;

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#8C7A6E] font-semibold">
            Laboratorio & Preajustes Base
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1F1612]">
            Fórmulas de Velas{" "}
            <span className="text-[#DE541E]">(Preajustes)</span>
          </h1>
          <p className="mt-1 text-sm text-[#726258]">
            Combina ceras, fragancias, pabilos e indexa un envase para guardar tu receta como preajuste listo para cotizar cualquier lote.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="self-start md:self-auto inline-flex items-center gap-2 rounded-full bg-[#E4571E] hover:bg-[#CC4B17] px-5 py-3 text-sm font-semibold text-white shadow-sm transition cursor-pointer"
        >
          <PlusIcon className="w-4 h-4" />
          <span>Crear Nueva Fórmula</span>
        </button>
      </div>

      {/* Lista de Preajustes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {formulas.map((preset) => {
          const metrics = calculateFormulaMetrics(preset, vessels, supplies);
          const headerTone =
            preset.accentTone === "terracotta"
              ? "bg-gradient-to-r from-[#E45B1F] via-[#C14212] to-[#7D2507] text-white"
              : preset.accentTone === "peach"
              ? "bg-gradient-to-r from-[#F5DEC9] via-[#EFC6A5] to-[#E5B28B] text-[#281710]"
              : "bg-gradient-to-r from-[#E1E6E3] via-[#CCD5D1] to-[#B8C4BF] text-[#1D2421]";

          return (
            <div
              key={preset.id}
              className="rounded-[30px] bg-white border border-[#EAE1D8] overflow-hidden shadow-xs hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                {/* Cabecera tonal fiel a la línea visual */}
                <div className={`p-6 ${headerTone}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-full bg-black/15 px-3 py-1 text-[11px] font-semibold">
                        Preajuste · {preset.collection}
                      </span>
                      <h3 className="mt-2.5 text-xl font-semibold leading-snug">
                        {preset.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => duplicatePreset(preset)}
                        title="Duplicar preajuste"
                        className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition cursor-pointer"
                      >
                        <CopyIcon className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => openEdit(preset)}
                        title="Editar fórmula"
                        className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition cursor-pointer"
                      >
                        <EditIcon className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteFormula(preset.id)}
                        title="Eliminar fórmula"
                        className="p-2 rounded-full bg-white/20 hover:bg-red-500/40 transition cursor-pointer"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {preset.description && (
                    <p className="mt-2 text-xs opacity-85 leading-relaxed">
                      {preset.description}
                    </p>
                  )}
                </div>

                {/* Cuerpo de desglose técnico */}
                <div className="p-6 space-y-4">
                  {/* Envase indexado */}
                  <div className="rounded-2xl bg-[#FAF5F0] border border-[#EDE2D7] p-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-xl bg-[#FDE8DF] text-[#D9531E] flex items-center justify-center shrink-0">
                        <VesselIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#8C7A6E] font-medium">
                          Envase indexado ({preset.vesselQuantityPerCandle} und)
                        </span>
                        <span className="text-sm font-semibold text-[#1F1612]">
                          {metrics.vessel
                            ? `${metrics.vessel.name} (${metrics.vessel.materialType})`
                            : "Sin envase asignado"}
                        </span>
                        {(() => {
                          const extraVariants = (preset.vesselVariantIds ?? []).filter(
                            (id) => id !== preset.vesselId && vessels.some((v) => v.id === id)
                          );
                          return metrics.vessel && extraVariants.length > 0 ? (
                            <span className="block text-[11px] text-[#9E421B] font-medium">
                              +{extraVariants.length} variante(s) de envase habilitadas
                            </span>
                          ) : null;
                        })()}
                      </div>
                    </div>
                    <span className="text-sm font-bold text-[#1F1612] shrink-0">
                      {formatMoney(metrics.vesselTotalCost, currency)}
                    </span>
                  </div>

                  {/* Lista compacta de ingredientes */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#8C7A6E]">
                      <span>Ingredientes ({preset.ingredients.length})</span>
                      <span>Costo / vela</span>
                    </div>
                    <div className="divide-y divide-[#F4EFEA]">
                      {preset.ingredients.map((ing) => (
                        <div
                          key={ing.id}
                          className="py-1.5 flex items-center justify-between text-xs"
                        >
                          <span className="text-[#3C2B22] truncate pr-3">
                            {ing.name}{" "}
                            <strong className="text-[#7C6B60] font-medium">
                              ({formatNumber(ing.quantityPerCandle)}{" "}
                              {UNIT_DEFINITIONS[ing.unitPerCandle].shortLabel})
                            </strong>
                          </span>
                          <span className="font-semibold text-[#1F1612] shrink-0">
                            {formatMoney(metrics.lineCosts[ing.id] ?? 0, currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Indicadores técnicos de cerería */}
                  <div className="grid grid-cols-3 gap-2.5 pt-1">
                    <div className="rounded-2xl bg-[#FAF7F4] border border-[#EFE8E1] p-3">
                      <span className="block text-[10px] uppercase text-[#8C7A6E]">
                        Mezcla neta
                      </span>
                      <span className="text-sm font-bold text-[#1F1612]">
                        {formatNumber(metrics.totalBlendWeightG, 1)} g
                      </span>
                    </div>
                    <div className="rounded-2xl bg-[#FAF7F4] border border-[#EFE8E1] p-3">
                      <span className="block text-[10px] uppercase text-[#8C7A6E]">
                        Carga fragancia
                      </span>
                      <span
                        className={`text-sm font-bold ${
                          metrics.fragranceLoadPercent > 12
                            ? "text-red-600"
                            : "text-[#D9531E]"
                        }`}
                      >
                        {formatNumber(metrics.fragranceLoadPercent, 1)}%
                      </span>
                    </div>
                    <div className="rounded-2xl bg-[#FAF7F4] border border-[#EFE8E1] p-3">
                      <span className="block text-[10px] uppercase text-[#8C7A6E]">
                        Curado
                      </span>
                      <span className="text-sm font-bold text-[#1F1612]">
                        {preset.cureDays} días
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pie con costo unitario + botón para cotizar lote */}
              <div className="px-6 py-4 bg-[#FCF9F6] border-t border-[#EFE7DF] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="block text-[11px] text-[#857468]">
                    Costo base 1 vela completa
                  </span>
                  <span className="text-2xl font-bold text-[#1F1612]">
                    {formatMoney(metrics.totalUnitCost, currency)}
                  </span>
                </div>

                <button
                  onClick={() => onStartQuoteFromPreset(preset.id)}
                  className="inline-flex items-center gap-2 rounded-full bg-[#E4571E] hover:bg-[#CC4B17] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition cursor-pointer"
                >
                  <PlayArrowIcon className="w-3.5 h-3.5" />
                  <span>Cotizar Lote con Preajuste</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL EDITOR DE FÓRMULA (PREAJUSTE) */}
      {isModalOpen && draft && draftMetrics && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-4xl rounded-[32px] bg-white border border-[#E5DCD3] p-6 sm:p-8 shadow-2xl my-8 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#EFE8E1]">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-[#FDE8DF] text-[#D9531E] flex items-center justify-center">
                  <FlaskIcon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-[#1F1612]">
                    {formulas.some((f) => f.id === draft.id)
                      ? "Editar Preajuste de Fórmula"
                      : "Nueva Fórmula de Vela (Preajuste)"}
                  </h2>
                  <p className="text-xs text-[#7C6B60]">
                    Guarda todos los ingredientes y el envase indexado para reutilizarlos en futuras cotizaciones
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-full hover:bg-[#F5EFEA] text-[#6E5D52] cursor-pointer"
              >
                <CloseIcon />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-5">
              {/* Datos generales */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-5">
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Nombre de la vela / preajuste *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.name}
                    onChange={(e) =>
                      setDraft({ ...draft, name: e.target.value })
                    }
                    placeholder="Ej. Solsticio — Sándalo & Higo 220g"
                    className="w-full rounded-2xl border border-[#E2D8CF] px-4 py-2.5 text-sm focus:outline-none focus:border-[#E4571E]"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Colección / Línea
                  </label>
                  <input
                    type="text"
                    value={draft.collection}
                    onChange={(e) =>
                      setDraft({ ...draft, collection: e.target.value })
                    }
                    className="w-full rounded-2xl border border-[#E2D8CF] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Curado (días)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={draft.cureDays}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        cureDays: parseInt(e.target.value, 10) || 0,
                      })
                    }
                    className="w-full rounded-2xl border border-[#E2D8CF] px-3 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Estilo tarjeta
                  </label>
                  <select
                    value={draft.accentTone}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        accentTone:
                          e.target.value as CandleFormulaPreset["accentTone"],
                      })
                    }
                    className="w-full rounded-2xl border border-[#E2D8CF] bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="terracotta">Terracota</option>
                    <option value="peach">Durazno</option>
                    <option value="sage">Piedra Salvia</option>
                  </select>
                </div>

                <div className="sm:col-span-12">
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Notas olfativas o técnicas
                  </label>
                  <input
                    type="text"
                    value={draft.description}
                    onChange={(e) =>
                      setDraft({ ...draft, description: e.target.value })
                    }
                    placeholder="Temperatura de vertido 58°C, fragancia incorporada a 68°C..."
                    className="w-full rounded-2xl border border-[#E2D8CF] px-4 py-2 text-sm"
                  />
                </div>
              </div>

              {/* INDEXACIÓN DE ENVASE */}
              <div className="rounded-2xl bg-[#FAF4EE] border border-[#EADBC9] p-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-8">
                    <label className="block text-xs font-semibold text-[#23140D] mb-1">
                      Envase indexado a la formulación
                    </label>
                    <select
                      value={draft.vesselId}
                      onChange={(e) => {
                        const nextVesselId = e.target.value;
                        const nextVariants = nextVesselId
                          ? Array.from(new Set([nextVesselId, ...(draft.vesselVariantIds ?? [])]))
                          : [];
                        setDraft({
                          ...draft,
                          vesselId: nextVesselId,
                          vesselVariantIds: nextVariants,
                        });
                      }}
                      className="w-full rounded-xl border border-[#DFD1C4] bg-white px-3.5 py-2.5 text-sm"
                    >
                      <option value="">— Sin envase (ej. vela de molde / pilar) —</option>
                      {vessels.map((v) => {
                        const c = calculateVesselUnitCost(v, supplies);
                        return (
                          <option key={v.id} value={v.id}>
                            {v.name} · [{v.materialType} —{" "}
                            {v.requiresManufacturing
                              ? "Fabricado con insumos"
                              : "Comprado"}
                            ] · Cap. {v.waxCapacityG}g ·{" "}
                            {formatMoney(c, currency)}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#23140D] mb-1">
                      Cant. vasos
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={draft.vesselQuantityPerCandle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          vesselQuantityPerCandle:
                            parseInt(e.target.value, 10) || 1,
                        })
                      }
                      className="w-full rounded-xl border border-[#DFD1C4] bg-white px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2 text-right">
                    <span className="block text-[11px] text-[#7C685B]">
                      Subtotal envase
                    </span>
                    <span className="text-base font-bold text-[#D9531E]">
                      {formatMoney(draftMetrics.vesselTotalCost, currency)}
                    </span>
                  </div>
                </div>

                {/* Variantes de envase compatibles con esta vela */}
                <div className="mt-3 pt-3 border-t border-[#EADBC9]/80">
                  <span className="block text-[11px] font-semibold text-[#4A3B32] mb-1.5">
                    Variantes de envase habilitadas para cotizar o iniciar lote:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {vessels.map((v) => {
                      const currentIds =
                        draft.vesselVariantIds && draft.vesselVariantIds.length > 0
                          ? draft.vesselVariantIds
                          : draft.vesselId
                          ? [draft.vesselId]
                          : [];
                      const checked = currentIds.includes(v.id) || draft.vesselId === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            if (draft.vesselId === v.id) return;
                            const next = checked
                              ? currentIds.filter((id) => id !== v.id)
                              : [...currentIds, v.id];
                            setDraft({ ...draft, vesselVariantIds: next });
                          }}
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                            checked
                              ? "bg-[#23140D] text-white"
                              : "bg-white border border-[#DFD1C4] text-[#6D5D53]"
                          }`}
                        >
                          {v.name} ({v.materialType})
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* INGREDIENTES DE LA FÓRMULA */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#1F1612]">
                    Ingredientes de la vela (por 1 unidad)
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={addIngredientFromInventory}
                      className="rounded-full bg-[#FDE8DF] text-[#C84312] hover:bg-[#FBD8C9] px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      + Añadir desde Inventario
                    </button>
                    <button
                      type="button"
                      onClick={addCustomIngredient}
                      className="rounded-full border border-[#DFD4CA] bg-white hover:border-[#23140D] px-3.5 py-1.5 text-xs font-semibold text-[#3C2B22] cursor-pointer"
                    >
                      + Ingrediente libre con precio
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {draft.ingredients.map((line) => {
                    const pricing = resolveLinePricing(line, supplies);
                    const cost = calculateProportionalCost({
                      packQuantity: pricing.packQuantity,
                      packUnit: pricing.packUnit,
                      packPrice: pricing.packPrice,
                      usedQuantity: line.quantityPerCandle,
                      usedUnit: line.unitPerCandle,
                      densityGPerMl: pricing.densityGPerMl,
                    });
                    const isLinked = Boolean(line.supplyId);

                    return (
                      <div
                        key={line.id}
                        className="rounded-2xl bg-[#FCF9F6] border border-[#EAE0D6] p-3.5 space-y-2.5"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                          <div className="sm:col-span-4">
                            <label className="block text-[10px] text-[#7C6B60] mb-1">
                              Insumo
                            </label>
                            <select
                              value={line.supplyId ?? ""}
                              onChange={(e) =>
                                selectSupplyForLine(line.id, e.target.value)
                              }
                              className="w-full rounded-xl border border-[#DFD3C8] bg-white px-2.5 py-2 text-xs"
                            >
                              <option value="">
                                — Ingrediente personalizado —
                              </option>
                              {supplies.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.name} ({s.packQuantity}{" "}
                                  {UNIT_DEFINITIONS[s.packUnit].shortLabel})
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-3">
                            <label className="block text-[10px] text-[#7C6B60] mb-1">
                              Rol en fórmula
                            </label>
                            <select
                              value={line.role}
                              onChange={(e) =>
                                updateIngredient(line.id, {
                                  role: e.target.value as FormulaLineRole,
                                })
                              }
                              className="w-full rounded-xl border border-[#DFD3C8] bg-white px-2.5 py-2 text-xs"
                            >
                              {ROLE_OPTIONS.map((r) => (
                                <option key={r.value} value={r.value}>
                                  {r.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-[10px] text-[#7C6B60] mb-1">
                              Cant. / vela
                            </label>
                            <input
                              type="number"
                              step="any"
                              min="0"
                              value={line.quantityPerCandle}
                              onChange={(e) =>
                                updateIngredient(line.id, {
                                  quantityPerCandle:
                                    parseFloat(e.target.value) || 0,
                                })
                              }
                              className="w-full rounded-xl border border-[#DFD3C8] bg-white px-2.5 py-2 text-xs font-semibold"
                            />
                          </div>

                          <div className="sm:col-span-1">
                            <label className="block text-[10px] text-[#7C6B60] mb-1">
                              Unidad
                            </label>
                            <select
                              value={line.unitPerCandle}
                              onChange={(e) =>
                                updateIngredient(line.id, {
                                  unitPerCandle: e.target.value as UnitCode,
                                })
                              }
                              className="w-full rounded-xl border border-[#DFD3C8] bg-white px-1.5 py-2 text-xs"
                            >
                              {(isLinked
                                ? getCompatibleUnits(line.dimension)
                                : ALL_UNITS
                              ).map((u) => (
                                <option key={u} value={u}>
                                  {UNIT_DEFINITIONS[u].shortLabel}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2">
                            <div className="text-right">
                              <span className="block text-[10px] text-[#8C7A6E]">
                                Costo
                              </span>
                              <span className="text-xs font-bold text-[#1F1612]">
                                {formatMoney(cost, currency)}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeIngredient(line.id)}
                              className="p-1.5 rounded-full text-[#8C7A6E] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {!isLinked && (
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-[#EFE7DF]">
                            <div className="sm:col-span-5">
                              <label className="block text-[10px] text-[#7C6B60] mb-1">
                                Nombre del ingrediente
                              </label>
                              <input
                                type="text"
                                required
                                value={line.name}
                                onChange={(e) =>
                                  updateIngredient(line.id, {
                                    name: e.target.value,
                                  })
                                }
                                placeholder="Ej. Flores secas decorativas"
                                className="w-full rounded-xl border border-[#DFD3C8] bg-white px-3 py-1.5 text-xs"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="block text-[10px] text-[#7C6B60] mb-1">
                                Presentación
                              </label>
                              <input
                                type="number"
                                step="any"
                                min="0.001"
                                value={line.packQuantity}
                                onChange={(e) =>
                                  updateIngredient(line.id, {
                                    packQuantity:
                                      parseFloat(e.target.value) || 1,
                                  })
                                }
                                className="w-full rounded-xl border border-[#DFD3C8] bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="block text-[10px] text-[#7C6B60] mb-1">
                                Unidad venta
                              </label>
                              <select
                                value={line.packUnit}
                                onChange={(e) => {
                                  const u = e.target.value as UnitCode;
                                  const dim: MeasurementDimension =
                                    UNIT_DEFINITIONS[u].dimension;
                                  updateIngredient(line.id, {
                                    packUnit: u,
                                    dimension: dim,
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
                            <div className="sm:col-span-3">
                              <label className="block text-[10px] text-[#7C6B60] mb-1">
                                Precio presentación
                              </label>
                              <input
                                type="number"
                                step="any"
                                min="0"
                                value={line.packPrice}
                                onChange={(e) =>
                                  updateIngredient(line.id, {
                                    packPrice: parseFloat(e.target.value) || 0,
                                  })
                                }
                                className="w-full rounded-xl border border-[#DFD3C8] bg-white px-2.5 py-1.5 text-xs font-semibold"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Resumen técnico en vivo */}
              <div className="rounded-2xl bg-gradient-to-r from-[#4E1605] via-[#8E2E0D] to-[#CE4D19] p-5 text-white grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <span className="block text-[11px] text-white/75">
                    Mezcla Cera + Aroma
                  </span>
                  <span className="text-lg font-bold">
                    {formatNumber(draftMetrics.totalBlendWeightG, 1)} g
                  </span>
                  {draftMetrics.vessel && (
                    <span className="block text-[10px] text-white/75">
                      Cap. vaso: {draftMetrics.vessel.waxCapacityG} g
                    </span>
                  )}
                </div>
                <div>
                  <span className="block text-[11px] text-white/75">
                    % Carga aromática
                  </span>
                  <span className="text-lg font-bold">
                    {formatNumber(draftMetrics.fragranceLoadPercent, 1)}%
                  </span>
                  <span className="block text-[10px] text-white/75">
                    {draftMetrics.fragranceLoadPercent > 12
                      ? "Alta (>12%)"
                      : draftMetrics.fragranceLoadPercent >= 6
                      ? "Rango óptimo"
                      : "Suave (<6%)"}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-white/75">
                    Envase + Mezcla
                  </span>
                  <span className="text-sm font-semibold">
                    {formatMoney(draftMetrics.vesselTotalCost, currency)} +{" "}
                    {formatMoney(draftMetrics.ingredientsCost, currency)}
                  </span>
                </div>
                <div className="sm:text-right">
                  <span className="block text-[11px] text-white/80">
                    Costo total 1 vela
                  </span>
                  <span className="text-2xl font-bold">
                    {formatMoney(draftMetrics.totalUnitCost, currency)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-full px-5 py-2.5 text-sm font-medium text-[#6D5D53] hover:bg-[#F5EFEA] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#E4571E] hover:bg-[#CC4B17] px-6 py-2.5 text-sm font-semibold text-white shadow-sm cursor-pointer"
                >
                  Guardar Preajuste
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
