"use client";

import { useState, type FormEvent } from "react";
import { BrandMark } from "@/components/brand-mark";
import { Icon } from "@/components/icons";

function MiniBrand() {
  return (
    <div className="login-mini-brand" style={{ marginBottom: 18 }}>
      <BrandMark compact proprietorName="S. Ganesan" />
    </div>
  );
}

export function LoginForm({ setup, requiresSetupCode }: { setup: boolean; requiresSetupCode: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const payload: Record<string, string> = {
      email: String(form.get("email") ?? "").trim(),
      password: String(form.get("password") ?? ""),
    };
    const endpoint = setup ? "/api/auth/setup" : "/api/auth/login";
    if (setup) {
      payload.name = String(form.get("name") ?? "").trim();
      payload.setupSecret = String(form.get("setupSecret") ?? "");
      if (payload.password !== String(form.get("confirmPassword") ?? "")) {
        setError("Your passwords do not match.");
        setBusy(false);
        return;
      }
    }

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { error?: string; redirectTo?: string };
      if (!response.ok) throw new Error(result.error ?? "We could not complete your request.");
      const sessionResponse = await fetch("/api/auth/session", { credentials: "same-origin", cache: "no-store" });
      if (!sessionResponse.ok) throw new Error("Your sign-in was accepted, but the session cookie was not saved. Please try again.");
      window.location.assign(new URL(result.redirectTo ?? "/dashboard", window.location.origin).toString());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-brand-panel">
        <BrandMark inverted proprietorName="S. Ganesan" />
        <div className="login-brand-main">
          <p className="login-quote">A little more magic, made to share</p>
          <h2 className="login-display">Every gathering<br />deserves a <em>sweet</em><br />beginning.</h2>
          <p className="login-brand-copy">Beautifully planned counters and thoughtful treats, for moments that stay with you.</p>
        </div>
        <div className="login-footer">ROYAL TREATS · PARTY &amp; EVENT TREATS</div>
      </section>
      <section className="login-form-side">
        <div className="login-card">
          <MiniBrand />
          <p className="eyebrow">{setup ? "LET'S GET STARTED" : "WELCOME BACK"}</p>
          <h1>{setup ? "Create your workspace" : "Good to see you"}</h1>
          <p className="login-card-copy">{setup ? "Set up your administrator account to begin managing celebrations." : "Sign in to manage your events, quotations and billing."}</p>
          <form className="login-form" onSubmit={submit}>
            {setup ? (
              <label className="form-field"><span className="field-label">Your name</span><input className="field" name="name" autoComplete="name" placeholder="e.g. Ayesha Rahman" minLength={2} required /></label>
            ) : null}
            <label className="form-field"><span className="field-label">Email address</span><input className="field" name="email" type="email" autoComplete="email" placeholder="you@royaltreats.in" required /></label>
            {setup && requiresSetupCode ? <label className="form-field"><span className="field-label">Workspace setup code</span><input className="field" name="setupSecret" type="password" autoComplete="off" required /></label> : null}
            <label className="form-field"><span className="field-label">Password</span><input className="field" name="password" type="password" autoComplete={setup ? "new-password" : "current-password"} placeholder={setup ? "At least 12 characters" : "Enter your password"} minLength={setup ? 12 : undefined} required /></label>
            {setup ? <label className="form-field"><span className="field-label">Confirm password</span><input className="field" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} required /></label> : null}
            {setup ? <div className="login-password-note"><Icon name="lock" size={13} /> Passwords are salted and securely hashed.</div> : null}
            {error ? <div className="login-error" role="alert">{error}</div> : null}
            <button className="button button-primary" type="submit" disabled={busy} style={{ width: "100%", minHeight: 44, marginTop: 3 }}>
              {busy ? "Please wait…" : setup ? "Create administrator account" : "Sign in to workspace"}<Icon name="arrow" size={15} />
            </button>
          </form>
          <p className="login-help">{setup ? "Your account is the first administrator. You can invite staff from Team & access after setup." : "Need help accessing your workspace? Contact your Royal Treats administrator."}</p>
        </div>
      </section>
    </main>
  );
}
