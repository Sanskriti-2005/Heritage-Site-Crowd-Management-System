
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { CrowdUpdateStatus } from "@/generated/prisma/client";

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
      },
    });

    if (!staff || !staff.isActive || staff.role !== "STAFF") {
      return NextResponse.json(
        { error: "Active staff account not found." },
        { status: 403 }
      );
    }

    const reports = await prisma.crowdUpdate.findMany({
      where: {
        submittedById: staff.id,
      },
      select: {
        id: true,
        reportedOccupancy: true,
        reason: true,
        status: true,
        submittedAt: true,
        reviewedAt: true,
        site: {
          select: {
            name: true,
            city: true,
          },
        },
      },
      orderBy: {
        submittedAt: "desc",
      },
    });

    const summary = {
      total: reports.length,
      pending: reports.filter(
        (report) => report.status === CrowdUpdateStatus.PENDING
      ).length,
      approved: reports.filter(
        (report) => report.status === CrowdUpdateStatus.APPROVED
      ).length,
      rejected: reports.filter(
        (report) => report.status === CrowdUpdateStatus.REJECTED
      ).length,
    };

    return NextResponse.json({
      reports,
      summary,
    });
  } catch (error) {
    console.error("Fetch staff crowd reports error:", error);

    return NextResponse.json(
      { error: "Failed to fetch your crowd reports." },
      { status: 500 }
    );
  }
}
