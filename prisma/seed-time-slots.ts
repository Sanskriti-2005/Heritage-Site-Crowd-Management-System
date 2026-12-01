
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const directUrl = process.env.DIRECT_URL;

if (!directUrl) {
  throw new Error("Missing DIRECT_URL");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: directUrl }),
});

const SLOT_DURATION_MINUTES = 120;
const DAYS_TO_GENERATE = 30;

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(
    remainingMinutes
  ).padStart(2, "0")}`;
}

async function main() {
  console.log("Starting upcoming time-slot generation...");

  // Only select destinations that currently have no time slots.
  const sites = await prisma.heritageSite.findMany({
    where: {
      isActive: true,
      timeSlots: {
        none: {},
      },
    },
    select: {
      id: true,
      name: true,
      openingTime: true,
      closingTime: true,
      closedDays: true,
      maxCapacity: true,
    },
  });

  console.log(`Destinations without slots: ${sites.length}`);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let totalCreated = 0;

  for (const site of sites) {
    const openingMinutes = timeToMinutes(site.openingTime);
    const closingMinutes = timeToMinutes(site.closingTime);

    if (closingMinutes <= openingMinutes) {
      console.log(`Skipped invalid schedule: ${site.name}`);
      continue;
    }

    const slots = [];

    for (let day = 0; day < DAYS_TO_GENERATE; day++) {
      const date = new Date(today);
      date.setDate(today.getDate() + day);

      // JavaScript: Sunday = 0, Monday = 1, etc.
      if (site.closedDays.includes(date.getDay())) {
        continue;
      }

      for (
        let start = openingMinutes;
        start + SLOT_DURATION_MINUTES <= closingMinutes;
        start += SLOT_DURATION_MINUTES
      ) {
        slots.push({
          siteId: site.id,
          date,
          startTime: minutesToTime(start),
          endTime: minutesToTime(start + SLOT_DURATION_MINUTES),
          capacity: site.maxCapacity,
          bookedCount: 0,
          isActive: true,
        });
      }
    }

    if (slots.length === 0) {
      console.log(`No slots generated: ${site.name}`);
      continue;
    }

    const result = await prisma.timeSlot.createMany({
      data: slots,
      skipDuplicates: true,
    });

    totalCreated += result.count;

    console.log(
      `${site.name}: created ${result.count} slots`
    );
  }

  console.log("--------------------------------");
  console.log("Time-slot generation completed.");
  console.log("New slots created:", totalCreated);
  console.log("Existing slots were not modified.");
}

main()
  .catch((error) => {
    console.error("Time-slot generation failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
