"use client";

import { useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/ThemeProvider";
import { I18nProvider } from "@/i18n/I18nProvider";
import { makeStore } from "@/store";
import { ThemePreference } from "@/types/enum";

export function Providers({ children }: { children: ReactNode }) {
  const [store] = useState(() => makeStore());

  return (
    <Provider store={store}>
      <ThemeProvider
        attribute="class"
        defaultTheme={ThemePreference.LIGHT}
        enableSystem
        disableTransitionOnChange
      >
        <I18nProvider>
          {children}
          <Toaster richColors position="bottom-right" closeButton />
        </I18nProvider>
      </ThemeProvider>
    </Provider>
  );
}
