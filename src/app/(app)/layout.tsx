import Link from "next/link";
import { requireUser } from "@/lib/session";
import { PwaRegister } from "@/components/PwaRegister";
import { BottomNav } from "@/components/BottomNav";
import { logoutAction } from "../(auth)/actions";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const links = [
    { href: "/", label: "Inicio", icon: "🏠" },
    { href: "/orders", label: "Órdenes", icon: "🧰" },
    { href: "/appointments", label: "Agenda", icon: "📅" },
    { href: "/customers", label: "Clientes", icon: "👤" },
    { href: "/vehicles", label: "Vehículos", icon: "🚗" },
    { href: "/reminders", label: "Avisos", icon: "🔔" },
    { href: "/inventory", label: "Inventario", icon: "📦" },
    { href: "/services", label: "Servicios", icon: "🛠️" },
    ...(user.role === "ADMIN"
      ? [
          { href: "/cash", label: "Caja", icon: "💵" },
          { href: "/reports", label: "Reportes", icon: "📊" },
          { href: "/users", label: "Usuarios", icon: "⚙️" },
          { href: "/security", label: "Seguridad", icon: "🛡️" },
        ]
      : []),
    { href: "/account", label: "Mi cuenta", icon: "🔑" },
  ];
  return (
    <>
      <header className="glass sticky top-0 z-10 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto max-w-5xl flex items-center gap-4 lg:gap-6 px-5 h-12 text-sm">
          <Link href="/" className="font-semibold py-3">🔧 My Garage</Link>
          <nav className="hidden lg:flex gap-4 text-muted whitespace-nowrap">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="hover:text-text transition-colors">{l.label}</Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <PwaRegister />
            <Link href="/account" className="text-muted hidden xl:inline whitespace-nowrap hover:text-text transition-colors">{user.name}</Link>
            <form action={logoutAction}><button className="text-accent cursor-pointer py-3 pl-3">Salir</button></form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 sm:px-5 py-6 sm:py-10 flex-1 pb-28 lg:pb-10">{children}</main>
      <BottomNav links={links} />
    </>
  );
}
