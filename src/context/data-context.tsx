"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { useUi } from "@/context/ui-context";
import {
  adaptNewsState,
  adaptNote,
  adaptSettings,
  adaptStock,
  DEFAULT_SETTINGS,
} from "@/lib/adapters";
import { t, type TranslationKey } from "@/lib/i18n";
import { getSupabase, softError } from "@/lib/supabase";
import {
  bulkUpdateStockActive,
  deleteNoteRow,
  fetchPlatformSettingsRow,
  fetchTableRows,
  insertNoteRow,
  savePlatformSettings,
  updateNoteRow,
  updateStockActive,
  upsertNewsStateRow,
  upsertStockRow,
} from "@/lib/sync";
import type {
  ConnectionStatus,
  NewsItemState,
  PlatformSettings,
  Stock,
  StockNote,
} from "@/lib/types";
import { PLATFORM_SETTINGS_ID } from "@/lib/types";

type FeedbackTone = "success" | "error" | "info";

interface Feedback {
  tone: FeedbackTone;
  text: string;
}

interface DataContextValue {
  stocks: Stock[];
  notes: StockNote[];
  newsStates: NewsItemState[];
  settings: PlatformSettings;
  status: ConnectionStatus;
  loading: boolean;
  message: string | null;
  messageTone: FeedbackTone;
  softWarning: string | null;
  refreshAll: () => Promise<void>;
  upsertStock: (input: {
    symbol: string;
    name: string;
    sector: string;
    is_active?: boolean;
    sort_order?: number;
  }) => Promise<boolean>;
  setStockActive: (id: string | number, is_active: boolean) => Promise<boolean>;
  setStockEnabled: (input: {
    symbol: string;
    name: string;
    sector: string;
    is_active: boolean;
    sort_order?: number;
  }) => Promise<boolean>;
  bulkSetActive: (ids: Array<string | number>, is_active: boolean) => Promise<boolean>;
  bulkSetSymbolsActive: (
    items: Array<{ symbol: string; name: string; sector: string }>,
    is_active: boolean
  ) => Promise<boolean>;
  createNote: (input: {
    symbol: string;
    title: string;
    content: string;
    sentiment: string;
    target_price: number | null;
  }) => Promise<boolean>;
  updateNote: (
    id: string | number,
    input: {
      title: string;
      content: string;
      sentiment: string;
      target_price: number | null;
    }
  ) => Promise<boolean>;
  deleteNote: (id: string | number) => Promise<boolean>;
  upsertNewsState: (input: {
    news_id: string;
    headline: string;
    is_hidden: boolean;
  }) => Promise<boolean>;
  updateSettings: (patch: Partial<PlatformSettings>) => Promise<boolean>;
  clearMessage: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { locale } = useUi();
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [notes, setNotes] = useState<StockNote[]>([]);
  const [newsStates, setNewsStates] = useState<NewsItemState[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [softWarning, setSoftWarning] = useState<string | null>(null);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipRealtimeRefresh = useRef(0);
  const localeRef = useRef(locale);
  localeRef.current = locale;

  const showFeedback = useCallback((tone: FeedbackTone, keyOrText: TranslationKey | string) => {
    const known: TranslationKey[] = [
      "settingsSaved",
      "stockAdded",
      "stockUpdated",
      "stockEnabled",
      "stockHidden",
      "stocksEnabled",
      "stocksHidden",
      "noteSaved",
      "noteUpdated",
      "noteDeleted",
      "newsHidden",
      "newsShown",
      "newsUpdated",
    ];
    const text = known.includes(keyOrText as TranslationKey)
      ? t(localeRef.current, keyOrText as TranslationKey)
      : keyOrText;
    setFeedback({ tone, text });
    if (tone === "success") toast.success(text);
    else if (tone === "error") toast.error(text);
    else toast.message(text);
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    feedbackTimer.current = setTimeout(() => setFeedback(null), 2800);
  }, []);

  const clearMessage = useCallback(() => setFeedback(null), []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    const errors: string[] = [];

    try {
      const [stocksRes, notesRes, newsRes, settingsRes] = await Promise.all([
        fetchTableRows("stocks", { column: "sort_order", ascending: true }),
        fetchTableRows("stock_notes", { column: "created_at", ascending: false }),
        fetchTableRows("news_items_state"),
        fetchPlatformSettingsRow(),
      ]);

      const stocksOk = !stocksRes.error;
      const settingsOk = !settingsRes.error;

      // Empty arrays are valid success responses
      if (stocksRes.error) errors.push(stocksRes.error);
      else setStocks(stocksRes.data.map(adaptStock));

      if (notesRes.error) errors.push(notesRes.error);
      else setNotes(notesRes.data.map(adaptNote));

      if (newsRes.error) errors.push(newsRes.error);
      else setNewsStates(newsRes.data.map(adaptNewsState));

      if (settingsRes.error) errors.push(settingsRes.error);
      else setSettings(settingsRes.data ? adaptSettings(settingsRes.data) : DEFAULT_SETTINGS);

      // Connected as soon as platform_settings + stocks succeed
      if (stocksOk && settingsOk) {
        setStatus("connected");
      } else {
        setStatus("error");
      }

      setSoftWarning(errors.length ? errors[0] : null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : softError(err);
      setSoftWarning(message || softError("network"));
      setStatus("error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();

    const supabase = getSupabase();
    setStatus("connecting");

    const channel = supabase
      .channel("admin-dashboard-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "stocks" }, (payload) => {
        if (skipRealtimeRefresh.current > 0) {
          skipRealtimeRefresh.current -= 1;
          return;
        }
        if (payload.eventType === "DELETE" && payload.old) {
          const id = String((payload.old as Record<string, unknown>).id || "");
          if (id) setStocks((prev) => prev.filter((s) => String(s.id) !== id));
          return;
        }
        if (payload.new) {
          const adapted = adaptStock(payload.new as Record<string, unknown>);
          setStocks((prev) => {
            const idx = prev.findIndex(
              (s) => String(s.id) === String(adapted.id) || s.symbol === adapted.symbol
            );
            if (idx === -1) return [...prev, adapted];
            const copy = [...prev];
            copy[idx] = adapted;
            return copy;
          });
          return;
        }
        void refreshAll();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "stock_notes" }, (payload) => {
        if (skipRealtimeRefresh.current > 0) {
          skipRealtimeRefresh.current -= 1;
          return;
        }
        if (payload.eventType === "DELETE" && payload.old) {
          const id = String((payload.old as Record<string, unknown>).id || "");
          if (id) setNotes((prev) => prev.filter((n) => String(n.id) !== id));
          return;
        }
        if (payload.new) {
          const adapted = adaptNote(payload.new as Record<string, unknown>);
          setNotes((prev) => {
            const idx = prev.findIndex((n) => String(n.id) === String(adapted.id));
            if (idx === -1) return [adapted, ...prev];
            const copy = [...prev];
            copy[idx] = adapted;
            return copy;
          });
          return;
        }
        void refreshAll();
      })
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "news_items_state" },
        (payload) => {
          if (skipRealtimeRefresh.current > 0) {
            skipRealtimeRefresh.current -= 1;
            return;
          }
          if (payload.eventType === "DELETE" && payload.old) {
            const newsId = String((payload.old as Record<string, unknown>).news_id || "");
            if (newsId) setNewsStates((prev) => prev.filter((n) => n.news_id !== newsId));
            return;
          }
          if (payload.new) {
            const adapted = adaptNewsState(payload.new as Record<string, unknown>);
            setNewsStates((prev) => {
              const idx = prev.findIndex((n) => n.news_id === adapted.news_id);
              if (idx === -1) return [...prev, adapted];
              const copy = [...prev];
              copy[idx] = adapted;
              return copy;
            });
            return;
          }
          void refreshAll();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "platform_settings" },
        (payload) => {
          if (skipRealtimeRefresh.current > 0) {
            skipRealtimeRefresh.current -= 1;
            return;
          }
          if (payload.new) {
            setSettings(adaptSettings(payload.new as Record<string, unknown>));
            return;
          }
          void refreshAll();
        }
      )
      .subscribe((s) => {
        // Data queries own connected/error state; Realtime only upgrades or soft-reconnects
        if (s === "SUBSCRIBED") setStatus("connected");
        else if (s === "TIMED_OUT") setStatus((prev) => (prev === "connected" ? "connected" : "reconnecting"));
        else if (s === "CHANNEL_ERROR") setStatus((prev) => (prev === "connected" ? "connected" : "reconnecting"));
      });

    return () => {
      void supabase.removeChannel(channel);
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
    };
  }, [refreshAll]);

