import type {
  BatchQuote,
  CandleFormulaPreset,
  FormulaLineRole,
  InitialInvestmentPlan,
  MeasurementDimension,
  QuoteLineItem,
  SupplyCategory,
  SupplyItem,
  UnitCode,
  VesselItem,
  WorkshopTool,
} from "./types.ts";
import {
  calculateProportionalCost,
  calculateVesselUnitCost,
  convertQuantity,
  resolveLinePricing,
} from "./units.ts";

export function isBlendRole(role: FormulaLineRole): boolean {
  return role === "cera" || role === "fragancia" || role === "aditivo";
}

/** Cálculo único de compra por presentaciones cerradas, cobertura y sobrante */
export function computePackPurchase(params: {
  requiredInPackUnit: number;
  packQuantity: number;
  packPrice: number;
}): {
  packsToBuy: number;
  totalPurchasedInPackUnit: number;
  leftoverInPackUnit: number;
  purchaseTotalCost: number;
} {
  const { requiredInPackUnit, packQuantity, packPrice } = params;
  if (requiredInPackUnit <= 0 || packQuantity <= 0) {
    return {
      packsToBuy: 0,
      totalPurchasedInPackUnit: 0,
      leftoverInPackUnit: 0,
      purchaseTotalCost: 0,
    };
  }
  const exactRatio = requiredInPackUnit / packQuantity;
  const packsToBuy = Math.ceil(Number(exactRatio.toFixed(9)));
  const totalPurchasedInPackUnit = packsToBuy * packQuantity;
  const leftoverInPackUnit = Math.max(0, totalPurchasedInPackUnit - requiredInPackUnit);
  const purchaseTotalCost = packsToBuy * Math.max(0, packPrice);
  return {
    packsToBuy,
    totalPurchasedInPackUnit,
    leftoverInPackUnit,
    purchaseTotalCost,
  };
}

export function nextQuoteCode(
  existingQuotes: Pick<BatchQuote, "code">[],
  year = new Date().getFullYear()
): string {
  let maxSeq = 0;
  for (const q of existingQuotes) {
    const match = q.code.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxSeq) maxSeq = n;
    }
  }
  return `COT-${year}-${String(maxSeq + 1).padStart(3, "0")}`;
}

export interface FormulaMetrics {
  vessel: VesselItem | undefined;
  vesselUnitCost: number;
  vesselTotalCost: number;
  waxWeightG: number;
  fragranceWeightG: number;
  totalBlendWeightG: number;
  fragranceLoadPercent: number;
  blendCost: number;
  accessoriesAndPackCost: number;
  ingredientsCost: number;
  totalUnitCost: number;
  lineCosts: Record<string, number>;
}

export function getPresetAllowedVessels(
  formula: CandleFormulaPreset,
  vessels: VesselItem[]
): VesselItem[] {
  const ids =
    formula.vesselVariantIds && formula.vesselVariantIds.length > 0
      ? Array.from(new Set([formula.vesselId, ...formula.vesselVariantIds].filter(Boolean)))
      : vessels.map((v) => v.id);
  const matched = ids
    .map((id) => vessels.find((v) => v.id === id))
    .filter((v): v is VesselItem => Boolean(v));
  return matched.length > 0 ? matched : vessels;
}

