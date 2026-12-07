"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type L = { href: string; label: string; icon: string };

const PRIMARY = 4; // pestañas visibles; el resto va en "Más"

export function BottomNav({ links }: { links: L[] }) {
  const path = usePathname();
  const [more, setMore] = useState(false);
  const main = links.slice(0, PRIMARY);
  const rest = links.slice(PRIMARY);
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const restActive = rest.some((l) => isActive(l.href));

  // Cierra el menú al navegar
  useEffect(() => setMore(false), [path]);

  const tab = (active: boolean) =>
    `flex w-full flex-col items-center gap-0.5 py-2 text-[11px] ${active ? "text-accent" : "text-muted"}`;

  return (
    <>
      {more && rest.length > 0 && (
        <div className="fixed inset-0 z-20 lg:hidden" onClick={() => setMore(false)}>
          <div className="absolute inset-0 bg-black/30" />
          <ul className="card absolute bottom-[calc(3.6rem+env(safe-area-inset-bottom))] right-3 min-w-44 overflow-hidden shadow-xl" onClick={(e) => e.stopPropagation()}>
            {rest.map((l) => (
              <li key={l.href} className="row">
                <Link href={l.href} className={`flex items-center gap-3 px-4 py-3 ${isActive(l.href) ? "text-accent" : ""}`}>
                  <span className="text-xl leading-none">{l.icon}</span>{l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <nav className="glass fixed bottom-0 inset-x-0 z-30 lg:hidden pb-[env(safe-area-inset-bottom)]"
        style={{ borderBottom: 0, borderTop: "1px solid var(--line)" }}>
        <ul className="flex justify-around">
          {main.map((l) => (
            <li key={l.href} className="flex-1">
              <Link href={l.href} className={tab(isActive(l.href))}>
                <span className="text-xl leading-none">{l.icon}</span>
                {l.label}
              </Link>
            </li>
          ))}
          {rest.length > 0 && (
            <li className="flex-1">
              <button type="button" onClick={() => setMore((v) => !v)} aria-expanded={more} className={`${tab(restActive || more)} cursor-pointer`}>
                <span className="text-xl leading-none">•••</span>
                Más
              </button>
            </li>
          )}
        </ul>
      </nav>
    </>
  );
}
