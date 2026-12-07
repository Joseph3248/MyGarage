import { AuthForm } from "@/components/AuthForm";
import { loginAction } from "../actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ pending?: string; changed?: string }> }) {
  const { pending, changed } = await searchParams;
  const note = pending
    ? "Cuenta creada. Un administrador debe aprobarla antes de que puedas entrar."
    : changed ? "Contraseña cambiada. Inicia sesión con la nueva." : "";
  return (
    <>
      {note && <p className="mb-4 rounded-xl bg-accent/10 text-accent text-sm text-center px-4 py-3">{note}</p>}
      <AuthForm mode="login" action={loginAction} />
    </>
  );
}
