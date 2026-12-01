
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

    const sites = await prisma.heritageSite.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        category: true,
        description: true,
        address: true,
        city: true,
        state: true,
        country: true,
        coverImage: true,
        maxCapacity: true,
        openingTime: true,
        closingTime: true,
        isActive: true,
        ticketCategories: {
          where: {
            isActive: true,
          },
          select: {
            id: true,
            name: true,
            description: true,
            price: true,
            currency: true,
            isActive: true,
          },
          orderBy: {
            price: "asc",
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    const formattedSites = sites.map((site) => ({
      ...site,
      ticketCategories: site.ticketCategories.map((ticket) => ({
        ...ticket,
        price: Number(ticket.price),
      })),
    }));

    return NextResponse.json(
      { sites: formattedSites },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Admin heritage sites API error:", error);

    return NextResponse.json(
      { error: "Unable to fetch heritage sites." },
      { status: 500 }
    );
  }
}
