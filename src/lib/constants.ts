import type { LucideIcon } from "lucide-react";
import {
  CircleUserRound,
  LayoutDashboard,
  ReceiptText,
  Settings,
  Users,
  WalletCards,
} from "lucide-react";

export const appNavigation: Array<{
  href: string;
  label: string;
  icon: LucideIcon;
}> = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    href: "/friends",
    label: "Friends",
    icon: Users,
  },
  {
    href: "/groups",
    label: "Groups",
    icon: WalletCards,
  },
  {
    href: "/expenses",
    label: "Expenses",
    icon: ReceiptText,
  },
  {
    href: "/profile",
    label: "Profile",
    icon: CircleUserRound,
  },
  {
    href: "/settings",
    label: "Settings",
    icon: Settings,
  },
];

export const splitTypeOptions = [
  {
    value: "equal",
    label: "Equal Split",
    description: "Split the amount evenly across every selected participant.",
  },
  {
    value: "percentage",
    label: "Percentage Split",
    description: "Assign each participant a percent share that totals 100%.",
  },
  {
    value: "exact",
    label: "Exact Amount Split",
    description: "Enter the precise amount each participant owes.",
  },
] as const;

export const currencyOptions = [
  { value: "USD", label: "US Dollar (USD)" },
  { value: "INR", label: "Indian Rupee (INR)" },
  { value: "EUR", label: "Euro (EUR)" },
  { value: "GBP", label: "British Pound (GBP)" },
  { value: "CAD", label: "Canadian Dollar (CAD)" },
  { value: "AUD", label: "Australian Dollar (AUD)" },
] as const;

export const themeOptions = [
  { value: "system", label: "Follow system" },
  { value: "light", label: "Always light" },
  { value: "dark", label: "Always dark" },
] as const;

export const acceptedReceiptTypes = [
  "image/jpeg",
  "image/png",
  "application/pdf",
];

export const receiptBucketName = "expense-bills";
