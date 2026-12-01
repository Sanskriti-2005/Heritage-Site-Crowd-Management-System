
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

async function main() {
  const slots = await prisma.timeSlot.findMany({
    select: {
      date: true,
      bookedCount: true,
      isActive: true,
      site: {
        select: { name: true },
      },
    },
    orderBy: { date: "asc" },
  });

  const summary = new Map<string, {
    site: string;
    total: number;
    booked: number;
    active: number;
    firstDate: string;
    lastDate: string;
  }>();

  for (const slot of slots) {
    const name = slot.site.name;
    const date = slot.date.toISOString().slice(0, 10);

    const item = summary.get(name) ?? {
      site: name,
      total: 0,
      booked: 0,
      active: 0,
      firstDate: date,
      lastDate: date,
    };

    item.total++;
    item.booked += slot.bookedCount;
    if (slot.isActive) item.active++;
    item.lastDate = date;

    summary.set(name, item);
  }

  console.table([...summary.values()]);
  console.log("Total slots:", slots.length);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
