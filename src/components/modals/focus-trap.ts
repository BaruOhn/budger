// Prvky, na které jde přejít klávesou Tab.
const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "[href]",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/**
 * Vrátí viditelné prvky v kontejneru, na které jde přejít klávesou Tab.
 * Skryté prvky a prvky uvnitř `aria-hidden` vynechá.
 */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter(
    (element) =>
      element.offsetParent !== null &&
      element.closest('[aria-hidden="true"]') === null,
  );
}

/**
 * Udrží fokus uvnitř kontejneru: Tab z posledního prvku přejde na první,
 * Shift+Tab z prvního na poslední. Fokus mimo kontejner vrátí dovnitř.
 */
export function trapTabKey(event: KeyboardEvent, container: HTMLElement) {
  const focusableElements = getFocusableElements(container);

  if (focusableElements.length === 0) {
    event.preventDefault();
    container.focus();
    return;
  }

  const first = focusableElements[0];
  const last = focusableElements[focusableElements.length - 1];
  const active = document.activeElement;
  const focusIsOutside = !container.contains(active);

  if (event.shiftKey && (active === first || focusIsOutside)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || focusIsOutside)) {
    event.preventDefault();
    first.focus();
  }
}
