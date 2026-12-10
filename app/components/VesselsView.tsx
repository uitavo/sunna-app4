"use client";

import React, { useState } from "react";
import {
  CandleFormulaPreset,
  CurrencyCode,
  MeasurementDimension,
  SupplyItem,
  UnitCode,
  VesselItem,
  VesselMaterialLine,
} from "../lib/types";
import {
  ALL_UNITS,
  calculateProportionalCost,
  calculateVesselUnitCost,
  formatMoney,
  formatNumber,
  getCompatibleUnits,
  resolveLinePricing,
  UNIT_DEFINITIONS,
  UNITS_BY_DIMENSION,
} from "../lib/units";
import {
  CheckIcon,
  CloseIcon,
  EditIcon,
  PlusIcon,
  TrashIcon,
  VesselIcon,
} from "./Icons";

interface VesselsViewProps {
  currency: CurrencyCode;
  vessels: VesselItem[];
  vesselTypes: string[];
  supplies: SupplyItem[];
  formulas: CandleFormulaPreset[];
  onAddVesselType: (newType: string) => void;
  onSaveVessel: (vessel: VesselItem) => void;
  onDeleteVessel: (id: string) => void;
}

const EMPTY_VESSEL = (defaultType: string): VesselItem => ({
  id: "",
  name: "",
  materialType: defaultType || "Cemento",
  waxCapacityG: 200,
  requiresManufacturing: true,
  purchasePackQuantity: 24,
  purchasePackUnit: "und",
  purchasePackPrice: 120000,
  manufacturingMaterials: [],
  extraManufacturingCost: 0,
  stockUnits: 0,
  notes: "",
});

