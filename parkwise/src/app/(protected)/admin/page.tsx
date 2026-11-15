import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import {
  FileWarning,
  ClipboardCheck,
  Users,
  MapPin,
  AlertTriangle,
  Car,
} from "lucide-react";
import Link from "next/link";

async function AdminGreeting() {
  const session = await auth();
  return (
    <p className="mt-1 text-gray-500">
      Welcome back, {session?.user?.name}. Manage your campus parking
      enforcement system.
    </p>
  );
}

function GreetingFallback() {
  return (
    <p className="mt-1 text-gray-500">
      Welcome back. Manage your campus parking enforcement system.
    </p>
  );
}

export default function AdminPage() {
  const cards = [
    {
      title: "Users",
      description: "Manage staff, reviewers, and vehicle owners",
      href: "/admin/users",
      icon: <Users className="h-6 w-6 text-blue-600" />,
      stat: "—",
    },
    {
      title: "Parking Zones",
      description: "Configure campus parking zones",
      href: "/admin/zones",
      icon: <MapPin className="h-6 w-6 text-green-600" />,
      stat: "—",
    },
    {
      title: "Violation Types",
      description: "Configure violation categories and fines",
      href: "/admin/violation-types",
      icon: <AlertTriangle className="h-6 w-6 text-orange-600" />,
      stat: "—",
    },
    {
      title: "Vehicles",
      description: "Import and manage vehicle records",
      href: "/admin/vehicles",
      icon: <Car className="h-6 w-6 text-purple-600" />,
      stat: "—",
    },
    {
      title: "Violations",
      description: "View all violation reports",
      href: "/review",
      icon: <FileWarning className="h-6 w-6 text-red-600" />,
      stat: "—",
    },
    {
      title: "Review Queue",
      description: "Pending reports awaiting review",
      href: "/review",
      icon: <ClipboardCheck className="h-6 w-6 text-yellow-600" />,
      stat: "—",
    },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Admin Dashboard
        </h1>
        <Suspense fallback={<GreetingFallback />}>
          <AdminGreeting />
        </Suspense>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Link key={card.href + card.title} href={card.href}>
            <Card className="transition-shadow hover:shadow-md cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  {card.title}
                </CardTitle>
                {card.icon}
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{card.stat}</div>
                <p className="text-xs text-gray-500 mt-1">
                  {card.description}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

