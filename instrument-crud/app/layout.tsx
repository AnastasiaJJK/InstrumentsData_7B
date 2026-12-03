import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Instrumenta | Inventario de instrumentos",
  description: "Administrá instrumentos, números de serie y responsables en un solo lugar.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
