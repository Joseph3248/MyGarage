import { requireUser } from "@/lib/session";
import { PasswordForm } from "@/components/PasswordForm";
import { changeOwnPassword } from "../users/actions";

export default async function AccountPage() {
  const me = await requireUser();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold">Mi cuenta</h1>
        <p className="text-muted mt-1">{me.name} · {me.email} · {me.role === "ADMIN" ? "Administrador" : "Mecánico"}</p>
      </div>
      <h2 className="text-lg font-semibold">Cambiar contraseña</h2>
      <PasswordForm action={changeOwnPassword} />
    </div>
  );
}
