"use client";

import { useUi } from "@/context/ui-context";
import { Shell } from "./shell";
import { NewsSection } from "./sections/news";
import { NotesSection } from "./sections/notes";
import { OverviewSection } from "./sections/overview";
import { SettingsSection } from "./sections/settings";
import { StocksSection } from "./sections/stocks";

export function Dashboard() {
  const { section } = useUi();

  return (
    <Shell>
      {section === "overview" ? <OverviewSection /> : null}
      {section === "stocks" ? <StocksSection /> : null}
      {section === "notes" ? <NotesSection /> : null}
      {section === "news" ? <NewsSection /> : null}
      {section === "settings" ? <SettingsSection /> : null}
    </Shell>
  );
}
