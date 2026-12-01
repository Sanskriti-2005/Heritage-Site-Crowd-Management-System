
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

const ticketCategories = [
  {
    name: "Indian Child",
    description: "Demonstration ticket price for children",
    price: 25,
  },
  {
    name: "Indian Adult",
    description: "Demonstration ticket price for Indian adults",
    price: 50,
  },
  {
    name: "Foreign Tourist",
    description: "Demonstration ticket price for foreign visitors",
    price: 550,
  },
];

async function main() {
  const sites = await prisma.heritageSite.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
  });

  let created = 0;
  let preserved = 0;

  for (const site of sites) {
    for (const category of ticketCategories) {
      const existing = await prisma.ticketCategory.findUnique({
        where: {
          siteId_name: {
            siteId: site.id,
            name: category.name,
          },
        },
      });

      if (existing) {
        preserved++;
        continue;
      }

      await prisma.ticketCategory.create({
        data: {
          siteId: site.id,
          ...category,
          currency: "INR",
          isActive: true,
        },
      });

      created++;
    }

    console.log(`Checked: ${site.name}`);
  }

  console.log("New categories created:", created);
  console.log("Existing categories preserved:", preserved);
}

main()
  .catch((error) => {
    console.error("Ticket category seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