export function calculateFormulaMetrics(
  formula: CandleFormulaPreset,
  vessels: VesselItem[],
  supplies: SupplyItem[],
  overrideVesselId?: string,
  blendScale = 1
): FormulaMetrics {
  const effectiveVesselId = overrideVesselId ?? formula.vesselId;
  const vessel = vessels.find((v) => v.id === effectiveVesselId);
  const vesselUnitCost = vessel ? calculateVesselUnitCost(vessel, supplies) : 0;
  const vesselTotalCost = vesselUnitCost * (formula.vesselQuantityPerCandle || 1);
  const safeScale = blendScale > 0 ? blendScale : 1;

  let waxWeightG = 0;
  let fragranceWeightG = 0;
  let totalBlendWeightG = 0;
  let blendCost = 0;
  let accessoriesAndPackCost = 0;
  const lineCosts: Record<string, number> = {};

  for (const line of formula.ingredients) {
    const pricing = resolveLinePricing(line, supplies);
    const scalable = isBlendRole(line.role);
    const effectiveQty = scalable ? line.quantityPerCandle * safeScale : line.quantityPerCandle;

    const cost = calculateProportionalCost({
      packQuantity: pricing.packQuantity,
      packUnit: pricing.packUnit,
      packPrice: pricing.packPrice,
      usedQuantity: effectiveQty,
      usedUnit: line.unitPerCandle,
      densityGPerMl: pricing.densityGPerMl,
    });
    lineCosts[line.id] = cost;

    if (scalable) {
      blendCost += cost;
      const inGrams = convertQuantity(
        effectiveQty,
        line.unitPerCandle,
        "g",
        pricing.densityGPerMl
      );
      totalBlendWeightG += inGrams;
      if (line.role === "cera") waxWeightG += inGrams;
      if (line.role === "fragancia") fragranceWeightG += inGrams;
    } else {
      accessoriesAndPackCost += cost;
    }
  }

  const ingredientsCost = blendCost + accessoriesAndPackCost;
  const fragranceLoadPercent = waxWeightG > 0 ? (fragranceWeightG / waxWeightG) * 100 : 0;

  return {
    vessel,
    vesselUnitCost,
    vesselTotalCost,
    waxWeightG,
    fragranceWeightG,
    totalBlendWeightG,
    fragranceLoadPercent,
    blendCost,
    accessoriesAndPackCost,
    ingredientsCost,
    totalUnitCost: vesselTotalCost + ingredientsCost,
    lineCosts,
  };
}

export function calculateToolsSummary(tools: WorkshopTool[]) {
  let activeWorkshopValue = 0;
  let pendingBudgetValue = 0;
  let amortizationPerCandle = 0;
  let activeCount = 0;
  let pendingCount = 0;

  for (const tool of tools) {
    const lineTotal = (tool.quantity || 0) * (tool.unitPrice || 0);
    if (tool.status === "En taller") {
      activeWorkshopValue += lineTotal;
      activeCount += tool.quantity || 0;
      if (tool.estimatedLifespanCandles > 0) {
        amortizationPerCandle += lineTotal / tool.estimatedLifespanCandles;
      }
    } else {
      pendingBudgetValue += lineTotal;
      pendingCount += tool.quantity || 0;
    }
  }

  return {
    activeWorkshopValue,
    pendingBudgetValue,
    amortizationPerCandle,
    activeCount,
    pendingCount,
  };
}

export function buildVesselQuoteLines(
  vessel: VesselItem | undefined,
  vesselQtyPerCandle: number,
  supplies: SupplyItem[]
): { lines: QuoteLineItem[]; vesselExtraCostPerCandle: number } {
  if (!vessel) return { lines: [], vesselExtraCostPerCandle: 0 };

  if (vessel.requiresManufacturing) {
    const vesselExtraCostPerCandle =
      (vessel.extraManufacturingCost || 0) * vesselQtyPerCandle;
    const lines: QuoteLineItem[] = vessel.manufacturingMaterials.map((vm, idx) => {
      const pricing = resolveLinePricing(vm, supplies);
      const qty = vm.quantityUsed * vesselQtyPerCandle;
      return {
        id: `ql-vm-${Date.now()}-${idx}`,
        sourceType: "vessel_material",
        supplyId: vm.supplyId,
        vesselId: vessel.id,
        name: `${vm.name} (${vessel.name})`,
        roleLabel: `Insumo Envase (${vessel.materialType})`,
        dimension: vm.dimension,
        isScalableBlend: false,
        packQuantity: pricing.packQuantity,
        packUnit: pricing.packUnit,
        packPrice: pricing.packPrice,
        quantityPerCandle: qty,
        baseQuantityPerCandle: qty,
        unitPerCandle: vm.unitUsed,
        densityGPerMl: pricing.densityGPerMl,
      };
    });
    return { lines, vesselExtraCostPerCandle };
  }

  return {
    vesselExtraCostPerCandle: 0,
    lines: [
      {
        id: `ql-ves-${Date.now()}`,
        sourceType: "vessel_ready",
        vesselId: vessel.id,
        name: `${vessel.name} (${vessel.materialType})`,
        roleLabel: `Envase (${vessel.materialType})`,
        dimension: "count",
        isScalableBlend: false,
        packQuantity: vessel.purchasePackQuantity,
        packUnit: vessel.purchasePackUnit,
        packPrice: vessel.purchasePackPrice,
        quantityPerCandle: vesselQtyPerCandle,
        baseQuantityPerCandle: vesselQtyPerCandle,
        unitPerCandle: "und",
      },
    ],
  };
}

