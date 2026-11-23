"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  Car,
  FileWarning,
  ClipboardCheck,
  Shield,
  Users,
  MapPin,
  AlertTriangle,
  ScrollText,
  IndianRupee,
  LogOut,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  href: string;
  icon: React.ReactNode;
  emoji: string;
  roles: string[];
};

const NAV_ITEMS: NavItem[] = [
  {
    label: "Find Parking",
    href: "/find-parking",
    icon: <Car className="h-5 w-5" />,
    emoji: "🅿️",
    roles: ["ADMIN", "OWNER", "ENFORCEMENT", "REVIEWER", "FINANCE"],
  },
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: <LayoutDashboard className="h-5 w-5" />,
    emoji: "🏠",
    roles: ["OWNER"],
  },
  {
    label: "Report Violation",
    href: "/enforcement",
    icon: <FileWarning className="h-5 w-5" />,
    emoji: "🚨",
    roles: ["ENFORCEMENT", "ADMIN"],
  },
  {
    label: "My Reports",
    href: "/enforcement/history",
    icon: <ScrollText className="h-5 w-5" />,
    emoji: "📋",
    roles: ["ENFORCEMENT"],
  },
  {
    label: "Review Queue",
    href: "/review",
    icon: <ClipboardCheck className="h-5 w-5" />,
    emoji: "✅",
    roles: ["REVIEWER", "ADMIN"],
  },
  {
    label: "Appeals",
    href: "/review/appeals",
    icon: <Shield className="h-5 w-5" />,
    emoji: "⚖️",
    roles: ["REVIEWER", "ADMIN"],
  },
  {
    label: "Users",
    href: "/admin/users",
    icon: <Users className="h-5 w-5" />,
    emoji: "👥",
    roles: ["ADMIN"],
  },
  {
    label: "Zones",
    href: "/admin/zones",
    icon: <MapPin className="h-5 w-5" />,
    emoji: "📍",
    roles: ["ADMIN"],
  },
  {
    label: "Violation Types",
    href: "/admin/violation-types",
    icon: <AlertTriangle className="h-5 w-5" />,
    emoji: "⚠️",
    roles: ["ADMIN"],
  },
  {
    label: "Vehicles",
    href: "/admin/vehicles",
    icon: <Car className="h-5 w-5" />,
    emoji: "🚗",
    roles: ["ADMIN"],
  },
  {
    label: "Audit Log",
    href: "/admin/audit",
    icon: <ScrollText className="h-5 w-5" />,
    emoji: "📜",
    roles: ["ADMIN"],
  },
  {
    label: "Finance",
    href: "/finance",
    icon: <IndianRupee className="h-5 w-5" />,
    emoji: "💰",
    roles: ["FINANCE", "ADMIN"],
  },
];

interface SidebarProps {
  userRole: string;
  userName: string;
}

export function Sidebar({ userRole, userName }: SidebarProps) {
  const pathname = usePathname();

  const visibleItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(userRole)
  );

  const roleEmoji: Record<string, string> = {
    ADMIN: "👑",
    ENFORCEMENT: "🛡️",
    REVIEWER: "🔍",
    OWNER: "🎓",
    FINANCE: "💼",
  };

  return (
    <aside className="flex h-screen w-64 flex-col bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-lg shadow-blue-500/25">
          <Car className="h-5 w-5 text-white" />
        </div>
        <div>
          <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            ParkWise
          </span>
          <span className="block text-[10px] text-slate-400 -mt-0.5 tracking-wider uppercase">
            Campus Parking
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
          Navigation
        </p>
        <ul className="space-y-0.5">
          {visibleItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                    isActive
                      ? "bg-gradient-to-r from-blue-600/80 to-purple-600/60 text-white shadow-lg shadow-blue-500/20"
                      : "text-slate-400 hover:bg-white/5 hover:text-white"
                  )}
                >
                  <span className="text-base">{item.emoji}</span>
                  {item.label}
                  {isActive && (
                    <Sparkles className="h-3 w-3 ml-auto text-blue-300 animate-pulse" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Parking Quick Stats */}
      <div className="mx-3 mb-3 rounded-xl bg-white/5 border border-white/10 p-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
          🅿️ Campus Status
        </p>
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-lg bg-green-500/10 p-1.5">
            <p className="text-xs font-bold text-green-400">Open</p>
            <p className="text-[10px] text-slate-500">5 Zones</p>
          </div>
          <div className="rounded-lg bg-amber-500/10 p-1.5">
            <p className="text-xs font-bold text-amber-400">Active</p>
            <p className="text-[10px] text-slate-500">Pilot Mode</p>
          </div>
        </div>
      </div>

      {/* User footer */}
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg">{roleEmoji[userRole] || "👤"}</span>
            <div>
              <p className="text-sm font-medium text-white">{userName}</p>
              <p className="text-[11px] text-slate-400 font-medium">{userRole}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-colors"
            title="Sign out / Switch account"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
