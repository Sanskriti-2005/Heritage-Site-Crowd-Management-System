
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Role } from "../src/generated/prisma/client";
import bcrypt from "bcryptjs";

function requiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
}

const adapter = new PrismaPg({
  connectionString: requiredEnv("DIRECT_URL"),
});

const prisma = new PrismaClient({ adapter });

async function createAccount(data: {
  name: string;
  email: string;
  loginId: string;
  password: string;
  role: Role;
}) {
  const passwordHash = await bcrypt.hash(data.password, 12);

  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        { email: data.email },
        { loginId: data.loginId },
      ],
    },
  });

  if (existing && existing.email !== data.email) {
    throw new Error(
      `${data.role}: Login ID is already assigned to another account.`
    );
  }

  if (existing && existing.role !== data.role) {
    throw new Error(
      `${data.role}: Email belongs to an account with a different role.`
    );
  }

  await prisma.user.upsert({
    where: { email: data.email },
    update: {
      name: data.name,
      loginId: data.loginId,
      passwordHash,
      role: data.role,
      isActive: true,
    },
    create: {
      name: data.name,
      email: data.email,
      loginId: data.loginId,
      passwordHash,
      role: data.role,
      isActive: true,
    },
  });

  console.log(`${data.role} account created/configured.`);
}

async function main() {
  await createAccount({
    name: requiredEnv("ADMIN_NAME"),
    email: requiredEnv("ADMIN_EMAIL"),
    loginId: requiredEnv("ADMIN_LOGIN_ID"),
    password: requiredEnv("ADMIN_PASSWORD"),
    role: Role.ADMIN,
  });

  await createAccount({
    name: requiredEnv("STAFF_NAME"),
    email: requiredEnv("STAFF_EMAIL"),
    loginId: requiredEnv("STAFF_LOGIN_ID"),
    password: requiredEnv("STAFF_PASSWORD"),
    role: Role.STAFF,
  });

  console.log("Admin and Staff account setup completed.");
}

main()
  .catch((error) => {
    console.error("Account setup failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
