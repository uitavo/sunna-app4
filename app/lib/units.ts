import {
  CurrencyCode,
  MeasurementDimension,
  SupplyItem,
  UnitCode,
  VesselItem,
  VesselMaterialLine,
} from "./types";

export interface UnitDefinition {
  code: UnitCode;
  label: string;
  shortLabel: string;
  dimension: MeasurementDimension;
  /** Factor hacia la unidad base de su dimensión (g, ml o und) */
  toBaseFactor: number;
}

export const UNIT_DEFINITIONS: Record<UnitCode, UnitDefinition> = {
  // Peso (base: gramo = 1)
  mg: { code: "mg", label: "Miligramos (mg)", shortLabel: "mg", dimension: "weight", toBaseFactor: 0.001 },
  g: { code: "g", label: "Gramos (g)", shortLabel: "g", dimension: "weight", toBaseFactor: 1 },
  oz: { code: "oz", label: "Onzas (oz)", shortLabel: "oz", dimension: "weight", toBaseFactor: 28.349523125 },
  lb: { code: "lb", label: "Libras (lb)", shortLabel: "lb", dimension: "weight", toBaseFactor: 453.59237 },
  kg: { code: "kg", label: "Kilogramos (kg)", shortLabel: "kg", dimension: "weight", toBaseFactor: 1000 },
  arroba: { code: "arroba", label: "Arroba (12.5 kg)", shortLabel: "arroba", dimension: "weight", toBaseFactor: 12500 },

  // Volumen (base: mililitro = 1)
  ml: { code: "ml", label: "Mililitros (ml)", shortLabel: "ml", dimension: "volume", toBaseFactor: 1 },
  fl_oz: { code: "fl_oz", label: "Onzas fluidas (fl oz)", shortLabel: "fl oz", dimension: "volume", toBaseFactor: 29.5735295625 },
  L: { code: "L", label: "Litros (L)", shortLabel: "L", dimension: "volume", toBaseFactor: 1000 },
  gal: { code: "gal", label: "Galón (3.785 L)", shortLabel: "gal", dimension: "volume", toBaseFactor: 3785.411784 },

  // Cantidad / Conteo (base: unidad = 1)
  und: { code: "und", label: "Unidad (und)", shortLabel: "und", dimension: "count", toBaseFactor: 1 },
  docena: { code: "docena", label: "Docena (12 und)", shortLabel: "doc", dimension: "count", toBaseFactor: 12 },
  ciento: { code: "ciento", label: "Ciento (100 und)", shortLabel: "ciento", dimension: "count", toBaseFactor: 100 },
  millar: { code: "millar", label: "Millar (1000 und)", shortLabel: "millar", dimension: "count", toBaseFactor: 1000 },
};

export const UNITS_BY_DIMENSION: Record<MeasurementDimension, UnitCode[]> = {
  weight: ["g", "kg", "lb", "oz", "arroba", "mg"],
  volume: ["ml", "L", "fl_oz", "gal"],
  count: ["und", "docena", "ciento", "millar"],
};

export const ALL_UNITS: UnitCode[] = [
  "g",
  "kg",
  "lb",
  "oz",
  "arroba",
  "mg",
  "ml",
  "L",
  "fl_oz",
  "gal",
  "und",
  "docena",
  "ciento",
  "millar",
];

export function getCompatibleUnits(dimension: MeasurementDimension): UnitCode[] {
  if (dimension === "weight") {
    // Permitimos también unidades de volumen (ej. fragancias compradas en ml/L y pesadas en g/oz)
    return [...UNITS_BY_DIMENSION.weight, ...UNITS_BY_DIMENSION.volume];
  }
  if (dimension === "volume") {
    return [...UNITS_BY_DIMENSION.volume, ...UNITS_BY_DIMENSION.weight];
  }
  return UNITS_BY_DIMENSION.count;
}

export function getDimensionLabel(dimension: MeasurementDimension): string {
  switch (dimension) {
    case "weight":
      return "Peso";
    case "volume":
      return "Volumen";
    case "count":
      return "Cantidad / Unidades";
  }
}

export function getBaseUnitForDimension(dimension: MeasurementDimension): UnitCode {
  switch (dimension) {
    case "weight":
      return "g";
    case "volume":
      return "ml";
    case "count":
      return "und";
  }
}

/**
 * Convierte una cantidad desde `fromUnit` hacia `toUnit`.
 * Soporta conversión exacta dentro de Peso, Volumen o Cantidad, y puente Peso <-> Volumen mediante densidad (default 1 g/ml).
 */
export function convertQuantity(
  quantity: number,
  fromUnit: UnitCode,
  toUnit: UnitCode,
  densityGPerMl = 1
): number {
  if (!Number.isFinite(quantity) || quantity <= 0) return 0;
  if (fromUnit === toUnit) return quantity;

  const fromDef = UNIT_DEFINITIONS[fromUnit];
  const toDef = UNIT_DEFINITIONS[toUnit];
  if (!fromDef || !toDef) return quantity;

  const safeDensity = densityGPerMl > 0 ? densityGPerMl : 1;

  if (fromDef.dimension === toDef.dimension) {
    const inBase = quantity * fromDef.toBaseFactor;
    return inBase / toDef.toBaseFactor;
  }

  // Conversión Peso <-> Volumen (útil para aceites aromáticos, aditivos líquidos o selladores)
  if (fromDef.dimension === "volume" && toDef.dimension === "weight") {
    const ml = quantity * fromDef.toBaseFactor;
    const grams = ml * safeDensity;
    return grams / toDef.toBaseFactor;
  }
  if (fromDef.dimension === "weight" && toDef.dimension === "volume") {
    const grams = quantity * fromDef.toBaseFactor;
    const ml = grams / safeDensity;
    return ml / toDef.toBaseFactor;
  }

  // Si alguien cambia entre conteo y peso/volumen, tratamos 1:1 en unidades base como respaldo seguro
  const rawBase = quantity * fromDef.toBaseFactor;
  return rawBase / toDef.toBaseFactor;
}

