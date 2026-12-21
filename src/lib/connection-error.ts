/*
 * Server action při výpadku spojení nevrátí `ActionResult`, ale vyhodí
 * chybu. Formuláře ji zachytí a ukážou tuto hlášku, aby nezůstaly
 * ve stavu „Ukládám…“.
 */
export const CONNECTION_ERROR_MESSAGE =
  "Spojení se serverem se nepodařilo. Zkontroluj připojení a zkus to znovu.";
