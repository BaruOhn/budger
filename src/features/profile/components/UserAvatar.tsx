interface UserAvatarProps {
  firstName: string;
  lastName: string;
}

function getInitial(value: string) {
  return value.trim().charAt(0).toLocaleUpperCase("cs-CZ");
}

/**
 * Iniciály uživatele v kruhu – stejně jako v uživatelském menu,
 * jen větší (karta identity v Profilu).
 */
export default function UserAvatar({ firstName, lastName }: UserAvatarProps) {
  const initials =
    [getInitial(firstName), getInitial(lastName)].filter(Boolean).join("") ||
    "B";

  return (
    <div
      role="img"
      aria-label={`Iniciály uživatele ${initials}`}
      className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-2xl font-black text-primary"
    >
      {initials}
    </div>
  );
}
