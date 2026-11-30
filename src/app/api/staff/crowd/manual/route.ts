import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  CrowdLevel,
  CrowdSource,
} from "@/generated/prisma/client";
import { CROWD_THRESHOLDS } from "@/config/constants";

function getCrowdLevel(percentage: number): CrowdLevel {
  if (percentage >= CROWD_THRESHOLDS.CRITICAL) {
    return CrowdLevel.CRITICAL;
  }

  if (percentage >= CROWD_THRESHOLDS.HIGH) {
    return CrowdLevel.HIGH;
  }

  if (percentage >= CROWD_THRESHOLDS.MEDIUM) {
    return CrowdLevel.MEDIUM;
  }

  return CrowdLevel.LOW;
}

function errorResponse(error: unknown) {
  const errorCode =
    error instanceof Error ? error.message : "";

  const errors: Record<
    string,
    { message: string; status: number }
  > = {
    STAFF_NOT_ACTIVE: {
      message: "Your staff account is inactive or unavailable.",
      status: 403,
    },
    STAFF_NOT_ASSIGNED: {
      message: "You are not assigned to a heritage site.",
      status: 400,
    },
    SITE_UNAVAILABLE: {
      message: "Your assigned heritage site is unavailable.",
      status: 404,
    },
    INVALID_CHANGE: {
      message: "Adjustment must be either +1 or -1.",
      status: 400,
    },
    OCCUPANCY_NOT_INITIALIZED: {
      message: "Crowd occupancy has not been initialized for this site.",
      status: 409,
    },
    INVALID_OCCUPANCY_STATE: {
      message: "Occupancy data is inconsistent. Please contact an Admin.",
      status: 409,
    },
    SITE_CAPACITY_REACHED: {
      message: "The site has reached its maximum capacity.",
      status: 409,
    },
    MANUAL_OCCUPANCY_ZERO: {
      message: "Manual visitor count cannot go below zero.",
      status: 409,
    },
    OCCUPANCY_CONFLICT: {
      message: "Occupancy changed during this adjustment. Please try again.",
      status: 409,
    },
  };

  if (errors[errorCode]) {
    return NextResponse.json(
      { error: errors[errorCode].message },
      { status: errors[errorCode].status }
    );
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2034"
  ) {
    return NextResponse.json(
      { error: "A concurrent occupancy update occurred. Please try again." },
      { status: 409 }
    );
  }

  console.error("Manual crowd adjustment error:", error);

  return NextResponse.json(
    { error: "Failed to update visitor occupancy." },
    { status: 500 }
  );
}

// GET: Fetch assigned site and its current occupancy.
export async function GET() {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (session.user.role !== "STAFF") {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    const staff = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        role: true,
        isActive: true,
        assignedSiteId: true,
      },
    });

    if (
      !staff ||
      staff.role !== "STAFF" ||
      !staff.isActive
    ) {
      throw new Error("STAFF_NOT_ACTIVE");
    }

    if (!staff.assignedSiteId) {
      return NextResponse.json({
        site: null,
        crowdState: null,
      });
    }

    const site = await prisma.heritageSite.findFirst({
      where: {
        id: staff.assignedSiteId,
        isActive: true,
      },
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
          },
        },
      },
    });

    if (!site) {
      return NextResponse.json({
        site: null,
        crowdState: null,
      });
    }

    const state = site.crowdState;

    if (state && state.currentOccupancy !== null) {
      const calculatedTotal =
        state.qrOccupancy + state.manualOccupancy;

      if (
        state.qrOccupancy < 0 ||
        state.manualOccupancy < 0 ||
        calculatedTotal !== state.currentOccupancy ||
        calculatedTotal > site.maxCapacity
      ) {
        throw new Error("INVALID_OCCUPANCY_STATE");
      }
    }

    return NextResponse.json({
      site: {
        id: site.id,
        name: site.name,
        city: site.city,
        maxCapacity: site.maxCapacity,
      },
      crowdState: !state
        ? {
            qrOccupancy: 0,
            manualOccupancy: 0,
            currentOccupancy: 0,
          }
        : state.currentOccupancy !== null
          ? {
              qrOccupancy: state.qrOccupancy,
              manualOccupancy: state.manualOccupancy,
              currentOccupancy: state.currentOccupancy,
            }
          : null,
    });
  } catch (error) {
    return errorResponse(error);
  }
}

