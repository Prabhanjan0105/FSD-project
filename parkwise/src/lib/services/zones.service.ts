import { db } from "@/lib/db";
import { devDataStore } from "@/lib/mock-data";
import { CreateParkingZoneInput } from "@/lib/validations";

export async function getZones() {
  try {
    return await db.parkingZone.findMany({
      orderBy: { code: "asc" },
    });
  } catch {
    return devDataStore.zones;
  }
}

export async function getZoneById(id: string) {
  try {
    return await db.parkingZone.findUnique({
      where: { id },
    });
  } catch {
    return devDataStore.zones.find((z) => z.id === id) ?? null;
  }
}

export async function createZone(input: CreateParkingZoneInput) {
  try {
    return await db.parkingZone.create({
      data: {
        code: input.code,
        name: input.name,
        description: input.description,
        mapReference: input.mapReference,
      },
    });
  } catch {
    const newZone = {
      id: `zone-${Date.now()}`,
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      mapReference: input.mapReference ?? null,
      totalSlots: 50,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    devDataStore.zones.push(newZone);
    return newZone;
  }
}

