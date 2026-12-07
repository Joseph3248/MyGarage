import { auth } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { buildExport } from "@/lib/export";

// Descarga de una copia de los datos: solo administradores
export async function GET() {
  const session = await auth();
  const user = session?.user?.id ? await db.user.findUnique({ where: { id: session.user.id } }) : null;
  if (!user || user.role !== "ADMIN" || !user.active || user.sessionVersion !== (session?.user?.sv ?? 0)) {
    return new Response("No autorizado", { status: 403 });
  }
  const data = await buildExport();
  await audit(user, "backup.export", `${data.counts.orders} órdenes, ${data.counts.customers} clientes`);
  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(data, null, 1), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="my-garage-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
