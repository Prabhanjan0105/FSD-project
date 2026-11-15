import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getRoleDefaultPath } from "@/lib/auth/permissions";
import type { Role } from "@prisma/client";

export const instant = false;

export default async function HomePage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  redirect(getRoleDefaultPath(session.user.role as Role));
}
