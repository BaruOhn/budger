import React from "react";

export default function DashboardLayout({
  leftColumn,
  rightColumn,
}: {
  leftColumn: React.ReactNode;
  rightColumn: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="grid gap-4">
        {leftColumn}
      </div>

      <div>
        {rightColumn}
      </div>
    </div>
  );
}