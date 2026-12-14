import test from "node:test";
import assert from "node:assert/strict";
import {
  convertFromBaseCop,
  convertQuantity,
  isValidUnit,
  setActiveCurrencyRates,
} from "../app/lib/units.ts";
import {
  applyQuoteVesselOrScaleChange,
  buildQuoteFromPreset,
  calculateFormulaMetrics,
  calculateInitialInvestment,
  calculateQuoteMetrics,
  computePackPurchase,
  nextQuoteCode,
} from "../app/lib/calculations.ts";
import {
  INITIAL_FORMULAS,
  INITIAL_INVESTMENT_PLAN,
  INITIAL_SUPPLIES,
  INITIAL_TOOLS,
  INITIAL_VESSELS,
} from "../app/lib/seedData.ts";

test("conversión de unidades de peso y puente volumen <-> peso con densidad", () => {
  assert.ok(Math.abs(convertQuantity(1, "lb", "g") - 453.59237) < 1e-5);
  assert.equal(convertQuantity(500, "ml", "g", 0.96), 480);
  assert.equal(isValidUnit("kg"), true);
  assert.equal(isValidUnit("unidad_invalida"), false);
});

test("redondeo exacto de presentaciones: 500 g en frascos de 6 g = 84 frascos y sobran 4 g", () => {
  const res = computePackPurchase({
    requiredInPackUnit: 500,
    packQuantity: 6,
    packPrice: 5000,
  });
  assert.equal(res.packsToBuy, 84);
  assert.equal(res.totalPurchasedInPackUnit, 504);
  assert.equal(res.leftoverInPackUnit, 4);
  assert.equal(res.purchaseTotalCost, 420000);
});

test("merma aplica solo a peso/volumen y margen 50% duplica el costo unitario", () => {
  const quote = buildQuoteFromPreset({
    preset: INITIAL_FORMULAS[1], // Vela Energy (envase vidrio comprado)
    vessels: INITIAL_VESSELS,
    supplies: INITIAL_SUPPLIES,
    tools: INITIAL_TOOLS,
    batchSize: 50,
  });
  quote.wastePercent = 10;
  quote.marginPercent = 50;
  quote.pricingMethod = "margin";

  const metrics = calculateQuoteMetrics(quote, INITIAL_SUPPLIES);
  const soyRow = metrics.computedLines.find((r) => r.line.supplyId === "sup-cera-soya")!;
  const wickRow = metrics.computedLines.find((r) => r.line.supplyId === "sup-mecha-madera")!;

  // 176 g * 50 * 1.10 = 9680 g con merma
  assert.ok(Math.abs(soyRow.totalRequiredInDoseUnit - 9680) < 1e-6);
  // 1 mecha * 50 = 50 unidades exactas sin merma
  assert.equal(wickRow.totalRequiredInDoseUnit, 50);
  // Margen 50% => PVP = Costo / 0.5 = 2 * Costo
  assert.ok(Math.abs(metrics.suggestedUnitPrice - metrics.unitProductionCost * 2) < 1e-6);
});

test("cambiar variante de envase conserva dosis editadas manualmente cuando baseQuantityPerCandle se actualiza", () => {
  const preset = INITIAL_FORMULAS[1];
  let quote = buildQuoteFromPreset({
    preset,
    vessels: INITIAL_VESSELS,
    supplies: INITIAL_SUPPLIES,
    tools: INITIAL_TOOLS,
    batchSize: 20,
  });

  // Usuario sube cera de soya manualmente a 210 g
  quote = {
    ...quote,
    lines: quote.lines.map((l) =>
      l.supplyId === "sup-cera-soya"
        ? { ...l, quantityPerCandle: 210, baseQuantityPerCandle: 210 }
        : l
    ),
  };

  const switched = applyQuoteVesselOrScaleChange({
    quote,
    preset,
    vessels: INITIAL_VESSELS,
    supplies: INITIAL_SUPPLIES,
    newVesselId: "ves-cemento-terracota",
    newBlendScale: 1,
  });

  const soyAfter = switched.lines.find((l) => l.supplyId === "sup-cera-soya")!;
  assert.equal(soyAfter.quantityPerCandle, 210);
});

