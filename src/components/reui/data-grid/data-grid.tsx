// ReUI Data Grid. Keep only the features used by read-only, server-paginated grids.
// Sorting, editing and client row models are intentionally not registered.
import {
  columnFilteringFeature,
  columnVisibilityFeature,
  metaHelper,
  type ReactTable,
  rowPaginationFeature,
  tableFeatures,
} from "@tanstack/react-table";
import { createContext, type ReactNode, useContext } from "react";

export interface DataGridColumnMeta {
  cellClassName?: string;
}
export const dataGridFeatures = tableFeatures({
  columnVisibilityFeature,
  columnFilteringFeature,
  rowPaginationFeature,
  columnMeta: metaHelper<DataGridColumnMeta>(),
});
export type DataGridFeatures = typeof dataGridFeatures;
export type DataGridTableInstance<TData extends object> = ReactTable<DataGridFeatures, TData>;

interface DataGridProps<TData extends object> {
  table: DataGridTableInstance<TData>;
  children: ReactNode;
  recordCount: number;
  tableClassNames?: { base?: string };
}

type DataGridContextProps<TData extends object> = {
  table: DataGridTableInstance<TData>;
  props: Omit<DataGridProps<TData>, "children" | "table">;
};
const DataGridContext = createContext<DataGridContextProps<object> | undefined>(undefined);
export function useDataGrid() {
  const context = useContext(DataGridContext);
  if (context === undefined) {
    throw new Error("useDataGrid must be used within a DataGridProvider");
  }

  return context;
}

export function DataGrid<TData extends object>({
  table,
  children,
  ...props
}: DataGridProps<TData>) {
  // TanStack v9 makes TData invariant. As in ReUI, only the provider erases the row type.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- Cells receive their original typed rows through flexRender.
  const internalTable = table as unknown as DataGridTableInstance<object>;

  return (
    <DataGridContext.Provider value={{ table: internalTable, props }}>
      {children}
    </DataGridContext.Provider>
  );
}
