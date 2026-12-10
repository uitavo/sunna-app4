"use client";

import React, { useState } from "react";
import {
  CurrencyCode,
  ToolCategory,
  ToolStatus,
  WorkshopTool,
} from "../lib/types";
import { calculateToolsSummary } from "../lib/calculations";
import { formatMoney, formatNumber } from "../lib/units";
import {
  CloseIcon,
  EditIcon,
  PlusIcon,
  TrashIcon,
  WrenchIcon,
} from "./Icons";

const TOOL_CATEGORIES: ("Todas" | ToolCategory)[] = [
  "Todas",
  "Control Térmico",
  "Fundición y Vertido",
  "Medición y Pesaje",
  "Moldeo de Envases",
  "Acabado y Seguridad",
];

interface ToolsViewProps {
  currency: CurrencyCode;
  tools: WorkshopTool[];
  onSaveTool: (tool: WorkshopTool) => void;
  onDeleteTool: (id: string) => void;
}

const EMPTY_TOOL = (): WorkshopTool => ({
  id: "",
  name: "",
  category: "Control Térmico",
  quantity: 1,
  unitPrice: 85000,
  status: "En taller",
  estimatedLifespanCandles: 4000,
  brandOrSpec: "",
  notes: "",
});

export default function ToolsView({
  currency,
  tools,
  onSaveTool,
  onDeleteTool,
}: ToolsViewProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<"Todas" | ToolCategory>("Todas");
  const [statusFilter, setStatusFilter] = useState<"Todos" | ToolStatus>("Todos");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [draft, setDraft] = useState<WorkshopTool>(EMPTY_TOOL());

  const summary = calculateToolsSummary(tools);

  const filtered = tools.filter((t) => {
    const catOk =
      selectedCategory === "Todas" || t.category === selectedCategory;
    const statusOk = statusFilter === "Todos" || t.status === statusFilter;
    return catOk && statusOk;
  });

  const openCreate = () => {
    setDraft({ ...EMPTY_TOOL(), id: `tool-${Date.now()}` });
    setIsModalOpen(true);
  };

  const openEdit = (tool: WorkshopTool) => {
    setDraft({ ...tool });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return;
    onSaveTool({
      ...draft,
      name: draft.name.trim(),
      quantity: Math.max(1, Number(draft.quantity) || 1),
      unitPrice: Math.max(0, Number(draft.unitPrice) || 0),
      estimatedLifespanCandles: Math.max(
        1,
        Number(draft.estimatedLifespanCandles) || 1000
      ),
    });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#8C7A6E] font-semibold">
            Equipamiento No Consumible & Maquinaria
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[#1F1612]">
            Herramientas &{" "}
            <span className="text-[#DE541E]">Equipos de Taller</span>
          </h1>
          <p className="mt-1 text-sm text-[#726258]">
            Tipifica y valoriza herramientas que no van dentro de la mezcla (pistolas de calor, termómetros, básculas, crisoles y moldes) para controlar tu inversión.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="self-start md:self-auto inline-flex items-center gap-2 rounded-full bg-[#E4571E] hover:bg-[#CC4B17] px-5 py-3 text-sm font-semibold text-white shadow-sm transition cursor-pointer"
        >
          <PlusIcon className="w-4 h-4" />
          <span>Registrar Herramienta</span>
        </button>
      </div>

      {/* Tarjetas Resumen de Inversión en Herramientas */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-[26px] bg-gradient-to-br from-[#DF561E] to-[#98310C] p-5 text-white shadow-sm">
          <span className="text-xs text-white/80">
            Inversión Activa en Taller ({summary.activeCount} equipos)
          </span>
          <p className="mt-1.5 text-2xl font-bold">
            {formatMoney(summary.activeWorkshopValue, currency)}
          </p>
          <p className="mt-1 text-[11px] text-white/75">
            Herramientas operativas actualmente
          </p>
        </div>

        <div className="rounded-[26px] bg-[#F5E4D6] border border-[#E7D1BF] p-5 text-[#24140E]">
          <span className="text-xs text-[#6E5647]">
            Presupuesto por Comprar ({summary.pendingCount} equipos)
          </span>
          <p className="mt-1.5 text-2xl font-bold">
            {formatMoney(summary.pendingBudgetValue, currency)}
          </p>
          <p className="mt-1 text-[11px] text-[#785E4E]">
            Equipos planeados para próxima inversión
          </p>
        </div>

        <div className="rounded-[26px] bg-white border border-[#EAE1D8] p-5 text-[#1F1612]">
          <span className="text-xs text-[#7C6B60]">
            Desgaste / Amortización Sugerida
          </span>
          <p className="mt-1.5 text-2xl font-bold text-[#DE541E]">
            {formatMoney(summary.amortizationPerCandle, currency)}{" "}
            <span className="text-xs font-normal text-[#7C6B60]">/ vela</span>
          </p>
          <p className="mt-1 text-[11px] text-[#857468]">
            Se integra opcionalmente en tus cotizaciones de lote
          </p>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {TOOL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                selectedCategory === cat
                  ? "bg-[#E4571E] text-white"
                  : "bg-white text-[#6D5D53] border border-[#E6DDD5] hover:border-[#E4571E]/50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-full bg-white border border-[#E5DCD3] p-1 self-start">
          {(["Todos", "En taller", "Presupuestado"] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition cursor-pointer ${
                statusFilter === st
                  ? "bg-[#23140D] text-white"
                  : "text-[#6D5D53]"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Grid de Herramientas */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((tool) => {
          const totalValue = tool.quantity * tool.unitPrice;
          const wearPerCandle =
            tool.estimatedLifespanCandles > 0
              ? totalValue / tool.estimatedLifespanCandles
              : 0;

          return (
            <div
              key={tool.id}
              className="rounded-[26px] bg-white border border-[#EAE1D9] p-5 shadow-2xs hover:shadow-md transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#FAF3ED] text-[#9E421B] px-3 py-1 text-[11px] font-semibold">
                      {tool.category}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        tool.status === "En taller"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {tool.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(tool)}
                      className="p-2 rounded-full text-[#7C6B60] hover:bg-[#F5EFEA] hover:text-[#1F1612] cursor-pointer"
                    >
                      <EditIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeleteTool(tool.id)}
                      className="p-2 rounded-full text-[#7C6B60] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-[#1F1612]">
                    {tool.name}
                  </h3>
                  {tool.brandOrSpec && (
                    <p className="text-xs text-[#857468] mt-0.5">
                      {tool.brandOrSpec}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl bg-[#FAF6F2] border border-[#EFE7DF] p-3.5 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="block text-[11px] text-[#857468]">
                      Valor unitario × cant.
                    </span>
                    <span className="font-semibold text-[#1F1612]">
                      {formatMoney(tool.unitPrice, currency)} × {tool.quantity}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-[#857468]">
                      Desgaste estimado
                    </span>
                    <span className="font-semibold text-[#1F1612]">
                      {formatMoney(wearPerCandle, currency, true)} / vela
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#F2ECE6] flex items-center justify-between">
                <span className="text-xs text-[#857468]">
                  Vida útil: ~{formatNumber(tool.estimatedLifespanCandles, 0)}{" "}
                  velas
                </span>
                <span className="text-base font-bold text-[#DE541E]">
                  {formatMoney(totalValue, currency)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL HERRAMIENTA */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-[30px] bg-white border border-[#E5DCD3] p-6 sm:p-8 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#EFE8E1]">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-2xl bg-[#FDE8DF] text-[#D9531E] flex items-center justify-center">
                  <WrenchIcon className="w-4 h-4" />
                </div>
                <h2 className="text-lg font-semibold text-[#1F1612]">
                  {tools.some((t) => t.id === draft.id)
                    ? "Editar Herramienta"
                    : "Tipificar Nueva Herramienta"}
                </h2>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-full hover:bg-[#F5EFEA] cursor-pointer"
              >
                <CloseIcon />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                  Nombre de la herramienta o equipo *
                </label>
                <input
                  type="text"
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="Ej. Pistola de Calor Digital, Termómetro Infrarrojo..."
                  className="w-full rounded-2xl border border-[#E2D8CF] px-4 py-2.5 text-sm focus:outline-none focus:border-[#E4571E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Categoría
                  </label>
                  <select
                    value={draft.category}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        category: e.target.value as ToolCategory,
                      })
                    }
                    className="w-full rounded-2xl border border-[#E2D8CF] bg-white px-3.5 py-2.5 text-sm"
                  >
                    {TOOL_CATEGORIES.filter((c) => c !== "Todas").map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Estado en presupuesto
                  </label>
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        status: e.target.value as ToolStatus,
                      })
                    }
                    className="w-full rounded-2xl border border-[#E2D8CF] bg-white px-3.5 py-2.5 text-sm"
                  >
                    <option value="En taller">En taller (Adquirida)</option>
                    <option value="Presupuestado">
                      Presupuestado (Por comprar)
                    </option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Cantidad
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={draft.quantity}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        quantity: parseInt(e.target.value, 10) || 1,
                      })
                    }
                    className="w-full rounded-xl border border-[#E2D8CF] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Precio unitario ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={draft.unitPrice}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        unitPrice: parseFloat(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-xl border border-[#E2D8CF] px-3 py-2 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                    Vida útil (velas)
                  </label>
                  <input
                    type="number"
                    min="50"
                    value={draft.estimatedLifespanCandles}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        estimatedLifespanCandles:
                          parseInt(e.target.value, 10) || 1000,
                      })
                    }
                    className="w-full rounded-xl border border-[#E2D8CF] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A3B32] mb-1">
                  Especificación / Marca (opcional)
                </label>
                <input
                  type="text"
                  value={draft.brandOrSpec ?? ""}
                  onChange={(e) =>
                    setDraft({ ...draft, brandOrSpec: e.target.value })
                  }
                  placeholder="Ej. 2000W doble temperatura / Sonda acero inox"
                  className="w-full rounded-xl border border-[#E2D8CF] px-3.5 py-2 text-sm"
                />
              </div>

              <div className="rounded-2xl bg-[#FAF4EE] border border-[#EADBC9] p-3.5 flex items-center justify-between text-xs">
                <span className="text-[#5C473A]">Valor total tipificado:</span>
                <strong className="text-base text-[#DE541E]">
                  {formatMoney(draft.quantity * draft.unitPrice, currency)}
                </strong>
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
                  Guardar Herramienta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
