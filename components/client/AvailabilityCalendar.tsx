"use client";

import { Button } from "@/components/client/ui/button";
import { addDays, dateRange, dayCount, longDate, MAX_DAYS_AHEAD, MAX_LOAN_DAYS, shortDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";

interface Props {
  now: string;
  start: string;
  end: string;
  /** Units free on a single day. */
  freeOn: (date: string) => number;
  onPick: (date: string) => void;
}

const DAYS_SHOWN = 35;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function AvailabilityCalendar({ now, start, end, freeOn, onPick }: Props) {
  // Five weeks starting from the current week, so the end of a month never shows an empty page.
  const firstSunday = addDays(now, -new Date(now).getUTCDay());
  const pageOf = (date: string) => Math.floor((dayCount(firstSunday, date) - 1) / DAYS_SHOWN);
  const [page, setPage] = useState(pageOf(start));
  const startPage = pageOf(start);
  useEffect(() => setPage(startPage), [startPage]);
  const lastDay = addDays(now, MAX_DAYS_AHEAD + MAX_LOAN_DAYS - 1);
  const first = addDays(firstSunday, page * DAYS_SHOWN);
  const days = Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(first, i));

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <p className="font-medium" aria-live="polite">
          {dateRange(first, days[DAYS_SHOWN - 1])}
        </p>
        <div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Earlier weeks"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Later weeks"
            disabled={days[DAYS_SHOWN - 1] >= lastDay}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-1 text-xs text-muted-foreground">
            {d}
          </div>
        ))}
        {days.map((date, i) => {
          const free = freeOn(date);
          const disabled = date < now || date > lastDay;
          const selected = date >= start && date <= end;
          return (
            <button
              key={date}
              type="button"
              disabled={disabled}
              onClick={() => onPick(date)}
              aria-pressed={selected}
              aria-label={`${longDate(date)}, ${free} available`}
              className={cn(
                "flex h-12 flex-col items-center justify-center rounded-lg text-sm tabular-nums transition-colors",
                disabled && "text-gray-300",
                !disabled && !selected && (free ? "bg-green-50 hover:bg-green-100" : "bg-red-50 hover:bg-red-100"),
                selected && !disabled && (free ? "bg-primary font-semibold" : "bg-red-600 text-white font-semibold"),
              )}
            >
              {i === 0 || date.endsWith("-01") ? shortDate(date) : Number(date.slice(8))}
              {!disabled && (
                <span className={cn("text-[11px] leading-none", !selected && (free ? "text-green-800" : "text-red-700"))}>
                  {free ? `${free} free` : "none"}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
