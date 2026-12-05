import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AppProvider } from "@/containers/app-provider";

import "./globals.css";

export const metadata: Metadata = {
  title: "Controladoria Financeira 2026",
  description: "Dashboard financeiro gerencial da Kimika",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
