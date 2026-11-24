import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Ditta — tiendas online para emprendedores",
    template: "%s · Ditta",
  },
  description:
    "Ditta es la plataforma para crear tu tienda online sin comisiones por venta, con asistente de administración y checkout en Mercado Pago.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={GeistSans.variable}>
      <body className="min-h-screen bg-neutral-50 text-neutral-900">
        {children}
      </body>
    </html>
  );
}
