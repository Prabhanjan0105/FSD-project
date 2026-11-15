import { db } from "@/lib/db";
import { devDataStore } from "@/lib/mock-data";
import { CreateViolationTypeInput } from "@/lib/validations";

export async function getViolationTypes() {
  try {
    return await db.violationType.findMany({
      orderBy: { code: "asc" },
    });
  } catch {
    return devDataStore.violationTypes;
  }
}

export async function createViolationType(input: CreateViolationTypeInput) {
  try {
    return await db.violationType.create({
      data: {
        code: input.code,
        name: input.name,
        description: input.description,
        severity: input.severity,
        warningAmount: input.warningAmount,
        fineAmount: input.fineAmount,
      },
    });
  } catch {
    const newVt = {
      id: `vt-${Date.now()}`,
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      severity: input.severity,
      warningAmount: input.warningAmount ?? 0,
      fineAmount: input.fineAmount ?? 0,
      active: true,
    };
    devDataStore.violationTypes.push(newVt);
    return newVt;
  }
}

