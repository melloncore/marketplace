"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { vendorApi } from "@/lib/api/vendor";

export default function VendorLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      await vendorApi.login({ email: email.trim(), password });
      toast.success("Welcome back.");
      router.replace("/vendor");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <Link href="/" className="text-sm font-semibold text-brand hover:underline">← Back to marketplace</Link>
      <div className="mt-4 rounded-2xl border border-ink/10 bg-white p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">Vendor portal</p>
        <h1 className="mt-1 text-2xl font-extrabold">Vendor sign in</h1>
        <p className="mt-1 text-sm text-ink/60">Sign in to upload and manage your products.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink/70" htmlFor="vendor-login-email">Email</label>
            <input
              id="vendor-login-email"
              className="input"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink/70" htmlFor="vendor-login-password">Password</label>
            <input
              id="vendor-login-password"
              className="input"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
          )}
          <button type="submit" className="btn w-full" disabled={isSubmitting}>
            {isSubmitting ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="mt-5 text-sm text-ink/60">
          New vendor?{" "}
          <Link href="/vendor/register" className="font-semibold text-brand hover:underline">
            Create a vendor account
          </Link>
        </p>
      </div>
    </div>
  );
}
