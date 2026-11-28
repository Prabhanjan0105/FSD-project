import { SlotStatus, SlotType } from "@prisma/client";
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
  accessibleAvailable: number;
  evAvailable: number;
  status: "AVAILABLE" | "LIMITED" | "FULL";
}

export interface CampusOccupancyCounters {
  total: number;
  available: number;
  occupied: number;
  reserved: number;
  outOfService: number;
  occupancyPercent: number;
  accessibleAvailable: number;
  evAvailable: number;
  lastUpdated: string;
}

export interface SlotFilterOptions {
  status?: SlotStatus;
  slotType?: SlotType;
  sanitizeForDriver?: boolean;
}

// ── Live Event Bus ──────────────────────────────────────────────────
type SlotUpdateListener = () => void;
const slotListeners = new Set<SlotUpdateListener>();

export function subscribeToSlotUpdates(cb: SlotUpdateListener): () => void {
  slotListeners.add(cb);
  return () => {
    slotListeners.delete(cb);
  };
}

export function notifySlotUpdate(): void {
  for (const cb of slotListeners) {
    try {
      cb();
    } catch {
      // Ignore subscriber errors
    }
  }
}

// ── Helpers ─────────────────────────────────────────────────────────

function mapPrismaSlot(
  r: {
    id: string;
    slotNumber: string;
    row: string;
    position: number;
    zoneId: string;
    status: SlotStatus;
    slotType?: SlotType;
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
  },
  sanitizeForDriver = false,
): SlotWithVehicle {
  return {
    id: r.id,
    slotNumber: r.slotNumber,
    row: r.row,
    position: r.position,
    zoneId: r.zoneId,
    status: r.status,
    slotType: r.slotType ?? SlotType.STANDARD,
    vehicleId: sanitizeForDriver ? null : r.vehicleId,
    entryTime: r.entryTime,
    reservedBy: sanitizeForDriver ? (r.reservedBy ? "RESERVED" : null) : r.reservedBy,
    reservedUntil: r.reservedUntil,
    active: r.active,
    updatedAt: r.updatedAt,
    vehicle: sanitizeForDriver
      ? null
      : r.vehicle ?? null,
  };
}

