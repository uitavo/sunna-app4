import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sunna Atelier — Fórmulas, Envases, Inventario y Cotizador de Velas",
  description:
    "Plataforma de presupuestos, cotizaciones por lote, fórmulas reutilizables, costeo de envases artesanales, inventario multi-unidad y herramientas para empresas de velas.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FAF7F4] text-[#1F1612]">
        {children}
      </body>
    </html>
  );
}
