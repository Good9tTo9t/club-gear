export interface User {
  id: number;
  username: string;
  name: string;
  role: "member" | "officer";
  is_demo: number;
}

export interface Account extends User {
  active: number;
  created_at: string;
  active_loans: number;
}

export interface Equipment {
  id: number;
  name: string;
  category: string;
  description: string;
  location: string;
  image_url: string;
  quantity: number;
  in_repair: number;
  on_loan: number;
  available: number;
}

export interface Loan {
  start_date: string;
  end_date: string;
  quantity: number;
}

export type RequestStatus = "pending" | "approved" | "rejected" | "returned" | "cancelled";

export interface LoanRequest extends Loan {
  id: number;
  equipment_id: number;
  equipment_name: string;
  image_url: string;
  category: string;
  user_name: string;
  username: string;
  purpose: string;
  status: RequestStatus;
  decision_note: string;
  returned_at: string | null;
  overdue: number;
}

export interface Report {
  id: number;
  equipment_id: number;
  equipment_name: string;
  equipment_quantity: number;
  user_name: string;
  username: string;
  description: string;
  status: "open" | "in_repair" | "resolved";
  units_out: number;
  resolution_note: string;
  created_at: string;
}

/** Calls the API and throws an Error with a readable message when it fails. */
export async function api<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Cannot reach the server. Check your connection and try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? "Something went wrong. Please try again.");
  return data as T;
}

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong. Please try again.";
