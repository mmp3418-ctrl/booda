"use client";

import { useEffect, useMemo, useState } from "react";
import { useData } from "@/context/data-context";
import { useUi } from "@/context/ui-context";
import { MARKET_CATALOG } from "@/lib/catalog";
import { formatDate, formatNumber } from "@/lib/format";
import { t } from "@/lib/i18n";
import type { StockNote } from "@/lib/types";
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

const emptyForm = {
  title: "",
  content: "",
  sentiment: "neutral",
  target_price: "",
};

export function NotesSection() {
  const { locale } = useUi();
  const { stocks, notes, createNote, updateNote, deleteNote } = useData();
  const [symbol, setSymbol] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<StockNote | null>(null);

  const symbolOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of MARKET_CATALOG) {
      map.set(c.symbol, `${c.symbol} — ${c.name}`);
    }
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

  async function handleSubmit() {
    if (!activeSymbol || !form.title.trim() || !form.content.trim()) return;
    const target = form.target_price.trim() === "" ? null : Number(form.target_price);

    if (editing) {
      const ok = await updateNote(editing.id, {
        title: form.title,
        content: form.content,
        sentiment: form.sentiment,
        target_price: Number.isFinite(target as number) ? target : null,
      });
      if (ok) {
        setEditing(null);
        setForm(emptyForm);
      }
      return;
    }

    const ok = await createNote({
      symbol: activeSymbol,
      title: form.title,
      content: form.content,
      sentiment: form.sentiment,
      target_price: Number.isFinite(target as number) ? target : null,
    });
    if (ok) setForm(emptyForm);
  }

  function startEdit(note: StockNote) {
    setEditing(note);
    setForm({
      title: note.title,
      content: note.content,
      sentiment: String(note.sentiment || "neutral"),
      target_price: note.target_price != null ? String(note.target_price) : "",
    });
  }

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

  return (
    <div>
      <SectionHeader
        title={t(locale, "notes")}
        description={t(locale, "selectToManageNotes")}
      />

      <div className="mb-4 max-w-md">
        <label className="mb-1 block text-xs font-medium text-slate-500">
          {t(locale, "selectStock")}
        </label>
        <Select
          value={activeSymbol}
          onChange={(e) => {
            setSymbol(e.target.value);
            setEditing(null);
            setForm(emptyForm);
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
            <h3 className="text-sm font-semibold">
              {editing ? t(locale, "edit") : t(locale, "addNote")} · {activeSymbol}
            </h3>
            <div className="mt-4 space-y-3">
              <Input
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder={t(locale, "noteTitle")}
              />
              <Textarea
                rows={6}
                value={form.content}
                onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                placeholder={t(locale, "noteContent")}
              />
              <Select
                value={form.sentiment}
                onChange={(e) => setForm((f) => ({ ...f, sentiment: e.target.value }))}
              >
                <option value="bullish">{t(locale, "bullish")}</option>
                <option value="neutral">{t(locale, "neutral")}</option>
                <option value="bearish">{t(locale, "bearish")}</option>
              </Select>
              <Input
                type="number"
                step="0.01"
                className="tabular-nums"
                value={form.target_price}
                onChange={(e) => setForm((f) => ({ ...f, target_price: e.target.value }))}
                placeholder={t(locale, "targetPrice")}
              />
              <div className="flex gap-2">
                <Button className="flex-1" onClick={() => void handleSubmit()}>
                  {t(locale, "save")}
                </Button>
                {editing ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setEditing(null);
                      setForm(emptyForm);
                    }}
                  >
                    {t(locale, "cancel")}
                  </Button>
                ) : null}
              </div>
            </div>
          </Card>

          <div className="space-y-3">
            {filteredNotes.length === 0 ? (
              <EmptyState title={t(locale, "noNotes")} />
            ) : (
              filteredNotes.map((note) => (
                <Card key={note.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-semibold">{note.title}</h4>
                        <Badge tone={sentimentTone(String(note.sentiment))}>
                          {sentimentLabel(String(note.sentiment))}
                        </Badge>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">
                        {note.content}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
                        {note.target_price != null ? (
                          <span className="tabular-nums">
                            {t(locale, "targetPrice")}:{" "}
                            {formatNumber(note.target_price, locale, {
                              minimumFractionDigits: 2,
                            })}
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
                          if (confirm(t(locale, "confirmDelete"))) {
                            void deleteNote(note.id);
                          }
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
