"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { signIn, signOut, LOCK_MINUTES } from "@/lib/auth";
import { registerSchema, type FormState } from "@/lib/validators";

export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };
  const { name, email, password } = parsed.data;

  if (await db.user.findUnique({ where: { email } })) {
    return { fieldErrors: { email: ["Este correo ya está registrado"] } };
  }
  const passwordHash = await bcrypt.hash(password, 12);
  // El primer usuario del sistema es administrador
  const isFirst = (await db.user.count()) === 0;
  try {
    // Los siguientes usuarios quedan pendientes hasta que un administrador los apruebe
    await db.user.create({ data: { name, email, passwordHash, role: isFirst ? "ADMIN" : "MECHANIC", active: isFirst } });
  } catch {
    return { fieldErrors: { email: ["Este correo ya está registrado"] } };
  }
  if (!isFirst) redirect("/login?pending=1");
  await signIn("credentials", { email, password, redirectTo: "/" });
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  try {
    await signIn("credentials", {
      email: String(fd.get("email") ?? ""),
      password: String(fd.get("password") ?? ""),
      redirectTo: "/",
    });
  } catch (e) {
    if (e instanceof AuthError) {
      const code = (e as { code?: string }).code;
      if (code === "locked") return { error: `Demasiados intentos. Espera ${LOCK_MINUTES} minutos o pide a un administrador que restablezca tu contraseña.` };
      if (code === "pending") return { error: "Tu cuenta aún no fue aprobada por un administrador." };
      return { error: "Correo o contraseña incorrectos" };
    }
    throw e; // el redirect de signIn se lanza como excepción
  }
}

export async function logoutAction() {
  await signOut({ redirect: false });
  redirect("/login");
}
