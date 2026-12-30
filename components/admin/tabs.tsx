import { cn } from "@/lib/utils";

interface TabsProps<T extends string> {
  options: { id: T; label: string; count?: number }[];
  value: T;
  onChange: (id: T) => void;
}

export function Tabs<T extends string>({ options, value, onChange }: TabsProps<T>) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by status">
      {options.map((o) => (
        <button
          key={o.id}
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
            value === o.id
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1.5 tabular-nums">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}
