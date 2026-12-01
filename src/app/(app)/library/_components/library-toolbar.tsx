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
  hasActiveFilters,
  searchInputRef,
  onTabChange,
  onMediumChange,
  onSortChange,
  onSearchChange,
  onClearFilters,
}: LibraryToolbarProps) {
  return (
    <div className="sticky top-20 z-20 bg-background/95 backdrop-blur-md pb-3 pt-1 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 space-y-3 border-b border-border">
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
        <div className="flex items-center gap-2.5">
          <Select
            value={mediumFilter}
            onValueChange={(val) => onMediumChange(val as LibraryMediumFilter)}
          >
            <SelectTrigger aria-label="Filter by Medium">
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
            <button
              type="button"
              onClick={onClearFilters}
              className="text-xs text-muted-foreground hover:text-foreground transition cursor-pointer underline underline-offset-4"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search
              aria-hidden="true"
              className="absolute left-3 top-2.5 size-4 text-muted-foreground pointer-events-none z-10"
            />
            <Input
              ref={searchInputRef}
              type="text"
              value={searchInput}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search library (/)"
              aria-label="Search library"
              className="pl-9 pr-7"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-2 top-2.5 p-0.5 rounded text-muted-foreground hover:text-foreground transition cursor-pointer z-10"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <Select value={sortBy} onValueChange={(val) => onSortChange(val as LibrarySortOption)}>
            <SelectTrigger aria-label="Sort library">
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
