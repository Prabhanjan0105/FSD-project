import { db } from "@/lib/db";
import { devDataStore } from "@/lib/mock-data";
import {
  CreateVehicleInput,
  VehicleImportRow,
  normalizePlate,
} from "@/lib/validations";
import { PermitStatus } from "@prisma/client";

export async function getVehicles(searchQuery?: string) {
  try {
    return await db.vehicle.findMany({
      where: searchQuery
        ? {
            OR: [
              { displayPlate: { contains: searchQuery, mode: "insensitive" } },
              { normalizedPlate: { contains: normalizePlate(searchQuery) } },
              { ownerReference: { contains: searchQuery, mode: "insensitive" } },
            ],
          }
        : undefined,
      include: {
        allowedZone: true,
      },
      orderBy: { createdAt: "desc" },
    });
  } catch {
    let list = devDataStore.vehicles;
    if (searchQuery) {
      const qNorm = normalizePlate(searchQuery);
      list = list.filter(
        (v) =>
          v.normalizedPlate.includes(qNorm) ||
          v.displayPlate.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (v.ownerReference &&
            v.ownerReference.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }
    return list.map((v) => ({
      ...v,
      allowedZone: devDataStore.zones.find((z) => z.id === v.allowedZoneId) ?? null,
    }));
  }
}

export async function findVehicleByPlate(plate: string) {
  const norm = normalizePlate(plate);
  try {
    return await db.vehicle.findUnique({
      where: { normalizedPlate: norm },
      include: { allowedZone: true },
    });
  } catch {
    const veh = devDataStore.vehicles.find((v) => v.normalizedPlate === norm);
    if (!veh) return null;
    return {
      ...veh,
      allowedZone: devDataStore.zones.find((z) => z.id === veh.allowedZoneId) ?? null,
    };
  }
}

export async function createVehicle(input: CreateVehicleInput) {
  const normalized = normalizePlate(input.displayPlate);
  try {
    return await db.vehicle.create({
      data: {
        displayPlate: input.displayPlate.trim(),
        normalizedPlate: normalized,
        ownerReference: input.ownerReference,
        vehicleType: input.vehicleType,
        permitStatus: input.permitStatus,
        allowedZoneId: input.allowedZoneId,
        permitValidFrom: input.permitValidFrom,
        permitValidUntil: input.permitValidUntil,
      },
      include: { allowedZone: true },
    });
  } catch {
    const existing = devDataStore.vehicles.find((v) => v.normalizedPlate === normalized);
    if (existing) {
      throw new Error(`Vehicle with plate ${normalized} already exists`);
    }
    const newVeh = {
      id: `veh-${Date.now()}`,
      displayPlate: input.displayPlate.trim(),
      normalizedPlate: normalized,
      ownerReference: input.ownerReference ?? null,
      vehicleType: input.vehicleType ?? null,
      permitStatus: input.permitStatus,
      allowedZoneId: input.allowedZoneId ?? null,
      permitValidFrom: input.permitValidFrom ?? null,
      permitValidUntil: input.permitValidUntil ?? null,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    devDataStore.vehicles.push(newVeh);
    return {
      ...newVeh,
      allowedZone: devDataStore.zones.find((z) => z.id === newVeh.allowedZoneId) ?? null,
    };
  }
}

export interface ImportResult {
  totalRows: number;
  imported: number;
  skipped: number;
  errors: { row: number; plate: string; error: string }[];
}

export async function importVehicles(rows: VehicleImportRow[]): Promise<ImportResult> {
  const result: ImportResult = {
    totalRows: rows.length,
    imported: 0,
    skipped: 0,
    errors: [],
  };

  const zones = await (async () => {
    try {
      return await db.parkingZone.findMany();
    } catch {
      return devDataStore.zones;
    }
  })();

  const zoneMap = new Map(zones.map((z) => [z.code.toUpperCase(), z.id]));

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNum = i + 1;
    const normalized = normalizePlate(row.plate);

    if (!normalized) {
      result.errors.push({ row: rowNum, plate: row.plate, error: "Empty or invalid plate number" });
      result.skipped++;
      continue;
    }

    let zoneId: string | null = null;
    if (row.allowedZoneCode) {
      zoneId = zoneMap.get(row.allowedZoneCode.toUpperCase().trim()) ?? null;
      if (!zoneId) {
        result.errors.push({
          row: rowNum,
          plate: row.plate,
          error: `Zone code "${row.allowedZoneCode}" not found`,
        });
        result.skipped++;
        continue;
      }
    }

    try {
      await createVehicle({
        displayPlate: row.plate,
        ownerReference: row.ownerReference,
        vehicleType: row.vehicleType,
        permitStatus: (row.permitStatus as PermitStatus) || PermitStatus.NONE,
        allowedZoneId: zoneId ?? undefined,
        permitValidFrom: row.permitValidFrom,
        permitValidUntil: row.permitValidUntil,
      });
      result.imported++;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to import";
      result.errors.push({ row: rowNum, plate: row.plate, error: msg });
      result.skipped++;
    }
  }

  return result;
}

