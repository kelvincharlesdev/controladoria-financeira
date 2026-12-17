"use client";

import "./globals.css";

import { AppError } from "@/containers/app-error";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="pt-BR">
      <body>
        <AppError onRetry={reset} />
      </body>
    </html>
  );
}
