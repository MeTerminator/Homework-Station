import type { ReactNode } from "react";
import { BrowserRouter } from "react-router-dom";
import { SessionProvider } from "./session-provider";
import { ThemeProvider } from "./theme-provider";
import { basePath } from "@/lib/runtime-config";
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <BrowserRouter basename={basePath}>
      <ThemeProvider>
        <SessionProvider>{children}</SessionProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
