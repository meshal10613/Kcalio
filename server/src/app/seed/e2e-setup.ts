import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import {
  Gender,
  PrismaClient,
  Role,
  UserStatus,
} from "../../generated/prisma/client";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "e2e-admin@kcalio.local";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "E2eAdminPass123!";
const USER_EMAIL = process.env.E2E_USER_EMAIL ?? "e2e-user@kcalio.local";
const USER_PASSWORD = process.env.E2E_USER_PASSWORD ?? "E2eUserPass123!";

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required for E2E setup.");
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    const adminHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    const userHash = await bcrypt.hash(USER_PASSWORD, 10);

    const admin = await prisma.user.upsert({
      where: { email: ADMIN_EMAIL },
      update: {
        role: Role.ADMIN,
        status: UserStatus.ACTIVE,
        timezone: "Asia/Dhaka",
      },
      create: {
        name: "E2E Admin",
        email: ADMIN_EMAIL,
        role: Role.ADMIN,
        status: UserStatus.ACTIVE,
        timezone: "Asia/Dhaka",
        phoneNumber: "+8801700000001",
        dateOfBirth: new Date(Date.UTC(1995, 0, 10, 12, 0, 0)),
        height: 174,
        weight: 70,
        gender: Gender.MAN,
        avatar: "man-01",
        dailyCalorieGoal: 2200,
        account: {
          create: {
            password: adminHash,
            mustChangePassword: false,
          },
        },
      },
    });

    await prisma.account.upsert({
      where: { userId: admin.id },
      update: { password: adminHash, mustChangePassword: false },
      create: { userId: admin.id, password: adminHash, mustChangePassword: false },
    });

    const user = await prisma.user.upsert({
      where: { email: USER_EMAIL },
      update: {
        role: Role.USER,
        status: UserStatus.ACTIVE,
        timezone: "Asia/Dhaka",
        dailyCalorieGoal: 2200,
        weight: 70,
        height: 175,
        gender: Gender.MAN,
      },
      create: {
        name: "E2E User",
        email: USER_EMAIL,
        role: Role.USER,
        status: UserStatus.ACTIVE,
        timezone: "Asia/Dhaka",
        phoneNumber: "+8801700000002",
        dateOfBirth: new Date(Date.UTC(1998, 5, 15, 12, 0, 0)),
        height: 175,
        weight: 70,
        gender: Gender.MAN,
        avatar: "man-02",
        dailyCalorieGoal: 2200,
        account: {
          create: {
            password: userHash,
            mustChangePassword: false,
          },
        },
      },
    });

    await prisma.account.upsert({
      where: { userId: user.id },
      update: { password: userHash, mustChangePassword: false },
      create: { userId: user.id, password: userHash, mustChangePassword: false },
    });

    // Clean previous E2E test artifacts so runs are repeatable
    await prisma.session.deleteMany({
      where: { userId: { in: [admin.id, user.id] } },
    });
    await prisma.notification.deleteMany({
      where: { userId: { in: [admin.id, user.id] } },
    });
    await prisma.mealLog.deleteMany({
      where: { userId: user.id },
    });
    await prisma.dailyWorkoutLog.deleteMany({
      where: { userId: user.id },
    });
    await prisma.foodRequest.deleteMany({
      where: { requesterId: user.id },
    });
    await prisma.foodItem.deleteMany({
      where: { normalizedName: { startsWith: "e2e " } },
    });

    console.log("E2E setup complete for", ADMIN_EMAIL, "and", USER_EMAIL);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("E2E setup failed:", err);
  process.exit(1);
});
