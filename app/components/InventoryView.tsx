"use client";

import React, { useState } from "react";
import {
  CurrencyCode,
  MeasurementDimension,
  SupplyCategory,
  SupplyItem,
  SupplyPresentation,
  UnitCode,
} from "../lib/types";
import {
  calculateNormalizedUnitCost,
  calculateProportionalCost,
  convertQuantity,
  formatMoney,
  formatNumber,
  getDimensionLabel,
  UNIT_DEFINITIONS,
  UNITS_BY_DIMENSION,
} from "../lib/units";
import {
  CloseIcon,
  EditIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from "./Icons";

const CATEGORIES: ("Todos" | SupplyCategory)[] = [
  "Todos",
  "Ceras",
  "Fragancias",
  "Pabilos y Accesorios",
  "Aditivos y Color",
  "Insumos de Envase",
  "Empaque y Etiquetas",
];

interface InventoryViewProps {
  currency: CurrencyCode;
  supplies: SupplyItem[];
  onSaveSupply: (item: SupplyItem) => void;
  onDeleteSupply: (id: string) => void;
}

const EMPTY_DRAFT = (): SupplyItem => ({
  id: "",
  name: "",
  category: "Ceras",
  dimension: "weight",
  packQuantity: 1,
  packUnit: "kg",
  packPrice: 25000,
  stockQuantity: 1,
  stockUnit: "kg",
  minStockQuantity: 0.5,
  densityGPerMl: 1,
  supplier: "",
  notes: "",
});

export default function InventoryView({
  currency,
  supplies,
  onSaveSupply,
  onDeleteSupply,
}: InventoryViewProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<"Todos" | SupplyCategory>("Todos");
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [draft, setDraft] = useState<SupplyItem>(EMPTY_DRAFT());

  const filtered = supplies.filter((item) => {
    const matchesCat =
      selectedCategory === "Todos" || item.category === selectedCategory;
    const matchesSearch =
      !search.trim() ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      (item.supplier ?? "").toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const totalInventoryValue = supplies.reduce((acc, item) => {
    return (
      acc +
      calculateProportionalCost({
        packQuantity: item.packQuantity,
        packUnit: item.packUnit,
        packPrice: item.packPrice,
        usedQuantity: item.stockQuantity,
        usedUnit: item.stockUnit,
        densityGPerMl: item.densityGPerMl ?? 1,
      })
    );
  }, 0);

  const openCreate = () => {
    setDraft({ ...EMPTY_DRAFT(), id: `sup-${Date.now()}` });
    setIsModalOpen(true);
  };

  const openEdit = (item: SupplyItem) => {
    setDraft({ ...item, densityGPerMl: item.densityGPerMl ?? 1 });
    setIsModalOpen(true);
  };

  const handleDimensionChange = (dim: MeasurementDimension) => {
    const defaultUnit: UnitCode =
      dim === "weight" ? "kg" : dim === "volume" ? "L" : "und";
    setDraft((prev) => ({
      ...prev,
      dimension: dim,
      packUnit: defaultUnit,
      stockUnit: defaultUnit,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return;
    onSaveSupply({
      ...draft,
      name: draft.name.trim(),
      packQuantity: Math.max(0.0001, Number(draft.packQuantity) || 1),
      packPrice: Math.max(0, Number(draft.packPrice) || 0),
      stockQuantity: Math.max(0, Number(draft.stockQuantity) || 0),
      minStockQuantity: Math.max(0, Number(draft.minStockQuantity) || 0),
    });
    setIsModalOpen(false);
  };

  // Tabla de vista previa de conversiones en vivo dentro del modal
  const previewUnits: UnitCode[] =
    draft.dimension === "weight"
      ? ["g", "oz", "lb", "kg"]
      : draft.dimension === "volume"
      ? ["ml", "fl_oz", "L", "gal"]
      : ["und", "docena", "ciento"];

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#8C7A6E] font-semibold">
            Bodega & Conversión Multi-Unidad
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1F1612]">
            Inventario de{" "}
            <span className="text-[#DE541E]">Insumos & Materias Primas</span>
          </h1>
          <p className="mt-1 text-sm text-[#726258]">
            Registra cada insumo en la presentación real de tu proveedor (sacos de 25 kg, libras, mililitros o cientos) y úsalo en cualquier unidad.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-2xl bg-[#F4E6DA] border border-[#E7D3C2] px-4 py-2.5">
            <span className="block text-[11px] text-[#785E4D]">
              Valorizado en Stock
            </span>
            <span className="text-base font-bold text-[#23140D]">
              {formatMoney(totalInventoryValue, currency)}
            </span>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-full bg-[#E4571E] hover:bg-[#CC4B17] px-5 py-3 text-sm font-semibold text-white shadow-sm transition cursor-pointer"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Nuevo Insumo</span>
          </button>
        </div>
      </div>

      {/* Filtros píldora + Buscador */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-[#E4571E] text-white shadow-xs"
                    : "bg-white text-[#6D5D53] border border-[#E6DDD5] hover:border-[#D9531E]/50"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <SearchIcon className="w-4 h-4 text-[#9A897E] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cera, fragancia, cemento..."
            className="w-full rounded-full bg-white border border-[#E5DCD4] pl-10 pr-4 py-2.5 text-sm text-[#1F1612] placeholder:text-[#A39287] focus:outline-none focus:border-[#E4571E]"
          />
        </div>
      </div>

      {/* Grid / Tabla de Insumos */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((item) => {
          const norm = calculateNormalizedUnitCost(
            item.packQuantity,
            item.packUnit,
            item.packPrice,
            undefined,
            item.densityGPerMl ?? 1
          );
          const stockValue = calculateProportionalCost({
            packQuantity: item.packQuantity,
            packUnit: item.packUnit,
            packPrice: item.packPrice,
            usedQuantity: item.stockQuantity,
            usedUnit: item.stockUnit,
            densityGPerMl: item.densityGPerMl ?? 1,
          });
          const isLow = item.stockQuantity <= item.minStockQuantity;

          return (
            <div
              key={item.id}
              className="rounded-[26px] bg-white border border-[#EAE1D9] p-5 shadow-2xs hover:shadow-md transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-[#F6ECE3] text-[#9E421B] px-3 py-1 text-[11px] font-semibold">
                    {item.category}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(item)}
                      title="Editar insumo"
                      className="p-2 rounded-full text-[#7C6B60] hover:bg-[#F5EFEA] hover:text-[#1F1612] transition cursor-pointer"
                    >
                      <EditIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeleteSupply(item.id)}
                      title="Eliminar insumo"
                      className="p-2 rounded-full text-[#7C6B60] hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-[#1F1612] leading-snug">
                    {item.name}
                  </h3>
                  <p className="text-xs text-[#857468] mt-0.5">
                    {getDimensionLabel(item.dimension)}
                    {item.supplier ? ` · Proveedor: ${item.supplier}` : ""}
                  </p>
                </div>

                {/* Bloque de presentación comercial */}
                <div className="rounded-2xl bg-[#FAF6F2] border border-[#EFE7DF] p-3.5 grid grid-cols-2 gap-3">
                  <div>
                    <span className="block text-[11px] text-[#857468]">
                      Presentación venta
                    </span>
                    <span className="text-sm font-semibold text-[#1F1612]">
                      {formatNumber(item.packQuantity)}{" "}
                      {UNIT_DEFINITIONS[item.packUnit].shortLabel}
                    </span>
                    <span className="block text-xs font-medium text-[#D9531E]">
                      {formatMoney(item.packPrice, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-[#857468]">
                      Costo normalizado
                    </span>
                    <span className="text-sm font-bold text-[#1F1612]">
                      {formatMoney(norm.cost, currency, true)} /{" "}
                      {UNIT_DEFINITIONS[norm.unit].shortLabel}
                    </span>
                    {item.dimension === "weight" && (
                      <span className="block text-[11px] text-[#7C6B60]">
                        {formatMoney(norm.cost * 1000, currency)} / kg
                      </span>
                    )}
                    {item.dimension === "volume" && (
                      <span className="block text-[11px] text-[#7C6B60]">
                        {formatMoney(norm.cost * 1000, currency)} / L
                      </span>
                    )}
                  </div>
                </div>

                {item.presentations && item.presentations.length > 1 && (
                  <div className="space-y-1">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C7A6E]">
                      Formatos disponibles (clic para activar):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {item.presentations.map((pr, idx) => {
                        const isActive =
                          pr.packQuantity === item.packQuantity &&
                          pr.packUnit === item.packUnit &&
                          pr.packPrice === item.packPrice;
                        return (
                          <button
                            key={`${pr.packQuantity}-${pr.packUnit}-${idx}`}
                            type="button"
                            onClick={() =>
                              onSaveSupply({
                                ...item,
                                packQuantity: pr.packQuantity,
                                packUnit: pr.packUnit,
                                packPrice: pr.packPrice,
                              })
                            }
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                              isActive
                                ? "bg-[#E4571E] text-white shadow-2xs"
                                : "bg-[#FAF6F2] text-[#4A3B32] border border-[#E5DAD0] hover:border-[#E4571E]"
                            }`}
                          >
                            {formatNumber(pr.packQuantity)}{" "}
                            {UNIT_DEFINITIONS[pr.packUnit].shortLabel} ·{" "}
                            {formatMoney(pr.packPrice, currency)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Pie de stock */}
              <div className="pt-2 border-t border-[#F2ECE6] flex items-center justify-between text-xs">
                <div>
                  <span className="text-[#857468]">Disponible: </span>
                  <strong
                    className={
                      isLow ? "text-[#C84312]" : "text-[#1F1612]"
                    }
                  >
                    {formatNumber(item.stockQuantity)}{" "}
                    {UNIT_DEFINITIONS[item.stockUnit].shortLabel}
                  </strong>
                  {isLow && (
                    <span className="ml-1.5 rounded-full bg-[#FDE8DF] text-[#C84312] px-2 py-0.5 text-[10px] font-semibold">
                      Bajo
                    </span>
                  )}
                </div>
                <span className="text-[#6E5D52] font-medium">
                  Valor: {formatMoney(stockValue, currency)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL CREAR / EDITAR INSUMO */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-[30px] bg-white border border-[#E6DDD4] p-6 sm:p-8 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#EFE8E1]">
              <div>
                <h2 className="text-xl font-semibold text-[#1F1612]">
                  {supplies.some((s) => s.id === draft.id)
                    ? "Editar Insumo"
                    : "Registrar Nuevo Insumo"}
                </h2>
                <p className="text-xs text-[#7C6B60]">
                  Configura cómo lo compras para que Sunna calcule peso, volumen o unidades automáticamente
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-full hover:bg-[#F5EFEA] text-[#6E5D52] cursor-pointer"
              >
                <CloseIcon />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1.5">
                    Nombre del insumo *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.name}
                    onChange={(e) =>
                      setDraft({ ...draft, name: e.target.value })
                    }
                    placeholder="Ej. Cera de Soya BPF, Fragancia Higo, Cemento Blanco..."
                    className="w-full rounded-2xl border border-[#E2D8CF] px-4 py-2.5 text-sm focus:outline-none focus:border-[#E4571E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1.5">
                    Categoría
                  </label>
                  <select
                    value={draft.category}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        category: e.target.value as SupplyCategory,
                      })
                    }
                    className="w-full rounded-2xl border border-[#E2D8CF] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#E4571E]"
                  >
                    {CATEGORIES.filter((c) => c !== "Todos").map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1.5">
                    Modo de medición principal
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F5EFEA] p-1">
                    {(["weight", "volume", "count"] as MeasurementDimension[]).map(
                      (dim) => (
                        <button
                          type="button"
                          key={dim}
                          onClick={() => handleDimensionChange(dim)}
                          className={`rounded-xl py-1.5 text-xs font-semibold transition cursor-pointer ${
                            draft.dimension === dim
                              ? "bg-[#E4571E] text-white shadow-2xs"
                              : "text-[#6D5D53] hover:text-[#1F1612]"
                          }`}
                        >
                          {dim === "weight"
                            ? "Peso"
                            : dim === "volume"
                            ? "Volumen"
                            : "Cantidad"}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>

              {/* Presentación comercial */}
              <div className="rounded-2xl bg-[#FAF5F0] border border-[#EADFD5] p-4 space-y-3">
                <p className="text-xs font-semibold text-[#3C2B22]">
                  Presentación Comercial de Compra (Proveedor)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#78665B] mb-1">
                      Cantidad que trae
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0.001"
                      required
                      value={draft.packQuantity}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          packQuantity: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full rounded-xl border border-[#DFD3C8] bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#78665B] mb-1">
                      Unidad de venta
                    </label>
                    <select
                      value={draft.packUnit}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          packUnit: e.target.value as UnitCode,
                        })
                      }
                      className="w-full rounded-xl border border-[#DFD3C8] bg-white px-3 py-2 text-sm"
                    >
                      {UNITS_BY_DIMENSION[draft.dimension].map((u) => (
                        <option key={u} value={u}>
                          {UNIT_DEFINITIONS[u].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#78665B] mb-1">
                      Precio presentación (COP base)
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      value={draft.packPrice}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          packPrice: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full rounded-xl border border-[#DFD3C8] bg-white px-3 py-2 text-sm font-semibold"
                    />
                  </div>
                </div>

                {/* Formatos múltiples opcionales del proveedor */}
                <div className="pt-2 border-t border-[#EAE0D6] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[#4A3B32]">
                      Formatos del proveedor ({(draft.presentations ?? []).length || 1})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const currentList: SupplyPresentation[] =
                          draft.presentations && draft.presentations.length > 0
                            ? draft.presentations
                            : [
                                {
                                  packQuantity: draft.packQuantity || 1,
                                  packUnit: draft.packUnit,
                                  packPrice: draft.packPrice || 0,
                                },
                              ];
                        setDraft({
                          ...draft,
                          presentations: [
                            ...currentList,
                            {
                              packQuantity: draft.packQuantity || 1,
                              packUnit: draft.packUnit,
                              packPrice: draft.packPrice || 0,
                            },
                          ],
                        });
                      }}
                      className="rounded-full bg-white border border-[#DFD3C8] hover:border-[#E4571E] px-2.5 py-1 text-[11px] font-semibold text-[#3C2B22] cursor-pointer"
                    >
                      + Añadir otro formato
                    </button>
                  </div>

                  {draft.presentations && draft.presentations.length > 0 && (
                    <div className="space-y-1.5">
                      {draft.presentations.map((pr, idx) => (
                        <div
                          key={idx}
                          className="grid grid-cols-12 gap-2 items-center bg-white rounded-xl p-2 border border-[#E6DACF]"
                        >
                          <input
                            type="number"
                            step="any"
                            min="0.001"
                            value={pr.packQuantity}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              const next = (draft.presentations ?? []).map((p, i) =>
                                i === idx ? { ...p, packQuantity: val } : p
                              );
                              setDraft({ ...draft, presentations: next });
                            }}
                            className="col-span-3 rounded-lg border border-[#DFD3C8] px-2 py-1 text-xs"
                          />
                          <select
                            value={pr.packUnit}
                            onChange={(e) => {
                              const u = e.target.value as UnitCode;
                              const next = (draft.presentations ?? []).map((p, i) =>
                                i === idx ? { ...p, packUnit: u } : p
                              );
                              setDraft({ ...draft, presentations: next });
                            }}
                            className="col-span-3 rounded-lg border border-[#DFD3C8] bg-white px-2 py-1 text-xs"
                          >
                            {UNITS_BY_DIMENSION[draft.dimension].map((u) => (
                              <option key={u} value={u}>
                                {UNIT_DEFINITIONS[u].shortLabel}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            step="any"
                            min="0"
                            value={pr.packPrice}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              const next = (draft.presentations ?? []).map((p, i) =>
                                i === idx ? { ...p, packPrice: val } : p
                              );
                              setDraft({ ...draft, presentations: next });
                            }}
                            className="col-span-4 rounded-lg border border-[#DFD3C8] px-2 py-1 text-xs font-semibold"
                          />
                          <div className="col-span-2 flex items-center justify-end gap-1">
                            <button
                              type="button"
                              title="Usar como presentación base"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  packQuantity: pr.packQuantity,
                                  packUnit: pr.packUnit,
                                  packPrice: pr.packPrice,
                                })
                              }
                              className="rounded-md bg-[#FAF4EE] px-1.5 py-0.5 text-[10px] font-semibold text-[#C84312] cursor-pointer"
                            >
                              Base
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = (draft.presentations ?? []).filter(
                                  (_, i) => i !== idx
                                );
                                setDraft({
                                  ...draft,
                                  presentations: next.length > 0 ? next : undefined,
                                });
                              }}
                              className="p-1 text-[#8C7A6E] hover:text-red-600 cursor-pointer"
                            >
                              <TrashIcon className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Vista previa de equivalencias */}
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-[#7C6B60]">
                    Equivalencia automática:
                  </span>
                  {previewUnits.map((u) => {
                    const c = calculateProportionalCost({
                      packQuantity: draft.packQuantity || 1,
                      packUnit: draft.packUnit,
                      packPrice: draft.packPrice || 0,
                      usedQuantity: 1,
                      usedUnit: u,
                      densityGPerMl: draft.densityGPerMl ?? 1,
                    });
                    return (
                      <span
                        key={u}
                        className="rounded-full bg-white border border-[#E6DACF] px-2.5 py-1 text-[11px] font-medium text-[#3C2B22]"
                      >
                        1 {UNIT_DEFINITIONS[u].shortLabel} ={" "}
                        <strong>{formatMoney(c, currency, true)}</strong>
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Stock & Proveedor */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Stock actual
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={draft.stockQuantity}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        stockQuantity: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-xl border border-[#E2D8CF] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Unidad de stock
                  </label>
                  <select
                    value={draft.stockUnit}
                    onChange={(e) => {
                      const nextUnit = e.target.value as UnitCode;
                      const density = draft.densityGPerMl ?? 1;
                      setDraft({
                        ...draft,
                        stockQuantity: Number(
                          convertQuantity(draft.stockQuantity, draft.stockUnit, nextUnit, density).toFixed(4)
                        ),
                        minStockQuantity: Number(
                          convertQuantity(draft.minStockQuantity, draft.stockUnit, nextUnit, density).toFixed(4)
                        ),
                        stockUnit: nextUnit,
                      });
                    }}
                    className="w-full rounded-xl border border-[#E2D8CF] bg-white px-3 py-2 text-sm"
                  >
                    {UNITS_BY_DIMENSION[draft.dimension].map((u) => (
                      <option key={u} value={u}>
                        {UNIT_DEFINITIONS[u].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Alerta stock mínimo ({UNIT_DEFINITIONS[draft.stockUnit].shortLabel})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={draft.minStockQuantity}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        minStockQuantity: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-xl border border-[#E2D8CF] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Proveedor (opcional)
                  </label>
                  <input
                    type="text"
                    value={draft.supplier ?? ""}
                    onChange={(e) =>
                      setDraft({ ...draft, supplier: e.target.value })
                    }
                    placeholder="Ej. Ceras Andinas"
                    className="w-full rounded-xl border border-[#E2D8CF] px-3 py-2 text-sm"
                  />
                </div>
                {draft.dimension !== "count" && (
                  <div>
                    <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                      Densidad g/ml (para cruzar ml ↔ gramos)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.1"
                      value={draft.densityGPerMl ?? 1}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          densityGPerMl: parseFloat(e.target.value) || 1,
                        })
                      }
                      className="w-full rounded-xl border border-[#E2D8CF] px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EFE8E1]">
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
                  Guardar Insumo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
