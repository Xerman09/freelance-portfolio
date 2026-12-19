// Run: npx ts-node --compiler-options '{"module":"commonjs"}' scripts/seed-admin.ts
// Or:  npx tsx scripts/seed-admin.ts

export {};
require("dotenv").config();
const bcrypt = require("bcryptjs");

async function main() {
  // Dynamic import for ESM compatibility
  const { PrismaClient } = require("@prisma/client");
  const { Pool } = require("pg");
  const { PrismaPg } = require("@prisma/adapter-pg");

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  const email = "admin@portfolio.com";
  const password = "admin123"; // Change this!
  const hashedPassword = await bcrypt.hash(password, 12);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log("✅ Admin user already exists:", email);
  } else {
    await prisma.user.create({
      data: {
        email,
        name: "Erman Ace",
        password: hashedPassword,
        role: "ADMIN",
      },
    });
    console.log("✅ Admin user created!");
    console.log(`   Email:    ${email}`);
    console.log(`   Password: ${password}`);
  }

  await prisma.$disconnect();
  await pool.end();
  process.exit(0);
}

main().catch((e) => {
  console.error("❌ Error:", e);
  process.exit(1);
});
