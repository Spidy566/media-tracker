"use client";

import Link from "next/link";

export interface LibraryCounts {
  doingCount: number;
  queueCount: number;
  doneCount: number;
  totalCount: number;
}

interface DashboardHeaderProps {
  displayName?: string | null;
  libraryCounts: LibraryCounts;
}

export function DashboardHeader({ displayName, libraryCounts }: DashboardHeaderProps) {
  const safeTotal = Math.max(libraryCounts.totalCount, 1);

  const bars = [
    {
      label: "Active",
      count: libraryCounts.doingCount,
      href: "/library?status=doing",
      colorClass: "bg-brand",
    },
    {
      label: "Queue",
      count: libraryCounts.queueCount,
      href: "/library?status=want_to",
      colorClass: "bg-status-queue",
    },
    {
      label: "Done",
      count: libraryCounts.doneCount,
      href: "/library?status=done",
      colorClass: "bg-foreground",
    },
  ];

  return (
    <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
      <div>
        <h1 className="text-2xl sm:text-[34px] font-bold tracking-tight text-foreground leading-[1.05]">
          Welcome back{displayName ? `, ${displayName}` : ""}
        </h1>
        <p className="text-xs sm:text-[13px] text-muted-foreground mt-1.5">
          Private shelf · Movies, TV &amp; Games
          {libraryCounts.totalCount > 0 && (
            <span className="font-mono tabular-nums"> · {libraryCounts.totalCount} tracked</span>
          )}
        </p>
      </div>

      {/* Proportional Extent Bars */}
      <div className="flex items-end gap-4 sm:gap-5 shrink-0">
        {bars.map((bar) => {
          const pct = libraryCounts.totalCount > 0 ? Math.round((bar.count / safeTotal) * 100) : 0;
          return (
            <Link
              key={bar.label}
              href={bar.href}
              className="group flex flex-col gap-1.5 w-22 sm:w-28 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
            >
              <span className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className="text-muted-foreground group-hover:text-foreground transition-colors">
                  {bar.label}
                </span>
                <span className="font-semibold text-foreground">{bar.count}</span>
              </span>
              <span className="block h-1 w-full bg-muted rounded-[2px] overflow-hidden">
                <span
                  className={`block h-full transition-all duration-300 ${bar.colorClass}`}
                  style={{ width: `${bar.count > 0 ? Math.max(pct, 6) : 0}%` }}
                />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
