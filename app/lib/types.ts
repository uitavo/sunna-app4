export type CurrencyCode = "COP" | "USD" | "MXN" | "EUR";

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

export interface SupplyItem {
  id: string;
  name: string;
  category: SupplyCategory;
  dimension: MeasurementDimension;
  /** Cantidad que trae la presentación comercial de compra (ej. 120 para 120 g, 512 para 512 g, 25 para 25 kg) */
  packQuantity: number;
  /** Unidad de la presentación comercial */
  packUnit: UnitCode;
  /** Precio de compra de esa presentación comercial */
  packPrice: number;
  /** Stock disponible actualmente (expresado en stockUnit) */
  stockQuantity: number;
  stockUnit: UnitCode;
  minStockQuantity: number;
  /** Densidad opcional g/ml para permitir comprar en ml/L y formular en g/oz sin fricción */
  densityGPerMl?: number;
  supplier?: string;
  notes?: string;
}

export interface VesselMaterialLine {
  id: string;
  /** Si viene del inventario, referencia su ID; si es libre/directo puede ir vacío */
  supplyId?: string;
  name: string;
  dimension: MeasurementDimension;
  /** Presentación de venta del insumo para el vaso */
  packQuantity: number;
  packUnit: UnitCode;
  packPrice: number;
  /** Cantidad requerida para fabricar 1 vaso */
  quantityUsed: number;
  unitUsed: UnitCode;
}

export interface VesselItem {
  id: string;
  name: string;
  /** Tipo de envase: Vidrio, Cemento, Yeso, Concreto, Cerámica, Metal, Madera o personalizado */
  materialType: string;
  /** Capacidad sugerida de llenado de cera en gramos */
  waxCapacityG: number;
  /** ¿Necesita insumos para fabricar el vaso? */
  requiresManufacturing: boolean;
  /** Si NO requiere fabricación (comprado listo): datos de presentación de compra */
  purchasePackQuantity: number;
  purchasePackUnit: UnitCode;
  purchasePackPrice: number;
  /** Si SÍ requiere fabricación: lista de insumos con precio y dosis por vaso */
  manufacturingMaterials: VesselMaterialLine[];
  /** Costo operativo/molde/sellado extra opcional por cada vaso fabricado */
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
  /** Presentación base de referencia (se sincroniza con inventario o se personaliza) */
  packQuantity: number;
  packUnit: UnitCode;
  packPrice: number;
  /** Cantidad usada por 1 vela en esta fórmula */
  quantityPerCandle: number;
  unitPerCandle: UnitCode;
  densityGPerMl?: number;
}

export interface CandleFormulaPreset {
  id: string;
  name: string;
  collection: string;
  description: string;
  /** Envase principal indexado a la formulación */
  vesselId: string;
  /** Variantes de envase habilitadas para esta vela (ej. Cemento, Vidrio, Yeso) */
  vesselVariantIds?: string[];
  vesselQuantityPerCandle: number;
  ingredients: FormulaIngredientLine[];
  cureDays: number;
  burnHours: number;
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
  /** En la cotización el usuario puede cambiar tamaño de presentación, unidad de venta y precio libremente */
  packQuantity: number;
  packUnit: UnitCode;
  packPrice: number;
  /** Consumo para 1 vela del lote */
  quantityPerCandle: number;
  /** Dosis base antes de aplicar escala de variante de tamaño */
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
  /** Variante de envase elegida para este presupuesto */
  selectedVesselId?: string;
  /** Factor de variable de tamaño/llenado de mezcla (1 = 100% receta original) */
  blendScaleFactor?: number;
  /** Cantidad de velas del lote (badge / batch) */
  batchSize: number;
  /** Líneas editables de ingredientes y envase (o insumos del envase) con precios/presentaciones propios */
  lines: QuoteLineItem[];
  /** Costo extra de fabricación por vaso (si el vaso es fabricado) */
  vesselExtraCostPerCandle: number;
  /** % de merma / desperdicio de mezcla */
  wastePercent: number;
  /** Mano de obra / energía / operación total para el lote */
  laborTotalCost: number;
  /** Amortización de herramientas aplicada por vela */
  includeToolAmortization: boolean;
  toolCostPerCandle: number;
  /** % de margen de ganancia deseado sobre el precio o markup */
  marginPercent: number;
  /** Si true calcula Precio = Costo / (1 - margen); si false calcula Precio = Costo * (1 + margen) */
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
  /** Vida útil estimada en unidades de velas para calcular desgaste referencial */
  estimatedLifespanCandles: number;
  brandOrSpec?: string;
  notes?: string;
}

/** --- MÓDULO DE INVERSIÓN INICIAL --- */

export interface InvestmentCandleEntry {
  id: string;
  presetId: string;
  /** Variante de envase elegida para esta línea de velas */
  vesselId: string;
  /** Cantidad de velas a producir de esta variante */
  quantity: number;
  /** Etiqueta de variable de vela (ej. "Estándar (1x)", "Mini (0.6x)") */
  variantLabel: string;
  /** Multiplicador sobre ceras/fragancias/aditivos (1 = receta estándar) */
  blendScale: number;
}

export interface InvestmentExtraVesselEntry {
  vesselId: string;
  /** Vasos adicionales de reserva/stock aparte de los usados por las velas */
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
  /** Clave "supply:<id>" o "vessel:<id>" para personalizar tamaño de presentación (ej. 6g, 120g, 512g) y su precio */
  packOverrides: Record<string, PackPresentationOverride>;
  wastePercent: number;
  /** Si false (default para inversión inicial desde cero), calcula todo sin restar stock actual */
  deductExistingStock: boolean;
  /** Otros gastos iniciales opcionales (registro marca, pruebas, envíos) */
  extraStartupCost: number;
  /** Margen comercial proyectado para estimar retorno del primer lote */
  projectedMarginPercent: number;
}
