import { PrismaClient } from "@prisma/client";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";

const db = new PrismaClient();

async function main() {
  await db.contest.upsert({
    where: { id: "world-cup-2026" },
    create: {
      id: "world-cup-2026",
      name: "Cupa Mondiala 2026",
      startDate: new Date("2026-06-11T19:00:00.000Z"),
      endDate: new Date("2026-07-19T22:00:00.000Z"),
      registrationDeadline: new Date("2026-06-10T20:00:00.000Z"),
      defaultTimezone: "Europe/Bucharest",
    },
    update: {},
  });

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("Concurs initializat. ADMIN_EMAIL/ADMIN_PASSWORD lipsesc, adminul nu a fost creat.");
    return;
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (!existing) {
    const seedAuth = betterAuth({
      database: prismaAdapter(db, { provider: "postgresql" }),
      emailAndPassword: { enabled: true },
    });
    await seedAuth.api.signUpEmail({
      body: {
        name: process.env.ADMIN_NAME ?? "Administrator",
        email,
        password,
      },
    });
  }
  const admin = await db.user.update({
    where: { email },
    data: { role: "ADMIN" },
  });
  await db.participant.upsert({
    where: { userId: admin.id },
    create: { userId: admin.id },
    update: {},
  });
  console.log(`Admin pregatit: ${admin.email}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
