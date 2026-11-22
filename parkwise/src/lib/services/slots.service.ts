import { SlotStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { devDataStore, MockParkingSlot } from "@/lib/mock-data";

export interface SlotWithVehicle extends MockParkingSlot {
  vehicle?: {
    id: string;
    displayPlate: string;
    vehicleType: string | null;
    ownerReference: string | null;
  } | null;
}

export interface ZoneAvailability {
  zoneId: string;
  zoneCode: string;
  zoneName: string;
  total: number;
  available: number;
  occupied: number;
  reserved: number;
  outOfService: number;
  occupancyPercent: number;
}

// ── Helpers ─────────────────────────────────────────────────────────

function mapPrismaSlot(r: {
  id: string;
  slotNumber: string;
  row: string;
  position: number;
  zoneId: string;
  status: SlotStatus;
  vehicleId: string | null;
  entryTime: Date | null;
  reservedBy: string | null;
  reservedUntil: Date | null;
  active: boolean;
  updatedAt: Date;
  vehicle?: {
    id: string;
    displayPlate: string;
    vehicleType: string | null;
    ownerReference: string | null;
  } | null;
}): SlotWithVehicle {
  return {
    id: r.id,
    slotNumber: r.slotNumber,
    row: r.row,
    position: r.position,
    zoneId: r.zoneId,
    status: r.status,
    vehicleId: r.vehicleId,
    entryTime: r.entryTime,
    reservedBy: r.reservedBy,
    reservedUntil: r.reservedUntil,
    active: r.active,
    updatedAt: r.updatedAt,
    vehicle: r.vehicle ?? null,
  };
}

function enrichMockSlot(s: MockParkingSlot): SlotWithVehicle {
  const veh = s.vehicleId
    ? devDataStore.vehicles.find((v) => v.id === s.vehicleId)
    : null;
  return {
    ...s,
    vehicle: veh
      ? {
          id: veh.id,
          displayPlate: veh.displayPlate,
          vehicleType: veh.vehicleType,
          ownerReference: veh.ownerReference,
        }
      : null,
  };
}

const vehicleSelect = {
  id: true as const,
  displayPlate: true as const,
  vehicleType: true as const,
  ownerReference: true as const,
};

// ── Service Functions ───────────────────────────────────────────────

/** Get all slots for a zone, enriched with vehicle data */
export async function getSlotsByZone(
  zoneId: string,
): Promise<SlotWithVehicle[]> {
  try {
    const rows = await db.parkingSlot.findMany({
      where: { zoneId, active: true },
      include: { vehicle: { select: vehicleSelect } },
      orderBy: [{ row: "asc" }, { position: "asc" }],
    });
    return rows.map(mapPrismaSlot);
  } catch {
    return devDataStore.slots
      .filter((s) => s.zoneId === zoneId && s.active)
      .sort((a, b) => a.row.localeCompare(b.row) || a.position - b.position)
      .map(enrichMockSlot);
  }
}

/** Get a single slot by ID */
export async function getSlotById(
  slotId: string,
): Promise<SlotWithVehicle | null> {
  try {
    const r = await db.parkingSlot.findUnique({
      where: { id: slotId },
      include: { vehicle: { select: vehicleSelect } },
    });
    return r ? mapPrismaSlot(r) : null;
  } catch {
    const s = devDataStore.slots.find((sl) => sl.id === slotId);
    return s ? enrichMockSlot(s) : null;
  }
}

/** Update a slot's status (admin only). Includes optimistic concurrency check. */
export async function updateSlotStatus(
  slotId: string,
  newStatus: SlotStatus,
  expectedCurrentStatus?: SlotStatus,
): Promise<SlotWithVehicle> {
  try {
    const current = await db.parkingSlot.findUnique({ where: { id: slotId } });
    if (!current) throw new Error("Slot not found");
    if (expectedCurrentStatus && current.status !== expectedCurrentStatus) {
      throw new Error(
        `Conflict: slot is ${current.status}, expected ${expectedCurrentStatus}`,
      );
    }
    const clearVehicle = newStatus === SlotStatus.AVAILABLE;
    const clearReserve = newStatus !== SlotStatus.RESERVED;
    const updated = await db.parkingSlot.update({
      where: { id: slotId },
      data: {
        status: newStatus,
        ...(clearVehicle && { vehicleId: null, entryTime: null }),
        ...(clearReserve && { reservedBy: null, reservedUntil: null }),
      },
      include: { vehicle: { select: vehicleSelect } },
    });
    return mapPrismaSlot(updated);
  } catch (err) {
    const idx = devDataStore.slots.findIndex((s) => s.id === slotId);
    if (idx === -1) throw new Error("Slot not found");
    const slot = devDataStore.slots[idx];
    if (expectedCurrentStatus && slot.status !== expectedCurrentStatus) {
      throw err instanceof Error ? err : new Error("Conflict");
    }
    slot.status = newStatus;
    if (newStatus === SlotStatus.AVAILABLE) {
      slot.vehicleId = null;
      slot.entryTime = null;
    }
    if (newStatus !== SlotStatus.RESERVED) {
      slot.reservedBy = null;
      slot.reservedUntil = null;
    }
    slot.updatedAt = new Date();
    return enrichMockSlot(slot);
  }
}

/** Assign a vehicle to a slot (atomic: checks slot available + vehicle not already parked) */
export async function assignVehicleToSlot(
  slotId: string,
  vehicleId: string,
): Promise<SlotWithVehicle> {
  try {
    return await db.$transaction(async (tx) => {
      const slot = await tx.parkingSlot.findUnique({ where: { id: slotId } });
      if (!slot) throw new Error("Slot not found");
      if (slot.status !== SlotStatus.AVAILABLE) {
        throw new Error(`Slot is ${slot.status}, cannot assign`);
      }
      const existing = await tx.parkingSlot.findFirst({
        where: { vehicleId, status: SlotStatus.OCCUPIED },
      });
      if (existing) {
        throw new Error(
          `Vehicle already parked in slot ${existing.slotNumber}`,
        );
      }
      const updated = await tx.parkingSlot.update({
        where: { id: slotId },
        data: {
          status: SlotStatus.OCCUPIED,
          vehicleId,
          entryTime: new Date(),
        },
        include: { vehicle: { select: vehicleSelect } },
      });
      return mapPrismaSlot(updated);
    });
  } catch (err) {
    const idx = devDataStore.slots.findIndex((s) => s.id === slotId);
    if (idx === -1) throw new Error("Slot not found");
    const slot = devDataStore.slots[idx];
    if (slot.status !== SlotStatus.AVAILABLE) {
      throw err instanceof Error ? err : new Error(`Slot is ${slot.status}`);
    }
    const alreadyParked = devDataStore.slots.find(
      (s) => s.vehicleId === vehicleId && s.status === SlotStatus.OCCUPIED,
    );
    if (alreadyParked) {
      throw new Error(
        `Vehicle already parked in slot ${alreadyParked.slotNumber}`,
      );
    }
    slot.status = SlotStatus.OCCUPIED;
    slot.vehicleId = vehicleId;
    slot.entryTime = new Date();
    slot.updatedAt = new Date();
    return enrichMockSlot(slot);
  }
}

/** Release a vehicle from a slot */
export async function releaseSlot(slotId: string): Promise<SlotWithVehicle> {
  try {
    const slot = await db.parkingSlot.findUnique({ where: { id: slotId } });
    if (!slot) throw new Error("Slot not found");
    if (slot.status !== SlotStatus.OCCUPIED) {
      throw new Error(`Slot is ${slot.status}, cannot release`);
    }
    const updated = await db.parkingSlot.update({
      where: { id: slotId },
      data: { status: SlotStatus.AVAILABLE, vehicleId: null, entryTime: null },
    });
    return { ...mapPrismaSlot({ ...updated, vehicle: null }), vehicle: null };
  } catch (err) {
    const idx = devDataStore.slots.findIndex((s) => s.id === slotId);
    if (idx === -1) throw new Error("Slot not found");
    const slot = devDataStore.slots[idx];
    if (slot.status !== SlotStatus.OCCUPIED) {
      throw err instanceof Error ? err : new Error(`Slot is ${slot.status}`);
    }
    slot.status = SlotStatus.AVAILABLE;
    slot.vehicleId = null;
    slot.entryTime = null;
    slot.updatedAt = new Date();
    return { ...slot, vehicle: null };
  }
}

/** Search slots by slot number or vehicle plate */
export async function searchSlots(query: string): Promise<SlotWithVehicle[]> {
  const q = query.toUpperCase().trim();
  try {
    const rows = await db.parkingSlot.findMany({
      where: {
        active: true,
        OR: [
          { slotNumber: { contains: q, mode: "insensitive" } },
          {
            vehicle: {
              OR: [
                { displayPlate: { contains: q, mode: "insensitive" } },
                { normalizedPlate: { contains: q, mode: "insensitive" } },
              ],
            },
          },
        ],
      },
      include: { vehicle: { select: vehicleSelect } },
      orderBy: [{ zoneId: "asc" }, { row: "asc" }, { position: "asc" }],
      take: 50,
    });
    return rows.map(mapPrismaSlot);
  } catch {
    return devDataStore.slots
      .filter((s) => {
        if (!s.active) return false;
        if (s.slotNumber.toUpperCase().includes(q)) return true;
        if (s.vehicleId) {
          const v = devDataStore.vehicles.find((v2) => v2.id === s.vehicleId);
          if (
            v &&
            (v.displayPlate.toUpperCase().includes(q) ||
              v.normalizedPlate.includes(q))
          )
            return true;
        }
        return false;
      })
      .slice(0, 50)
      .map(enrichMockSlot);
  }
}

/** Zone availability summary for all zones */
export async function getZoneAvailabilitySummary(): Promise<
  ZoneAvailability[]
> {
  try {
    const zones = await db.parkingZone.findMany({
      where: { active: true },
      include: {
        slots: { where: { active: true }, select: { status: true } },
      },
      orderBy: { code: "asc" },
    });
    return zones.map((z) => {
      const total = z.slots.length || z.totalSlots;
      const available = z.slots.filter(
        (s) => s.status === SlotStatus.AVAILABLE,
      ).length;
      const occupied = z.slots.filter(
        (s) => s.status === SlotStatus.OCCUPIED,
      ).length;
      const reserved = z.slots.filter(
        (s) => s.status === SlotStatus.RESERVED,
      ).length;
      const outOfService = z.slots.filter(
        (s) => s.status === SlotStatus.OUT_OF_SERVICE,
      ).length;
      return {
        zoneId: z.id,
        zoneCode: z.code,
        zoneName: z.name,
        total,
        available,
        occupied,
        reserved,
        outOfService,
        occupancyPercent:
          total > 0 ? Math.round((occupied / total) * 100) : 0,
      };
    });
  } catch {
    return devDataStore.zones
      .filter((z) => z.active)
      .map((z) => {
        const zSlots = devDataStore.slots.filter(
          (s) => s.zoneId === z.id && s.active,
        );
        const total = zSlots.length || z.totalSlots;
        const available = zSlots.filter(
          (s) => s.status === SlotStatus.AVAILABLE,
        ).length;
        const occupied = zSlots.filter(
          (s) => s.status === SlotStatus.OCCUPIED,
        ).length;
        const reserved = zSlots.filter(
          (s) => s.status === SlotStatus.RESERVED,
        ).length;
        const outOfService = zSlots.filter(
          (s) => s.status === SlotStatus.OUT_OF_SERVICE,
        ).length;
        return {
          zoneId: z.id,
          zoneCode: z.code,
          zoneName: z.name,
          total,
          available,
          occupied,
          reserved,
          outOfService,
          occupancyPercent:
            total > 0 ? Math.round((occupied / total) * 100) : 0,
        };
      });
  }
}
