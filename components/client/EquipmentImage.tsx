"use client";

import { categoryVisual } from "@/lib/categories";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

interface Props {
  src: string;
  alt: string;
  category: string;
  className?: string;
}

/** Equipment photo. Shows the category icon when there is no photo or it fails to load. */
export default function EquipmentImage({ src, alt, category, className }: Props) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const { icon: Icon } = categoryVisual(category);

  if (!src || failed)
    return (
      <div className={cn("flex items-center justify-center bg-accent", className)}>
        <Icon className="h-1/4 w-1/4 min-h-6 min-w-6 text-primary" aria-hidden />
      </div>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn("object-cover bg-muted", className)}
    />
  );
}