  const upsertStock = useCallback(
    async (input: {
      symbol: string;
      name: string;
      sector: string;
      is_active?: boolean;
      sort_order?: number;
    }) => {
      const symbol = input.symbol.trim().toUpperCase();
      const payload = {
        symbol,
        name: input.name.trim() || symbol,
        sector: input.sector.trim() || "General",
        is_active: input.is_active ?? true,
        sort_order: input.sort_order ?? stocks.length,
      };

      const existing = stocks.find((s) => s.symbol === symbol);
      setStocks((prev) => {
        const idx = prev.findIndex((s) => s.symbol === symbol);
        if (idx === -1) return [...prev, { id: `tmp-${symbol}`, ...payload }];
        const copy = [...prev];
        copy[idx] = { ...copy[idx], ...payload };
        return copy;
      });

      skipRealtimeRefresh.current += 1;
      const result = await upsertStockRow(payload);
      if (!result.ok) {
        showFeedback("error", result.error || softError(result));
        await refreshAll();
        return false;
      }
      if (result.data) {
        const adapted = adaptStock(result.data as Record<string, unknown>);
        setStocks((prev) => {
          const without = prev.filter((s) => s.symbol !== adapted.symbol);
          return [...without, adapted].sort((a, b) => a.sort_order - b.sort_order);
        });
      } else {
        const rows = await fetchTableRows("stocks", { column: "sort_order", ascending: true });
        if (!rows.error) setStocks(rows.data.map(adaptStock));
        else await refreshAll();
      }
      showFeedback("success", existing ? "stockUpdated" : "stockAdded");
      return true;
    },
    [stocks, refreshAll, showFeedback]
  );

