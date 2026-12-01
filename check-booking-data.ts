import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

async function main() {
  const { prisma } = await import("./src/lib/prisma");

  const [sites, categories, slots, bookings] = await Promise.all([
    prisma.heritageSite.count(),
    prisma.ticketCategory.count(),
    prisma.timeSlot.count(),
    prisma.booking.count(),
  ]);

  console.log("\n--- Final Booking Database Check ---");
  console.log("Heritage Sites:", sites);
  console.log("Ticket Categories:", categories);
  console.log("Time Slots:", slots);
  console.log("Bookings:", bookings);

  await prisma.$disconnect();
}

main().catch(console.error);