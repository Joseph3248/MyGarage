"use client";

import { useKeepForm } from "@/lib/useKeepForm";
import Link from "next/link";
import { Field } from "./Field";
import type { FormState } from "@/lib/validators";

export function AuthForm({
  mode, action,
}: { mode: "login" | "register"; action: (s: FormState, fd: FormData) => Promise<FormState> }) {
  const { state, pending, formProps } = useKeepForm(action);
  const fe = state?.fieldErrors;
  const isLogin = mode === "login";
  return (
    <form {...formProps} className="space-y-4">
      <h2 className="text-xl font-semibold text-center">{isLogin ? "Iniciar sesión" : "Crear cuenta"}</h2>
      {!isLogin && <Field label="Nombre" name="name" required autoComplete="name" errors={fe?.name} />}
      <Field label="Correo" name="email" type="email" required autoComplete="email" errors={fe?.email} />
      <Field
        label="Contraseña" name="password" type="password" required errors={fe?.password}
        autoComplete={isLogin ? "current-password" : "new-password"}
      />
      {state?.error && <p className="text-sm text-danger text-center">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>
        {pending ? "Un momento…" : isLogin ? "Entrar" : "Registrarme"}
      </button>
      <p className="text-center text-sm text-muted">
        {isLogin ? "¿No tienes cuenta? " : "¿Ya tienes cuenta? "}
        <Link className="text-accent" href={isLogin ? "/register" : "/login"}>
          {isLogin ? "Regístrate" : "Inicia sesión"}
        </Link>
      </p>
    </form>
  );
}
