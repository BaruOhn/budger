interface UserAvatarProps {
  firstName: string;
  lastName: string;
}

function getInitial(
  value: string,
) {
  return value
    .trim()
    .charAt(0)
    .toLocaleUpperCase("cs-CZ");
}

export default function UserAvatar({
  firstName,
  lastName,
}: UserAvatarProps) {
  const initials =
    [
      getInitial(firstName),
      getInitial(lastName),
    ]
      .filter(Boolean)
      .join("") || "B";

  return (
    <div
      role="img"
      aria-label={`Iniciály uživatele ${initials}`}
      className="
        flex size-24 shrink-0
        items-center justify-center
        rounded-3xl
        bg-primary-subtle
        text-4xl font-black
        text-primary
        ring-1 ring-border
        md:size-28
        md:text-5xl
      "
    >
      {initials}
    </div>
  );
}