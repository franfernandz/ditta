import type { Metadata } from "next";
import { Fredoka } from "next/font/google";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

const fredoka = Fredoka({
  subsets: ["latin"],
  weight: "700",
  variable: "--font-fredoka",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Ditta — tiendas online para emprendedores",
    template: "%s · Ditta",
  },
  description:
    "Ditta es la plataforma para crear tu tienda online sin comisiones por venta, con Ditta para administrarla y checkout en Mercado Pago.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${GeistSans.variable} ${fredoka.variable}`}>
      <body className="min-h-screen bg-neutral-50 text-neutral-900">
        {children}
      </body>
    </html>
  );
}