export default function VesselsView({
  currency,
  vessels,
  vesselTypes,
  supplies,
  formulas,
  onAddVesselType,
  onSaveVessel,
  onDeleteVessel,
}: VesselsViewProps) {
  const [selectedType, setSelectedType] = useState<string>("Todos");
  const [newTypeInput, setNewTypeInput] = useState("");
  const [showNewTypeBox, setShowNewTypeBox] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [draft, setDraft] = useState<VesselItem>(EMPTY_VESSEL(vesselTypes[0]));

  const filtered = vessels.filter(
    (v) => selectedType === "Todos" || v.materialType === selectedType
  );

  const handleCreateNewType = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTypeInput.trim();
    if (!cleaned) return;
    onAddVesselType(cleaned);
    setSelectedType(cleaned);
    setNewTypeInput("");
    setShowNewTypeBox(false);
  };

  const openCreate = () => {
    const firstSupply =
      supplies.find((s) => s.category === "Insumos de Envase") ?? supplies[0];
    const initialLine: VesselMaterialLine[] = firstSupply
      ? [
          {
            id: `vm-${Date.now()}`,
            supplyId: firstSupply.id,
            name: firstSupply.name,
            dimension: firstSupply.dimension,
            packQuantity: firstSupply.packQuantity,
            packUnit: firstSupply.packUnit,
            packPrice: firstSupply.packPrice,
            quantityUsed: firstSupply.dimension === "count" ? 1 : 250,
            unitUsed:
              firstSupply.dimension === "weight"
                ? "g"
                : firstSupply.dimension === "volume"
                ? "ml"
                : "und",
          },
        ]
      : [];

    setDraft({
      ...EMPTY_VESSEL(
        selectedType !== "Todos" ? selectedType : vesselTypes[0] || "Cemento"
      ),
      id: `ves-${Date.now()}`,
      manufacturingMaterials: initialLine,
    });
    setIsModalOpen(true);
  };

  const openEdit = (vessel: VesselItem) => {
    setDraft({
      ...vessel,
      manufacturingMaterials: vessel.manufacturingMaterials.map((m) => ({
        ...m,
      })),
    });
    setIsModalOpen(true);
  };

  const addMaterialFromSupply = () => {
    const candidate =
      supplies.find((s) => s.category === "Insumos de Envase") ?? supplies[0];
    const newLine: VesselMaterialLine = candidate
      ? {
          id: `vm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          supplyId: candidate.id,
          name: candidate.name,
          dimension: candidate.dimension,
          packQuantity: candidate.packQuantity,
          packUnit: candidate.packUnit,
          packPrice: candidate.packPrice,
          quantityUsed: candidate.dimension === "count" ? 1 : 100,
          unitUsed:
            candidate.dimension === "weight"
              ? "g"
              : candidate.dimension === "volume"
              ? "ml"
              : "und",
        }
      : {
          id: `vm-${Date.now()}`,
          name: "Insumo de vaso",
          dimension: "weight",
          packQuantity: 1,
          packUnit: "kg",
          packPrice: 20000,
          quantityUsed: 200,
          unitUsed: "g",
        };

    setDraft((prev) => ({
      ...prev,
      manufacturingMaterials: [...prev.manufacturingMaterials, newLine],
    }));
  };

  const addCustomDirectMaterial = () => {
    const newLine: VesselMaterialLine = {
      id: `vm-custom-${Date.now()}`,
      supplyId: "",
      name: "",
      dimension: "weight",
      packQuantity: 1,
      packUnit: "kg",
      packPrice: 30000,
      quantityUsed: 200,
      unitUsed: "g",
    };
    setDraft((prev) => ({
      ...prev,
      manufacturingMaterials: [...prev.manufacturingMaterials, newLine],
    }));
  };

  const updateMaterialLine = (
    lineId: string,
    patch: Partial<VesselMaterialLine>
  ) => {
    setDraft((prev) => ({
      ...prev,
      manufacturingMaterials: prev.manufacturingMaterials.map((l) =>
        l.id === lineId ? { ...l, ...patch } : l
      ),
    }));
  };

  const handleSelectSupplyForLine = (lineId: string, supplyId: string) => {
    if (!supplyId) {
      updateMaterialLine(lineId, { supplyId: "" });
      return;
    }
    const found = supplies.find((s) => s.id === supplyId);
    if (!found) return;
    updateMaterialLine(lineId, {
      supplyId: found.id,
      name: found.name,
      dimension: found.dimension,
      packQuantity: found.packQuantity,
      packUnit: found.packUnit,
      packPrice: found.packPrice,
      unitUsed:
        found.dimension === "weight"
          ? "g"
          : found.dimension === "volume"
          ? "ml"
          : "und",
    });
  };

  const removeMaterialLine = (lineId: string) => {
    setDraft((prev) => ({
      ...prev,
      manufacturingMaterials: prev.manufacturingMaterials.filter(
        (l) => l.id !== lineId
      ),
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return;
    if (!vesselTypes.includes(draft.materialType)) {
      onAddVesselType(draft.materialType);
    }
    onSaveVessel({
      ...draft,
      name: draft.name.trim(),
      waxCapacityG: Math.max(1, Number(draft.waxCapacityG) || 100),
    });
    setIsModalOpen(false);
  };

  const draftUnitCost = calculateVesselUnitCost(draft, supplies);

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#8C7A6E] font-semibold">
            Arquitectura del Contenedor
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1F1612]">
            Catálogo & Costeo de{" "}
            <span className="text-[#DE541E]">Envases de Velas</span>
          </h1>
          <p className="mt-1 text-sm text-[#726258]">
            Crea tipos de envase (Vidrio, Cemento, Yeso, Concreto…), valida si requieren insumos para fabricarse e indéxalos directamente en tus fórmulas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowNewTypeBox((v) => !v)}
            className="rounded-full border border-[#DFD4CA] bg-white hover:border-[#DE541E] px-4 py-2.5 text-xs font-semibold text-[#3C2B22] transition cursor-pointer"
          >
            + Crear Tipo de Material
          </button>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-full bg-[#E4571E] hover:bg-[#CC4B17] px-5 py-3 text-sm font-semibold text-white shadow-sm transition cursor-pointer"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Nuevo Envase</span>
          </button>
        </div>
      </div>

      {/* Caja rápida para crear nuevo tipo de envase */}
      {showNewTypeBox && (
        <form
          onSubmit={handleCreateNewType}
          className="rounded-2xl bg-[#F6ECE3] border border-[#E8D5C4] p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
        >
          <span className="text-xs font-semibold text-[#3C2B22]">
            Nuevo tipo de envase:
          </span>
          <input
            type="text"
            value={newTypeInput}
            onChange={(e) => setNewTypeInput(e.target.value)}
            placeholder="Ej. Terrazo, Resina Mineral, Barro Negro, Piedra..."
            className="flex-1 rounded-full bg-white border border-[#DFD2C6] px-4 py-2 text-sm focus:outline-none focus:border-[#E4571E]"
          />
          <button
            type="submit"
            className="rounded-full bg-[#23140D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3A2217] cursor-pointer"
          >
            Guardar Tipo
          </button>
        </form>
      )}

      {/* Filtros por Tipo de Envase */}
      <div className="flex flex-wrap items-center gap-2">
        {["Todos", ...vesselTypes].map((t) => {
          const active = selectedType === t;
          return (
            <button
              key={t}
              onClick={() => setSelectedType(t)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                active
                  ? "bg-[#E4571E] text-white shadow-xs"
                  : "bg-white text-[#6D5D53] border border-[#E6DDD5] hover:border-[#E4571E]/50"
              }`}
            >
              {t}
            </button>
          );
        })}
      </div>

      {/* Tarjetas de Envases */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((vessel) => {
          const unitCost = calculateVesselUnitCost(vessel, supplies);
          const linkedFormulas = formulas.filter(
            (f) => f.vesselId === vessel.id || (f.vesselVariantIds ?? []).includes(vessel.id)
          );

          return (
            <div
              key={vessel.id}
              className="rounded-[28px] bg-white border border-[#EAE1D8] p-6 shadow-2xs hover:shadow-md transition flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#24140E] text-white px-3 py-1 text-[11px] font-semibold">
                      {vessel.materialType}
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        vessel.requiresManufacturing
                          ? "bg-[#FDE8DF] text-[#C64513]"
                          : "bg-[#E4ECE8] text-[#2B473B]"
                      }`}
                    >
                      {vessel.requiresManufacturing
                        ? "Fabricado con insumos"
                        : "Comprado listo"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(vessel)}
                      className="p-2 rounded-full text-[#7C6B60] hover:bg-[#F5EFEA] hover:text-[#1F1612] cursor-pointer"
                      title="Editar envase"
                    >
                      <EditIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeleteVessel(vessel.id)}
                      className="p-2 rounded-full text-[#7C6B60] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      title="Eliminar envase"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-[#1F1612]">
                    {vessel.name}
                  </h3>
                  <p className="text-xs text-[#7C6B60] mt-0.5">
                    Capacidad recomendada: <strong>{vessel.waxCapacityG} g</strong> de cera · Stock:{" "}
                    <strong>{vessel.stockUnits} und</strong>
                  </p>
                </div>

                {vessel.requiresManufacturing ? (
                  <div className="rounded-2xl bg-[#FAF6F2] border border-[#EFE6DD] p-3.5 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7A6E]">
                      Receta del Vaso ({vessel.manufacturingMaterials.length} insumos)
                    </p>
                    <div className="space-y-1.5">
                      {vessel.manufacturingMaterials.map((m) => {
                        const pricing = resolveLinePricing(m, supplies);
                        const c = calculateProportionalCost({
                          packQuantity: pricing.packQuantity,
                          packUnit: pricing.packUnit,
                          packPrice: pricing.packPrice,
                          usedQuantity: m.quantityUsed,
                          usedUnit: m.unitUsed,
                          densityGPerMl: pricing.densityGPerMl,
                        });
                        return (
                          <div
                            key={m.id}
                            className="flex items-center justify-between text-xs text-[#3C2B22]"
                          >
                            <span className="truncate pr-2">
                              {m.name || "Insumo"} ({formatNumber(m.quantityUsed)}{" "}
                              {UNIT_DEFINITIONS[m.unitUsed].shortLabel})
                            </span>
                            <span className="font-semibold shrink-0">
                              {formatMoney(c, currency)}
                            </span>
                          </div>
                        );
                      })}
                      {vessel.extraManufacturingCost > 0 && (
                        <div className="flex items-center justify-between text-xs text-[#7C6B60] pt-1 border-t border-[#EAE0D6]">
                          <span>Acabado / Moldeo / Mano de obra</span>
                          <span className="font-semibold">
                            {formatMoney(vessel.extraManufacturingCost, currency)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#F5F7F6] border border-[#E2E8E5] p-3.5 text-xs text-[#36423D] space-y-1">
                    <p className="font-semibold">Adquisición directa a proveedor</p>
                    <p>
                      Presentación: {formatNumber(vessel.purchasePackQuantity)}{" "}
                      {UNIT_DEFINITIONS[vessel.purchasePackUnit].shortLabel} por{" "}
                      <strong>
                        {formatMoney(vessel.purchasePackPrice, currency)}
                      </strong>
                    </p>
                  </div>
                )}
              </div>

              {/* Pie con costo unitario e indexación */}
              <div className="pt-3 border-t border-[#F1EAE3] flex items-end justify-between">
                <div>
                  <span className="block text-[11px] text-[#8C7A6E]">
                    Indexado en fórmulas
                  </span>
                  <span className="text-xs font-medium text-[#3C2B22]">
                    {linkedFormulas.length > 0
                      ? `${linkedFormulas.length} fórmula(s)`
                      : "Disponible para indexar"}
                  </span>
                </div>
                <div className="text-right">
                  <span className="block text-[11px] text-[#8C7A6E]">
                    Costo unitario vaso
                  </span>
                  <span className="text-xl font-bold text-[#DE541E]">
                    {formatMoney(unitCost, currency)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL CREAR / EDITAR ENVASE */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-[32px] bg-white border border-[#E5DCD3] p-6 sm:p-8 shadow-2xl my-8 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#EFE8E1]">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-[#FDE8DF] text-[#D9531E] flex items-center justify-center">
                  <VesselIcon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-[#1F1612]">
                    {vessels.some((v) => v.id === draft.id)
                      ? "Configurar Envase"
                      : "Crear Nuevo Envase de Vela"}
                  </h2>
                  <p className="text-xs text-[#7C6B60]">
                    Este envase quedará indexado para sumarse como ingrediente en cualquier fórmula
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
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-6">
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1.5">
                    Nombre del envase *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.name}
                    onChange={(e) =>
                      setDraft({ ...draft, name: e.target.value })
                    }
                    placeholder="Ej. Vaso Cónico Concreto Terrazo 220g"
                    className="w-full rounded-2xl border border-[#E2D8CF] px-4 py-2.5 text-sm focus:outline-none focus:border-[#E4571E]"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1.5">
                    Tipo de material
                  </label>
                  <input
                    list="sunna-vessel-types"
                    value={draft.materialType}
                    onChange={(e) =>
                      setDraft({ ...draft, materialType: e.target.value })
                    }
                    placeholder="Vidrio, Cemento..."
                    className="w-full rounded-2xl border border-[#E2D8CF] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#E4571E]"
                  />
                  <datalist id="sunna-vessel-types">
                    {vesselTypes.map((t) => (
                      <option key={t} value={t} />
                    ))}
                  </datalist>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1.5">
                    Capacidad cera (g)
                  </label>
                  <input
                    type="number"
                    min="10"
                    value={draft.waxCapacityG}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        waxCapacityG: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-2xl border border-[#E2D8CF] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              {/* VALIDACIÓN CLAVE: ¿NECESITA INSUMOS PARA CREAR EL VASO? */}
              <div className="rounded-2xl bg-[#FAF4EE] border border-[#EADBC9] p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#23140D]">
                      ¿Necesita insumos para crear el vaso?
                    </p>
                    <p className="text-xs text-[#786457]">
                      Actívalo para vasos de cemento, yeso o concreto fabricados por ti; desactívalo si compras el frasco terminado.
                    </p>
                  </div>
                  <div className="inline-flex rounded-full bg-white p-1 border border-[#E3D5C8] shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, requiresManufacturing: true })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        draft.requiresManufacturing
                          ? "bg-[#E4571E] text-white"
                          : "text-[#6D5D53]"
                      }`}
                    >
                      {draft.requiresManufacturing && (
                        <CheckIcon className="w-3.5 h-3.5" />
                      )}
                      <span>Sí, usa insumos</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, requiresManufacturing: false })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        !draft.requiresManufacturing
                          ? "bg-[#23140D] text-white"
                          : "text-[#6D5D53]"
                      }`}
                    >
                      {!draft.requiresManufacturing && (
                        <CheckIcon className="w-3.5 h-3.5" />
                      )}
                      <span>No, comprado listo</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* MODO A: FABRICADO CON INSUMOS */}
              {draft.requiresManufacturing ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#1F1612]">
                      Insumos requeridos para fabricar 1 vaso
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={addMaterialFromSupply}
                        className="rounded-full bg-[#FDE8DF] text-[#C84312] hover:bg-[#FBD8C9] px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        + Añadir desde Inventario
                      </button>
                      <button
                        type="button"
                        onClick={addCustomDirectMaterial}
                        className="rounded-full border border-[#DFD4CA] bg-white hover:border-[#23140D] px-3.5 py-1.5 text-xs font-semibold text-[#3C2B22] cursor-pointer"
                      >
                        + Insumo directo con precio
                      </button>
                    </div>
                  </div>

                  {draft.manufacturingMaterials.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-[#DFD3C8] p-6 text-center text-xs text-[#857468]">
                      Agrega cemento, yeso, agua/resina, pigmento, sellador o base de corcho para calcular el costo del vaso.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {draft.manufacturingMaterials.map((line) => {
                        const pricing = resolveLinePricing(
                          line,
                          supplies
                        );
                        const lineCost = calculateProportionalCost({
                          packQuantity: pricing.packQuantity,
                          packUnit: pricing.packUnit,
                          packPrice: pricing.packPrice,
                          usedQuantity: line.quantityUsed,
                          usedUnit: line.unitUsed,
                          densityGPerMl: pricing.densityGPerMl,
                        });
                        const isLinked = Boolean(line.supplyId);

                        return (
                          <div
                            key={line.id}
                            className="rounded-2xl bg-[#FCF9F6] border border-[#EAE0D6] p-3.5 space-y-3"
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                              <div className="sm:col-span-5">
                                <label className="block text-[11px] text-[#7C6B60] mb-1">
                                  Origen en inventario (o libre)
                                </label>
                                <select
                                  value={line.supplyId ?? ""}
                                  onChange={(e) =>
                                    handleSelectSupplyForLine(
                                      line.id,
                                      e.target.value
                                    )
                                  }
                                  className="w-full rounded-xl border border-[#DFD3C8] bg-white px-3 py-2 text-xs"
                                >
                                  <option value="">
                                    — Insumo personalizado con precio propio —
                                  </option>
                                  {supplies.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.name} ({s.packQuantity}{" "}
                                      {UNIT_DEFINITIONS[s.packUnit].shortLabel}{" "}
                                      = {formatMoney(s.packPrice, currency)})
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="sm:col-span-3">
                                <label className="block text-[11px] text-[#7C6B60] mb-1">
                                  Dosis por 1 vaso
                                </label>
                                <input
                                  type="number"
                                  step="any"
                                  min="0"
                                  value={line.quantityUsed}
                                  onChange={(e) =>
                                    updateMaterialLine(line.id, {
                                      quantityUsed:
                                        parseFloat(e.target.value) || 0,
                                    })
                                  }
                                  className="w-full rounded-xl border border-[#DFD3C8] bg-white px-3 py-2 text-xs font-semibold"
                                />
                              </div>

                              <div className="sm:col-span-2">
                                <label className="block text-[11px] text-[#7C6B60] mb-1">
                                  Unidad dosis
                                </label>
                                <select
                                  value={line.unitUsed}
                                  onChange={(e) =>
                                    updateMaterialLine(line.id, {
                                      unitUsed: e.target.value as UnitCode,
                                    })
                                  }
                                  className="w-full rounded-xl border border-[#DFD3C8] bg-white px-2.5 py-2 text-xs"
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
                                    {formatMoney(lineCost, currency)}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeMaterialLine(line.id)}
                                  className="p-1.5 rounded-full text-[#8C7A6E] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                >
                                  <TrashIcon className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {/* Si es insumo directo (sin vínculo a inventario), permite definir nombre, presentación y precio */}
                            {!isLinked && (
                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-[#EFE7DF]">
                                <div className="sm:col-span-5">
                                  <label className="block text-[10px] text-[#7C6B60] mb-1">
                                    Nombre del insumo del vaso
                                  </label>
                                  <input
                                    type="text"
                                    required
                                    value={line.name}
                                    onChange={(e) =>
                                      updateMaterialLine(line.id, {
                                        name: e.target.value,
                                      })
                                    }
                                    placeholder="Ej. Granito Terrazo Blanco"
                                    className="w-full rounded-xl border border-[#DFD3C8] bg-white px-3 py-1.5 text-xs"
                                  />
                                </div>
                                <div className="sm:col-span-2">
                                  <label className="block text-[10px] text-[#7C6B60] mb-1">
                                    Cant. venta
                                  </label>
                                  <input
                                    type="number"
                                    step="any"
                                    min="0.001"
                                    value={line.packQuantity}
                                    onChange={(e) =>
                                      updateMaterialLine(line.id, {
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
                                      updateMaterialLine(line.id, {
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
                                      updateMaterialLine(line.id, {
                                        packPrice:
                                          parseFloat(e.target.value) || 0,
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
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                        Costo extra por vaso (lijado, desmolde, mano de obra)
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={draft.extraManufacturingCost}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            extraManufacturingCost:
                              parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full rounded-xl border border-[#E2D8CF] px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                        Vasos terminados en stock
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={draft.stockUnits}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            stockUnits: parseInt(e.target.value, 10) || 0,
                          })
                        }
                        className="w-full rounded-xl border border-[#E2D8CF] px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                /* MODO B: COMPRADO LISTO */
                <div className="rounded-2xl bg-[#F7FAF8] border border-[#DCE5E0] p-4 space-y-3">
                  <p className="text-xs font-semibold text-[#26352E]">
                    Precio de compra del envase terminado (Vidrio, Lata, Cerámica comprada, etc.)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] text-[#5D6E66] mb-1">
                        Cant. presentación
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="any"
                        value={draft.purchasePackQuantity}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            purchasePackQuantity:
                              parseFloat(e.target.value) || 1,
                          })
                        }
                        className="w-full rounded-xl border border-[#CFDAD4] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#5D6E66] mb-1">
                        Unidad compra
                      </label>
                      <select
                        value={draft.purchasePackUnit}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            purchasePackUnit: e.target.value as UnitCode,
                          })
                        }
                        className="w-full rounded-xl border border-[#CFDAD4] bg-white px-3 py-2 text-sm"
                      >
                        {UNITS_BY_DIMENSION.count.map((u) => (
                          <option key={u} value={u}>
                            {UNIT_DEFINITIONS[u].label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#5D6E66] mb-1">
                        Precio caja / lote
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={draft.purchasePackPrice}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            purchasePackPrice: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full rounded-xl border border-[#CFDAD4] bg-white px-3 py-2 text-sm font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#5D6E66] mb-1">
                        Stock actual (und)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={draft.stockUnits}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            stockUnits: parseInt(e.target.value, 10) || 0,
                          })
                        }
                        className="w-full rounded-xl border border-[#CFDAD4] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Resumen del costo calculado del vaso */}
              <div className="rounded-2xl bg-gradient-to-r from-[#571A08] to-[#9B3210] p-4 text-white flex items-center justify-between">
                <div>
                  <span className="text-xs text-white/75">
                    Costo final calculado por 1 envase ({draft.materialType})
                  </span>
                  <p className="text-xs text-white/70">
                    Se sumará automáticamente al indexarlo en cualquier fórmula o lote
                  </p>
                </div>
                <span className="text-2xl font-bold">
                  {formatMoney(draftUnitCost, currency)}
                </span>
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
                  Guardar Envase
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
