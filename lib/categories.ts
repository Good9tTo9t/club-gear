import { Camera, Dumbbell, Headphones, Package, Tent, Users, type LucideIcon } from "lucide-react";

export const CATEGORIES = ["Sports", "Audio", "Photo & Video", "Events", "Outdoor", "Other"];

const visuals: Record<string, { icon: LucideIcon; gradient: string }> = {
  Sports: { icon: Dumbbell, gradient: "from-amber-500 to-orange-600" },
  Audio: { icon: Headphones, gradient: "from-violet-500 to-purple-600" },
  "Photo & Video": { icon: Camera, gradient: "from-sky-500 to-blue-600" },
  Events: { icon: Users, gradient: "from-rose-500 to-pink-600" },
  Outdoor: { icon: Tent, gradient: "from-emerald-500 to-teal-600" },
};

export const categoryVisual = (category: string) =>
  visuals[category] ?? { icon: Package, gradient: "from-slate-500 to-slate-600" };
