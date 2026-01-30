import { useState, useEffect, useCallback } from "react";

const OWNED_ITEMS_KEY = "lista_escolar_owned_items";

type OwnedItemsState = {
  items: Record<string, boolean>;
  updatedAt: string;
};

function loadOwnedItems(): OwnedItemsState {
  if (typeof window === "undefined") {
    return { items: {}, updatedAt: new Date().toISOString() };
  }
  try {
    const stored = localStorage.getItem(OWNED_ITEMS_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error("Failed to load owned items:", e);
  }
  return { items: {}, updatedAt: new Date().toISOString() };
}

function saveOwnedItems(state: OwnedItemsState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(OWNED_ITEMS_KEY, JSON.stringify(state));
  } catch (e) {
    console.error("Failed to save owned items:", e);
  }
}

export function useOwnedItems(schoolId?: number, gradeId?: number) {
  const [state, setState] = useState<OwnedItemsState>(loadOwnedItems);

  useEffect(() => {
    saveOwnedItems(state);
  }, [state]);

  const makeKey = useCallback((itemId: number) => {
    return `${schoolId || 0}-${gradeId || 0}-${itemId}`;
  }, [schoolId, gradeId]);

  const toggleOwned = useCallback((itemId: number) => {
    setState((prev) => {
      const key = makeKey(itemId);
      const newItems = { ...prev.items };
      if (newItems[key]) {
        delete newItems[key];
      } else {
        newItems[key] = true;
      }
      return {
        items: newItems,
        updatedAt: new Date().toISOString(),
      };
    });
  }, [makeKey]);

  const isOwned = useCallback(
    (itemId: number) => Boolean(state.items[makeKey(itemId)]),
    [state.items, makeKey]
  );

  const getOwnedCountForContext = useCallback(() => {
    const prefix = `${schoolId || 0}-${gradeId || 0}-`;
    return Object.keys(state.items).filter(k => k.startsWith(prefix)).length;
  }, [state.items, schoolId, gradeId]);

  const clearAll = useCallback(() => {
    setState({ items: {}, updatedAt: new Date().toISOString() });
  }, []);

  return {
    toggleOwned,
    isOwned,
    ownedCount: getOwnedCountForContext(),
    clearAll,
  };
}
