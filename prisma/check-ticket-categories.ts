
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
  const categories = await prisma.ticketCategory.findMany({
    select: {
      name: true,
      price: true,
      currency: true,
      isActive: true,
      site: {
        select: {
          name: true,
        },
      },
    },
    orderBy: [
      { site: { name: "asc" } },
      { price: "asc" },
    ],
  });

  console.table(
    categories.map((category) => ({
      site: category.site.name,
      category: category.name,
      price: category.price.toString(),
      currency: category.currency,
      active: category.isActive,
    }))
  );

  console.log("Total ticket categories:", categories.length);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
