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
import {
  adaptNewsState,
  adaptNote,
  adaptSettings,
  adaptStock,
  DEFAULT_SETTINGS,
} from "@/lib/adapters";
import { softError, getSupabase } from "@/lib/supabase";
import type {
  ConnectionStatus,
  NewsItemState,
  PlatformSettings,
  Stock,
  StockNote,
} from "@/lib/types";

interface DataContextValue {
  stocks: Stock[];
  notes: StockNote[];
  newsStates: NewsItemState[];
  settings: PlatformSettings;
  status: ConnectionStatus;
  loading: boolean;
  message: string | null;
  softWarning: string | null;
  refreshAll: () => Promise<void>;
  upsertStock: (input: {
    symbol: string;
    name: string;
    sector: string;
    is_active?: boolean;
  }) => Promise<boolean>;
  setStockActive: (id: string, is_active: boolean) => Promise<boolean>;
  bulkSetActive: (ids: string[], is_active: boolean) => Promise<boolean>;
  createNote: (input: {
    symbol: string;
    title: string;
    content: string;
    sentiment: string;
    target_price: number | null;
  }) => Promise<boolean>;
  updateNote: (
    id: string,
    input: {
      title: string;
      content: string;
      sentiment: string;
      target_price: number | null;
    }
  ) => Promise<boolean>;
  deleteNote: (id: string) => Promise<boolean>;
  upsertNewsState: (input: {
    news_id: string;
    headline: string;
    is_hidden?: boolean;
    is_pinned?: boolean;
  }) => Promise<boolean>;
  updateSettings: (patch: Partial<PlatformSettings>) => Promise<boolean>;
  clearMessage: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [notes, setNotes] = useState<StockNote[]>([]);
  const [newsStates, setNewsStates] = useState<NewsItemState[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [softWarning, setSoftWarning] = useState<string | null>(null);
  const settingsIdRef = useRef<string | null>(null);

  const refreshAll = useCallback(async () => {
    const supabase = getSupabase();
    setLoading(true);
    const warnings: string[] = [];

    try {
      const [stocksRes, notesRes, newsRes, settingsRes] = await Promise.all([
        supabase.from("stocks").select("*").order("sort_order", { ascending: true }),
        supabase.from("stock_notes").select("*").order("created_at", { ascending: false }),
        supabase.from("news_items_state").select("*"),
        supabase.from("platform_settings").select("*").limit(1),
      ]);

      if (stocksRes.error) warnings.push(softError(stocksRes.error));
      else {
        setStocks(
          (stocksRes.data || []).map((row) => adaptStock(row as Record<string, unknown>))
        );
      }

      if (notesRes.error) warnings.push(softError(notesRes.error));
      else {
        setNotes((notesRes.data || []).map((row) => adaptNote(row as Record<string, unknown>)));
      }

      if (newsRes.error) warnings.push(softError(newsRes.error));
      else {
        setNewsStates(
          (newsRes.data || []).map((row) => adaptNewsState(row as Record<string, unknown>))
        );
      }

      if (settingsRes.error) warnings.push(softError(settingsRes.error));
      else if (settingsRes.data && settingsRes.data.length > 0) {
        const adapted = adaptSettings(settingsRes.data[0] as Record<string, unknown>);
        settingsIdRef.current = adapted.id;
        setSettings(adapted);
      } else {
        setSettings(DEFAULT_SETTINGS);
      }

      setSoftWarning(warnings.length ? warnings[0] : null);
      setStatus(warnings.length === 4 ? "error" : "connected");
    } catch (err) {
      setSoftWarning(softError(err));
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
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "stocks" },
        () => {
          void refreshAll();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "stock_notes" },
        () => {
          void refreshAll();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "news_items_state" },
        () => {
          void refreshAll();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "platform_settings" },
        () => {
          void refreshAll();
        }
      )
      .subscribe((s) => {
        if (s === "SUBSCRIBED") setStatus("connected");
        else if (s === "CHANNEL_ERROR") setStatus("error");
        else if (s === "TIMED_OUT") setStatus("reconnecting");
        else if (s === "CLOSED") setStatus("idle");
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [refreshAll]);

  const upsertStock = useCallback(
    async (input: {
      symbol: string;
      name: string;
      sector: string;
      is_active?: boolean;
    }) => {
      const supabase = getSupabase();
      const symbol = input.symbol.trim().toUpperCase();
      const payload = {
        symbol,
        name: input.name.trim() || symbol,
        sector: input.sector.trim() || "General",
        is_active: input.is_active ?? true,
        sort_order: stocks.length,
        updated_at: new Date().toISOString(),
      };

      // Optimistic
      const existing = stocks.find((s) => s.symbol === symbol);
      if (existing) {
        setStocks((prev) =>
          prev.map((s) => (s.symbol === symbol ? { ...s, ...payload } : s))
        );
      } else {
        setStocks((prev) => [
          ...prev,
          {
            id: `tmp-${symbol}`,
            ...payload,
          },
        ]);
      }

      const { error } = await supabase.from("stocks").upsert(payload, { onConflict: "symbol" });
      if (error) {
        setMessage(softError(error));
        await refreshAll();
        return false;
      }
      setMessage(null);
      await refreshAll();
      return true;
    },
    [stocks, refreshAll]
  );

  const setStockActive = useCallback(
    async (id: string, is_active: boolean) => {
      const supabase = getSupabase();
      setStocks((prev) => prev.map((s) => (s.id === id ? { ...s, is_active } : s)));
      const { error } = await supabase
        .from("stocks")
        .update({ is_active, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) {
        setMessage(softError(error));
        await refreshAll();
        return false;
      }
      return true;
    },
    [refreshAll]
  );

  const bulkSetActive = useCallback(
    async (ids: string[], is_active: boolean) => {
      if (!ids.length) return true;
      const supabase = getSupabase();
      setStocks((prev) =>
        prev.map((s) => (ids.includes(s.id) ? { ...s, is_active } : s))
      );
      const { error } = await supabase
        .from("stocks")
        .update({ is_active, updated_at: new Date().toISOString() })
        .in("id", ids);
      if (error) {
        setMessage(softError(error));
        await refreshAll();
        return false;
      }
      return true;
    },
    [refreshAll]
  );

  const createNote = useCallback(
    async (input: {
      symbol: string;
      title: string;
      content: string;
      sentiment: string;
      target_price: number | null;
    }) => {
      const supabase = getSupabase();
      const payload = {
        symbol: input.symbol.toUpperCase(),
        title: input.title.trim(),
        content: input.content.trim(),
        sentiment: input.sentiment || "neutral",
        target_price: input.target_price,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const tempId = `tmp-${Date.now()}`;
      setNotes((prev) => [{ id: tempId, ...payload }, ...prev]);

      const { error } = await supabase.from("stock_notes").insert(payload);
      if (error) {
        setMessage(softError(error));
        await refreshAll();
        return false;
      }
      await refreshAll();
      return true;
    },
    [refreshAll]
  );

  const updateNote = useCallback(
    async (
      id: string,
      input: {
        title: string;
        content: string;
        sentiment: string;
        target_price: number | null;
      }
    ) => {
      const supabase = getSupabase();
      const patch = {
        title: input.title.trim(),
        content: input.content.trim(),
        sentiment: input.sentiment || "neutral",
        target_price: input.target_price,
        updated_at: new Date().toISOString(),
      };
      setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));
      const { error } = await supabase.from("stock_notes").update(patch).eq("id", id);
      if (error) {
        setMessage(softError(error));
        await refreshAll();
        return false;
      }
      return true;
    },
    [refreshAll]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      const supabase = getSupabase();
      setNotes((prev) => prev.filter((n) => n.id !== id));
      const { error } = await supabase.from("stock_notes").delete().eq("id", id);
      if (error) {
        setMessage(softError(error));
        await refreshAll();
        return false;
      }
      return true;
    },
    [refreshAll]
  );

  const upsertNewsState = useCallback(
    async (input: {
      news_id: string;
      headline: string;
      is_hidden?: boolean;
      is_pinned?: boolean;
    }) => {
      const supabase = getSupabase();
      const existing = newsStates.find((n) => n.news_id === input.news_id);
      const next = {
        news_id: input.news_id,
        headline: input.headline,
        is_hidden: input.is_hidden ?? existing?.is_hidden ?? false,
        is_pinned: input.is_pinned ?? existing?.is_pinned ?? false,
        updated_at: new Date().toISOString(),
      };

      if (existing) {
        setNewsStates((prev) =>
          prev.map((n) => (n.news_id === input.news_id ? { ...n, ...next } : n))
        );
      } else {
        setNewsStates((prev) => [
          ...prev,
          { id: `tmp-${input.news_id}`, ...next },
        ]);
      }

      const { error } = await supabase
        .from("news_items_state")
        .upsert(next, { onConflict: "news_id" });
      if (error) {
        setMessage(softError(error));
        await refreshAll();
        return false;
      }
      await refreshAll();
      return true;
    },
    [newsStates, refreshAll]
  );

  const updateSettings = useCallback(
    async (patch: Partial<PlatformSettings>) => {
      const supabase = getSupabase();
      const next = {
        ...settings,
        ...patch,
        updated_at: new Date().toISOString(),
      };
      setSettings(next);

      const payload = {
        platform_name: next.platform_name,
        site_name: next.site_name ?? next.platform_name,
        usd_to_lyd: next.usd_to_lyd,
        news_enabled: next.news_enabled,
        updated_at: next.updated_at,
      };

      if (settingsIdRef.current && settingsIdRef.current !== "default") {
        const { error } = await supabase
          .from("platform_settings")
          .update(payload)
          .eq("id", settingsIdRef.current);
        if (error) {
          setMessage(softError(error));
          await refreshAll();
          return false;
        }
      } else {
        const { data, error } = await supabase
          .from("platform_settings")
          .insert(payload)
          .select("*")
          .limit(1);
        if (error) {
          setMessage(softError(error));
          await refreshAll();
          return false;
        }
        if (data?.[0]) {
          const adapted = adaptSettings(data[0] as Record<string, unknown>);
          settingsIdRef.current = adapted.id;
          setSettings(adapted);
        }
      }
      setMessage(null);
      return true;
    },
    [settings, refreshAll]
  );

  const clearMessage = useCallback(() => setMessage(null), []);

  const value = useMemo(
    () => ({
      stocks,
      notes,
      newsStates,
      settings,
      status,
      loading,
      message,
      softWarning,
      refreshAll,
      upsertStock,
      setStockActive,
      bulkSetActive,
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
      message,
      softWarning,
      refreshAll,
      upsertStock,
      setStockActive,
      bulkSetActive,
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
