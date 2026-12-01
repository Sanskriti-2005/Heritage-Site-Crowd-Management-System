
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
  const sites = await prisma.heritageSite.findMany({
    where: { isActive: true },
    select: {
      name: true,
      openingTime: true,
      closingTime: true,
      closedDays: true,
      maxCapacity: true,
    },
    orderBy: { name: "asc" },
  });

  console.table(
    sites.map((site) => ({
      name: site.name,
      opening: site.openingTime,
      closing: site.closingTime,
      closedDays: site.closedDays.join(", ") || "None",
      maxCapacity: site.maxCapacity,
    }))
  );
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