  const setStockActive = useCallback(
    async (id: string | number, is_active: boolean) => {
      setStocks((prev) =>
        prev.map((s) => (String(s.id) === String(id) ? { ...s, is_active } : s))
      );
      skipRealtimeRefresh.current += 1;
      const result = await updateStockActive(id, is_active);
      if (!result.ok) {
        showFeedback("error", result.error || "Failed to update stock");
        await refreshAll();
        return false;
      }
      if (result.data) {
        const adapted = adaptStock(result.data as Record<string, unknown>);
        setStocks((prev) =>
          prev.map((s) => (String(s.id) === String(id) ? adapted : s))
        );
      }
      showFeedback("success", is_active ? "stockEnabled" : "stockHidden");
      return true;
    },
    [refreshAll, showFeedback]
  );

  const setStockEnabled = useCallback(
    async (input: {
      symbol: string;
      name: string;
      sector: string;
      is_active: boolean;
      sort_order?: number;
    }) => {
      const symbol = input.symbol.trim().toUpperCase();
      const payload = {
        symbol,
        name: input.name.trim() || symbol,
        sector: input.sector.trim() || "General",
        is_active: !!input.is_active,
        sort_order: input.sort_order ?? stocks.length,
      };

      // Optimistic local state
      setStocks((prev) => {
        const idx = prev.findIndex((s) => s.symbol === symbol);
        if (idx === -1) return [...prev, { id: symbol, ...payload }];
        const copy = [...prev];
        copy[idx] = { ...copy[idx], ...payload };
        return copy;
      });

      skipRealtimeRefresh.current += 1;
      const result = await upsertStockRow(payload);
      if (!result.ok) {
        showFeedback("error", result.error || softError(result));
        // Roll back optimistic UI to server truth
        await refreshAll();
        return false;
      }
      if (result.data) {
        const adapted = adaptStock(result.data as Record<string, unknown>);
        setStocks((prev) => {
          const without = prev.filter((s) => s.symbol !== adapted.symbol);
          return [...without, adapted].sort((a, b) => a.sort_order - b.sort_order);
        });
      } else {
        // Confirm persisted row from server
        const rows = await fetchTableRows("stocks", { column: "sort_order", ascending: true });
        if (!rows.error) setStocks(rows.data.map(adaptStock));
      }
      showFeedback("success", input.is_active ? "stockEnabled" : "stockHidden");
      return true;
    },
    [stocks.length, refreshAll, showFeedback]
  );

