
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./src/generated/prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const sites = await prisma.heritageSite.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      isActive: true,
    },
    orderBy: {
      name: "asc",
    },
  });

  console.log("HERITAGE SITES IN DATABASE:");
  console.table(sites);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
