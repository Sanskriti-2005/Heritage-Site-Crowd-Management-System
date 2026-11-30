# HeritageFlow – Heritage Site Crowd Management System

A smart tourism platform that helps visitors discover heritage sites, book time slots, get QR tickets, and helps administrators and staff manage crowd levels.

## User Roles
- Visitor: Explore sites, book slots, get QR tickets, and write reviews.
- Admin: Manage sites, tickets, slots, staff, analytics, and reports.
- Staff: Scan QR tickets, verify bookings, and record entry and exit.

## Tech Stack
- Next.js, React, TypeScript
- Tailwind CSS, shadcn/ui
- PostgreSQL (Neon), Prisma ORM
- Auth.js
- Recharts, Cloudinary

## Getting Started

1. Clone the repository:
   `git clone https://github.com/gunjotkaur/Heritage-Site-Crowd-Management-System.git`

2. Install dependencies:
   `npm install`

3. Configure your `.env` file using `.env.example` and your own database credentials.

4. Set up the database:
   `npx prisma migrate deploy`
   `npx prisma generate`

5. Start the application:
   `npm run dev`

Open http://localhost:3000

## Branch Strategy
- `main`: Stable production-ready code
- `sanskriti`: Visitor dashboard development
- `gunjot`: Admin dashboard and crowd-management development

## Team
- Gunjot
- Sanskriti
