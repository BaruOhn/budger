"use client";

import type {
  ReactNode,
} from "react";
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
  PromptDialogOptions,
} from "./dialog.types";

const DialogContext =
  createContext<DialogApi | null>(null);

export function DialogProvider({
  children,
}: {
  children: ReactNode;
}) {
  const requestIdRef = useRef(0);

  const activeRequestRef =
    useRef<DialogRequest | null>(null);

  const queueRef =
    useRef<DialogRequest[]>([]);

  const [
    activeRequest,
    setActiveRequest,
  ] = useState<DialogRequest | null>(
    null,
  );

  const showNextRequest =
    useCallback(() => {
      const nextRequest =
        queueRef.current.shift() ??
        null;

      activeRequestRef.current =
        nextRequest;

      setActiveRequest(nextRequest);
    }, []);

  const enqueueRequest =
    useCallback(
      (request: DialogRequest) => {
        if (activeRequestRef.current) {
          queueRef.current.push(request);
          return;
        }

        activeRequestRef.current =
          request;

        setActiveRequest(request);
      },
      [],
    );

  const alert = useCallback(
    (
      options: AlertDialogOptions,
    ): Promise<void> =>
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
    (
      options: ConfirmDialogOptions,
    ): Promise<boolean> =>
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

  const prompt = useCallback(
    (
      options: PromptDialogOptions,
    ): Promise<string | null> =>
      new Promise((resolve) => {
        requestIdRef.current += 1;

        enqueueRequest({
          id: requestIdRef.current,
          kind: "prompt",
          options,
          resolve,
        });
      }),
    [enqueueRequest],
  );

  const resolveAlert =
    useCallback(() => {
      const request =
        activeRequestRef.current;

      if (
        !request ||
        request.kind !== "alert"
      ) {
        return;
      }

      request.resolve();
      showNextRequest();
    }, [showNextRequest]);

  const resolveConfirm = useCallback(
    (confirmed: boolean) => {
      const request =
        activeRequestRef.current;

      if (
        !request ||
        request.kind !== "confirm"
      ) {
        return;
      }

      request.resolve(confirmed);
      showNextRequest();
    },
    [showNextRequest],
  );

  const resolvePrompt = useCallback(
    (value: string | null) => {
      const request =
        activeRequestRef.current;

      if (
        !request ||
        request.kind !== "prompt"
      ) {
        return;
      }

      request.resolve(value);
      showNextRequest();
    },
    [showNextRequest],
  );

  useEffect(() => {
    return () => {
      const pendingRequests = [
        ...(activeRequestRef.current
          ? [
              activeRequestRef.current,
            ]
          : []),
        ...queueRef.current,
      ];

      activeRequestRef.current = null;
      queueRef.current = [];

      pendingRequests.forEach(
        (request) => {
          switch (request.kind) {
            case "alert":
              request.resolve();
              break;

            case "confirm":
              request.resolve(false);
              break;

            case "prompt":
              request.resolve(null);
              break;
          }
        },
      );
    };
  }, []);

  const api = useMemo<DialogApi>(
    () => ({
      alert,
      confirm,
      prompt,
    }),
    [alert, confirm, prompt],
  );

  return (
    <DialogContext.Provider value={api}>
      {children}

      {activeRequest && (
        <SystemDialog
          key={activeRequest.id}
          request={activeRequest}
          onAlertClose={resolveAlert}
          onConfirmResolve={
            resolveConfirm
          }
          onPromptResolve={
            resolvePrompt
          }
        />
      )}
    </DialogContext.Provider>
  );
}

export function useDialog(): DialogApi {
  const context =
    useContext(DialogContext);

  if (!context) {
    throw new Error(
      "useDialog musí být použit uvnitř DialogProvider.",
    );
  }

  return context;
}