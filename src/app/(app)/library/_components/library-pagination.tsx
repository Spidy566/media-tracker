"use client";

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

function getPaginationRange(current: number, total: number): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages: (number | "...")[] = [];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  pages.push(1);
  if (start > 2) pages.push("...");

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (end < total - 1) pages.push("...");
  pages.push(total);
  return pages;
}

interface LibraryPaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function LibraryPagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: LibraryPaginationProps) {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  const paginationRange = getPaginationRange(currentPage, totalPages);

  return (
    <div className="mt-10 mb-6 md:mb-10 flex flex-col items-center justify-center gap-3">
      <span className="text-xs text-muted-foreground font-mono tabular-nums">
        Showing {startItem}–{endItem} of {totalItems}
      </span>

      <Pagination>
        <PaginationContent className="gap-2 sm:gap-1.5">
          <PaginationItem>
            <PaginationPrevious
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1}
            />
          </PaginationItem>

          {/* Compact page indicator on mobile only */}
          <PaginationItem className="sm:hidden px-2">
            <span className="text-xs text-foreground font-mono tabular-nums">
              Page {currentPage} of {totalPages}
            </span>
          </PaginationItem>

          {/* Full page links on sm+ */}
          {paginationRange.map((page, index) => {
            if (page === "...") {
              const ellipsisKey = index < 3 ? "ellipsis-left" : "ellipsis-right";
              return (
                <PaginationItem key={ellipsisKey} className="hidden sm:list-item">
                  <PaginationEllipsis />
                </PaginationItem>
              );
            }

            return (
              <PaginationItem key={page} className="hidden sm:list-item">
                <PaginationLink
                  isActive={page === currentPage}
                  aria-label={`Page ${page}`}
                  onClick={() => onPageChange(page)}
                >
                  {page}
                </PaginationLink>
              </PaginationItem>
            );
          })}

          <PaginationItem>
            <PaginationNext
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