  const bulkSetActive = useCallback(
    async (ids: Array<string | number>, is_active: boolean) => {
      if (!ids.length) return true;
      const idSet = new Set(ids.map(String));
      setStocks((prev) =>
        prev.map((s) => (idSet.has(String(s.id)) ? { ...s, is_active } : s))
      );
      skipRealtimeRefresh.current += 1;
      const result = await bulkUpdateStockActive(ids, is_active);
      if (!result.ok) {
        showFeedback("error", result.error || "Bulk update failed");
        await refreshAll();
        return false;
      }
      showFeedback("success", is_active ? "stocksEnabled" : "stocksHidden");
      await refreshAll();
      return true;
    },
    [refreshAll, showFeedback]
  );

  const bulkSetSymbolsActive = useCallback(
    async (
      items: Array<{ symbol: string; name: string; sector: string }>,
      is_active: boolean
    ) => {
      if (!items.length) return true;
      let okCount = 0;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const symbol = item.symbol.trim().toUpperCase();
        const payload = {
          symbol,
          name: item.name.trim() || symbol,
          sector: item.sector.trim() || "General",
          is_active,
          sort_order: i,
        };
        setStocks((prev) => {
          const idx = prev.findIndex((s) => s.symbol === symbol);
          if (idx === -1) return [...prev, { id: `tmp-${symbol}`, ...payload }];
          const copy = [...prev];
          copy[idx] = { ...copy[idx], ...payload };
          return copy;
        });
        skipRealtimeRefresh.current += 1;
        const result = await upsertStockRow(payload);
        if (result.ok) okCount += 1;
      }
      if (okCount === 0) {
        showFeedback("error", "Bulk update failed");
        await refreshAll();
        return false;
      }
      showFeedback("success", is_active ? "stocksEnabled" : "stocksHidden");
      await refreshAll();
      return okCount === items.length;
    },
    [refreshAll, showFeedback]
  );

  const createNote = useCallback(
    async (input: {
      symbol: string;
      title: string;
      content: string;
      sentiment: string;
      target_price: number | null;
    }) => {
      const payload = {
        symbol: input.symbol.toUpperCase(),
        title: input.title.trim(),
        content: input.content.trim(),
        sentiment: input.sentiment || "neutral",
        target_price: input.target_price,
      };

      const tempId = `tmp-${Date.now()}`;
      setNotes((prev) => [{ id: tempId, ...payload }, ...prev]);

      skipRealtimeRefresh.current += 1;
      const result = await insertNoteRow(payload);
      if (!result.ok) {
        showFeedback("error", result.error || "Failed to create note");
        await refreshAll();
        return false;
      }
      if (result.data) {
        const adapted = adaptNote(result.data as Record<string, unknown>);
        setNotes((prev) => [adapted, ...prev.filter((n) => n.id !== tempId)]);
      } else {
        await refreshAll();
      }
      showFeedback("success", "noteSaved");
      return true;
    },
    [refreshAll, showFeedback]
  );

  const updateNote = useCallback(
    async (
      id: string | number,
      input: {
        title: string;
        content: string;
        sentiment: string;
        target_price: number | null;
      }
    ) => {
      const patch = {
        title: input.title.trim(),
        content: input.content.trim(),
        sentiment: input.sentiment || "neutral",
        target_price: input.target_price,
      };
      setNotes((prev) =>
        prev.map((n) => (String(n.id) === String(id) ? { ...n, ...patch } : n))
      );
      skipRealtimeRefresh.current += 1;
      const result = await updateNoteRow(id, patch);
      if (!result.ok) {
        showFeedback("error", result.error || "Failed to update note");
        await refreshAll();
        return false;
      }
      if (result.data) {
        const adapted = adaptNote(result.data as Record<string, unknown>);
        setNotes((prev) =>
          prev.map((n) => (String(n.id) === String(id) ? adapted : n))
        );
      }
      showFeedback("success", "noteUpdated");
      return true;
    },
    [refreshAll, showFeedback]
  );

  const deleteNote = useCallback(
    async (id: string | number) => {
      setNotes((prev) => prev.filter((n) => String(n.id) !== String(id)));
      skipRealtimeRefresh.current += 1;
      const result = await deleteNoteRow(id);
      if (!result.ok) {
        showFeedback("error", result.error || "Failed to delete note");
        await refreshAll();
        return false;
      }
      showFeedback("success", "noteDeleted");
      return true;
    },
    [refreshAll, showFeedback]
  );

  const upsertNewsState = useCallback(
    async (input: { news_id: string; headline: string; is_hidden: boolean }) => {
      const next = {
        news_id: input.news_id,
        headline: input.headline,
        is_hidden: input.is_hidden,
        updated_at: new Date().toISOString(),
      };

      setNewsStates((prev) => {
        const idx = prev.findIndex((n) => n.news_id === input.news_id);
        if (idx === -1) return [...prev, next];
        const copy = [...prev];
        copy[idx] = { ...copy[idx], ...next };
        return copy;
      });

      skipRealtimeRefresh.current += 1;
      const result = await upsertNewsStateRow(input);
      if (!result.ok) {
        showFeedback("error", result.error || "Failed to update news state");
        await refreshAll();
        return false;
      }
      if (result.data) {
        const adapted = adaptNewsState(result.data as Record<string, unknown>);
        setNewsStates((prev) => {
          const idx = prev.findIndex((n) => n.news_id === adapted.news_id);
          if (idx === -1) return [...prev, adapted];
          const copy = [...prev];
          copy[idx] = adapted;
          return copy;
        });
      }
      showFeedback("success", input.is_hidden ? "newsHidden" : "newsShown");
      return true;
    },
    [refreshAll, showFeedback]
  );

  const updateSettings = useCallback(
    async (patch: Partial<PlatformSettings>) => {
      const next: PlatformSettings = {
        id: PLATFORM_SETTINGS_ID,
        platform_name: patch.platform_name ?? settings.platform_name,
        usd_to_lyd: patch.usd_to_lyd ?? settings.usd_to_lyd,
        news_enabled: patch.news_enabled ?? settings.news_enabled,
        updated_at: new Date().toISOString(),
      };
      setSettings(next);

      skipRealtimeRefresh.current += 1;
      const result = await savePlatformSettings({
        platform_name: next.platform_name,
        usd_to_lyd: next.usd_to_lyd,
        news_enabled: next.news_enabled,
      });
      if (!result.ok) {
        showFeedback("error", result.error || "Failed to save settings");
        await refreshAll();
        return false;
      }
      if (result.data) {
        setSettings(adaptSettings(result.data as Record<string, unknown>));
      }
      showFeedback("success", "settingsSaved");
      return true;
    },
    [settings, refreshAll, showFeedback]
  );

  const value = useMemo(
    () => ({
      stocks,
      notes,
      newsStates,
      settings,
      status,
      loading,
      message: feedback?.text ?? null,
      messageTone: feedback?.tone ?? "info",
      softWarning,
      refreshAll,
      upsertStock,
      setStockActive,
      setStockEnabled,
      bulkSetActive,
      bulkSetSymbolsActive,
      createNote,
      updateNote,
      deleteNote,
      upsertNewsState,
      updateSettings,
      clearMessage,
    }),
    [
      stocks,
      notes,
      newsStates,
      settings,
      status,
      loading,
      feedback,
      softWarning,
      refreshAll,
      upsertStock,
      setStockActive,
      setStockEnabled,
      bulkSetActive,
      bulkSetSymbolsActive,
      createNote,
      updateNote,
      deleteNote,
      upsertNewsState,
      updateSettings,
      clearMessage,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}
