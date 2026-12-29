"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { LibraryMediumFilter, LibraryTabType } from "./library-empty-state";

export type LibrarySortOption = "updated" | "rating" | "year" | "title";

const STATUS_TABS: Array<{ id: LibraryTabType; label: string }> = [
  { id: "all", label: "All" },
  { id: "want_to", label: "Queue" },
  { id: "doing", label: "In Progress" },
  { id: "done", label: "Done" },
];

const MEDIUM_OPTIONS: Array<{ value: LibraryMediumFilter; label: string }> = [
  { value: "all", label: "All Media" },
  { value: "movie", label: "Movies" },
  { value: "tv", label: "TV Series" },
  { value: "game", label: "Games" },
];

const SORT_OPTIONS: Array<{ value: LibrarySortOption; label: string }> = [
  { value: "updated", label: "Recently updated" },
  { value: "year", label: "Release year" },
  { value: "rating", label: "Highest rated" },
  { value: "title", label: "Title (A–Z)" },
];

interface LibraryToolbarProps {
  activeTab: LibraryTabType;
  mediumFilter: LibraryMediumFilter;
  sortBy: LibrarySortOption;
  searchInput: string;
  tabCounts: Record<LibraryTabType, number>;
  mediumCounts: Record<LibraryMediumFilter, number>;
  resultCount: number;
  hasActiveFilters: boolean;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onTabChange: (tab: LibraryTabType) => void;
  onMediumChange: (medium: LibraryMediumFilter) => void;
  onSortChange: (sort: LibrarySortOption) => void;
  onSearchChange: (query: string) => void;
  onClearFilters: () => void;
}

export function LibraryToolbar({
  activeTab,
  mediumFilter,
  sortBy,
  searchInput,
  tabCounts,
  mediumCounts,
  resultCount,
  hasActiveFilters,
  searchInputRef,
  onTabChange,
  onMediumChange,
  onSortChange,
  onSearchChange,
  onClearFilters,
}: LibraryToolbarProps) {
  return (
    <div className="sticky top-14.5 z-20 bg-background pb-3 pt-1 -mx-4 px-4 sm:-mx-6 sm:px-6 md:-mx-8 md:px-8 lg:-mx-11 lg:px-11 space-y-3 border-b border-border">
      {/* Status Underline Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => onTabChange(val as LibraryTabType)}
        className="w-full"
      >
        <TabsList variant="line">
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.id} value={tab.id}>
              <span>{tab.label}</span>
              <span className="tab-count text-xs font-mono tabular-nums">{tabCounts[tab.id]}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-3">
          <Select
            value={mediumFilter}
            onValueChange={(val) => onMediumChange(val as LibraryMediumFilter)}
          >
            <SelectTrigger aria-label="Filter by Medium" className="border-input bg-popover">
              <SelectValue placeholder="All Media" />
            </SelectTrigger>
            <SelectContent align="start">
              {MEDIUM_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} count={mediumCounts[opt.value]}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <>
              <span className="text-xs font-mono tabular-nums text-muted-foreground">
                {resultCount} {resultCount === 1 ? "match" : "matches"}
              </span>
              <button
                type="button"
                onClick={onClearFilters}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer underline underline-offset-4 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Clear filters
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-60">
            <Search
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none z-10"
            />
            <Input
              ref={searchInputRef}
              type="text"
              value={searchInput}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Escape") return;
                if (searchInput) {
                  e.preventDefault();
                  onSearchChange("");
                } else {
                  searchInputRef.current?.blur();
                }
              }}
              placeholder="Search library"
              aria-label="Search library"
              className="pl-8.5 pr-8 border-input bg-popover text-xs"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => {
                  onSearchChange("");
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring z-10"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-chrome border border-border text-muted-foreground pointer-events-none">
                /
              </kbd>
            )}
          </div>

          <Select value={sortBy} onValueChange={(val) => onSortChange(val as LibrarySortOption)}>
            <SelectTrigger aria-label="Sort library" className="border-input bg-popover">
              <SelectValue placeholder="Recently updated" />
            </SelectTrigger>
            <SelectContent align="end">
              {SORT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
