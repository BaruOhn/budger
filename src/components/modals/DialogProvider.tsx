"use client";

import type { ReactNode } from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import SystemDialog from "./SystemDialog";
import type {
  AlertDialogOptions,
  ConfirmDialogOptions,
  DialogApi,
  DialogRequest,
} from "./dialog.types";

const DialogContext = createContext<DialogApi | null>(null);

/**
 * Poskytne aplikaci `useDialog()` – upozornění a potvrzení jako
 * `await dialog.confirm(…)` místo nativních `alert` a `confirm`.
 *
 * Dialogy, které přijdou současně, ukazujeme postupně ve frontě, aby se
 * nepřekrývaly.
 */
export function DialogProvider({ children }: { children: ReactNode }) {
  const requestIdRef = useRef(0);
  const activeRequestRef = useRef<DialogRequest | null>(null);
  const queueRef = useRef<DialogRequest[]>([]);

  const [activeRequest, setActiveRequest] = useState<DialogRequest | null>(
    null,
  );

  const showNextRequest = useCallback(() => {
    const nextRequest = queueRef.current.shift() ?? null;

    activeRequestRef.current = nextRequest;
    setActiveRequest(nextRequest);
  }, []);

  const enqueueRequest = useCallback((request: DialogRequest) => {
    if (activeRequestRef.current) {
      queueRef.current.push(request);
      return;
    }

    activeRequestRef.current = request;
    setActiveRequest(request);
  }, []);

  const alert = useCallback(
    (options: AlertDialogOptions): Promise<void> =>
      new Promise((resolve) => {
        requestIdRef.current += 1;
        enqueueRequest({
          id: requestIdRef.current,
          kind: "alert",
          options,
          resolve,
        });
      }),
    [enqueueRequest],
  );

  const confirm = useCallback(
    (options: ConfirmDialogOptions): Promise<boolean> =>
      new Promise((resolve) => {
        requestIdRef.current += 1;
        enqueueRequest({
          id: requestIdRef.current,
          kind: "confirm",
          options,
          resolve,
        });
      }),
    [enqueueRequest],
  );

  const resolveAlert = useCallback(() => {
    const request = activeRequestRef.current;

    if (request?.kind !== "alert") {
      return;
    }

    request.resolve();
    showNextRequest();
  }, [showNextRequest]);

  const resolveConfirm = useCallback(
    (confirmed: boolean) => {
      const request = activeRequestRef.current;

      if (request?.kind !== "confirm") {
        return;
      }

      request.resolve(confirmed);
      showNextRequest();
    },
    [showNextRequest],
  );

  // Při odchodu ze stránky dořešíme čekající dialogy, aby `await` nevisel.
  useEffect(() => {
    return () => {
      const pendingRequests = [
        ...(activeRequestRef.current ? [activeRequestRef.current] : []),
        ...queueRef.current,
      ];

      activeRequestRef.current = null;
      queueRef.current = [];

      for (const request of pendingRequests) {
        if (request.kind === "alert") {
          request.resolve();
        } else {
          request.resolve(false);
        }
      }
    };
  }, []);

  const api = useMemo<DialogApi>(() => ({ alert, confirm }), [alert, confirm]);

  return (
    <DialogContext.Provider value={api}>
      {children}

      {activeRequest && (
        <SystemDialog
          key={activeRequest.id}
          request={activeRequest}
          onAlertClose={resolveAlert}
          onConfirmResolve={resolveConfirm}
        />
      )}
    </DialogContext.Provider>
  );
}

export function useDialog(): DialogApi {
  const context = useContext(DialogContext);

  if (!context) {
    throw new Error("useDialog musí být použit uvnitř DialogProvider.");
  }

  return context;
}

/**
 * Vrátí dialogy, nebo `null` mimo `DialogProvider`.
 *
 * Používá ho `Modal` pro dotaz „Zahodit změny?“, protože okno se může
 * vykreslit i mimo poskytovatele (např. samotné dialogy).
 */
export function useOptionalDialog(): DialogApi | null {
  return useContext(DialogContext);
}
