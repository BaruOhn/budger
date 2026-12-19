import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

interface AttributionProps {
  work: string;
  creator: string;
  workHref: string;
  license: string;
  licenseHref: string;
  changes?: string;
  className?: string;
}

export default function Attribution({
  work,
  creator,
  workHref,
  license,
  licenseHref,
  changes,
  className,
}: AttributionProps) {
  const linkClassName = cn(
    "underline underline-offset-2",
    "transition-colors",
    "hover:text-foreground-muted",
    "focus-visible:rounded-small",
    "focus-visible:outline-none",
    "focus-visible:ring-2",
    "focus-visible:ring-focus-ring",
  );

  return (
    <p
      className={cn(
        TEXT.caption,
        "text-center leading-relaxed",
        "text-foreground-disabled",
        className,
      )}
    >
      Ikony{" "}
      <a
        href={workHref}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClassName}
      >
        {work}
      </a>{" "}
      od {creator}, licencované pod{" "}
      <a
        href={licenseHref}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClassName}
      >
        {license}
      </a>
      {changes ? `. ${changes}` : "."}
    </p>
  );
}
