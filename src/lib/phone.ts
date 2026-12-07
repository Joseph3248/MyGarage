/** wa.me exige el número en formato internacional, solo dígitos. Devuelve "" si no se puede armar. */
export function waPhone(raw: string): string {
  let phone = raw.replace(/[^\d+]/g, "");
  if (phone.startsWith("+")) return phone.slice(1);
  const cc = (process.env.WHATSAPP_COUNTRY_CODE ?? "506").replace(/\D/g, "");
  if (!cc) return "";
  return phone.startsWith(cc) ? phone : cc + phone.replace(/^0+/, "");
}
