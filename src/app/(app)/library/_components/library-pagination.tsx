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
    <div className="mt-10 mb-16 flex flex-col items-center justify-center gap-3">
      <span className="text-xs text-muted-foreground font-mono tabular-nums">
        Showing {startItem}–{endItem} of {totalItems}
      </span>

      <Pagination>
        <PaginationContent>
          {/* Mobile View */}
          <div className="flex sm:hidden items-center gap-3">
            <PaginationItem>
              <PaginationPrevious
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage <= 1}
              />
            </PaginationItem>
            <span className="text-xs text-foreground font-mono tabular-nums">
              Page {currentPage} of {totalPages}
            </span>
            <PaginationItem>
              <PaginationNext
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage >= totalPages}
              />
            </PaginationItem>
          </div>

          {/* Desktop View */}
          <div className="hidden sm:flex items-center gap-1.5">
            <PaginationItem>
              <PaginationPrevious
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage <= 1}
              />
            </PaginationItem>

            {paginationRange.map((page, index) => {
              if (page === "...") {
                const ellipsisKey = index < 3 ? "ellipsis-left" : "ellipsis-right";
                return (
                  <PaginationItem key={ellipsisKey}>
                    <PaginationEllipsis />
                  </PaginationItem>
                );
              }

              return (
                <PaginationItem key={page}>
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
          </div>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
