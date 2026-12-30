"use client";

import EquipmentCard from "@/components/client/EquipmentCard";
import { fieldClass, Message } from "@/components/client/States";
import { Button } from "@/components/client/ui/button";
import { api, errorText, type Equipment } from "@/lib/api";
import { addDays, isDate, today } from "@/lib/dates";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function CatalogPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [equipment, setEquipment] = useState<Equipment[] | null>(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState("");

  // The page is pre-rendered at build time, so "today" is only known in the browser.
  useEffect(() => setNow(today()), []);

  const fromParam = params.get("from");
  const toParam = params.get("to");
  const from = isDate(fromParam) && fromParam >= now ? fromParam : now;
  const to = isDate(toParam) && toParam >= from ? toParam : from;
  const query = (params.get("q") ?? "").toLowerCase();
  const category = params.get("category") ?? "";
  const freeOnly = params.get("free") === "1";

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    router.replace(`/?${next}`, { scroll: false });
  };

  useEffect(() => {
    if (!from) return;
    let stale = false;
    api<{ equipment: Equipment[] }>(`/equipment?from=${from}&to=${to}`)
      .then((data) => {
        if (stale) return;
        setEquipment(data.equipment);
        setError("");
      })
      .catch((e) => !stale && setError(errorText(e)));
    return () => {
      stale = true;
    };
  }, [from, to]);

  const categories = [...new Set(equipment?.map((e) => e.category))];
  const shown = equipment?.filter(
    (e) =>
      (!category || e.category === category) &&
      (!freeOnly || e.available > 0) &&
      (!query || `${e.name} ${e.category} ${e.description}`.toLowerCase().includes(query)),
  );

  return (
    <div className="px-4 lg:px-8">
      <div className="text-center mx-auto pt-10 pb-8 sm:pt-14 space-y-3">
        <h1 className="text-4xl font-semibold tracking-tight text-balance xl:text-5xl xl:tracking-tighter">
          Borrow club equipment
        </h1>
        <p className="text-base max-w-2xl mx-auto text-balance text-muted-foreground sm:text-lg">
          Pick your dates to see what is free, then send a request to the club officers.
        </p>
      </div>

      <div className="max-w-7xl mx-auto mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
          {["", ...categories].map((c) => (
            <button
              key={c}
              onClick={() => update({ category: c })}
              aria-pressed={category === c}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                category === c
                  ? "border-gray-900 bg-gray-900 text-white"
                  : "border-border bg-background hover:bg-accent"
              }`}
            >
              {c || "All"}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm font-medium">
            Borrow date
            <input
              type="date"
              className={`${fieldClass} mt-1 block`}
              value={from}
              min={now}
              onChange={(e) =>
                e.target.value &&
                update({ from: e.target.value, to: to < e.target.value ? e.target.value : to })
              }
            />
          </label>
          <label className="text-sm font-medium">
            Return date
            <input
              type="date"
              className={`${fieldClass} mt-1 block`}
              value={to}
              min={from}
              max={from && addDays(from, 13)}
              onChange={(e) => e.target.value && update({ from, to: e.target.value })}
            />
          </label>
          <label className="flex items-center gap-2 py-2 text-sm font-medium">
            <input
              type="checkbox"
              className="h-4 w-4 accent-amber-500"
              checked={freeOnly}
              onChange={(e) => update({ free: e.target.checked ? "1" : "" })}
            />
            Only show available
          </label>
        </div>
      </div>

      <div className="max-w-7xl mx-auto">
        {error ? (
          <Message title="Equipment could not be loaded">{error}</Message>
        ) : !shown ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading equipment">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-96 rounded-xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <Message
            title="No equipment matches"
            action={
              <Button variant="outline" onClick={() => router.replace("/", { scroll: false })}>
                Clear filters
              </Button>
            }
          >
            Try other dates, another category or a different search word.
          </Message>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((item) => (
              <EquipmentCard key={item.id} item={item} from={from} to={to} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
