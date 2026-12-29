"use client";

import { Bookmark, Calendar, Compass, Home, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { openSearch } from "@/hooks/use-search-modal";
import { cn } from "@/lib/utils";

const LEFT_ITEMS = [
  { label: "Home", href: "/", icon: Home, match: (p: string) => p === "/" || p === "" },
  {
    label: "Library",
    href: "/library",
    icon: Bookmark,
    match: (p: string) => p.startsWith("/library"),
  },
];

const RIGHT_ITEMS = [
  {
    label: "Explore",
    href: "/explore",
    icon: Compass,
    match: (p: string) => p.startsWith("/explore"),
  },
  {
    label: "Calendar",
    href: "/calendar",
    icon: Calendar,
    match: (p: string) => p.startsWith("/calendar"),
  },
];

export function MobileNav() {
  const pathname = usePathname();

  const renderItem = ({ label, href, icon: Icon, match }: (typeof LEFT_ITEMS)[number]) => {
    const active = match(pathname);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex flex-col items-center gap-1 py-1.5 px-3 text-[11px] transition-colors rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring select-none",
          active
            ? "text-foreground font-semibold"
            : "text-muted-foreground hover:text-foreground font-medium",
        )}
      >
        {active && (
          <span
            aria-hidden="true"
            className="absolute -top-2 inset-x-3 h-0.5 bg-brand rounded-full"
          />
        )}
        <Icon className="size-4.5" strokeWidth={active ? 2.2 : 1.75} aria-hidden="true" />
        <span>{label}</span>
      </Link>
    );
  };

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-chrome border-t border-border px-3 py-2 safe-area-pb"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        {LEFT_ITEMS.map(renderItem)}

        <button
          type="button"
          onClick={openSearch}
          aria-label="Log media"
          className="flex items-center justify-center size-10 rounded-lg bg-brand text-brand-foreground hover:opacity-90 transition-opacity active:scale-95 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="size-5 stroke-[2.5]" aria-hidden="true" />
        </button>

        {RIGHT_ITEMS.map(renderItem)}
      </div>
    </nav>
  );
}
