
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

    if (session.user.role !== "STAFF") {
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    const staff = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        isActive: true,
        role: true,
        assignedSiteId: true,
      },
    });

    if (!staff || !staff.isActive || staff.role !== "STAFF") {
      return NextResponse.json(
        { error: "Active staff account not found." },
        { status: 403 }
      );
    }

    if (!staff.assignedSiteId) {
      return NextResponse.json({ site: null });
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
      },
    });

    return NextResponse.json({ site });
  } catch (error) {
    console.error("Fetch staff assigned site error:", error);

    return NextResponse.json(
      { error: "Failed to fetch assigned site." },
      { status: 500 }
    );
  }
}