export function buildQuoteFromPreset(params: {
  preset: CandleFormulaPreset;
  vessels: VesselItem[];
  supplies: SupplyItem[];
  tools: WorkshopTool[];
  existingQuotes?: Pick<BatchQuote, "code">[];
  overrideVesselId?: string;
  blendScaleFactor?: number;
  batchSize?: number;
  clientName?: string;
}): BatchQuote {
  const {
    preset,
    vessels,
    supplies,
    tools,
    existingQuotes = [],
    overrideVesselId,
    blendScaleFactor = 1,
    batchSize = 50,
    clientName = "",
  } = params;

  const safeScale = blendScaleFactor > 0 ? blendScaleFactor : 1;
  const roleLabels: Record<FormulaLineRole, string> = {
    cera: "Cera",
    fragancia: "Fragancia",
    pabilo: "Pabilo / Accesorio",
    aditivo: "Aditivo / Color",
    empaque: "Empaque",
    otro: "Otro",
  };

  const lines: QuoteLineItem[] = preset.ingredients.map((ing, idx) => {
    const pricing = resolveLinePricing(ing, supplies);
    const scalable = isBlendRole(ing.role);
    const scaledQty = scalable
      ? Number((ing.quantityPerCandle * safeScale).toFixed(3))
      : ing.quantityPerCandle;
    return {
      id: `ql-ing-${Date.now()}-${idx}`,
      sourceType: "formula_ingredient",
      supplyId: ing.supplyId,
      name: ing.name,
      roleLabel: roleLabels[ing.role] ?? "Ingrediente",
      dimension: ing.dimension,
      isScalableBlend: scalable,
      packQuantity: pricing.packQuantity,
      packUnit: pricing.packUnit,
      packPrice: pricing.packPrice,
      quantityPerCandle: scaledQty,
      baseQuantityPerCandle: ing.quantityPerCandle,
      unitPerCandle: ing.unitPerCandle,
      densityGPerMl: pricing.densityGPerMl,
    };
  });

  const targetVesselId = overrideVesselId ?? preset.vesselId;
  const vessel = vessels.find((v) => v.id === targetVesselId);
  const vesselQtyPerCandle = preset.vesselQuantityPerCandle || 1;
  const vesselPart = buildVesselQuoteLines(vessel, vesselQtyPerCandle, supplies);
  lines.push(...vesselPart.lines);

  const toolsSummary = calculateToolsSummary(tools);
  const today = new Date().toISOString().slice(0, 10);

  return {
    id: `qt-${Date.now()}`,
    code: nextQuoteCode(existingQuotes),
    title: `Lote ${batchSize} und — ${preset.name}${vessel ? ` (${vessel.materialType})` : ""}`,
    clientName,
    presetId: preset.id,
    presetName: preset.name,
    selectedVesselId: targetVesselId,
    blendScaleFactor: safeScale,
    batchSize,
    lines,
    vesselExtraCostPerCandle: vesselPart.vesselExtraCostPerCandle,
    wastePercent: 3,
    laborTotalCost: Math.round(batchSize * 2500),
    includeToolAmortization: true,
    toolCostPerCandle: Math.round(toolsSummary.amortizationPerCandle || 250),
    marginPercent: 50,
    pricingMethod: "margin",
    status: "Borrador",
    notes: `Cotización generada a partir del preajuste "${preset.name}".`,
    createdAt: today,
  };
}

export function applyQuoteVesselOrScaleChange(params: {
  quote: BatchQuote;
  preset: CandleFormulaPreset | undefined;
  vessels: VesselItem[];
  supplies: SupplyItem[];
  newVesselId: string;
  newBlendScale: number;
}): BatchQuote {
  const { quote, preset, vessels, supplies, newVesselId, newBlendScale } = params;
  const safeScale = newBlendScale > 0 ? newBlendScale : 1;
  const prevScale =
    quote.blendScaleFactor && quote.blendScaleFactor > 0 ? quote.blendScaleFactor : 1;

  const nonVesselLines = quote.lines
    .filter((l) => l.sourceType !== "vessel_ready" && l.sourceType !== "vessel_material")
    .map((l) => {
      const scalable =
        l.isScalableBlend !== undefined
          ? l.isScalableBlend
          : l.dimension !== "count" && l.sourceType === "formula_ingredient";
      if (!scalable) return l;
      const baseQty =
        l.baseQuantityPerCandle !== undefined
          ? l.baseQuantityPerCandle
          : l.quantityPerCandle / prevScale;
      return {
        ...l,
        baseQuantityPerCandle: baseQty,
        quantityPerCandle: Number((baseQty * safeScale).toFixed(3)),
      };
    });

  const vessel = vessels.find((v) => v.id === newVesselId);
  const vesselQtyPerCandle = preset?.vesselQuantityPerCandle || 1;
  const vesselPart = buildVesselQuoteLines(vessel, vesselQtyPerCandle, supplies);

  return {
    ...quote,
    selectedVesselId: newVesselId,
    blendScaleFactor: safeScale,
    vesselExtraCostPerCandle: vesselPart.vesselExtraCostPerCandle,
    lines: [...nonVesselLines, ...vesselPart.lines],
  };
}

