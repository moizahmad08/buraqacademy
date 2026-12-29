import { PrismaClient, UserRole, AccountStatus, TextDirection } from "@prisma/client";
import { normalizePhoneNumber } from "../src/lib/phone";
import { hashPassword } from "../src/lib/password";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (
    process.env.SEED_ADMIN_EMAIL || "admin@buraqacademy.pk"
  ).toLowerCase();
  const adminPhone = normalizePhoneNumber(
    process.env.SEED_ADMIN_PHONE || "+923306874242"
  );
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "ChangeMe!2026";

  if (!adminPhone) {
    throw new Error("Invalid SEED_ADMIN_PHONE");
  }

  const passwordHash = await hashPassword(adminPassword);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { phoneE164: adminPhone },
    create: {
      name: "Buraq Academy Admin",
      email: adminEmail,
      emailVerified: true,
      phoneE164: adminPhone,
      role: UserRole.ADMIN,
      accountStatus: AccountStatus.ACTIVE,
      accounts: {
        create: {
          accountId: adminEmail,
          providerId: "credential",
          password: passwordHash,
        },
      },
    },
  });

  // Unpublish legacy split courses if present so only the single All-in-One course is active
  await prisma.course.updateMany({
    where: {
      slug: {
        in: [
          "etea-pst-complete-test-series",
          "etea-ct-preparation-mock-series",
          "etea-sst-general-cbt-series",
        ],
      },
    },
    data: { isPublished: false, isFeatured: false },
  });

  const courses = [
    {
      slug: "buraq-etea-all-in-one-course",
      title: "Buraq Academy Complete ETEA All-in-One Course",
      description:
        "One complete course with everything included — KP textbook-aligned MCQ bank, daily quizzes, weekly subject tests, full-length timed 100-MCQ CBTs, PDF revision notes, recorded lectures, and live merit calculation.",
      feePkr: 2500,
      isDemoPlaceholder: false,
      durationLabel: "Full Exam Season Access",
      isFeatured: true,
      isPublished: true,
      sortOrder: 1,
    },
  ];

  for (const course of courses) {
    await prisma.course.upsert({
      where: { slug: course.slug },
      update: {
        title: course.title,
        description: course.description,
        feePkr: course.feePkr,
        isDemoPlaceholder: false,
        durationLabel: course.durationLabel,
      },
      create: course,
    });
  }

  const subjects = [
    { name: "Pedagogy", code: "PED", defaultDirection: TextDirection.LTR, sortOrder: 1 },
    { name: "English", code: "ENG", defaultDirection: TextDirection.LTR, sortOrder: 2 },
    { name: "General Science", code: "SCI", defaultDirection: TextDirection.LTR, sortOrder: 3 },
    { name: "Mathematics", code: "MATH", defaultDirection: TextDirection.LTR, sortOrder: 4 },
    { name: "Pakistan Studies", code: "PKST", defaultDirection: TextDirection.LTR, sortOrder: 5 },
    { name: "Urdu", code: "URDU", defaultDirection: TextDirection.RTL, sortOrder: 6 },
    { name: "Islamiat & Arabic", code: "ISL", defaultDirection: TextDirection.RTL, sortOrder: 7 },
  ];

  for (const sub of subjects) {
    await prisma.subject.upsert({
      where: { code: sub.code },
      update: {},
      create: sub,
    });
  }

  await prisma.announcement.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    update: {
      title: "Spring 2026 ETEA Teaching Batch Open",
      body: "Registrations are open for PST, CT, and SST CBT test series. Try the free 10-question sample CBT or create your account to get started.",
    },
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      title: "Spring 2026 ETEA Teaching Batch Open",
      body: "Registrations are open for PST, CT, and SST CBT test series. Try the free 10-question sample CBT or create your account to get started.",
      isPinned: true,
      createdByUserId: admin.id,
    },
  });

  await prisma.siteSetting.upsert({
    where: { key: "payment_instructions" },
    update: {
      valueJson: {
        isDemoPlaceholder: false,
        bankOrWalletName: "Easypaisa Account",
        accountTitle: "Farooq Ahmad Khan",
        accountNumber: "0345 3027074",
        instructions:
          "Transfer the course fee to the official Easypaisa account above (0345 3027074 — Farooq Ahmad Khan), then upload a clear photo or PDF of your payment receipt for admin approval.",
      },
      updatedByUserId: admin.id,
    },
    create: {
      key: "payment_instructions",
      valueJson: {
        isDemoPlaceholder: false,
        bankOrWalletName: "Easypaisa Account",
        accountTitle: "Farooq Ahmad Khan",
        accountNumber: "0345 3027074",
        instructions:
          "Transfer the course fee to the official Easypaisa account above (0345 3027074 — Farooq Ahmad Khan), then upload a clear photo or PDF of your payment receipt for admin approval.",
      },
      updatedByUserId: admin.id,
    },
  });

  console.log(`Seed complete. Admin: ${admin.email} (${admin.phoneE164})`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
