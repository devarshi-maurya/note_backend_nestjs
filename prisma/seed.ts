
import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient } from "../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({
  adapter,
});

// Users to seed
const users = [
  {
    name: "Admin One",
    email: "admin1@gmail.com",
    role: "ADMIN" as const,
  },
  {
    name: "Admin Two",
    email: "admin2@gmail.com",
    role: "ADMIN" as const,
  },
  {
    name: "User One",
    email: "user1@gmail.com",
    role: "USER" as const,
  },
  {
    name: "User Two",
    email: "user2@gmail.com",
    role: "USER" as const,
  },
  {
    name: "User Three",
    email: "user3@gmail.com",
    role: "USER" as const,
  },
  {
    name: "User Four",
    email: "user4@gmail.com",
    role: "USER" as const,
  },
  {
    name: "User Five",
    email: "user5@gmail.com",
    role: "USER" as const,
  },
];

// Sample notes
const sampleNotes = [
  {
    title: "Learning NestJS",
    content:
      "Understanding controllers, services, modules, and dependency injection in NestJS.",
  },
  {
    title: "Learning Prisma",
    content:
      "Practising database queries, relations, migrations, and seeding using Prisma ORM.",
  },
  {
    title: "Project Tasks",
    content:
      "Working on my Daybook application and implementing authentication and notes management.",
  },
];

async function main() {
  console.log("Starting database seeding...");

  for (const userData of users) {
    // Assign password based on user role
    const plainPassword =
      userData.role === "ADMIN" ? "Admin@123" : "Normal@123";

    // Hash password before storing it
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    // Create user if not already present, or update existing seeded user
    const user = await prisma.user.upsert({
      where: {
        email: userData.email,
      },
      update: {
        name: userData.name,
        role: userData.role,
        password: hashedPassword,
        emailVerifiedAt: new Date(),
      },
      create: {
        name: userData.name,
        email: userData.email,
        password: hashedPassword,
        role: userData.role,
        emailVerifiedAt: new Date(),
      },
    });

    console.log(`User ready: ${user.email} (${user.role})`);

    // Create sample notes without duplicating them on repeated runs
    for (const noteData of sampleNotes) {
      const existingNote = await prisma.note.findFirst({
        where: {
          userId: user.id,
          title: noteData.title,
        },
      });

      if (!existingNote) {
        await prisma.note.create({
          data: {
            title: noteData.title,
            content: noteData.content,
            userId: user.id,
          },
        });

        console.log(`Note created: ${noteData.title}`);
      } else {
        console.log(`Note already exists: ${noteData.title}`);
      }
    }
  }

  console.log("--------------------------------");
  console.log("Database seeding completed!");
  console.log("2 Admin users created/updated");
  console.log("5 Normal users created/updated");
  console.log("3 sample notes checked for each user");
  console.log("--------------------------------");
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
