import type { LoanRequest, Report } from "@/lib/api";
import { today } from "@/lib/dates";

const tones = {
  amber: "bg-amber-100 text-amber-900",
  green: "bg-green-100 text-green-800",
  blue: "bg-blue-100 text-blue-800",
  red: "bg-red-100 text-red-800",
  gray: "bg-gray-100 text-gray-700",
};

export function Pill({ tone, children }: { tone: keyof typeof tones; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function RequestBadge({ request }: { request: LoanRequest }) {
  if (request.overdue) return <Pill tone="red">Overdue</Pill>;
  switch (request.status) {
    case "pending":
      return <Pill tone="amber">Waiting for approval</Pill>;
    case "approved":
      return request.start_date <= today() ? (
        <Pill tone="blue">On loan</Pill>
      ) : (
        <Pill tone="green">Approved</Pill>
      );
    case "rejected":
      return <Pill tone="red">Rejected</Pill>;
    case "returned":
      return <Pill tone="gray">Returned</Pill>;
    case "cancelled":
      return <Pill tone="gray">Cancelled</Pill>;
  }
}

export function ReportBadge({ status }: { status: Report["status"] }) {
  if (status === "open") return <Pill tone="amber">Received</Pill>;
  if (status === "in_repair") return <Pill tone="blue">In repair</Pill>;
  return <Pill tone="green">Resolved</Pill>;
}
