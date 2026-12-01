
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

async function main() {
  const { prisma } = await import("./src/lib/prisma");

  try {
    console.log("Fetching active heritage sites...");

    const sites = await prisma.heritageSite.findMany({
      where: { isActive: true },
    });

    console.log("Sites found:", sites.length);

    const ticketCategories = [
      {
        name: "Indian Adult",
        description: "Standard entry ticket for Indian adults",
        price: 50,
      },
      {
        name: "Indian Child",
        description: "Entry ticket for children",
        price: 25,
      },
      {
        name: "Foreign Tourist",
        description: "Entry ticket for international visitors",
        price: 550,
      },
    ];

    let categoriesCreated = 0;
    let slotsCreated = 0;

    for (const site of sites) {
      console.log(`Processing ${site.name}...`);

      for (const category of ticketCategories) {
        const result = await prisma.ticketCategory.upsert({
          where: {
            siteId_name: {
              siteId: site.id,
              name: category.name,
            },
          },
          update: {},
          create: {
            siteId: site.id,
            name: category.name,
            description: category.description,
            price: category.price,
            currency: "INR",
            isActive: true,
          },
        });

        console.log(`Category ready: ${site.name} - ${result.name}`);
        categoriesCreated++;
      }

      for (let day = 0; day < 30; day++) {
        const date = new Date();
        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() + day);

        if (site.closedDays.includes(date.getDay())) continue;

        const [openingHour, openingMinute] = site.openingTime
          .split(":")
          .map(Number);

        const [closingHour, closingMinute] = site.closingTime
          .split(":")
          .map(Number);

        const openingMinutes = openingHour * 60 + openingMinute;
        const closingMinutes = closingHour * 60 + closingMinute;

        for (
          let start = openingMinutes;
          start + 120 <= closingMinutes;
          start += 120
        ) {
          const startTime = `${String(Math.floor(start / 60)).padStart(2, "0")}:${String(start % 60).padStart(2, "0")}`;
          const end = start + 120;
          const endTime = `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;

          const existingSlot = await prisma.timeSlot.findUnique({
            where: {
              siteId_date_startTime: {
                siteId: site.id,
                date,
                startTime,
              },
            },
          });

          if (!existingSlot) {
            await prisma.timeSlot.create({
              data: {
                siteId: site.id,
                date,
                startTime,
                endTime,
                capacity: site.maxCapacity,
                isActive: true,
              },
            });

            slotsCreated++;
          }
        }
      }
    }

    console.log("\n--- Booking Data Seed Complete ---");
    console.log("Active sites:", sites.length);
    console.log("Category records processed:", categoriesCreated);
    console.log("New time slots created:", slotsCreated);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("\nBOOKING SEED ERROR:");
  console.error(error);
  process.exitCode = 1;
});
