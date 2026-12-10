import { EmptyState, TableSkeleton } from "./Feedback";

export type ColumnAlign = "left" | "right" | "center";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  align?: ColumnAlign;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyFn: (row: T) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowClick?: (row: T) => void;
}

const ALIGN: Record<NonNullable<Column<unknown>["align"]>, string> = {
  left: "text-left",
  right: "text-right",
  center: "text-center",
};

export function DataTable<T>({
  columns,
  data,
  keyFn,
  loading = false,
  emptyTitle,
  emptyDescription,
  onRowClick,
}: DataTableProps<T>) {
  if (loading) return <TableSkeleton rows={4} />;
  if (data.length === 0)
    return (
      <EmptyState title={emptyTitle} description={emptyDescription} />
    );

  return (
    <div className="rounded-lg border border-border bg-surface overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-max border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-background/50">
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={`px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-text-muted ${ALIGN[c.align ?? "left"]}`}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((row) => (
              <tr
                key={keyFn(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className="cursor-pointer transition-colors hover:bg-background/50"
              >
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={`px-6 py-4 text-text ${ALIGN[c.align ?? "left"]} ${c.className ?? ""}`}
                  >
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}