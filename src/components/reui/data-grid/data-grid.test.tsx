import { expect, test } from "bun:test";

import { useTable } from "@tanstack/react-table";
import { renderToStaticMarkup } from "react-dom/server";

import { DataGrid, dataGridFeatures } from "./data-grid";
import { DataGridPagination } from "./data-grid-pagination";
import { DataGridTable } from "./data-grid-table";

function LastPage() {
  const table = useTable({
    features: dataGridFeatures,
    columns: [{ accessorKey: "email", header: "E-mail", cell: ({ row }) => row.original.email }],
    data: [{ email: "ana@example.org" }],
    manualPagination: true,
    manualFiltering: true,
    rowCount: 21,
    state: { pagination: { pageIndex: 1, pageSize: 20 } },
  });

  return (
    <DataGrid table={table} recordCount={21}>
      <DataGridTable label="Usuários" />
      <DataGridPagination
        label="Navegação"
        renderLink={(page, direction) => <a href={"?pagina=" + page}>{direction}</a>}
      />
    </DataGrid>
  );
}

test("ReUI shows the last server page without paginating its rows again", () => {
  const html = renderToStaticMarkup(<LastPage />);
  expect(html).toContain('scope="row"');
  expect(html).toContain("ana@example.org");
  expect(html).toContain("Página 2 de 2");
  expect(html).toContain('href="?pagina=1"');
  expect(html).not.toContain('href="?pagina=3"');
});
