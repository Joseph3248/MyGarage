"use client";

import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Registra el service worker y ofrece "Instalar app" cuando el navegador lo permite. */
export function PwaRegister() {
  const [ev, setEv] = useState<InstallEvent | null>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const onPrompt = (e: Event) => { e.preventDefault(); setEv(e as InstallEvent); };
    const onInstalled = () => setEv(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!ev) return null;
  return (
    <button type="button" className="btn btn-ghost !px-3 !py-1.5 !text-sm"
      onClick={async () => { await ev.prompt(); await ev.userChoice; setEv(null); }}>
      📲 Instalar app
    </button>
  );
}