function enrichMockSlot(
  s: MockParkingSlot,
  sanitizeForDriver = false,
): SlotWithVehicle {
  const veh = !sanitizeForDriver && s.vehicleId
    ? devDataStore.vehicles.find((v) => v.id === s.vehicleId)
    : null;
  return {
    ...s,
    slotType: s.slotType ?? SlotType.STANDARD,
    vehicleId: sanitizeForDriver ? null : s.vehicleId,
    reservedBy: sanitizeForDriver ? (s.reservedBy ? "RESERVED" : null) : s.reservedBy,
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

/** Get all slots for a zone, optionally filtered and enriched with vehicle data */
export async function getSlotsByZone(
  zoneId: string,
  options?: SlotFilterOptions,
): Promise<SlotWithVehicle[]> {
  const sanitize = options?.sanitizeForDriver ?? false;
  try {
    let resolvedZoneId = zoneId;
    if (zoneId.startsWith("zone-") || zoneId.length <= 4) {
      const code = zoneId.replace("zone-", "").toUpperCase();
      const zMatch = await db.parkingZone.findFirst({ where: { code } });
      if (zMatch) resolvedZoneId = zMatch.id;
    }

    const whereClause: {
      zoneId: string;
      active: boolean;
      status?: SlotStatus;
      slotType?: SlotType;
    } = { zoneId: resolvedZoneId, active: true };

    if (options?.status) whereClause.status = options.status;
    if (options?.slotType) whereClause.slotType = options.slotType;

    const rows = await db.parkingSlot.findMany({
      where: whereClause,
      include: { vehicle: { select: vehicleSelect } },
      orderBy: [{ row: "asc" }, { position: "asc" }],
    });
    if (rows.length === 0 && !options?.status && !options?.slotType) {
      throw new Error("No slots in DB, fallback to devDataStore");
    }
    return rows.map((r) => mapPrismaSlot(r, sanitize));
  } catch {
    const code = zoneId.replace("zone-", "").toLowerCase();
    return devDataStore.slots
      .filter((s) => {
        const matchesZone = s.zoneId === zoneId || s.zoneId === `zone-${code}`;
        if (!matchesZone || !s.active) return false;
        if (options?.status && s.status !== options.status) return false;
        if (options?.slotType && (s.slotType ?? SlotType.STANDARD) !== options.slotType) return false;
        return true;
      })
      .sort((a, b) => a.row.localeCompare(b.row) || a.position - b.position)
      .map((s) => enrichMockSlot(s, sanitize));
  }
}

/** Get a single slot by ID */
export async function getSlotById(
  slotId: string,
  sanitizeForDriver = false,
): Promise<SlotWithVehicle | null> {
  try {
    const r = await db.parkingSlot.findUnique({
      where: { id: slotId },
      include: { vehicle: { select: vehicleSelect } },
    });
    if (!r) {
      const s = devDataStore.slots.find((sl) => sl.id === slotId);
      return s ? enrichMockSlot(s, sanitizeForDriver) : null;
    }
    return mapPrismaSlot(r, sanitizeForDriver);
  } catch {
    const s = devDataStore.slots.find((sl) => sl.id === slotId);
    return s ? enrichMockSlot(s, sanitizeForDriver) : null;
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
    notifySlotUpdate();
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
    notifySlotUpdate();
    return enrichMockSlot(slot);
  }
}

/** Assign a vehicle to a slot (atomic: checks slot available + vehicle not already parked) */
export async function assignVehicleToSlot(
  slotId: string,
  vehicleId: string,
): Promise<SlotWithVehicle> {
  try {
    const result = await db.$transaction(async (tx) => {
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
    notifySlotUpdate();
    return result;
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
    notifySlotUpdate();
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
    notifySlotUpdate();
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
    notifySlotUpdate();
    return { ...slot, vehicle: null };
  }
}

/** Search slots by slot number or vehicle plate */
export async function searchSlots(
  query: string,
  sanitizeForDriver = false,
): Promise<SlotWithVehicle[]> {
  const q = query.toUpperCase().trim();
  try {
    const rows = await db.parkingSlot.findMany({
      where: {
        active: true,
        OR: [
          { slotNumber: { contains: q, mode: "insensitive" as const } },
          ...(sanitizeForDriver
            ? []
            : [
                {
                  vehicle: {
                    OR: [
                      { displayPlate: { contains: q, mode: "insensitive" as const } },
                      { normalizedPlate: { contains: q, mode: "insensitive" as const } },
                    ],
                  },
                },
              ]),
        ],
      },
      include: { vehicle: { select: vehicleSelect } },
      orderBy: [{ zoneId: "asc" }, { row: "asc" }, { position: "asc" }],
      take: 50,
    });
    return rows.map((r) => mapPrismaSlot(r, sanitizeForDriver));
  } catch {
    return devDataStore.slots
      .filter((s) => {
        if (!s.active) return false;
        if (s.slotNumber.toUpperCase().includes(q)) return true;
        if (!sanitizeForDriver && s.vehicleId) {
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
      .map((s) => enrichMockSlot(s, sanitizeForDriver));
  }
}

/** Zone availability summary for all zones */
export async function getZoneAvailabilitySummary(): Promise<ZoneAvailability[]> {
  try {
    const zones = await db.parkingZone.findMany({
      where: { active: true },
      include: {
        slots: {
          where: { active: true },
          select: { status: true, slotType: true },
        },
      },
      orderBy: { code: "asc" },
    });
    const totalDBSlots = zones.reduce((sum, z) => sum + z.slots.length, 0);
    if (totalDBSlots === 0) {
      throw new Error("No slots in DB, fallback to devDataStore");
    }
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
      const accessibleAvailable = z.slots.filter(
        (s) => s.status === SlotStatus.AVAILABLE && (s.slotType as SlotType) === SlotType.ACCESSIBLE,
      ).length;
      const evAvailable = z.slots.filter(
        (s) => s.status === SlotStatus.AVAILABLE && (s.slotType as SlotType) === SlotType.EV,
      ).length;
      const occupancyPercent =
        total > 0 ? Math.round((occupied / total) * 100) : 0;
      let status: "AVAILABLE" | "LIMITED" | "FULL" = "AVAILABLE";
      if (occupancyPercent >= 95 || available === 0) status = "FULL";
      else if (occupancyPercent >= 75) status = "LIMITED";

      return {
        zoneId: z.id,
        zoneCode: z.code,
        zoneName: z.name,
        total,
        available,
        occupied,
        reserved,
        outOfService,
        occupancyPercent,
        accessibleAvailable,
        evAvailable,
        status,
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
        const accessibleAvailable = zSlots.filter(
          (s) => s.status === SlotStatus.AVAILABLE && s.slotType === SlotType.ACCESSIBLE,
        ).length;
        const evAvailable = zSlots.filter(
          (s) => s.status === SlotStatus.AVAILABLE && s.slotType === SlotType.EV,
        ).length;
        const occupancyPercent =
          total > 0 ? Math.round((occupied / total) * 100) : 0;
        let status: "AVAILABLE" | "LIMITED" | "FULL" = "AVAILABLE";
        if (occupancyPercent >= 95 || available === 0) status = "FULL";
        else if (occupancyPercent >= 75) status = "LIMITED";

        return {
          zoneId: z.id,
          zoneCode: z.code,
          zoneName: z.name,
          total,
          available,
          occupied,
          reserved,
          outOfService,
          occupancyPercent,
          accessibleAvailable,
          evAvailable,
          status,
        };
      });
  }
}

/** Get overall campus parking counters calculated directly from slot records */
export async function getCampusOccupancyCounters(): Promise<CampusOccupancyCounters> {
  const zones = await getZoneAvailabilitySummary();
  const total = zones.reduce((sum, z) => sum + z.total, 0);
  const available = zones.reduce((sum, z) => sum + z.available, 0);
  const occupied = zones.reduce((sum, z) => sum + z.occupied, 0);
  const reserved = zones.reduce((sum, z) => sum + z.reserved, 0);
  const outOfService = zones.reduce((sum, z) => sum + z.outOfService, 0);
  const accessibleAvailable = zones.reduce((sum, z) => sum + z.accessibleAvailable, 0);
  const evAvailable = zones.reduce((sum, z) => sum + z.evAvailable, 0);
  const occupancyPercent = total > 0 ? Math.round((occupied / total) * 100) : 0;

  return {
    total,
    available,
    occupied,
    reserved,
    outOfService,
    occupancyPercent,
    accessibleAvailable,
    evAvailable,
    lastUpdated: new Date().toISOString(),
  };
}
