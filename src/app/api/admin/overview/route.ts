
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    const [
      heritageSites,
      visitors,
      bookings,
      activeStaff,
      crowdStates,
      revenueResult,
    ] = await Promise.all([
      prisma.heritageSite.count(),

      prisma.user.count({
        where: { role: "VISITOR" },
      }),

      prisma.booking.count(),

      prisma.user.count({
        where: {
          role: "STAFF",
          isActive: true,
        },
      }),

      prisma.siteCrowdState.findMany({
        where: {
          currentOccupancy: { not: null },
          site: {
            is: { isActive: true },
          },
        },
        select: {
          currentOccupancy: true,
        },
      }),

      prisma.payment.aggregate({
        where: {
          status: "PAID",
        },
        _sum: {
          amount: true,
        },
      }),
    ]);

    // Sum initialized occupancy across active heritage sites.
    // Return null if no active site has initialized crowd data.
    const currentCrowd =
      crowdStates.length > 0
        ? crowdStates.reduce(
            (total, state) =>
              total + (state.currentOccupancy ?? 0),
            0
          )
        : null;

    // Count only successful payments.
    const revenue = Number(
      revenueResult._sum.amount ?? 0
    );

    return NextResponse.json({
      heritageSites,
      visitors,
      bookings,
      activeStaff,
      currentCrowd,
      revenue,
    });
  } catch (error) {
    console.error("Admin overview error:", error);

    return NextResponse.json(
      { error: "Failed to fetch dashboard statistics" },
      { status: 500 }
    );
  }
}
