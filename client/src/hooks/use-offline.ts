import { useState, useEffect, useCallback } from "react";

interface OfflineState {
    isOffline: boolean;
    wasOffline: boolean;
}

interface PendingAction {
    id: string;
    type: "cart_add" | "cart_remove" | "event";
    data: any;
    timestamp: number;
}

const PENDING_ACTIONS_KEY = "lista-escolar-pending-actions";

export function useOffline() {
    const [state, setState] = useState<OfflineState>({
        isOffline: typeof navigator !== "undefined" ? !navigator.onLine : false,
        wasOffline: false,
    });

    // Handle online/offline events
    useEffect(() => {
        const handleOnline = () => {
            setState((prev) => ({
                isOffline: false,
                wasOffline: prev.isOffline,
            }));

            // Trigger background sync if available
            if ("serviceWorker" in navigator && "SyncManager" in window) {
                navigator.serviceWorker.ready.then((registration) => {
                    registration.sync?.register("cart-sync");
                    registration.sync?.register("event-sync");
                });
            } else {
                // Fallback: manually sync pending actions
                syncPendingActions();
            }
        };

        const handleOffline = () => {
            setState({
                isOffline: true,
                wasOffline: false,
            });
        };

        window.addEventListener("online", handleOnline);
        window.addEventListener("offline", handleOffline);

        return () => {
            window.removeEventListener("online", handleOnline);
            window.removeEventListener("offline", handleOffline);
        };
    }, []);

    // Get pending actions from localStorage
    const getPendingActions = useCallback((): PendingAction[] => {
        try {
            const stored = localStorage.getItem(PENDING_ACTIONS_KEY);
            return stored ? JSON.parse(stored) : [];
        } catch {
            return [];
        }
    }, []);

    // Save pending action
    const addPendingAction = useCallback((action: Omit<PendingAction, "id" | "timestamp">) => {
        const pending = getPendingActions();
        const newAction: PendingAction = {
            ...action,
            id: crypto.randomUUID(),
            timestamp: Date.now(),
        };
        pending.push(newAction);
        localStorage.setItem(PENDING_ACTIONS_KEY, JSON.stringify(pending));
        return newAction.id;
    }, [getPendingActions]);

    // Remove pending action
    const removePendingAction = useCallback((id: string) => {
        const pending = getPendingActions();
        const filtered = pending.filter((a) => a.id !== id);
        localStorage.setItem(PENDING_ACTIONS_KEY, JSON.stringify(filtered));
    }, [getPendingActions]);

    // Clear all pending actions
    const clearPendingActions = useCallback(() => {
        localStorage.removeItem(PENDING_ACTIONS_KEY);
    }, []);

    // Sync pending actions when back online
    const syncPendingActions = useCallback(async () => {
        const pending = getPendingActions();
        if (pending.length === 0) return;

        const results = await Promise.allSettled(
            pending.map(async (action) => {
                try {
                    if (action.type === "event") {
                        await fetch("/api/events/internal", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify(action.data),
                        });
                    }
                    // Remove successful action
                    removePendingAction(action.id);
                    return { success: true, id: action.id };
                } catch (error) {
                    return { success: false, id: action.id, error };
                }
            })
        );

        console.log("[useOffline] Sync results:", results);
    }, [getPendingActions, removePendingAction]);

    // Reset wasOffline flag
    const acknowledgeReconnection = useCallback(() => {
        setState((prev) => ({ ...prev, wasOffline: false }));
    }, []);

    return {
        isOffline: state.isOffline,
        wasOffline: state.wasOffline,
        acknowledgeReconnection,
        addPendingAction,
        removePendingAction,
        clearPendingActions,
        getPendingActions,
        syncPendingActions,
        pendingCount: getPendingActions().length,
    };
}

export default useOffline;
