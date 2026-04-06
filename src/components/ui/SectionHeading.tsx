import React from "react";

export default function SectionHeading({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-4">
      <h2 className="text-base font-black text-foreground xl:text-lg">{title}</h2>
      {action}
    </div>
  );
}