export interface QuoteLineComputed {
  line: QuoteLineItem;
  costPerCandleBase: number;
  totalRequiredInDoseUnit: number;
  totalRequiredInPackUnit: number;
  proportionalBatchCost: number;
  packsToBuy: number;
  totalPurchasedInPackUnit: number;
  leftoverInPackUnit: number;
  fullPacksPurchaseCost: number;
  availableStockInPackUnit: number | null;
  shortfallInPackUnit: number;
}

export interface QuoteMetrics {
  computedLines: QuoteLineComputed[];
  rawMaterialsBatchCost: number;
  fullPacksTotalPurchaseBudget: number;
  vesselExtraBatchCost: number;
  laborTotalCost: number;
  toolAmortizationBatchCost: number;
  totalBatchProductionCost: number;
  unitProductionCost: number;
  suggestedUnitPrice: number;
  totalQuotedPrice: number;
  netBatchProfit: number;
  unitProfit: number;
  effectiveMarginPercent: number;
}

export function calculateQuoteMetrics(
  quote: BatchQuote,
  supplies: SupplyItem[]
): QuoteMetrics {
  const safeBatch = Math.max(1, quote.batchSize || 1);
  const wasteFactor = 1 + Math.max(0, quote.wastePercent || 0) / 100;

  let rawMaterialsBatchCost = 0;
  let fullPacksTotalPurchaseBudget = 0;

  const computedLines: QuoteLineComputed[] = quote.lines.map((line) => {
    const appliesWaste = UNIT_IS_CONTINUOUS(line.unitPerCandle, line.dimension);
    const multiplier = appliesWaste ? safeBatch * wasteFactor : safeBatch;

    const costPerCandleBase = calculateProportionalCost({
      packQuantity: line.packQuantity,
      packUnit: line.packUnit,
      packPrice: line.packPrice,
      usedQuantity: line.quantityPerCandle,
      usedUnit: line.unitPerCandle,
      densityGPerMl: line.densityGPerMl ?? 1,
    });

    const totalRequiredInDoseUnit = line.quantityPerCandle * multiplier;
    const totalRequiredInPackUnit = convertQuantity(
      totalRequiredInDoseUnit,
      line.unitPerCandle,
      line.packUnit,
      line.densityGPerMl ?? 1
    );

    const proportionalBatchCost =
      line.packQuantity > 0 ? (totalRequiredInPackUnit / line.packQuantity) * line.packPrice : 0;

    const packBuy = computePackPurchase({
      requiredInPackUnit: totalRequiredInPackUnit,
      packQuantity: line.packQuantity,
      packPrice: line.packPrice,
    });

    let availableStockInPackUnit: number | null = null;
    let shortfallInPackUnit = 0;
    if (line.supplyId) {
      const inv = supplies.find((s) => s.id === line.supplyId);
      if (inv) {
        availableStockInPackUnit = convertQuantity(
          inv.stockQuantity,
          inv.stockUnit,
          line.packUnit,
          inv.densityGPerMl ?? line.densityGPerMl ?? 1
        );
        shortfallInPackUnit = Math.max(0, totalRequiredInPackUnit - availableStockInPackUnit);
      }
    }

    rawMaterialsBatchCost += proportionalBatchCost;
    fullPacksTotalPurchaseBudget += packBuy.purchaseTotalCost;

    return {
      line,
      costPerCandleBase,
      totalRequiredInDoseUnit,
      totalRequiredInPackUnit,
      proportionalBatchCost,
      packsToBuy: packBuy.packsToBuy,
      totalPurchasedInPackUnit: packBuy.totalPurchasedInPackUnit,
      leftoverInPackUnit: packBuy.leftoverInPackUnit,
      fullPacksPurchaseCost: packBuy.purchaseTotalCost,
      availableStockInPackUnit,
      shortfallInPackUnit,
    };
  });

  const vesselExtraBatchCost = (quote.vesselExtraCostPerCandle || 0) * safeBatch;
  const laborTotalCost = Math.max(0, quote.laborTotalCost || 0);
  const toolAmortizationBatchCost = quote.includeToolAmortization
    ? Math.max(0, quote.toolCostPerCandle || 0) * safeBatch
    : 0;

  const totalBatchProductionCost =
    rawMaterialsBatchCost + vesselExtraBatchCost + laborTotalCost + toolAmortizationBatchCost;
  const unitProductionCost = totalBatchProductionCost / safeBatch;

  const marginPct = Math.max(0, quote.marginPercent || 0);
  const suggestedUnitPrice =
    quote.pricingMethod === "margin"
      ? unitProductionCost / (1 - Math.min(95, marginPct) / 100)
      : unitProductionCost * (1 + marginPct / 100);

  const totalQuotedPrice = suggestedUnitPrice * safeBatch;
  const netBatchProfit = totalQuotedPrice - totalBatchProductionCost;
  const unitProfit = suggestedUnitPrice - unitProductionCost;
  const effectiveMarginPercent =
    totalQuotedPrice > 0 ? (netBatchProfit / totalQuotedPrice) * 100 : 0;

  return {
    computedLines,
    rawMaterialsBatchCost,
    fullPacksTotalPurchaseBudget,
    vesselExtraBatchCost,
    laborTotalCost,
    toolAmortizationBatchCost,
    totalBatchProductionCost,
    unitProductionCost,
    suggestedUnitPrice,
    totalQuotedPrice,
    netBatchProfit,
    unitProfit,
    effectiveMarginPercent,
  };
}

