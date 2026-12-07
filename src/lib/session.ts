import { redirect } from "next/navigation";
import { auth } from "./auth";
import { db } from "./db";

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  // Verifica que el usuario siga existiendo y usa el rol actual de la BD
  const user = await db.user.findUnique({ where: { id: session.user.id } });
  // Usuario desactivado o contraseña restablecida: la sesión abierta deja de valer
  if (!user || !user.active || user.sessionVersion !== (session.user.sv ?? 0)) redirect("/login");
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/");
  return user;
}
