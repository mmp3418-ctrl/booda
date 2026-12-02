"use client";

import { useEffect, useState } from "react";
import { useData } from "@/context/data-context";
import { useUi } from "@/context/ui-context";
import { formatNumber } from "@/lib/format";
import { t } from "@/lib/i18n";
import { Badge, Button, Card, Input, SectionHeader } from "../ui";

export function SettingsSection() {
  const { locale } = useUi();
  const { settings, updateSettings } = useData();
  const [platformName, setPlatformName] = useState(settings.platform_name);
  const [rate, setRate] = useState(String(settings.usd_to_lyd));
  const [newsEnabled, setNewsEnabled] = useState(settings.news_enabled);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setPlatformName(settings.platform_name);
    setRate(String(settings.usd_to_lyd));
    setNewsEnabled(settings.news_enabled);
  }, [settings]);

  const parsedRate = Number(rate);
  const previewLyd = Number.isFinite(parsedRate) ? 100 * parsedRate : null;

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    const ok = await updateSettings({
      platform_name: platformName.trim() || settings.platform_name,
      site_name: platformName.trim() || settings.platform_name,
      usd_to_lyd: Number.isFinite(parsedRate) && parsedRate > 0 ? parsedRate : 7.5,
      news_enabled: newsEnabled,
    });
    setSaving(false);
    if (ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  }

  return (
    <div>
      <SectionHeader title={t(locale, "settings")} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                {t(locale, "platformName")}
              </label>
              <Input
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                placeholder={t(locale, "platformName")}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">
                {t(locale, "exchangeRate")}
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                className="tabular-nums"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-slate-500">
                {t(locale, "newsMaster")}
              </label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={newsEnabled ? "primary" : "secondary"}
                  onClick={() => setNewsEnabled(true)}
                >
                  {t(locale, "enabled")}
                </Button>
                <Button
                  type="button"
                  variant={!newsEnabled ? "orange" : "secondary"}
                  onClick={() => setNewsEnabled(false)}
                >
                  {t(locale, "disabled")}
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Button onClick={() => void handleSave()} disabled={saving}>
                {t(locale, "saveSettings")}
              </Button>
              {saved ? <Badge tone="green">{t(locale, "settingsSaved")}</Badge> : null}
            </div>
          </div>
        </Card>

        <Card className="bg-gradient-to-br from-teal-500/10 via-transparent to-orange-500/10">
          <h3 className="text-sm font-semibold">{t(locale, "livePreview")}</h3>
          <p className="mt-6 text-sm text-slate-500">{t(locale, "preview100")}</p>
          <p className="mt-2 text-4xl font-semibold tracking-tight tabular-nums text-teal-700 dark:text-teal-300">
            {formatNumber(previewLyd, locale, { minimumFractionDigits: 2 })}{" "}
            <span className="text-lg font-medium text-slate-500">LYD</span>
          </p>
          <p className="mt-4 text-sm text-slate-500">
            1 USD {t(locale, "convertsTo")}{" "}
            <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-100">
              {formatNumber(Number.isFinite(parsedRate) ? parsedRate : null, locale, {
                minimumFractionDigits: 2,
              })}{" "}
              LYD
            </span>
          </p>
          <div className="mt-6 rounded-xl border border-slate-200/70 bg-white/60 p-4 dark:border-slate-700 dark:bg-slate-950/40">
            <p className="text-xs text-slate-500">{t(locale, "platformName")}</p>
            <p className="mt-1 text-lg font-semibold">{platformName || "—"}</p>
            <div className="mt-3">
              <Badge tone={newsEnabled ? "green" : "orange"}>
                {t(locale, "newsStatus")}:{" "}
                {newsEnabled ? t(locale, "enabled") : t(locale, "disabled")}
              </Badge>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
