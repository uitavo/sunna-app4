export type CurrencyCode = "COP" | "USD" | "MXN" | "EUR";
export type CurrencyRates = Record<CurrencyCode, number>;

export type MeasurementDimension = "weight" | "volume" | "count";

export type UnitCode =
  | "mg"
  | "g"
  | "oz"
  | "lb"
  | "kg"
  | "arroba"
  | "ml"
  | "fl_oz"
  | "L"
  | "gal"
  | "und"
  | "docena"
  | "ciento"
  | "millar";

export type SupplyCategory =
  | "Ceras"
  | "Fragancias"
  | "Pabilos y Accesorios"
  | "Aditivos y Color"
  | "Insumos de Envase"
  | "Empaque y Etiquetas";

export interface SupplyPresentation {
  packQuantity: number;
  packUnit: UnitCode;
  packPrice: number;
}

export interface SupplyItem {
  id: string;
  name: string;
  category: SupplyCategory;
  dimension: MeasurementDimension;
  packQuantity: number;
  packUnit: UnitCode;
  packPrice: number;
  /** Formatos comerciales disponibles del proveedor (ej. 60g, 120g, 250g con sus precios) */
  presentations?: SupplyPresentation[];
  stockQuantity: number;
  stockUnit: UnitCode;
  minStockQuantity: number;
  densityGPerMl?: number;
  supplier?: string;
  notes?: string;
}

export interface VesselMaterialLine {
  id: string;
  supplyId?: string;
  name: string;
  dimension: MeasurementDimension;
  packQuantity: number;
  packUnit: UnitCode;
  packPrice: number;
  quantityUsed: number;
  unitUsed: UnitCode;
}

export interface VesselItem {
  id: string;
  name: string;
  materialType: string;
  waxCapacityG: number;
  requiresManufacturing: boolean;
  purchasePackQuantity: number;
  purchasePackUnit: UnitCode;
  purchasePackPrice: number;
  manufacturingMaterials: VesselMaterialLine[];
  extraManufacturingCost: number;
  stockUnits: number;
  notes?: string;
}

export type FormulaLineRole = "cera" | "fragancia" | "pabilo" | "aditivo" | "empaque" | "otro";

export interface FormulaIngredientLine {
  id: string;
  supplyId?: string;
  name: string;
  role: FormulaLineRole;
  dimension: MeasurementDimension;
  packQuantity: number;
  packUnit: UnitCode;
  packPrice: number;
  quantityPerCandle: number;
  unitPerCandle: UnitCode;
  densityGPerMl?: number;
}

export interface CandleFormulaPreset {
  id: string;
  name: string;
  collection: string;
  description: string;
  vesselId: string;
  vesselVariantIds?: string[];
  vesselQuantityPerCandle: number;
  ingredients: FormulaIngredientLine[];
  cureDays: number;
  accentTone: "terracotta" | "peach" | "sage";
  updatedAt: string;
}

export interface QuoteLineItem {
  id: string;
  sourceType: "formula_ingredient" | "vessel_ready" | "vessel_material" | "custom_extra";
  supplyId?: string;
  vesselId?: string;
  name: string;
  roleLabel: string;
  dimension: MeasurementDimension;
  /** Define si esta línea escala con la variable de tamaño de mezcla (ceras, fragancias y aditivos) */
  isScalableBlend?: boolean;
  packQuantity: number;
  packUnit: UnitCode;
  packPrice: number;
  quantityPerCandle: number;
  baseQuantityPerCandle?: number;
  unitPerCandle: UnitCode;
  densityGPerMl?: number;
}

export type QuoteStatus = "Borrador" | "Enviada" | "Aprobada";

export interface BatchQuote {
  id: string;
  code: string;
  title: string;
  clientName: string;
  presetId: string;
  presetName: string;
  selectedVesselId?: string;
  blendScaleFactor?: number;
  batchSize: number;
  lines: QuoteLineItem[];
  vesselExtraCostPerCandle: number;
  wastePercent: number;
  laborTotalCost: number;
  includeToolAmortization: boolean;
  toolCostPerCandle: number;
  marginPercent: number;
  pricingMethod: "margin" | "markup";
  status: QuoteStatus;
  notes: string;
  createdAt: string;
}

export type ToolCategory =
  | "Control Térmico"
  | "Fundición y Vertido"
  | "Medición y Pesaje"
  | "Moldeo de Envases"
  | "Acabado y Seguridad";

export type ToolStatus = "En taller" | "Presupuestado";

export interface WorkshopTool {
  id: string;
  name: string;
  category: ToolCategory;
  quantity: number;
  unitPrice: number;
  status: ToolStatus;
  estimatedLifespanCandles: number;
  brandOrSpec?: string;
  notes?: string;
}

export interface InvestmentCandleEntry {
  id: string;
  presetId: string;
  vesselId: string;
  quantity: number;
  variantLabel: string;
  blendScale: number;
}

export interface InvestmentExtraVesselEntry {
  vesselId: string;
  extraQuantity: number;
}

export interface InvestmentToolSelection {
  toolId: string;
  included: boolean;
  quantity: number;
  unitPrice: number;
}

export interface PackPresentationOverride {
  packQuantity: number;
  packUnit: UnitCode;
  packPrice: number;
}

export interface InitialInvestmentPlan {
  projectName: string;
  candleEntries: InvestmentCandleEntry[];
  extraVessels: InvestmentExtraVesselEntry[];
  toolSelections: InvestmentToolSelection[];
  packOverrides: Record<string, PackPresentationOverride>;
  wastePercent: number;
  deductExistingStock: boolean;
  extraStartupCost: number;
  projectedMarginPercent: number;
}
