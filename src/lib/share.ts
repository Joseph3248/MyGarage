import { createHmac, timingSafeEqual } from "node:crypto";

const sign = (id: string, type: string, exp: number) =>
  createHmac("sha256", process.env.AUTH_SECRET ?? "").update(`${id}.${type}.${exp}`).digest("hex");

export const SHARE_DAYS = 30;

/** Enlace público firmado a un PDF: sin sesión, caduca y no se puede adivinar ni alterar. */
export function signedShareParams(id: string, type: string) {
  const exp = Date.now() + SHARE_DAYS * 86_400_000;
  return { exp, sig: sign(id, type, exp) };
}

export function verifyShare(id: string, type: string, expRaw: string | null, sig: string | null) {
  const exp = Number(expRaw);
  if (!sig || !Number.isFinite(exp) || exp < Date.now()) return false;
  const a = Buffer.from(sign(id, type, exp), "hex");
  const b = Buffer.from(sig, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
