"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useData } from "@/context/data-context";
import { useUi } from "@/context/ui-context";
import { formatNumber } from "@/lib/format";
import { t } from "@/lib/i18n";
import {
  parseRate,
  settingsFormSchema,
  type SettingsFormValues,
} from "@/lib/validators";
import { Badge, Button, Card, Input, SectionHeader } from "../ui";

export function SettingsSection() {
  const { locale } = useUi();
  const { settings, updateSettings } = useData();

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: {
      platform_name: settings.platform_name,
      usd_to_lyd: String(settings.usd_to_lyd ?? ""),
      news_enabled: settings.news_enabled,
    },
  });

  useEffect(() => {
    form.reset({
      platform_name: settings.platform_name,
      usd_to_lyd: String(settings.usd_to_lyd ?? ""),
      news_enabled: settings.news_enabled,
    });
  }, [settings, form]);

  const watched = form.watch();
  const rate = Number(watched.usd_to_lyd);
  const rateOk = Number.isFinite(rate) && rate > 0;
  const previewLyd = rateOk ? 100 * rate : null;

  async function onSubmit(values: SettingsFormValues) {
    await updateSettings({
      id: 1,
      platform_name: values.platform_name,
      usd_to_lyd: parseRate(values.usd_to_lyd),
      news_enabled: values.news_enabled,
    });
  }

  return (
    <div className="min-w-0">
      <SectionHeader title={t(locale, "settings")} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <form className="space-y-4" onSubmit={form.handleSubmit((v) => void onSubmit(v))}>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                {t(locale, "platformName")}
              </label>
              <Input {...form.register("platform_name")} />
              {form.formState.errors.platform_name ? (
                <p className="mt-1 text-xs text-red-600 dark:text-red-300">
                  {form.formState.errors.platform_name.message}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                {t(locale, "exchangeRate")}
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                className="font-mono-nums"
                {...form.register("usd_to_lyd")}
              />
              {form.formState.errors.usd_to_lyd ? (
                <p className="mt-1 text-xs text-red-600 dark:text-red-300">
                  {form.formState.errors.usd_to_lyd.message}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-slate-500 dark:text-slate-400">
                {t(locale, "newsMaster")}
              </label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={watched.news_enabled ? "primary" : "secondary"}
                  onClick={() => form.setValue("news_enabled", true, { shouldDirty: true })}
                >
                  {t(locale, "enabled")}
                </Button>
                <Button
                  type="button"
                  variant={!watched.news_enabled ? "orange" : "secondary"}
                  onClick={() => form.setValue("news_enabled", false, { shouldDirty: true })}
                >
                  {t(locale, "disabled")}
                </Button>
              </div>
            </div>

            <Button type="submit" disabled={form.formState.isSubmitting}>
              {t(locale, "saveSettings")}
            </Button>
          </form>
        </Card>

        <Card className="bg-gradient-to-br from-teal-500/10 via-transparent to-orange-500/10">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t(locale, "livePreview")}
          </h3>
          <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">{t(locale, "preview100")}</p>
          <p className="mt-2 text-4xl font-semibold tracking-tight font-mono-nums text-teal-800 dark:text-teal-200">
            {formatNumber(previewLyd, locale, { minimumFractionDigits: 2 })}{" "}
            <span className="text-lg font-medium text-slate-500">LYD</span>
          </p>
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            1 USD {t(locale, "convertsTo")}{" "}
            <span className="font-semibold font-mono-nums text-slate-900 dark:text-slate-50">
              {formatNumber(rateOk ? rate : null, locale, { minimumFractionDigits: 2 })} LYD
            </span>
          </p>
          <div className="mt-6 rounded-xl border border-slate-200/70 bg-white/60 p-4 dark:border-slate-700 dark:bg-slate-950/40">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t(locale, "platformName")}</p>
            <p className="mt-1 truncate text-lg font-semibold text-slate-900 dark:text-white">
              {watched.platform_name || "—"}
            </p>
            <div className="mt-3">
              <Badge tone={watched.news_enabled ? "green" : "orange"}>
                {t(locale, "newsStatus")}:{" "}
                {watched.news_enabled ? t(locale, "enabled") : t(locale, "disabled")}
              </Badge>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
