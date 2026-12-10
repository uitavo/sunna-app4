# Sunna Atelier — Plataforma de Presupuestos, Fórmulas, Envases e Inventario de Velas

Aplicación web construida sobre **Next.js 16 + React 19 + TypeScript + Tailwind CSS 4**, diseñada con una estética cálida editorial en tonos terracota quemado, ámbar, durazno suave y alabastro.

## Módulos incluidos

1. **Inicio / Dashboard Editorial**: Resumen financiero del taller, valorización de inventario y herramientas, alertas de stock bajo y lanzamiento de cotizaciones en 1 clic desde preajustes.
2. **Fórmulas de Velas (Preajustes)**: Creación y guardado de fórmulas reutilizables con cálculo automático de peso neto de mezcla, `% de carga aromática`, indexación de envase y costo unitario.
3. **Envases de Velas**: Gestión de tipos de envase (`Vidrio`, `Cemento`, `Yeso`, `Concreto`, `Cerámica`, `Metal`, o nuevos tipos personalizados) y validación de si **requiere insumos para crear el vaso** (cálculo exacto de receta del vaso) o si se compra terminado.
4. **Cotizador de Lotes (Batch / Badge)**: Selección de preajuste base, cantidad de velas del lote, edición libre de precios y unidades/presentaciones de venta dentro de la cotización (por peso, volumen o unidad), explosión de materiales, paquetes comerciales a comprar, margen/markup y ficha imprimible.
5. **Inventario de Insumos Multi-Unidad**: Conversión automática entre `mg`, `g`, `oz`, `lb`, `kg`, `arroba`, `ml`, `fl oz`, `L`, `gal`, `und`, `docena`, `ciento` y `millar`, más puente densidad `g/ml`.
6. **Herramientas y Equipos de Taller**: Tipificación y valorización de herramientas no consumibles (`Pistola de calor`, `Termómetros`, `Básculas`, `Crisol derretidor`, `Moldes`), diferenciando entre equipos `En taller` y `Presupuestado`, con cálculo de desgaste por vela.

## Ejecución local

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.
