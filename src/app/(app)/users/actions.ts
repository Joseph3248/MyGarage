"use server";

import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { signOut } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { requireAdmin, requireUser } from "@/lib/session";
import { changePasswordSchema, type FormState } from "@/lib/validators";

/** Aprueba o desactiva a un usuario. Al desactivar se cierran sus sesiones. */
export async function setUserActive(id: string, active: boolean) {
  const me = await requireAdmin();
  if (me.id === id) return;
  const u = await db.user.update({
    where: { id },
    data: { active, ...(active ? {} : { sessionVersion: { increment: 1 } }) },
  });
  await audit(me, active ? "user.approve" : "user.deactivate", u.name);
  revalidatePath("/users");
}

const TEMP_CHARS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Genera una contraseña temporal (se muestra una sola vez) y cierra las sesiones del usuario. */
export async function resetPassword(id: string): Promise<{ password?: string; error?: string }> {
  const me = await requireAdmin();
  if (me.id === id) return { error: "Cambia tu propia contraseña desde Mi cuenta" };
  const password = Array.from(crypto.randomBytes(10), (b) => TEMP_CHARS[b % TEMP_CHARS.length]).join("");
  const u = await db.user.update({
    where: { id },
    data: { passwordHash: await bcrypt.hash(password, 12), sessionVersion: { increment: 1 } },
  });
  await db.loginFailure.deleteMany({ where: { email: u.email } }); // también levanta un bloqueo por intentos
  await audit(me, "user.reset", u.name);
  return { password };
}

export async function changeOwnPassword(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const p = changePasswordSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { fieldErrors: p.error.flatten().fieldErrors };
  const u = await db.user.findUnique({ where: { id: me.id } });
  if (!u || !(await bcrypt.compare(p.data.current, u.passwordHash))) {
    return { fieldErrors: { current: ["La contraseña actual no es correcta"] } };
  }
  await db.user.update({
    where: { id: me.id },
    data: { passwordHash: await bcrypt.hash(p.data.password, 12), sessionVersion: { increment: 1 } },
  });
  await audit(me, "user.password", me.name);
  await signOut({ redirect: false });
  redirect("/login?changed=1");
}
