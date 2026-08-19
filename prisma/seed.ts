import { PrismaClient, DryerMethod, DryerUnitStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
    console.log("🌱 Seeding initial dryer units...");

    const dryerUnits = [
        {
            name: "Mechanical Dryer #1",
            method: DryerMethod.MECHANICAL,
            capacityBags: 120,
            status: DryerUnitStatus.VACANT,
        },
        {
            name: "Mechanical Dryer #2",
            method: DryerMethod.MECHANICAL,
            capacityBags: 120,
            status: DryerUnitStatus.VACANT,
        },
        {
            name: "Solar Drying Area A",
            method: DryerMethod.SOLAR,
            capacityBags: 300,
            status: DryerUnitStatus.VACANT,
        },
        {
            name: "Solar Drying Area B",
            method: DryerMethod.SOLAR,
            capacityBags: 200,
            status: DryerUnitStatus.VACANT,
        },
    ];

    for (const unit of dryerUnits) {
        // Check if it already exists by name before creating
        const existing = await prisma.dryerUnit.findFirst({
            where: { name: unit.name },
        });

        if (!existing) {
            await prisma.dryerUnit.create({
                data: unit,
            });
        }
    }

    console.log("✅ Dryer units seeded successfully!");
}

main()
    .catch((e) => {
        console.error("❌ Seeding failed:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });