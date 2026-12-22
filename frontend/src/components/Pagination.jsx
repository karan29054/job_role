import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.pages <= 1) return null;

  const { page, pages, total } = pagination;
  const pageNumbers = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(pages, page + 2);
  for (let i = start; i <= end; i += 1) {
    pageNumbers.push(i);
  }

  return (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-4">
      <div className="small text-muted-jc">
        Page <strong className="text-ink">{page}</strong> of{' '}
        <strong className="text-ink">{pages}</strong> ({total} total)
      </div>
      <nav aria-label="Pagination">
        <ul className="pagination pagination-sm mb-0 gap-1">
          <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
            <button
              type="button"
              className="page-link rounded border-jc d-flex align-items-center"
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>
          </li>
          {start > 1 && (
            <>
              <li className="page-item">
                <button
                  type="button"
                  className="page-link rounded border-jc"
                  onClick={() => onPageChange(1)}
                >
                  1
                </button>
              </li>
              {start > 2 && <li className="page-item disabled"><span className="page-link border-0 bg-transparent">…</span></li>}
            </>
          )}
          {pageNumbers.map((num) => (
            <li key={num} className={`page-item ${num === page ? 'active' : ''}`}>
              <button
                type="button"
                className="page-link rounded"
                onClick={() => onPageChange(num)}
                style={
                  num === page
                    ? { backgroundColor: '#2563eb', borderColor: '#2563eb', color: '#fff' }
                    : {}
                }
              >
                {num}
              </button>
            </li>
          ))}
          {end < pages && (
            <>
              {end < pages - 1 && <li className="page-item disabled"><span className="page-link border-0 bg-transparent">…</span></li>}
              <li className="page-item">
                <button
                  type="button"
                  className="page-link rounded border-jc"
                  onClick={() => onPageChange(pages)}
                >
                  {pages}
                </button>
              </li>
            </>
          )}
          <li className={`page-item ${page >= pages ? 'disabled' : ''}`}>
            <button
              type="button"
              className="page-link rounded border-jc d-flex align-items-center"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= pages}
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
