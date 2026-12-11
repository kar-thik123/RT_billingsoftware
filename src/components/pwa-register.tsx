"use client";

import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function PwaRegister() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Service worker registration is optional; fail silently on unsupported contexts
    });

    function onBeforeInstallPrompt(ev: Event) {
      ev.preventDefault();
      setInstallPrompt(ev as BeforeInstallPromptEvent);
    }

    function onAppInstalled() {
      setInstallPrompt(null);
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  if (!installPrompt || dismissed) return null;

  return (
    <div
      role="region"
      aria-label="Install Royal Treats app"
      style={{
        position: "fixed",
        right: 16,
        bottom: 16,
        zIndex: 90,
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "8px 12px",
        borderRadius: 999,
        border: "1px solid #C89D4C",
        background: "#550F1E",
        color: "#FAF1DF",
        boxShadow: "0 10px 26px rgba(42, 24, 27, 0.25)",
        fontSize: 12,
      }}
    >
      <button
        type="button"
        onClick={async () => {
          try {
            await installPrompt.prompt();
            await installPrompt.userChoice;
          } finally {
            setInstallPrompt(null);
          }
        }}
        style={{
          border: 0,
          background: "transparent",
          color: "#FAF1DF",
          fontWeight: 600,
          fontSize: 12,
          cursor: "pointer",
          padding: 0,
        }}
      >
        Install Royal Treats App
      </button>
      <button
        type="button"
        aria-label="Dismiss install prompt"
        onClick={() => setDismissed(true)}
        style={{
          border: 0,
          background: "transparent",
          color: "#F2D492",
          fontSize: 14,
          lineHeight: 1,
          cursor: "pointer",
          padding: "0 2px",
        }}
      >
        ×
      </button>
    </div>
  );
}
