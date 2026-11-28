/**
 * Parkwise Database Seed Script
 *
 * Creates demo users for each role, sample parking zones,
 * violation types, and test vehicles.
 *
 * Run: npx prisma db seed
 */

import { PrismaClient, Role, PermitStatus, Severity } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Parkwise database...\n");

  // ── Users ──────────────────────────────────────────────────────
  const users = await Promise.all([
    prisma.user.upsert({
      where: { email: "admin@parkwise.edu" },
      update: {},
      create: {
        name: "Admin User",
        email: "admin@parkwise.edu",
        passwordHash: "admin123",
        role: Role.ADMIN,
        collegeIdentity: "ADM001",
      },
    }),
    prisma.user.upsert({
      where: { email: "officer@parkwise.edu" },
      update: {},
      create: {
        name: "John Officer",
        email: "officer@parkwise.edu",
        passwordHash: "officer123",
        role: Role.ENFORCEMENT,
        collegeIdentity: "ENF001",
      },
    }),
    prisma.user.upsert({
      where: { email: "reviewer@parkwise.edu" },
      update: {},
      create: {
        name: "Sarah Reviewer",
        email: "reviewer@parkwise.edu",
        passwordHash: "reviewer123",
        role: Role.REVIEWER,
        collegeIdentity: "REV001",
      },
    }),
    prisma.user.upsert({
      where: { email: "student@parkwise.edu" },
      update: {},
      create: {
        name: "Alex Student",
        email: "student@parkwise.edu",
        passwordHash: "student123",
        role: Role.OWNER,
        collegeIdentity: "STU001",
      },
    }),
    prisma.user.upsert({
      where: { email: "finance@parkwise.edu" },
      update: {},
      create: {
        name: "Maria Finance",
        email: "finance@parkwise.edu",
        passwordHash: "finance123",
        role: Role.FINANCE,
        collegeIdentity: "FIN001",
      },
    }),
  ]);

  console.log(`✅ Created ${users.length} users`);

  // ── Parking Zones ──────────────────────────────────────────────
  const zones = await Promise.all([
    prisma.parkingZone.upsert({
      where: { code: "A1" },
      update: {},
      create: {
        code: "A1",
        name: "Main Building Lot",
        description:
          "Staff and visitor parking adjacent to the main administration building",
      },
    }),
    prisma.parkingZone.upsert({
      where: { code: "B1" },
      update: {},
      create: {
        code: "B1",
        name: "Student Lot North",
        description: "Student parking on the north side of campus",
      },
    }),
    prisma.parkingZone.upsert({
      where: { code: "B2" },
      update: {},
      create: {
        code: "B2",
        name: "Student Lot South",
        description: "Student parking on the south side of campus",
      },
    }),
    prisma.parkingZone.upsert({
      where: { code: "C1" },
      update: {},
      create: {
        code: "C1",
        name: "Library Zone",
        description: "Short-term parking near the campus library",
      },
    }),
    prisma.parkingZone.upsert({
      where: { code: "R1" },
      update: {},
      create: {
        code: "R1",
        name: "Restricted – Emergency",
        description:
          "Emergency vehicle access only. No civilian parking permitted.",
      },
    }),
  ]);

  console.log(`✅ Created ${zones.length} parking zones`);

  // ── Violation Types (₹ INR) ──────────────────────────────────
  const violationTypes = await Promise.all([
    prisma.violationType.upsert({
      where: { code: "NO_PERMIT" },
      update: {},
      create: {
        code: "NO_PERMIT",
        name: "🚫 No Valid Permit",
        description: "Vehicle parked without a valid campus parking permit",
        severity: Severity.MEDIUM,
        warningAmount: 0,
        fineAmount: 500,
      },
    }),
    prisma.violationType.upsert({
      where: { code: "WRONG_ZONE" },
      update: {},
      create: {
        code: "WRONG_ZONE",
        name: "📍 Wrong Zone",
        description:
          "Vehicle parked in a zone not matching their permit allocation",
        severity: Severity.MEDIUM,
        warningAmount: 0,
        fineAmount: 750,
      },
    }),
    prisma.violationType.upsert({
      where: { code: "RESTRICTED" },
      update: {},
      create: {
        code: "RESTRICTED",
        name: "🚨 Restricted Area",
        description:
          "Vehicle parked in a restricted zone (emergency, loading, disabled)",
        severity: Severity.HIGH,
        warningAmount: 0,
        fineAmount: 2000,
      },
    }),
    prisma.violationType.upsert({
      where: { code: "DOUBLE_PARK" },
      update: {},
      create: {
        code: "DOUBLE_PARK",
        name: "🅿️ Double Parking",
        description:
          "Vehicle double-parked or blocking another vehicle's exit",
        severity: Severity.MEDIUM,
        warningAmount: 0,
        fineAmount: 400,
      },
    }),
    prisma.violationType.upsert({
      where: { code: "OUTSIDE_BAY" },
      update: {},
      create: {
        code: "OUTSIDE_BAY",
        name: "↔️ Outside Marked Bay",
        description:
          "Vehicle parked outside a designated parking bay or line markings",
        severity: Severity.LOW,
        warningAmount: 0,
        fineAmount: 300,
      },
    }),
  ]);

  console.log(`✅ Created ${violationTypes.length} violation types`);

  // ── Sample Vehicles ────────────────────────────────────────────
  const vehicles = await Promise.all([
    prisma.vehicle.upsert({
      where: { normalizedPlate: "ABC1234" },
      update: {},
      create: {
        normalizedPlate: "ABC1234",
        displayPlate: "ABC 1234",
        ownerReference: "STU001",
        vehicleType: "Sedan",
        permitStatus: PermitStatus.ACTIVE,
        allowedZoneId: zones[1].id, // Student Lot North
        permitValidFrom: new Date("2026-09-01"),
        permitValidUntil: new Date("2027-06-30"),
      },
    }),
    prisma.vehicle.upsert({
      where: { normalizedPlate: "XYZ5678" },
      update: {},
      create: {
        normalizedPlate: "XYZ5678",
        displayPlate: "XYZ 5678",
        ownerReference: "STU002",
        vehicleType: "SUV",
        permitStatus: PermitStatus.ACTIVE,
        allowedZoneId: zones[2].id, // Student Lot South
        permitValidFrom: new Date("2026-09-01"),
        permitValidUntil: new Date("2027-06-30"),
      },
    }),
    prisma.vehicle.upsert({
      where: { normalizedPlate: "STAFF01" },
      update: {},
      create: {
        normalizedPlate: "STAFF01",
        displayPlate: "STAFF-01",
        ownerReference: "ENF001",
        vehicleType: "Sedan",
        permitStatus: PermitStatus.ACTIVE,
        allowedZoneId: zones[0].id, // Main Building
        permitValidFrom: new Date("2026-01-01"),
        permitValidUntil: new Date("2027-12-31"),
      },
    }),
    prisma.vehicle.upsert({
      where: { normalizedPlate: "NOPERM99" },
      update: {},
      create: {
        normalizedPlate: "NOPERM99",
        displayPlate: "NO PERM 99",
        ownerReference: null,
        vehicleType: "Motorcycle",
        permitStatus: PermitStatus.NONE,
      },
    }),
  ]);

  console.log(`✅ Created ${vehicles.length} vehicles`);

  // ── Parking Slots ──────────────────────────────────────────────
  const { devDataStore } = await import("../src/lib/mock-data");
  console.log(`Seeding ${devDataStore.slots.length} parking slots...`);

  const zoneMap = new Map(zones.map((z) => [z.code, z.id]));
  const slotData = devDataStore.slots.map((s) => {
    const zCode = s.zoneId.replace("zone-", "").toUpperCase();
    const dbZoneId = zoneMap.get(zCode) || zones[0].id;
    return {
      slotNumber: s.slotNumber,
      row: s.row,
      position: s.position,
      zoneId: dbZoneId,
      status: s.status,
      slotType: s.slotType,
      active: s.active,
      entryTime: s.entryTime,
      reservedBy: s.reservedBy,
      reservedUntil: s.reservedUntil,
    };
  });

  await prisma.parkingSlot.deleteMany();
  await prisma.parkingSlot.createMany({
    data: slotData,
    skipDuplicates: true,
  });
  console.log(`✅ Seeded ${slotData.length} parking slots`);

  console.log("\n🎉 Seed complete!\n");
  console.log("Demo credentials:");
  console.log("  Admin:       admin@parkwise.edu / admin123");
  console.log("  Enforcement: officer@parkwise.edu / officer123");
  console.log("  Reviewer:    reviewer@parkwise.edu / reviewer123");
  console.log("  Owner:       student@parkwise.edu / student123");
  console.log("  Finance:     finance@parkwise.edu / finance123");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

