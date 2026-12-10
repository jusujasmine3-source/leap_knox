"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";

export interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  className?: string;
}

/**
 * Simple client-side pagination control.
 * Shows previous/next buttons and page info.
 */
export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  className = "",
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const canPrev = page > 1;
  const canNext = page < totalPages;

  return (
    <div
      className={`flex items-center justify-between gap-4 px-6 py-4 border-t border-border text-sm ${className}`}
    >
      <div className="flex items-center gap-1 text-text-muted">
        Showing{" "}
        <span className="font-medium text-text">
          {Math.min((page - 1) * pageSize + 1, total)}
        </span>{" "}
        to{" "}
        <span className="font-medium text-text">
          {Math.min(page * pageSize, total)}
        </span>{" "}
        of <span className="font-medium text-text">{total}</span>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={!canPrev}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={16} /> Prev
        </Button>
        <span className="text-text-subtle">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={!canNext}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight size={16} />
        </Button>
      </div>
    </div>
  );
}