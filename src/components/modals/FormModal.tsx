"use client";

import {
  useEffect,
  useId,
  useRef,
  type ComponentProps,
  type ReactNode,
  type SubmitEvent,
} from "react";

import Modal from "@/components/modals/Modal";
import type { SubView } from "@/components/modals/use-sub-view";
import { Button } from "@/components/ui/Button";
import { focusFirstInvalidField } from "@/components/ui/form/field-control";
import InlineAlert from "@/components/ui/InlineAlert";

// Dílčí pohled, který v okně dočasně nahradí formulář (výběr data, barvy…).
export interface FormSubView {
  title: string;
  content: ReactNode;
  // Jen u výběru více položek. Ostatní výběry se po volbě vrátí samy.
  hasDoneButton?: boolean;
}

interface FormModalProps<View extends string> extends Pick<
  ComponentProps<typeof Modal>,
  "onClose" | "headerActions" | "header" | "subtitle" | "size" | "fitContent"
> {
  title: string;
  // Pole formuláře, při ukládání je okno zamkne samo.
  children: ReactNode;

  onSubmit: () => void;
  submitLabel: string;
  submitDisabled?: boolean;
  isPending?: boolean;
  isDirty: boolean;

  // Chyba uložení nad formulářem. Chyby polí ukazují pole sama.
  error?: string | null;
  errorTitle?: string;

  // Průběžný stav nad tlačítkem, viditelný i v dlouhém formuláři.
  footerNote?: ReactNode;

  subView?: SubView<View>;
  subViews?: Record<NoInfer<View>, FormSubView>;
}

/**
 * Vykreslí okno s formulářem: hlášku chyby, pole, tlačítko odeslání
 * a dílčí pohledy z `useSubView`. Po odeslání zaměří první pole s chybou.
 *
 * `header` a `subtitle` ukáže jen u formuláře, v dílčím pohledu je skryje.
 */
export default function FormModal<View extends string>({
  title,
  children,
  onSubmit,
  submitLabel,
  submitDisabled = false,
  isPending = false,
  error,
  errorTitle,
  footerNote,
  subView,
  subViews,
  header,
  subtitle,
  ...modalProps
}: FormModalProps<View>) {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const openView =
    subView && subView.view !== "form" ? subViews?.[subView.view] : undefined;

  // Tlačítko je dole, u posunutého formuláře by hláška nahoře nebyla vidět.
  useEffect(() => {
    if (error) {
      alertRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [error]);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isPending) {
      return;
    }

    onSubmit();

    // Datum v hlavičce je mimo formulář, proto hledáme v celém okně.
    window.requestAnimationFrame(() =>
      focusFirstInvalidField(formRef.current?.closest('[role="dialog"]')),
    );
  };

  /*
   * Různé `key` zabrání Reactu tlačítka zaměnit, jinak by „Hotovo“
   * během kliknutí změnilo typ na submit a odeslalo formulář.
   */
  const footer = openView ? (
    openView.hasDoneButton && (
      <Button
        key="done"
        variant="primary"
        size="xl"
        type="button"
        onClick={subView?.back}
      >
        Hotovo
      </Button>
    )
  ) : (
    <>
      {footerNote && <div className="pb-4">{footerNote}</div>}

      <Button
        key="submit"
        variant="primary"
        size="xl"
        type="submit"
        form={formId}
        disabled={isPending || submitDisabled}
      >
        {isPending ? "Ukládám…" : submitLabel}
      </Button>
    </>
  );

  return (
    <Modal
      {...modalProps}
      busy={isPending}
      title={openView?.title ?? title}
      onBack={openView && subView?.back}
      backLabel="Zpět do formuláře"
      backButtonRef={subView?.backButtonRef}
      header={openView ? undefined : header}
      subtitle={openView ? undefined : subtitle}
      footer={footer}
    >
      {openView ? (
        openView.content
      ) : (
        <form ref={formRef} id={formId} noValidate onSubmit={handleSubmit}>
          {/* `fieldset` zamyká všechna pole najednou, skupinu čtečce nehlásí. */}
          <fieldset
            role="presentation"
            disabled={isPending}
            className="flex min-w-0 flex-col gap-6"
          >
            {error && (
              <InlineAlert ref={alertRef} tone="danger" title={errorTitle}>
                {error}
              </InlineAlert>
            )}

            {children}
          </fieldset>
        </form>
      )}
    </Modal>
  );
}
