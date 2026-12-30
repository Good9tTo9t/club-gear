"use client";

import AvailabilityCalendar from "@/components/client/AvailabilityCalendar";
import EquipmentImage from "@/components/client/EquipmentImage";
import { fieldClass, Message } from "@/components/client/States";
import { Button } from "@/components/client/ui/button";
import { Separator } from "@/components/client/ui/separator";
import { api, errorText, type Equipment, type Loan } from "@/lib/api";
import { addDays, dayCount, isDate, MAX_LOAN_DAYS, today } from "@/lib/dates";
import { useSession } from "@/lib/session";
import { ArrowLeft, MapPin, Minus, Plus, Wrench } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

export default function EquipmentPage() {
  const params = useSearchParams();
  const router = useRouter();
  const { user, loading: sessionLoading } = useSession();
  const id = Number(params.get("id"));

  const [data, setData] = useState<{ item: Equipment; loans: Loan[] } | null>(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [pickingEnd, setPickingEnd] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [purpose, setPurpose] = useState("");
  const [sending, setSending] = useState(false);

  const fromParam = params.get("from");
  const toParam = params.get("to");

  const load = useCallback(() => {
    if (!id) return setError("This link is missing the equipment number.");
    api<{ item: Equipment; loans: Loan[] }>(`/equipment/${id}`)
      .then(setData)
      .catch((e) => setError(errorText(e)));
  }, [id]);

  useEffect(load, [load]);

  useEffect(() => {
    const day = today();
    const from = isDate(fromParam) && fromParam >= day ? fromParam : day;
    setNow(day);
    setStart(from);
    setEnd(isDate(toParam) && toParam >= from ? toParam : from);
  }, [fromParam, toParam]);

  if (error)
    return (
      <Message
        title="Equipment not found"
        action={
          <Button asChild>
            <Link href="/">Browse equipment</Link>
          </Button>
        }
      >
        {error}
      </Message>
    );
  if (!data || !now)
    return <div className="container mx-auto my-10 h-96 rounded-xl bg-gray-100 animate-pulse" />;

  const { item, loans } = data;
  const usable = item.quantity - item.in_repair;
  const freeOn = (date: string) =>
    Math.max(
      0,
      usable -
        loans
          .filter((l) => l.start_date <= date && l.end_date >= date)
          .reduce((sum, l) => sum + l.quantity, 0),
    );

  const days = dayCount(start, end);
  const tooLong = days > MAX_LOAN_DAYS;
  // The free count for the whole range is the lowest day in it.
  const free = tooLong
    ? 0
    : Math.min(...Array.from({ length: days }, (_, i) => freeOn(addDays(start, i))));
  const amount = Math.max(1, Math.min(quantity, free));

  const pick = (date: string) => {
    if (pickingEnd && date >= start) {
      setEnd(date);
      setPickingEnd(false);
    } else {
      setStart(date);
      setEnd(date);
      setPickingEnd(true);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      const next = `/equipment/?id=${id}&from=${start}&to=${end}`;
      router.push(`/login/?next=${encodeURIComponent(next)}`);
      return;
    }
    setSending(true);
    try {
      await api("/requests", "POST", {
        equipment_id: id,
        quantity: amount,
        start_date: start,
        end_date: end,
        purpose,
      });
      toast.success("Request sent. An officer will review it.");
      router.push("/my-requests/");
    } catch (e) {
      toast.error(errorText(e));
      load(); // someone else may have taken the units
      setSending(false);
    }
  };

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        href={`/?from=${start}&to=${end}`}
        className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        All equipment
      </Link>

      <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
        <div className="space-y-6">
          <EquipmentImage
            src={item.image_url}
            alt={item.name}
            category={item.category}
            className="aspect-[4/3] w-full rounded-xl shadow-lg"
          />
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{item.category}</p>
            <h1 className="text-3xl lg:text-4xl font-bold">{item.name}</h1>
            <p className="text-muted-foreground leading-relaxed">{item.description}</p>
            <ul className="space-y-2 text-sm">
              {item.location && (
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-primary" aria-hidden />
                  Pick up at: {item.location}
                </li>
              )}
              <li className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-primary" aria-hidden />
                {item.quantity} owned{item.in_repair > 0 && `, ${item.in_repair} in repair`}
                <Link
                  href={`/report/?id=${item.id}`}
                  className="ml-1 underline underline-offset-4 hover:text-amber-700"
                >
                  Report a problem
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <form
          onSubmit={submit}
          className="h-fit rounded-xl border border-border p-5 sm:p-6 shadow-sm space-y-5"
        >
          <div>
            <h2 className="text-lg font-semibold">Choose your dates</h2>
            <p className="text-sm text-muted-foreground">
              {pickingEnd
                ? "Now click the return date."
                : `Click a borrow date, then a return date. Up to ${MAX_LOAN_DAYS} days.`}
            </p>
          </div>

          <AvailabilityCalendar
            now={now}
            start={start}
            end={end}
            freeOn={freeOn}
            onPick={pick}
          />

          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-medium">
              Borrow date
              <input
                type="date"
                required
                min={now}
                value={start}
                onChange={(e) => {
                  if (!e.target.value) return;
                  setStart(e.target.value);
                  if (end < e.target.value) setEnd(e.target.value);
                  setPickingEnd(false);
                }}
                className={`${fieldClass} mt-1`}
              />
            </label>
            <label className="text-sm font-medium">
              Return date
              <input
                type="date"
                required
                min={start}
                max={addDays(start, MAX_LOAN_DAYS - 1)}
                value={end}
                onChange={(e) => {
                  if (!e.target.value) return;
                  setEnd(e.target.value);
                  setPickingEnd(false);
                }}
                className={`${fieldClass} mt-1`}
              />
            </label>
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium" id="quantity-label">
                Quantity
              </p>
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {tooLong
                  ? `A loan can last at most ${MAX_LOAN_DAYS} days`
                  : free
                    ? `${free} available for ${days} ${days === 1 ? "day" : "days"}`
                    : "None available on these dates"}
              </p>
            </div>
            <div
              className="flex items-center border border-border rounded-lg"
              role="group"
              aria-labelledby="quantity-label"
            >
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Fewer"
                disabled={amount <= 1}
                onClick={() => setQuantity(amount - 1)}
              >
                <Minus />
              </Button>
              <span className="min-w-10 text-center font-medium tabular-nums">{amount}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="More"
                disabled={amount >= free}
                onClick={() => setQuantity(amount + 1)}
              >
                <Plus />
              </Button>
            </div>
          </div>

          <label className="block text-sm font-medium">
            What is it for?
            <input
              required={!!user}
              maxLength={200}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Example: Friday practice"
              className={`${fieldClass} mt-1`}
            />
          </label>

          <Button size="lg" className="w-full" disabled={!free || sending || sessionLoading}>
            {sending ? "Sending..." : user ? "Request to borrow" : "Sign in to borrow"}
          </Button>
        </form>
      </div>
    </div>
  );
}
