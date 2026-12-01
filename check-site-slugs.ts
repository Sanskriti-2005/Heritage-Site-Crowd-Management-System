
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

async function main() {
  const { prisma } = await import("./src/lib/prisma");

  try {
    const sites = await prisma.heritageSite.findMany({
      select: {
        name: true,
        slug: true,
        isActive: true,
      },
    });

    console.log(sites);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(console.error);
