"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { MobileNav } from "@/components/navbar/mobile-nav";
import { NavActions, type NavUser } from "@/components/navbar/nav-actions";
import { NavTabs } from "@/components/navbar/nav-tabs";
import { SearchModal } from "@/components/search-modal";
import { openSearch } from "@/hooks/use-search-modal";

interface NavBarProps {
  user: NavUser;
  isAdmin?: boolean;
}

export function NavBar({ user, isAdmin = false }: NavBarProps) {
  const handleLogoClick = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-40 w-full h-14.5 px-4 sm:px-6 md:px-8 lg:px-11 bg-chrome border-b border-border">
        <div className="w-full h-full grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          {/* Left: Brand mark + Navigation tabs */}
          <div className="flex items-center justify-start gap-6 lg:gap-8 h-full min-w-0">
            <Link
              href="/"
              onClick={handleLogoClick}
              aria-label="Tracklist Home"
              className="group flex items-center gap-2.5 text-foreground hover:opacity-90 transition-opacity rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring select-none shrink-0"
            >
              <span
                aria-hidden="true"
                className="size-3 rounded-[3px] bg-brand shrink-0 transition-transform duration-150 group-hover:scale-110"
              />
              <span className="text-[15px] font-bold tracking-tight leading-none">Tracklist</span>
            </Link>

            <NavTabs />
          </div>

          {/* Center: Single Search / Command Trigger */}
          <div className="hidden md:flex items-center justify-center">
            <button
              type="button"
              onClick={openSearch}
              className="flex items-center justify-between w-64 lg:w-89 h-8.5 px-3.5 rounded-lg bg-popover hover:bg-card border border-input hover:border-muted-foreground/40 text-muted-foreground hover:text-foreground text-xs transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="truncate">Search movies, shows, games...</span>
              </span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-chrome border border-border text-foreground/80 shrink-0 ml-2">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Right: Mobile search + User account menu */}
          <div className="flex items-center justify-end gap-2.5 h-full">
            <button
              type="button"
              onClick={openSearch}
              aria-label="Search media"
              className="md:hidden flex items-center justify-center size-8.5 rounded-lg border border-input bg-popover hover:bg-card text-muted-foreground hover:text-foreground transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring select-none"
            >
              <Search className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>

            <NavActions user={user} isAdmin={isAdmin} />
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <MobileNav />

      {/* Global Search Dialog */}
      <SearchModal />
    </>
  );
}
