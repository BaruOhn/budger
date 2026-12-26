// Otevřená okna od nejspodnějšího; Escape a klávesnici obsluhuje jen horní.
const modalStack: string[] = [];

let bodyScrollLockCount = 0;
let originalBodyOverflow = "";

/** Zařadí okno na vrchol zásobníku otevřených oken. */
export function registerModal(modalId: string): void {
  unregisterModal(modalId);
  modalStack.push(modalId);
}

/** Odebere okno ze zásobníku otevřených oken. */
export function unregisterModal(modalId: string): void {
  const modalIndex = modalStack.lastIndexOf(modalId);

  if (modalIndex >= 0) {
    modalStack.splice(modalIndex, 1);
  }
}

/** Zjistí, jestli je okno nejvýš, tedy jestli smí reagovat na klávesy. */
export function isTopMostModal(modalId: string): boolean {
  return modalStack[modalStack.length - 1] === modalId;
}

/**
 * Zakáže posouvání stránky pod oknem a vrátí funkci, která ho zase povolí.
 *
 * Počítáme zámky, protože okna se můžou otevřít nad sebou (dotaz nad
 * formulářem); posouvání povolíme až po zavření posledního.
 */
export function lockBodyScroll(): () => void {
  if (bodyScrollLockCount === 0) {
    originalBodyOverflow = document.body.style.overflow;
  }

  bodyScrollLockCount += 1;
  document.body.style.overflow = "hidden";

  return () => {
    bodyScrollLockCount = Math.max(0, bodyScrollLockCount - 1);

    if (bodyScrollLockCount === 0) {
      document.body.style.overflow = originalBodyOverflow;
    }
  };
}
