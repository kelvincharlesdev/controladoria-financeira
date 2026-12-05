import type { ReactNode } from "react";

import { AppDataProvider } from "@/state";

export function AppProvider({ children }: Readonly<{ children: ReactNode }>) {
  return <AppDataProvider>{children}</AppDataProvider>;
}
