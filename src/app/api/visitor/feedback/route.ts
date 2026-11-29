
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const FEEDBACK_CATEGORIES = [
  "Website Experience",
  "Booking & Payments",
  "Facilities",
  "Cleanliness & Maintenance",
  "Crowd Management",
  "Other",
];

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Please log in to view your feedback." },
        { status: 401 }
      );
    }

    if (session.user.role !== "VISITOR") {
      return NextResponse.json(
        { error: "Only visitors can access feedback." },
        { status: 403 }
      );
    }

    const feedbacks = await prisma.feedback.findMany({
      where: {
        userId: session.user.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        category: true,
        rating: true,
        subject: true,
        message: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ feedbacks });
  } catch (error) {
    console.error("Visitor feedback GET error:", error);

    return NextResponse.json(
      { error: "Unable to load your feedback." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Please log in to submit feedback." },
        { status: 401 }
      );
    }

    if (session.user.role !== "VISITOR") {
      return NextResponse.json(
        { error: "Only visitors can submit feedback." },
        { status: 403 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request data." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid feedback data." },
        { status: 400 }
      );
    }

    const data = body as Record<string, unknown>;

    const category =
      typeof data.category === "string" ? data.category.trim() : "";

    const rating = data.rating;

    const subject =
      typeof data.subject === "string" ? data.subject.trim() : "";

    const message =
      typeof data.message === "string" ? data.message.trim() : "";

    if (!FEEDBACK_CATEGORIES.includes(category)) {
      return NextResponse.json(
        { error: "Please select a valid feedback category." },
        { status: 400 }
      );
    }

    if (
      typeof rating !== "number" ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      return NextResponse.json(
        { error: "Please provide a rating between 1 and 5." },
        { status: 400 }
      );
    }

    if (subject.length > 100) {
      return NextResponse.json(
        { error: "Subject cannot exceed 100 characters." },
        { status: 400 }
      );
    }

    if (message.length < 10 || message.length > 3000) {
      return NextResponse.json(
        { error: "Feedback must be between 10 and 3000 characters." },
        { status: 400 }
      );
    }

    const feedback = await prisma.feedback.create({
      data: {
        userId: session.user.id,
        category,
        rating,
        subject: subject || null,
        message,
      },
      select: {
        id: true,
        category: true,
        rating: true,
        subject: true,
        message: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        message: "Thank you! Your feedback has been submitted.",
        feedback,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Visitor feedback POST error:", error);

    return NextResponse.json(
      { error: "Unable to submit your feedback." },
      { status: 500 }
    );
  }
}
