
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { CROWD_THRESHOLDS } from "@/config/constants";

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

    const [sites, pendingUpdates, adjustments] = await Promise.all([
      prisma.heritageSite.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          city: true,
          maxCapacity: true,
          crowdState: {
            select: {
              qrOccupancy: true,
              manualOccupancy: true,
              currentOccupancy: true,
              lastUpdatedAt: true,
              source: true,
            },
          },
        },
        orderBy: { name: "asc" },
      }),

      prisma.crowdUpdate.count({
        where: { status: "PENDING" },
      }),

      prisma.crowdAdjustment.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          change: true,
          manualOccupancyAfter: true,
          totalOccupancyAfter: true,
          createdAt: true,
          site: {
            select: {
              name: true,
              city: true,
            },
          },
          staff: {
            select: {
              name: true,
              loginId: true,
            },
          },
        },
      }),
    ]);

    const crowdData = sites.map((site) => {
      const state = site.crowdState;

      const occupancy = state?.currentOccupancy ?? null;
      const qrOccupancy = state?.qrOccupancy ?? null;
      const manualOccupancy = state?.manualOccupancy ?? null;

      const occupancyPercent =
        occupancy !== null && site.maxCapacity > 0
          ? Number(
              ((occupancy / site.maxCapacity) * 100).toFixed(1)
            )
          : null;

      let level: string | null = null;

      if (occupancyPercent !== null) {
        if (occupancyPercent >= CROWD_THRESHOLDS.CRITICAL) {
          level = "CRITICAL";
        } else if (occupancyPercent >= CROWD_THRESHOLDS.HIGH) {
          level = "HIGH";
        } else if (occupancyPercent >= CROWD_THRESHOLDS.MEDIUM) {
          level = "MEDIUM";
        } else {
          level = "LOW";
        }
      }

      return {
        id: site.id,
        name: site.name,
        city: site.city,
        capacity: site.maxCapacity,
        currentOccupancy: occupancy,
        qrOccupancy,
        manualOccupancy,
        occupancyPercent,
        level,
        lastUpdatedAt: state?.lastUpdatedAt ?? null,
        source: state?.source ?? null,
      };
    });

    const adjustmentHistory = adjustments.map((adjustment) => ({
      id: adjustment.id,
      change: adjustment.change,
      manualOccupancyAfter: adjustment.manualOccupancyAfter,
      totalOccupancyAfter: adjustment.totalOccupancyAfter,
      createdAt: adjustment.createdAt,
      site: adjustment.site,
      staff: {
        name:
          adjustment.staff.name ||
          adjustment.staff.loginId ||
          "Staff",
      },
    }));

    return NextResponse.json({
      sites: crowdData,
      pendingUpdates,
      adjustments: adjustmentHistory,
    });
  } catch (error) {
    console.error("Admin crowd monitoring error:", error);

    return NextResponse.json(
      { error: "Failed to fetch crowd information" },
      { status: 500 }
    );
  }
}
