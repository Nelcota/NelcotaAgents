// ReUI Data Grid table, reduced to its read-only server-paginated view.
// Keep real row headers and the same cells when the layout stacks on narrow screens.
import { flexRender } from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { useDataGrid } from "./data-grid";

export function DataGridTable({ label }: { label: string }) {
  const { table, props } = useDataGrid();

  return (
    <Table className={props.tableClassNames?.base} aria-label={label}>
      <TableHeader>
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id}>
            {group.headers.map((header) => (
              <TableHead scope="col" key={header.id} colSpan={header.colSpan}>
                {header.isPlaceholder
                  ? null
                  : flexRender(header.column.columnDef.header, header.getContext())}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id}>
            {row.getVisibleCells().map((cell, index) => {
              const content = flexRender(cell.column.columnDef.cell, cell.getContext());
              if (index === 0) {
                return (
                  <TableHead scope="row" key={cell.id}>
                    {content}
                  </TableHead>
                );
              }

              return (
                <TableCell key={cell.id} className={cell.column.columnDef.meta?.cellClassName}>
                  {content}
                </TableCell>
              );
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