function UNIT_IS_CONTINUOUS(_unit: UnitCode, dimension: MeasurementDimension): boolean {
  return dimension !== "count";
}

/** --- CÁLCULO CONSOLIDADO DE INVERSIÓN INICIAL --- */

export interface ConsolidatedInvestmentRequirement {
  key: string;
  kind: "supply" | "ready_vessel";
  supplyId?: string;
  vesselId?: string;
  name: string;
  categoryLabel: SupplyCategory | string;
  dimension: MeasurementDimension;
  densityGPerMl: number;
  baseUnit: UnitCode;
  packQuantity: number;
  packUnit: UnitCode;
  packPrice: number;
  grossRequiredInPackUnit: number;
  netRequiredInPackUnit: number;
  packsToBuy: number;
  totalPurchasedInPackUnit: number;
  leftoverInPackUnit: number;
  purchaseTotalCost: number;
  proportionalConsumedCost: number;
  leftoverInventoryValue: number;
  usedBySources: string[];
}

export interface VesselDemandSummary {
  vessel: VesselItem;
  fromCandlesUnits: number;
  extraUnits: number;
  totalUnits: number;
  manufacturingExtraTotalCost: number;
}

export interface InitialInvestmentMetrics {
  totalCandlesCount: number;
  totalVesselsCount: number;
  selectedToolsCount: number;
  vesselDemands: VesselDemandSummary[];
  supplyRequirements: ConsolidatedInvestmentRequirement[];
  readyVesselRequirements: ConsolidatedInvestmentRequirement[];
  suppliesPurchaseTotal: number;
  readyVesselsPurchaseTotal: number;
  manufacturedVesselsExtraCostTotal: number;
  toolsInvestmentTotal: number;
  extraStartupCost: number;
  totalInitialInvestment: number;
  proportionalProductionCost: number;
  leftoverStockValue: number;
  projectedBatchRevenue: number;
}

