"use client";

import { AppError } from "@/containers/app-error";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <AppError onRetry={reset} />;
}
