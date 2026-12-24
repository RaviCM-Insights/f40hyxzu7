"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";

import { ArrowRightIcon, BrandMarkIcon } from "@/components/icons";
import { api } from "@/lib/api";

export function ResetPasswordScreen() {
  const [token, setToken] = useState("");
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const resetToken = fragment.get("reset_token") || "";
    setToken(resetToken);
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    setReady(true);
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await api.confirmPasswordReset(token, password, confirmPassword);
      setMessage(result.message);
      setToken("");
      setPassword("");
      setConfirmPassword("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The reset link could not be used. Request a new link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand-mark large-mark" aria-hidden="true"><BrandMarkIcon width={20} height={20} /></div>
        <p className="eyebrow">Account recovery</p>
        <h1>Choose a new password</h1>
        <p className="auth-copy">Use at least 12 characters. You will need to sign in again after your password changes.</p>
        {!ready ? <p className="notice notice-neutral" role="status">Checking your reset link…</p> : message ? <>
          <p className="notice notice-success" role="status">{message}</p>
          <p className="auth-switch"><Link className="text-button" href="/">Sign in with your new password</Link></p>
        </> : !token ? <>
          <p className="notice notice-error" role="alert">This reset link is missing, expired, or already used.</p>
          <p className="auth-switch"><Link className="text-button" href="/">Return to sign in and request a new link</Link></p>
        </> : <form className="auth-form" onSubmit={submit}>
          <label htmlFor="new-password">New password</label>
          <input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={12} maxLength={256} />
          <label htmlFor="confirm-password">Confirm new password</label>
          <input id="confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength={12} maxLength={256} />
          <p className="field-hint">Use 12–256 characters and enter the same password twice.</p>
          {error && <div className="notice notice-error" role="alert">{error}</div>}
          <button className="button button-primary auth-submit" type="submit" disabled={busy}>
            <span>{busy ? "Updating password…" : "Update password"}</span>
            <ArrowRightIcon width={16} height={16} />
          </button>
        </form>}
        <p className="auth-footnote">Your memories are only saved when you choose to add them.</p>
      </section>
      <div className="auth-footer">Personal AI Workspace <span aria-hidden="true">·</span> built around your data</div>
    </main>
  );
}
