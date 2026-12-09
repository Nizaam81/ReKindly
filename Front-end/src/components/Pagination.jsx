import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({
  currentPage,
  pageCount,
  pageSize,
  total,
  label,
  onPageChange,
}) {
  if (pageCount <= 1) return null;

  const pages = pageCount <= 5
    ? Array.from({ length: pageCount }, (_, index) => index + 1)
    : currentPage <= 3
      ? [1, 2, 3, 4, 5, "ellipsis-end", pageCount]
      : currentPage >= pageCount - 2
        ? [1, "ellipsis-start", ...Array.from({ length: 5 }, (_, index) => pageCount - 4 + index)]
        : [1, "ellipsis-start", currentPage - 1, currentPage, currentPage + 1, "ellipsis-end", pageCount];
  const firstItem = (currentPage - 1) * pageSize + 1;
  const lastItem = Math.min(currentPage * pageSize, total);

  return (
    <nav className="address-pagination" aria-label={`${label} pages`}>
      <span className="address-pagination__range" aria-live="polite">
        Showing {firstItem}–{lastItem} of {total}
      </span>
      <div className="address-pagination__controls">
        <button
          className="address-pagination__button"
          type="button"
          aria-label="Previous page"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
        >
          <ChevronLeft size={15} />
        </button>
        {pages.map((page) => (
          typeof page === "number" ? (
            <button
              className={`address-pagination__button${page === currentPage ? " address-pagination__button--current" : ""}`}
              type="button"
              key={page}
              aria-label={`Page ${page}`}
              aria-current={page === currentPage ? "page" : undefined}
              onClick={() => onPageChange(page)}
            >
              {page}
            </button>
          ) : <span className="address-pagination__ellipsis" key={page}>…</span>
        ))}
        <button
          className="address-pagination__button"
          type="button"
          aria-label="Next page"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === pageCount}
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </nav>
  );
}
