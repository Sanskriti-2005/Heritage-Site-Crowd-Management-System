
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
    select: {
    name: true,
    slug: true,
    isActive: true,
    coverImage: true,
    images: true,
    },
    orderBy: {
      name: "asc",
    },
  });

  console.table(sites);
  console.log("Total destinations:", sites.length);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
