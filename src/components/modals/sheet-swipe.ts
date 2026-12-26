import type { PointerEvent } from "react";

// Tah začne až po 8 px, aby klepnutí na tlačítko v hlavičce zůstalo klikem.
const DRAG_START_DISTANCE = 8;
const CLOSE_DISTANCE_RATIO = 0.25;
const CLOSE_VELOCITY = 0.5;
const SHEET_ANIMATION_MS = 200;

interface SheetSwipeCallbacks {
  // Okno bez rozpracovaných změn zavřeme rovnou, jinak se nejdřív zeptáme.
  needsConfirmation: () => boolean;
  close: () => void;
  requestClose: () => void;
}

/**
 * Začne sledovat stažení spodního listu dolů. List posouvá za prstem
 * a po dostatečně dlouhém nebo rychlém tahu okno zavře.
 *
 * Ukazatel sledujeme na celém okně prohlížeče: myš po vyjetí z úchytu
 * míří na jiné prvky (prst je k prvku přichycený sám).
 */
export function startSheetSwipe(
  event: PointerEvent<HTMLElement>,
  sheet: HTMLElement,
  { needsConfirmation, close, requestClose }: SheetSwipeCallbacks,
): void {
  const { pointerId } = event;
  const startY = event.clientY;
  const startTime = event.timeStamp;
  let offset = 0;
  let dragging = false;

  const stopTracking = () => {
    window.removeEventListener("pointermove", handleMove);
    window.removeEventListener("pointerup", handleUp);
    window.removeEventListener("pointercancel", handleCancel);
  };

  const animateTo = (transform: string) => {
    sheet.style.transition = `transform ${SHEET_ANIMATION_MS}ms ease-out`;
    sheet.style.transform = transform;
  };

  function handleMove(moveEvent: globalThis.PointerEvent) {
    if (moveEvent.pointerId !== pointerId) {
      return;
    }

    offset = Math.max(0, moveEvent.clientY - startY);

    if (!dragging) {
      if (offset < DRAG_START_DISTANCE) {
        return;
      }

      dragging = true;
      sheet.style.transition = "none";
    }

    sheet.style.transform = `translateY(${offset}px)`;
  }

  function handleUp(upEvent: globalThis.PointerEvent) {
    if (upEvent.pointerId !== pointerId) {
      return;
    }

    stopTracking();

    if (!dragging) {
      return;
    }

    // Klik, který prohlížeč po tahu vyšle, nemá nic spustit.
    window.addEventListener("click", suppressClick, {
      capture: true,
      once: true,
    });
    window.setTimeout(
      () => window.removeEventListener("click", suppressClick, true),
      0,
    );

    const velocity = offset / Math.max(1, upEvent.timeStamp - startTime);
    const shouldClose =
      offset > sheet.offsetHeight * CLOSE_DISTANCE_RATIO ||
      (offset > DRAG_START_DISTANCE * 4 && velocity > CLOSE_VELOCITY);

    if (shouldClose && !needsConfirmation()) {
      animateTo("translateY(100%)");
      window.setTimeout(close, SHEET_ANIMATION_MS);
      return;
    }

    animateTo("");

    if (shouldClose) {
      requestClose();
    }
  }

  function handleCancel(cancelEvent: globalThis.PointerEvent) {
    if (cancelEvent.pointerId !== pointerId) {
      return;
    }

    stopTracking();
    animateTo("");
  }

  window.addEventListener("pointermove", handleMove);
  window.addEventListener("pointerup", handleUp);
  window.addEventListener("pointercancel", handleCancel);
}

function suppressClick(event: globalThis.MouseEvent) {
  event.preventDefault();
  event.stopPropagation();
}
