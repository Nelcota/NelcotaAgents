// ReUI Data Grid pagination with route links instead of local page changes.
import type { ReactNode } from "react";

import { useDataGrid } from "./data-grid";

type DataGridPaginationProps = {
  label: string;
  className?: string;
  renderLink: (page: number, direction: "previous" | "next") => ReactNode;
};

export function DataGridPagination({ label, className, renderLink }: DataGridPaginationProps) {
  const { table } = useDataGrid();
  const pageIndex = table.state.pagination.pageIndex;
  const pageCount = table.getPageCount();
  if (pageCount <= 1) {
    return null;
  }

  return (
    <nav className={className} data-slot="data-grid-pagination" aria-label={label}>
      {pageIndex > 0 && renderLink(pageIndex, "previous")}
      <span>
        Página {pageIndex + 1} de {pageCount}
      </span>
      {pageIndex + 1 < pageCount && renderLink(pageIndex + 2, "next")}
    </nav>
  );
}