test("inversión inicial excluye herramientas Presupuestado nuevas por defecto y no mezcla insumos libres distintos", () => {
  const extraPlannedTool = {
    id: "tool-futura-2m",
    name: "Llenadora Automática Futura",
    category: "Fundición y Vertido" as const,
    quantity: 1,
    unitPrice: 2000000,
    status: "Presupuestado" as const,
    estimatedLifespanCandles: 20000,
  };

  const baseInv = calculateInitialInvestment({
    plan: INITIAL_INVESTMENT_PLAN,
    formulas: INITIAL_FORMULAS,
    vessels: INITIAL_VESSELS,
    supplies: INITIAL_SUPPLIES,
    tools: INITIAL_TOOLS,
  });

  const withFutureTool = calculateInitialInvestment({
    plan: INITIAL_INVESTMENT_PLAN,
    formulas: INITIAL_FORMULAS,
    vessels: INITIAL_VESSELS,
    supplies: INITIAL_SUPPLIES,
    tools: [...INITIAL_TOOLS, extraPlannedTool],
  });

  assert.equal(withFutureTool.toolsInvestmentTotal, baseInv.toolsInvestmentTotal);
});

test("nextQuoteCode no repite consecutivos tras borrar cotizaciones y conversión de moneda divide por tasa", () => {
  const code = nextQuoteCode([{ code: "COT-2026-004" }, { code: "COT-2026-002" }], 2026);
  assert.equal(code, "COT-2026-005");

  setActiveCurrencyRates({ COP: 1, USD: 4000, MXN: 200, EUR: 4500 });
  assert.equal(convertFromBaseCop(400000, "USD"), 100);
});

test("presentaciones de esencias, envase microcemento (vaso+tapa) y calcomanía ($125/vela)", () => {
  const essences = INITIAL_SUPPLIES.filter((s) => s.category === "Fragancias");
  assert.equal(essences.length, 17);

  for (const ess of essences) {
    assert.ok(ess.presentations && ess.presentations.length > 0);
    if (ess.id === "sup-esencia-jengibre") {
      assert.deepEqual(
        ess.presentations.map((p) => [p.packQuantity, p.packPrice]),
        [
          [120, 52900],
          [250, 91900],
        ]
      );
    } else {
      assert.deepEqual(
        ess.presentations.map((p) => [p.packQuantity, p.packPrice]),
        [
          [60, 16000],
          [120, 25000],
          [250, 43000],
        ]
      );
    }
  }

  // Envase Microcemento (Vaso y Tapa): 231g cemento blanco, 231g marmolina, 81g agua
  const microVessel = INITIAL_VESSELS.find((v) => v.id === "ves-microcemento-tapa")!;
  assert.ok(microVessel);
  assert.equal(microVessel.requiresManufacturing, true);
  assert.deepEqual(
    microVessel.manufacturingMaterials.map((m) => [m.supplyId, m.quantityUsed, m.unitUsed]),
    [
      ["sup-cemento-blanco", 231, "g"],
      ["sup-marmolina", 231, "g"],
      ["sup-agua", 81, "g"],
    ]
  );

  // Calcomanía: paquete de 100 und = $12.500 => $125 exactos por vela en todas las fórmulas
  const stickerSupply = INITIAL_SUPPLIES.find((s) => s.id === "sup-calcomania")!;
  assert.ok(stickerSupply);
  assert.equal(stickerSupply.packPrice / stickerSupply.packQuantity, 125);

  for (const formula of INITIAL_FORMULAS) {
    const stickerIng = formula.ingredients.find((i) => i.supplyId === "sup-calcomania")!;
    assert.ok(stickerIng, `Falta calcomanía en ${formula.name}`);
    const metrics = calculateFormulaMetrics(formula, INITIAL_VESSELS, INITIAL_SUPPLIES);
    assert.equal(metrics.lineCosts[stickerIng.id], 125);
  }
});
