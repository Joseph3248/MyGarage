"use client";

import { useActionState, useEffect, useRef, useTransition, type FormEvent } from "react";
import type { FormState } from "./validators";

/**
 * Como useActionState, pero el formulario NO se vacía cuando hay errores.
 * (React 19 limpia el formulario al terminar la acción.) Con `resetOnSuccess`
 * lo vacía solo cuando la acción terminó sin errores; `onSuccess` avisa de ello.
 */
export function useKeepForm(
  action: (s: FormState, fd: FormData) => Promise<FormState>,
  opts: { resetOnSuccess?: boolean; onSuccess?: () => void } = {},
) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const submitted = useRef(false);
  const onSuccess = useRef(opts.onSuccess);
  onSuccess.current = opts.onSuccess;

  useEffect(() => {
    if (pending || !submitted.current) return;
    submitted.current = false;
    if (state?.error || state?.fieldErrors) return;
    if (opts.resetOnSuccess) formRef.current?.reset();
    onSuccess.current?.();
  }, [pending, state, opts.resetOnSuccess]);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    submitted.current = true;
    startTransition(() => formAction(fd));
  };

  return { state, pending, formProps: { ref: formRef, onSubmit } };
}
