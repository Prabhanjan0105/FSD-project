import { db } from "@/lib/db";
import { devDataStore } from "@/lib/mock-data";

export async function getAuditLogs(entityType?: string, entityId?: string) {
  try {
    return await db.auditLog.findMany({
      where: {
        entityType,
        entityId,
      },
      include: {
        actor: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  } catch {
    let list = devDataStore.auditLogs;
    if (entityType) list = list.filter((a) => a.entityType === entityType);
    if (entityId) list = list.filter((a) => a.entityId === entityId);

    return list.map((a) => ({
      ...a,
      actor: {
        id: a.actorId ?? "system",
        name: a.actorId?.includes("enforcement")
          ? "John Officer"
          : a.actorId?.includes("reviewer")
          ? "Sarah Reviewer"
          : "Admin User",
        email: "staff@parkwise.edu",
        role: "ADMIN" as const,
      },
    }));
  }
}

