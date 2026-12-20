/**
 * Celé jméno pro zobrazení (MOD1d): „Jméno Příjmení“, jen jedna část,
 * nebo `null`, když uživatel jméno nevyplnil – místo něj se ukáže e-mail.
 */
export function formatUserName(user: {
  firstName: string | null;
  lastName: string | null;
}): string | null {
  const parts = [user.firstName, user.lastName]
    .map((part) => part?.trim())
    .filter(Boolean);

  return parts.length > 0 ? parts.join(" ") : null;
}
