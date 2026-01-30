import { useMutation } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";

const SESSION_KEY = "lista_escolar_session_id";

function getOrCreateSessionId(): string {
  let sessionId = localStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
    localStorage.setItem(SESSION_KEY, sessionId);
  }
  return sessionId;
}

interface TrackEventParams {
  eventType: "search" | "school_view" | "list_view" | "buy_click" | "share" | "cart_add" | "cart_remove" | "checkout_start";
  schoolId?: number;
  gradeId?: number;
  materialItemId?: number;
  materialListId?: number;
  searchQuery?: string;
  metadata?: Record<string, unknown>;
}

export function useEventTracker() {
  const [sessionId, setSessionId] = useState<string>("");

  useEffect(() => {
    setSessionId(getOrCreateSessionId());
  }, []);

  const mutation = useMutation({
    mutationFn: async (params: TrackEventParams) => {
      const response = await fetch("/api/events/internal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...params,
          sessionId,
        }),
      });
      if (!response.ok) throw new Error("Failed to track event");
      return response.json();
    },
  });

  const trackSearch = useCallback(
    (query: string, metadata?: Record<string, unknown>) => {
      mutation.mutate({
        eventType: "search",
        searchQuery: query,
        metadata,
      });
    },
    [mutation]
  );

  const trackSchoolView = useCallback(
    (schoolId: number, gradeId?: number, metadata?: Record<string, unknown>) => {
      mutation.mutate({
        eventType: "school_view",
        schoolId,
        gradeId,
        metadata,
      });
    },
    [mutation]
  );

  const trackListView = useCallback(
    (params: {
      schoolId: number;
      gradeId: number;
      materialListId?: number;
      metadata?: Record<string, unknown>;
    }) => {
      mutation.mutate({
        eventType: "list_view",
        ...params,
      });
    },
    [mutation]
  );

  const trackBuyClick = useCallback(
    (params: {
      schoolId?: number;
      gradeId?: number;
      materialItemId?: number;
      materialListId?: number;
      metadata?: Record<string, unknown>;
    }) => {
      mutation.mutate({
        eventType: "buy_click",
        ...params,
      });
    },
    [mutation]
  );

  const trackShare = useCallback(
    (params: {
      schoolId?: number;
      gradeId?: number;
      materialListId?: number;
      shareMethod?: string;
      metadata?: Record<string, unknown>;
    }) => {
      mutation.mutate({
        eventType: "share",
        ...params,
        metadata: { ...params.metadata, shareMethod: params.shareMethod },
      });
    },
    [mutation]
  );

  const trackCartAdd = useCallback(
    (materialItemId: number, metadata?: Record<string, unknown>) => {
      mutation.mutate({
        eventType: "cart_add",
        materialItemId,
        metadata,
      });
    },
    [mutation]
  );

  const trackCartRemove = useCallback(
    (materialItemId: number, metadata?: Record<string, unknown>) => {
      mutation.mutate({
        eventType: "cart_remove",
        materialItemId,
        metadata,
      });
    },
    [mutation]
  );

  const trackCheckoutStart = useCallback(
    (metadata?: Record<string, unknown>) => {
      mutation.mutate({
        eventType: "checkout_start",
        metadata,
      });
    },
    [mutation]
  );

  return {
    sessionId,
    trackSearch,
    trackSchoolView,
    trackListView,
    trackBuyClick,
    trackShare,
    trackCartAdd,
    trackCartRemove,
    trackCheckoutStart,
    isTracking: mutation.isPending,
  };
}
