import { EmptyState } from "@/components/admin/ui/empty-state";
import { cn } from "@/lib/utils";

interface Column<T> {
  header: string;
  cell: (row: T) => React.ReactNode;
  right?: boolean;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[] | null;
  empty: string;
}

/** The DropX product table, reused for every list. `rows` is null while loading. */
export function DataTable<T extends { id: number }>({ columns, rows, empty }: DataTableProps<T>) {
  if (!rows) return <div className="m-5 h-64 animate-pulse rounded-lg bg-muted" />;
  if (rows.length === 0) return <EmptyState className="m-4 py-12" title={empty} />;

  return (
    <div className="overflow-x-auto">
      <table className="data-table w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/50">
            {columns.map((c) => (
              <th
                key={c.header}
                className={cn("px-4 py-3 text-muted-foreground", c.right ? "text-right" : "text-left")}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-border hover:bg-muted/50">
              {columns.map((c) => (
                <td key={c.header} className={cn("px-4 py-3", c.right && "text-right")}>
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Two-line cell: main text with a smaller line below. */
export function Stacked({ main, sub }: { main: React.ReactNode; sub: React.ReactNode }) {
  return (
    <div className="min-w-32">
      <p className="font-medium">{main}</p>
      <p className="text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}
