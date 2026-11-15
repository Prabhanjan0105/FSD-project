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
  DollarSign,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  href: string;
  icon: React.ReactNode;
  roles: string[];
};

const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: <LayoutDashboard className="h-5 w-5" />,
    roles: ["OWNER"],
  },
  {
    label: "Report Violation",
    href: "/enforcement",
    icon: <FileWarning className="h-5 w-5" />,
    roles: ["ENFORCEMENT", "ADMIN"],
  },
  {
    label: "My Reports",
    href: "/enforcement/history",
    icon: <ScrollText className="h-5 w-5" />,
    roles: ["ENFORCEMENT"],
  },
  {
    label: "Review Queue",
    href: "/review",
    icon: <ClipboardCheck className="h-5 w-5" />,
    roles: ["REVIEWER", "ADMIN"],
  },
  {
    label: "Appeals",
    href: "/review/appeals",
    icon: <Shield className="h-5 w-5" />,
    roles: ["REVIEWER", "ADMIN"],
  },
  {
    label: "Users",
    href: "/admin/users",
    icon: <Users className="h-5 w-5" />,
    roles: ["ADMIN"],
  },
  {
    label: "Zones",
    href: "/admin/zones",
    icon: <MapPin className="h-5 w-5" />,
    roles: ["ADMIN"],
  },
  {
    label: "Violation Types",
    href: "/admin/violation-types",
    icon: <AlertTriangle className="h-5 w-5" />,
    roles: ["ADMIN"],
  },
  {
    label: "Vehicles",
    href: "/admin/vehicles",
    icon: <Car className="h-5 w-5" />,
    roles: ["ADMIN"],
  },
  {
    label: "Audit Log",
    href: "/admin/audit",
    icon: <ScrollText className="h-5 w-5" />,
    roles: ["ADMIN"],
  },
  {
    label: "Finance",
    href: "/finance",
    icon: <DollarSign className="h-5 w-5" />,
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

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-gray-200 bg-white">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 border-b border-gray-200 px-6">
        <Car className="h-7 w-7 text-blue-600" />
        <span className="text-xl font-bold text-gray-900">Parkwise</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-4">
        <ul className="space-y-1">
          {visibleItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-blue-50 text-blue-700"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  )}
                >
                  {item.icon}
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User footer */}
      <div className="border-t border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900">{userName}</p>
            <p className="text-xs text-gray-500">{userRole}</p>
          </div>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors"
            title="Sign out / Switch account"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}

