import { db } from "../src/lib/db";
import { seedAdmin } from "../src/lib/seed-admin";

const result = await seedAdmin(db, {
  name: process.env.ADMIN_NAME,
  email: process.env.ADMIN_EMAIL,
  password: process.env.ADMIN_PASSWORD,
});

if (result.status === "skipped") {
  console.info("Seed ignorado: configuração do administrador não foi fornecida.");
} else {
  console.info("Administrador inicial criado ou atualizado com sucesso.");
}

await db.$disconnect();
