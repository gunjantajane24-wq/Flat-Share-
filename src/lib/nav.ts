import { Home, Users, Receipt, CalendarCheck, ArrowLeftRight, LayoutDashboard, Sparkles } from "lucide-react";

export type PageId = "onboarding" | "dashboard" | "flatmates" | "expenses" | "chores" | "settle";

export const NAV_ITEMS: { id: PageId; label: string; icon: typeof Home; hint: string }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, hint: "Overview" },
  { id: "flatmates", label: "Flatmates", icon: Users, hint: "Manage who lives here" },
  { id: "expenses", label: "Expenses", icon: Receipt, hint: "Pro-rated bills" },
  { id: "chores", label: "Chores", icon: CalendarCheck, hint: "Rotating schedule" },
  { id: "settle", label: "Settle Up", icon: ArrowLeftRight, hint: "UPI settlement" },
];

export { Home, Sparkles };
