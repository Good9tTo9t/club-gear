import { Button } from "@/components/client/ui/button";
import { Card, CardContent } from "@/components/client/ui/card";
import type { Equipment } from "@/lib/api";
import { CalendarPlus } from "lucide-react";
import Link from "next/link";
import EquipmentImage from "./EquipmentImage";
import { Pill } from "./StatusBadge";

export default function EquipmentCard({
  item,
  from,
  to,
}: {
  item: Equipment;
  from: string;
  to: string;
}) {
  const href = `/equipment/?id=${item.id}&from=${from}&to=${to}`;
  const free = item.available > 0;

  return (
    <Card className="group overflow-hidden bg-card border-border hover:shadow-lg transition-shadow duration-300">
      <Link href={href} tabIndex={-1} aria-hidden className="block overflow-hidden">
        <EquipmentImage
          src={item.image_url}
          alt=""
          category={item.category}
          className="aspect-[4/3] w-full transition-transform duration-300 group-hover:scale-105"
        />
      </Link>
      <CardContent className="p-4 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-semibold">
              <Link href={href} className="hover:text-amber-700 transition-colors">
                {item.name}
              </Link>
            </h2>
            <p className="text-sm text-muted-foreground">{item.category}</p>
          </div>
          <Pill tone={free ? "green" : "red"}>
            {free ? `${item.available} of ${item.quantity} available` : "None available"}
          </Pill>
        </div>
        <Button className="w-full" variant={free ? "default" : "outline"} asChild>
          <Link href={href}>
            <CalendarPlus />
            {free ? "Request to borrow" : "See other dates"}
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
