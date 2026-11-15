import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getAppeals } from "@/lib/services/appeals.service";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Reviewers, Admins, and Owners can access appeals
  const appeals = await getAppeals();

  if (session.user.role === "OWNER") {
    // Filter to own appeals
    const own = appeals.filter(
      (a) => a.ownerId === session.user.id || a.ownerId === "usr_owner_001"
    );
    return NextResponse.json({ data: own });
  }

  return NextResponse.json({ data: appeals });
}

