"use client";

import { Toaster } from "sonner";
import { DataProvider } from "@/context/data-context";
import { UiProvider } from "@/context/ui-context";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <UiProvider>
      <DataProvider>
        {children}
        <Toaster
          richColors
          closeButton
          position="top-center"
          toastOptions={{
            classNames: {
              toast:
                "border border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100",
            },
          }}
        />
      </DataProvider>
    </UiProvider>
  );
}