/**
 * Calcula el costo proporcional exacto de usar `usedQuantity` (`usedUnit`)
 * cuando la presentación comercial trae `packQuantity` (`packUnit`) a un precio `packPrice`.
 */
export function calculateProportionalCost(params: {
  packQuantity: number;
  packUnit: UnitCode;
  packPrice: number;
  usedQuantity: number;
  usedUnit: UnitCode;
  densityGPerMl?: number;
}): number {
  const { packQuantity, packUnit, packPrice, usedQuantity, usedUnit, densityGPerMl = 1 } = params;
  if (packQuantity <= 0 || packPrice <= 0 || usedQuantity <= 0) return 0;

  const usedInPackUnits = convertQuantity(usedQuantity, usedUnit, packUnit, densityGPerMl);
  return (usedInPackUnits / packQuantity) * packPrice;
}

/**
 * Devuelve el costo por 1 unidad base (1 g, 1 ml o 1 und) de una presentación.
 */
export function calculateNormalizedUnitCost(
  packQuantity: number,
  packUnit: UnitCode,
  packPrice: number,
  targetBaseUnit?: UnitCode,
  densityGPerMl = 1
): { cost: number; unit: UnitCode } {
  const def = UNIT_DEFINITIONS[packUnit];
  const baseUnit = targetBaseUnit ?? getBaseUnitForDimension(def.dimension);
  const cost = calculateProportionalCost({
    packQuantity,
    packUnit,
    packPrice,
    usedQuantity: 1,
    usedUnit: baseUnit,
    densityGPerMl,
  });
  return { cost, unit: baseUnit };
}

/**
 * Resuelve los valores efectivos de presentación/precio de una línea de insumo del vaso
 * (priorizando la sincronización con el inventario si tiene supplyId, o sus valores propios).
 */
export function resolveVesselMaterialPricing(
  line: VesselMaterialLine,
  supplies: SupplyItem[]
): { packQuantity: number; packUnit: UnitCode; packPrice: number; densityGPerMl: number } {
  if (line.supplyId) {
    const found = supplies.find((s) => s.id === line.supplyId);
    if (found) {
      return {
        packQuantity: found.packQuantity,
        packUnit: found.packUnit,
        packPrice: found.packPrice,
        densityGPerMl: found.densityGPerMl ?? 1,
      };
    }
  }
  return {
    packQuantity: line.packQuantity,
    packUnit: line.packUnit,
    packPrice: line.packPrice,
    densityGPerMl: 1,
  };
}

/**
 * Calcula el costo unitario total de 1 envase (comprado listo o fabricado con insumos).
 */
export function calculateVesselUnitCost(vessel: VesselItem, supplies: SupplyItem[]): number {
  if (!vessel.requiresManufacturing) {
    return calculateProportionalCost({
      packQuantity: vessel.purchasePackQuantity,
      packUnit: vessel.purchasePackUnit,
      packPrice: vessel.purchasePackPrice,
      usedQuantity: 1,
      usedUnit: "und",
    });
  }

  const materialsCost = vessel.manufacturingMaterials.reduce((acc, line) => {
    const pricing = resolveVesselMaterialPricing(line, supplies);
    const lineCost = calculateProportionalCost({
      packQuantity: pricing.packQuantity,
      packUnit: pricing.packUnit,
      packPrice: pricing.packPrice,
      usedQuantity: line.quantityUsed,
      usedUnit: line.unitUsed,
      densityGPerMl: pricing.densityGPerMl,
    });
    return acc + lineCost;
  }, 0);

  return materialsCost + (vessel.extraManufacturingCost || 0);
}

const CURRENCY_CONFIG: Record<
  CurrencyCode,
  { locale: string; currency: string; maxFraction: number; minFraction: number }
> = {
  COP: { locale: "es-CO", currency: "COP", maxFraction: 0, minFraction: 0 },
  MXN: { locale: "es-MX", currency: "MXN", maxFraction: 2, minFraction: 2 },
  USD: { locale: "en-US", currency: "USD", maxFraction: 2, minFraction: 2 },
  EUR: { locale: "es-ES", currency: "EUR", maxFraction: 2, minFraction: 2 },
};

export function formatMoney(amount: number, currency: CurrencyCode, precise = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const cfg = CURRENCY_CONFIG[currency];
  const maxFraction = precise ? (currency === "COP" ? 2 : 4) : cfg.maxFraction;
  const minFraction = precise ? (currency === "COP" ? 1 : 2) : cfg.minFraction;

  return new Intl.NumberFormat(cfg.locale, {
    style: "currency",
    currency: cfg.currency,
    maximumFractionDigits: maxFraction,
    minimumFractionDigits: minFraction,
  }).format(safe);
}

export function formatNumber(value: number, maxDecimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("es-CO", {
    maximumFractionDigits: maxDecimals,
    minimumFractionDigits: 0,
  }).format(safe);
}
