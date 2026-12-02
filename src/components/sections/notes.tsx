"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useData } from "@/context/data-context";
import { useUi } from "@/context/ui-context";
import { MARKET_CATALOG } from "@/lib/catalog";
import { formatDate, formatNumber } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { StockNote } from "@/lib/types";
import { noteFormSchema, parseOptionalPrice, type NoteFormValues } from "@/lib/validators";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  SectionHeader,
  Select,
  Textarea,
} from "../ui";

export function NotesSection() {
  const { locale } = useUi();
  const { stocks, notes, createNote, updateNote, deleteNote } = useData();
  const [symbol, setSymbol] = useState("");
  const [editing, setEditing] = useState<StockNote | null>(null);

  const form = useForm<NoteFormValues>({
    resolver: zodResolver(noteFormSchema),
    defaultValues: {
      title: "",
      content: "",
      sentiment: "neutral",
      target_price: "",
    },
  });

  const symbolOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of MARKET_CATALOG) map.set(c.symbol, `${c.symbol} — ${c.name}`);
    for (const s of stocks) {
      map.set(s.symbol.toUpperCase(), `${s.symbol.toUpperCase()} — ${s.name}`);
    }
    return Array.from(map.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.value.localeCompare(b.value));
  }, [stocks]);

  useEffect(() => {
    if (!symbol && symbolOptions[0]?.value) setSymbol(symbolOptions[0].value);
  }, [symbolOptions, symbol]);

  const activeSymbol = symbol || symbolOptions[0]?.value || "";

  const filteredNotes = useMemo(
    () => notes.filter((n) => n.symbol === activeSymbol),
    [notes, activeSymbol]
  );

  function sentimentTone(s: string): "green" | "red" | "slate" {
    const v = s.toLowerCase();
    if (v === "bullish") return "green";
    if (v === "bearish") return "red";
    return "slate";
  }

  function sentimentLabel(s: string) {
    const v = s.toLowerCase();
    if (v === "bullish") return t(locale, "bullish");
    if (v === "bearish") return t(locale, "bearish");
    return t(locale, "neutral");
  }

  async function onSubmit(values: NoteFormValues) {
    if (!activeSymbol) return;
    const target = parseOptionalPrice(values.target_price);
    if (editing) {
      const ok = await updateNote(editing.id, {
        title: values.title,
        content: values.content,
        sentiment: values.sentiment,
        target_price: target,
      });
      if (ok) {
        setEditing(null);
        form.reset({ title: "", content: "", sentiment: "neutral", target_price: "" });
      }
      return;
    }
    const ok = await createNote({
      symbol: activeSymbol,
      title: values.title,
      content: values.content,
      sentiment: values.sentiment,
      target_price: target,
    });
    if (ok) form.reset({ title: "", content: "", sentiment: "neutral", target_price: "" });
  }

  function startEdit(note: StockNote) {
    setEditing(note);
    form.reset({
      title: note.title,
      content: note.content,
      sentiment: (["bullish", "neutral", "bearish"].includes(String(note.sentiment))
        ? String(note.sentiment)
        : "neutral") as "bullish" | "neutral" | "bearish",
      target_price: note.target_price != null ? String(note.target_price) : "",
    });
  }

  return (
    <div className="min-w-0">
      <SectionHeader title={t(locale, "notes")} description={t(locale, "selectToManageNotes")} />

      <div className="mb-4 max-w-md">
        <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
          {t(locale, "selectStock")}
        </label>
        <Select
          value={activeSymbol}
          onChange={(e) => {
            setSymbol(e.target.value);
            setEditing(null);
            form.reset({ title: "", content: "", sentiment: "neutral", target_price: "" });
          }}
        >
          {symbolOptions.length === 0 ? (
            <option value="">{t(locale, "empty")}</option>
          ) : (
            symbolOptions.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))
          )}
        </Select>
      </div>

      {!activeSymbol ? (
        <EmptyState title={t(locale, "selectToManageNotes")} />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[360px_1fr]">
          <Card>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {editing ? t(locale, "edit") : t(locale, "addNote")} · {activeSymbol}
            </h3>
            <form className="mt-4 space-y-3" onSubmit={form.handleSubmit((v) => void onSubmit(v))}>
              <Input placeholder={t(locale, "noteTitle")} {...form.register("title")} />
              <Textarea rows={6} placeholder={t(locale, "noteContent")} {...form.register("content")} />
              <Select {...form.register("sentiment")}>
                <option value="bullish">{t(locale, "bullish")}</option>
                <option value="neutral">{t(locale, "neutral")}</option>
                <option value="bearish">{t(locale, "bearish")}</option>
              </Select>
              <Input
                type="number"
                step="0.01"
                className="font-mono-nums"
                placeholder={t(locale, "targetPrice")}
                {...form.register("target_price")}
              />
              <div className="flex gap-2">
                <Button className="flex-1" type="submit">
                  {t(locale, "save")}
                </Button>
                {editing ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setEditing(null);
                      form.reset({ title: "", content: "", sentiment: "neutral", target_price: "" });
                    }}
                  >
                    {t(locale, "cancel")}
                  </Button>
                ) : null}
              </div>
            </form>
          </Card>

          <div className="space-y-3">
            {filteredNotes.length === 0 ? (
              <EmptyState title={t(locale, "noNotes")} />
            ) : (
              filteredNotes.map((note) => (
                <Card key={note.id}>
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-semibold text-slate-900 dark:text-white">{note.title}</h4>
                        <Badge tone={sentimentTone(String(note.sentiment))}>
                          {sentimentLabel(String(note.sentiment))}
                        </Badge>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
                        {note.content}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
                        {note.target_price != null ? (
                          <span className="font-mono-nums">
                            {t(locale, "targetPrice")}:{" "}
                            {formatNumber(note.target_price, locale, { minimumFractionDigits: 2 })}
                          </span>
                        ) : null}
                        <span>{formatDate(note.created_at, locale)}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="secondary" onClick={() => startEdit(note)}>
                        {t(locale, "edit")}
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => {
                          if (confirm(t(locale, "confirmDelete"))) void deleteNote(note.id);
                        }}
                      >
                        {t(locale, "delete")}
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
