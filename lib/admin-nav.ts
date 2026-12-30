import { ClipboardList, LayoutDashboard, Package, Users, Wrench } from "lucide-react";

export const adminNav = [
  { href: "/admin/", title: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/equipment/", title: "Equipment", icon: Package },
  { href: "/admin/requests/", title: "Loan requests", icon: ClipboardList },
  { href: "/admin/reports/", title: "Problem reports", icon: Wrench },
  { href: "/admin/accounts/", title: "Accounts", icon: Users },
];
