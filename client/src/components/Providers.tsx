"use client";

import { useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/ThemeProvider";
import { makeStore } from "@/store";

export function Providers({ children }: { children: ReactNode }) {
  const [store] = useState(() => makeStore());

  return (
    <Provider store={store}>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        {children}
        <Toaster richColors position="top-right" closeButton />
      </ThemeProvider>
    </Provider>
  );
}
