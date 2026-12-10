// Recupera la cuenta de administrador: genera una contraseña temporal.
// Se ejecuta solo desde tu computadora, con las credenciales de tu .env.
//   npm run admin:reset                      (si hay un solo administrador)
//   npm run admin:reset -- correo@ejemplo.com
import { randomInt } from "node:crypto";
import { pathToFileURL } from "node:url";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const TEMP_CHARS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export async function resetAdmin(db, email) {
  const admins = await db.user.findMany({ where: { role: "ADMIN" }, orderBy: { createdAt: "asc" } });
  if (admins.length === 0) throw new Error("No hay ningún administrador registrado.");

  const wanted = email?.trim().toLowerCase();
  const user = wanted ? admins.find((a) => a.email === wanted) : admins.length === 1 ? admins[0] : undefined;
  if (!user) {
    const list = admins.map((a) => `  ${a.email}`).join("\n");
    throw new Error(`Indica el correo de un administrador:\n${list}`);
  }

  const password = Array.from({ length: 12 }, () => TEMP_CHARS[randomInt(TEMP_CHARS.length)]).join("");
  await db.user.update({
    where: { id: user.id },
    // Reactiva la cuenta y cierra las sesiones abiertas
    data: { passwordHash: await bcrypt.hash(password, 12), active: true, sessionVersion: { increment: 1 } },
  });
  await db.loginFailure.deleteMany({ where: { email: user.email } }); // levanta el bloqueo por intentos
  await db.auditLog.create({
    data: { userName: "Comando local", action: "user.reset", detail: user.name },
  });
  return { email: user.email, password };
}

async function main() {
  try {
    process.loadEnvFile();
  } catch {
    throw new Error("No encontré el archivo .env. Ejecuta el comando desde la carpeta del proyecto.");
  }
  const db = new PrismaClient();
  try {
    const { email, password } = await resetAdmin(db, process.argv[2]);
    console.log(`\nCuenta: ${email}\nContraseña temporal: ${password}\n`);
    console.log("Entra a la app y cámbiala en Mi cuenta.");
  } finally {
    await db.$disconnect();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
}