// POST: Increase or decrease manual occupancy by exactly one visitor.
export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (session.user.role !== "STAFF") {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    const body = (await request.json().catch(() => null)) as
      | { change?: unknown }
      | null;

    if (
      !body ||
      (body.change !== 1 && body.change !== -1)
    ) {
      throw new Error("INVALID_CHANGE");
    }

    const change = body.change;

    const result = await prisma.$transaction(
      async (tx) => {
        const staff = await tx.user.findUnique({
          where: { id: session.user.id },
          select: {
            id: true,
            role: true,
            isActive: true,
            assignedSiteId: true,
          },
        });

        if (
          !staff ||
          staff.role !== "STAFF" ||
          !staff.isActive
        ) {
          throw new Error("STAFF_NOT_ACTIVE");
        }

        if (!staff.assignedSiteId) {
          throw new Error("STAFF_NOT_ASSIGNED");
        }

        const site = await tx.heritageSite.findFirst({
          where: {
            id: staff.assignedSiteId,
            isActive: true,
          },
          select: {
            id: true,
            name: true,
            maxCapacity: true,
          },
        });

        if (!site) {
          throw new Error("SITE_UNAVAILABLE");
        }

        let crowdState = await tx.siteCrowdState.findUnique({
          where: {
            siteId: site.id,
          },
        });

        if (!crowdState) {
          crowdState = await tx.siteCrowdState.create({
            data: {
              siteId: site.id,
              qrOccupancy: 0,
              manualOccupancy: 0,
              currentOccupancy: 0,
              lastUpdatedAt: new Date(),
              source: CrowdSource.STAFF_MANUAL,
              updatedById: staff.id,
            },
          });
        }

        if (crowdState.currentOccupancy === null) {
          throw new Error("OCCUPANCY_NOT_INITIALIZED");
        }

        const currentQrOccupancy = crowdState.qrOccupancy;
        const currentManualOccupancy = crowdState.manualOccupancy;

        const currentTotal =
          currentQrOccupancy + currentManualOccupancy;

        if (
          !Number.isInteger(currentQrOccupancy) ||
          !Number.isInteger(currentManualOccupancy) ||
          currentQrOccupancy < 0 ||
          currentManualOccupancy < 0 ||
          site.maxCapacity <= 0 ||
          currentTotal !== crowdState.currentOccupancy ||
          currentTotal > site.maxCapacity
        ) {
          throw new Error("INVALID_OCCUPANCY_STATE");
        }

        if (
          change === 1 &&
          currentTotal >= site.maxCapacity
        ) {
          throw new Error("SITE_CAPACITY_REACHED");
        }

        if (
          change === -1 &&
          currentManualOccupancy <= 0
        ) {
          throw new Error("MANUAL_OCCUPANCY_ZERO");
        }

        const newManualOccupancy =
          currentManualOccupancy + change;

        const newTotal =
          currentQrOccupancy + newManualOccupancy;

        const now = new Date();

        // Update occupancy only if both counters still match.
        const stateUpdate = await tx.siteCrowdState.updateMany({
          where: {
            siteId: site.id,
            qrOccupancy: currentQrOccupancy,
            manualOccupancy: currentManualOccupancy,
            currentOccupancy: crowdState.currentOccupancy,
          },
          data: {
            manualOccupancy: newManualOccupancy,
            currentOccupancy: newTotal,
            lastUpdatedAt: now,
            source: CrowdSource.STAFF_MANUAL,
            updatedById: staff.id,
          },
        });

        if (stateUpdate.count !== 1) {
          throw new Error("OCCUPANCY_CONFLICT");
        }

        // Save the adjustment audit record.
        await tx.crowdAdjustment.create({
          data: {
            siteId: site.id,
            staffId: staff.id,
            change,
            manualOccupancyAfter: newManualOccupancy,
            totalOccupancyAfter: newTotal,
            createdAt: now,
          },
        });

        // Calculate crowd level using combined occupancy.
        const occupancyPercent =
          (newTotal / site.maxCapacity) * 100;

        const level = getCrowdLevel(occupancyPercent);

        // Record the updated total in crowd history.
        await tx.crowdSnapshot.create({
          data: {
            siteId: site.id,
            occupancy: newTotal,
            capacity: site.maxCapacity,
            occupancyPercent,
            level,
            recordedAt: now,
          },
        });

        return {
          success: true,
          message:
            change === 1
              ? "Manual visitor count increased successfully."
              : "Manual visitor count decreased successfully.",
          site: site.name,
          change,
          crowdState: {
            qrOccupancy: currentQrOccupancy,
            manualOccupancy: newManualOccupancy,
            currentOccupancy: newTotal,
          },
          capacity: site.maxCapacity,
          occupancyPercent: Number(
            occupancyPercent.toFixed(2)
          ),
          crowdLevel: level,
          adjustedAt: now,
        };
      },
      {
        isolationLevel: "Serializable",
        maxWait: 10000,
        timeout: 20000,
      }
    );

    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}


