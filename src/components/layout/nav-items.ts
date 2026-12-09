import {
  Activity,
  BarChart3,
  Database,
  LayoutDashboard,
  ListOrdered,
  Swords,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** False until the page exists; rendered as a disabled item. */
  available: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Overview", icon: LayoutDashboard, available: true },
  { href: "/matches", label: "Matches", icon: ListOrdered, available: false },
  { href: "/champions", label: "Champions", icon: Swords, available: false },
  { href: "/performance", label: "Performance", icon: BarChart3, available: false },
  { href: "/activity", label: "Activity", icon: Activity, available: false },
  { href: "/pipeline", label: "Data Pipeline", icon: Database, available: false },
];