export function calculateInitialInvestment(params: {
  plan: InitialInvestmentPlan;
  formulas: CandleFormulaPreset[];
  vessels: VesselItem[];
  supplies: SupplyItem[];
  tools: WorkshopTool[];
}): InitialInvestmentMetrics {
  const { plan, formulas, vessels, supplies, tools } = params;
  const wasteFactor = 1 + Math.max(0, plan.wastePercent || 0) / 100;

  interface RawSupplyAcc {
    key: string;
    supplyId?: string;
    name: string;
    categoryLabel: string;
    dimension: MeasurementDimension;
    baseUnit: UnitCode;
    grossBase: number;
    defaultPackQuantity: number;
    defaultPackUnit: UnitCode;
    defaultPackPrice: number;
    densityGPerMl: number;
    stockQuantity: number;
    stockUnit: UnitCode;
    sources: Set<string>;
  }

  const supplyMap = new Map<string, RawSupplyAcc>();
  const vesselUnitsFromCandles = new Map<string, number>();

  const addSupplyNeed = (arg: {
    supplyId?: string;
    fallbackName: string;
    categoryLabel: string;
    dimension: MeasurementDimension;
    usedQty: number;
    usedUnit: UnitCode;
    packQuantity: number;
    packUnit: UnitCode;
    packPrice: number;
    densityGPerMl?: number;
    sourceLabel: string;
    applyWaste: boolean;
  }) => {
    if (arg.usedQty <= 0) return;
    const inv = arg.supplyId ? supplies.find((s) => s.id === arg.supplyId) : undefined;
    const cleanName = (arg.fallbackName || "insumo-libre").trim();
    const key = inv
      ? `supply:${inv.id}`
      : `custom:${cleanName.toLowerCase()}:${arg.packQuantity}:${arg.packUnit}:${arg.packPrice}`;
    const dim = inv ? inv.dimension : arg.dimension;
    const baseUnit: UnitCode = dim === "weight" ? "g" : dim === "volume" ? "ml" : "und";
    const density = inv?.densityGPerMl ?? arg.densityGPerMl ?? 1;
    const qtyWithWaste =
      arg.applyWaste && dim !== "count" ? arg.usedQty * wasteFactor : arg.usedQty;
    const inBase = convertQuantity(qtyWithWaste, arg.usedUnit, baseUnit, density);

    const existing = supplyMap.get(key);
    if (existing) {
      existing.grossBase += inBase;
      existing.sources.add(arg.sourceLabel);
    } else {
      supplyMap.set(key, {
        key,
        supplyId: inv?.id,
        name: inv?.name ?? cleanName,
        categoryLabel: inv?.category ?? arg.categoryLabel,
        dimension: dim,
        baseUnit,
        grossBase: inBase,
        defaultPackQuantity: inv?.packQuantity ?? arg.packQuantity,
        defaultPackUnit: inv?.packUnit ?? arg.packUnit,
        defaultPackPrice: inv?.packPrice ?? arg.packPrice,
        densityGPerMl: density,
        stockQuantity: inv?.stockQuantity ?? 0,
        stockUnit: inv?.stockUnit ?? baseUnit,
        sources: new Set([arg.sourceLabel]),
      });
    }
  };

  let totalCandlesCount = 0;

  for (const entry of plan.candleEntries) {
    const qty = Math.max(0, entry.quantity || 0);
    if (qty <= 0) continue;
    const preset = formulas.find((f) => f.id === entry.presetId);
    if (!preset) continue;

    totalCandlesCount += qty;
    const safeScale = entry.blendScale > 0 ? entry.blendScale : 1;
    const chosenVesselId = entry.vesselId || preset.vesselId;
    if (chosenVesselId) {
      const vUnits = qty * (preset.vesselQuantityPerCandle || 1);
      vesselUnitsFromCandles.set(
        chosenVesselId,
        (vesselUnitsFromCandles.get(chosenVesselId) ?? 0) + vUnits
      );
    }

    const roleCat: Record<FormulaLineRole, string> = {
      cera: "Ceras",
      fragancia: "Fragancias",
      pabilo: "Pabilos y Accesorios",
      aditivo: "Aditivos y Color",
      empaque: "Empaque y Etiquetas",
      otro: "Otros",
    };

    for (const ing of preset.ingredients) {
      const pricing = resolveLinePricing(ing, supplies);
      const perCandle = isBlendRole(ing.role)
        ? ing.quantityPerCandle * safeScale
        : ing.quantityPerCandle;
      addSupplyNeed({
        supplyId: ing.supplyId,
        fallbackName: ing.name,
        categoryLabel: roleCat[ing.role] ?? "Insumos",
        dimension: ing.dimension,
        usedQty: perCandle * qty,
        usedUnit: ing.unitPerCandle,
        packQuantity: pricing.packQuantity,
        packUnit: pricing.packUnit,
        packPrice: pricing.packPrice,
        densityGPerMl: pricing.densityGPerMl,
        sourceLabel: `${preset.name} (${qty}u)`,
        applyWaste: true,
      });
    }
  }

  const vesselDemands: VesselDemandSummary[] = [];
  const readyVesselRequirements: ConsolidatedInvestmentRequirement[] = [];
  let totalVesselsCount = 0;
  let manufacturedVesselsExtraCostTotal = 0;
  let readyVesselsPurchaseTotal = 0;
  let readyVesselsConsumedCost = 0;
  let readyVesselsLeftoverValue = 0;

  for (const vessel of vessels) {
    const fromCandles = vesselUnitsFromCandles.get(vessel.id) ?? 0;
    const extraObj = plan.extraVessels.find((e) => e.vesselId === vessel.id);
    const extraUnits = Math.max(0, extraObj?.extraQuantity ?? 0);
    const totalUnits = fromCandles + extraUnits;
    if (totalUnits <= 0) continue;

    totalVesselsCount += totalUnits;
    const mfgExtraCost = vessel.requiresManufacturing
      ? (vessel.extraManufacturingCost || 0) * totalUnits
      : 0;
    manufacturedVesselsExtraCostTotal += mfgExtraCost;

    vesselDemands.push({
      vessel,
      fromCandlesUnits: fromCandles,
      extraUnits,
      totalUnits,
      manufacturingExtraTotalCost: mfgExtraCost,
    });

    if (vessel.requiresManufacturing) {
      for (const vm of vessel.manufacturingMaterials) {
        const pricing = resolveLinePricing(vm, supplies);
        addSupplyNeed({
          supplyId: vm.supplyId,
          fallbackName: vm.name,
          categoryLabel: "Insumos de Envase",
          dimension: vm.dimension,
          usedQty: vm.quantityUsed * totalUnits,
          usedUnit: vm.unitUsed,
          packQuantity: pricing.packQuantity,
          packUnit: pricing.packUnit,
          packPrice: pricing.packPrice,
          densityGPerMl: pricing.densityGPerMl,
          sourceLabel: `${vessel.name} (${totalUnits} vasos)`,
          applyWaste: true,
        });
      }
    } else {
      const ovKey = `vessel:${vessel.id}`;
      const ov = plan.packOverrides[ovKey];
      const packQuantity = Math.max(
        0.0001,
        ov?.packQuantity ?? (vessel.purchasePackQuantity || 1)
      );
      const packUnit: UnitCode = ov?.packUnit ?? (vessel.purchasePackUnit || "und");
      const packPrice = Math.max(0, ov?.packPrice ?? (vessel.purchasePackPrice || 0));

      const grossInPackUnit = convertQuantity(totalUnits, "und", packUnit, 1);
      const stockInPackUnit = plan.deductExistingStock
        ? convertQuantity(vessel.stockUnits || 0, "und", packUnit, 1)
        : 0;
      const netInPackUnit = Math.max(0, grossInPackUnit - stockInPackUnit);
      const packBuy = computePackPurchase({
        requiredInPackUnit: netInPackUnit,
        packQuantity,
        packPrice,
      });
      const proportionalConsumedCost = (grossInPackUnit / packQuantity) * packPrice;
      const leftoverValue = (packBuy.leftoverInPackUnit / packQuantity) * packPrice;

      readyVesselsPurchaseTotal += packBuy.purchaseTotalCost;
      readyVesselsConsumedCost += proportionalConsumedCost;
      readyVesselsLeftoverValue += leftoverValue;

      readyVesselRequirements.push({
        key: ovKey,
        kind: "ready_vessel",
        vesselId: vessel.id,
        name: `${vessel.name} (${vessel.materialType})`,
        categoryLabel: `Envase ${vessel.materialType}`,
        dimension: "count",
        densityGPerMl: 1,
        baseUnit: "und",
        packQuantity,
        packUnit,
        packPrice,
        grossRequiredInPackUnit: grossInPackUnit,
        netRequiredInPackUnit: netInPackUnit,
        packsToBuy: packBuy.packsToBuy,
        totalPurchasedInPackUnit: packBuy.totalPurchasedInPackUnit,
        leftoverInPackUnit: packBuy.leftoverInPackUnit,
        purchaseTotalCost: packBuy.purchaseTotalCost,
        proportionalConsumedCost,
        leftoverInventoryValue: leftoverValue,
        usedBySources: [
          ...(fromCandles > 0 ? [`${fromCandles} en velas`] : []),
          ...(extraUnits > 0 ? [`+${extraUnits} extra`] : []),
        ],
      });
    }
  }

  let suppliesPurchaseTotal = 0;
  let suppliesConsumedCost = 0;
  let suppliesLeftoverValue = 0;

  const supplyRequirements: ConsolidatedInvestmentRequirement[] = Array.from(
    supplyMap.values()
  ).map((acc) => {
    const ov = plan.packOverrides[acc.key];
    const packQuantity = Math.max(0.0001, ov?.packQuantity ?? acc.defaultPackQuantity);
    const packUnit = ov?.packUnit ?? acc.defaultPackUnit;
    const packPrice = Math.max(0, ov?.packPrice ?? acc.defaultPackPrice);

    const grossInPackUnit = convertQuantity(
      acc.grossBase,
      acc.baseUnit,
      packUnit,
      acc.densityGPerMl
    );
    const stockInPackUnit = plan.deductExistingStock
      ? convertQuantity(acc.stockQuantity, acc.stockUnit, packUnit, acc.densityGPerMl)
      : 0;
    const netInPackUnit = Math.max(0, grossInPackUnit - stockInPackUnit);
    const packBuy = computePackPurchase({
      requiredInPackUnit: netInPackUnit,
      packQuantity,
      packPrice,
    });

    const proportionalConsumedCost = (grossInPackUnit / packQuantity) * packPrice;
    const leftoverValue = (packBuy.leftoverInPackUnit / packQuantity) * packPrice;

    suppliesPurchaseTotal += packBuy.purchaseTotalCost;
    suppliesConsumedCost += proportionalConsumedCost;
    suppliesLeftoverValue += leftoverValue;

    return {
      key: acc.key,
      kind: "supply",
      supplyId: acc.supplyId,
      name: acc.name,
      categoryLabel: acc.categoryLabel,
      dimension: acc.dimension,
      densityGPerMl: acc.densityGPerMl,
      baseUnit: acc.baseUnit,
      packQuantity,
      packUnit,
      packPrice,
      grossRequiredInPackUnit: grossInPackUnit,
      netRequiredInPackUnit: netInPackUnit,
      packsToBuy: packBuy.packsToBuy,
      totalPurchasedInPackUnit: packBuy.totalPurchasedInPackUnit,
      leftoverInPackUnit: packBuy.leftoverInPackUnit,
      purchaseTotalCost: packBuy.purchaseTotalCost,
      proportionalConsumedCost,
      leftoverInventoryValue: leftoverValue,
      usedBySources: Array.from(acc.sources),
    };
  });

  let toolsInvestmentTotal = 0;
  let selectedToolsCount = 0;
  for (const tool of tools) {
    const sel = plan.toolSelections.find((t) => t.toolId === tool.id);
    // Herramientas nuevas marcadas "Presupuestado" no se cobran por defecto hasta activarlas
    const included = sel ? sel.included : tool.status === "En taller";
    if (!included) continue;
    const qty = Math.max(0, sel ? sel.quantity : tool.quantity);
    const price = Math.max(0, sel ? sel.unitPrice : tool.unitPrice);
    if (qty > 0) {
      selectedToolsCount += qty;
      toolsInvestmentTotal += qty * price;
    }
  }

  const extraStartupCost = Math.max(0, plan.extraStartupCost || 0);
  const totalInitialInvestment =
    suppliesPurchaseTotal +
    readyVesselsPurchaseTotal +
    manufacturedVesselsExtraCostTotal +
    toolsInvestmentTotal +
    extraStartupCost;

  const proportionalProductionCost =
    suppliesConsumedCost + readyVesselsConsumedCost + manufacturedVesselsExtraCostTotal;
  const leftoverStockValue = suppliesLeftoverValue + readyVesselsLeftoverValue;

  const cappedMargin = Math.min(90, Math.max(0, plan.projectedMarginPercent || 50));
  const projectedBatchRevenue =
    totalCandlesCount > 0 ? proportionalProductionCost / (1 - cappedMargin / 100) : 0;

  return {
    totalCandlesCount,
    totalVesselsCount,
    selectedToolsCount,
    vesselDemands,
    supplyRequirements,
    readyVesselRequirements,
    suppliesPurchaseTotal,
    readyVesselsPurchaseTotal,
    manufacturedVesselsExtraCostTotal,
    toolsInvestmentTotal,
    extraStartupCost,
    totalInitialInvestment,
    proportionalProductionCost,
    leftoverStockValue,
    projectedBatchRevenue,
  };
}
