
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

   const bookings = await prisma.booking.findMany({
  orderBy: {
    createdAt: "desc",
  },
      select: {
        id: true,
        bookingCode: true,
        quantity: true,
        totalAmount: true,
        status: true,
        createdAt: true,

        user: {
          select: {
            name: true,
            email: true,
          },
        },

        site: {
          select: {
            name: true,
            city: true,
          },
        },

        payments: {
          select: {
            status: true,
            amount: true,
            paidAt: true,
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
        },
      },
    });

    const recentBookings = bookings.map((booking) => ({
      id: booking.id,
      bookingCode: booking.bookingCode,
      visitorName: booking.user.name,
      visitorEmail: booking.user.email,
      siteName: booking.site.name,
      city: booking.site.city,
      quantity: booking.quantity,
      amount: Number(booking.totalAmount),
      status: booking.status,
      paymentStatus: booking.payments[0]?.status ?? "PENDING",
      createdAt: booking.createdAt,
    }));

    return NextResponse.json({
      bookings: recentBookings,
    });
  } catch (error) {
    console.error("Recent bookings API error:", error);

    return NextResponse.json(
      { error: "Failed to fetch recent bookings" },
      { status: 500 }
    );
  }
}
